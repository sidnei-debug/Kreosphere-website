import { and, asc, count, desc, eq, sql } from 'drizzle-orm'
import type {
  AddInquiryNoteRequest,
  InquiryInput,
  Status,
  UpdateInquiryRequest,
} from '../dto/inquiry-requests'
import type {
  InquiryCountsResponse,
  InquiryDetail,
  ListInquiriesResponse,
  Note,
  SubmitInquiryResponse,
  UpdateInquiryResponse,
} from '../dto/inquiry-responses'
import type { Database } from '../lib/db'
import { inquiries } from '../schema/inquiries'

import { inquiryNotes } from '../schema/inquiry-notes'
import { inquiryNotifications } from '../schema/inquiry-notifications'
import { user } from '../auth-schema'

type GetInquiriesOptions = {
  status?: Status
  cursor?: { createdAt: string; id: string }
  limit?: number
}

export class InquiryRepository {
  constructor(private readonly db: Database) {}

  async createInquiry(
    dto: InquiryInput,
    notificationRecipient: string,
  ): Promise<SubmitInquiryResponse> {
    await this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(inquiries)
        .values(dto)
        .returning({ id: inquiries.id })
      if (!created) throw new Error('Inquiry insert returned no row')
      await tx.insert(inquiryNotifications).values({
        inquiryId: created.id,
        recipient: notificationRecipient,
        nextAttemptAt: sql`now()`,
      })
    })
    return { received: true }
  }

  async getInquiries({
    status,
    cursor,
    limit = 25,
  }: GetInquiriesOptions = {}): Promise<ListInquiriesResponse> {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new RangeError('Inquiry page size must be an integer from 1 to 100')
    }

    const rows = await this.db
      .select({
        id: inquiries.id,
        name: inquiries.name,
        company: inquiries.company,
        email: inquiries.email,
        service: inquiries.service,
        status: inquiries.status,
        // A JavaScript Date would discard microseconds from the pagination key.
        createdAt: sql<string>`${inquiries.createdAt}::text`,
      })
      .from(inquiries)
      .where(
        and(
          status && eq(inquiries.status, status),
          cursor &&
            sql`(${inquiries.createdAt}, ${inquiries.id})
          < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`,
        ),
      )
      .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
      .limit(limit + 1)

    const page = rows.slice(0, limit)
    const last = page.at(-1)
    let nextCursor: string | null = null
    if (last && rows.length > limit) {
      const key = { createdAt: last.createdAt, id: last.id }
      nextCursor = Buffer.from(JSON.stringify(key)).toString('base64url')
    }

    return {
      items: page.map(({ createdAt, ...fields }) => ({
        ...fields,
        createdAt: new Date(createdAt).toISOString(),
      })),
      nextCursor,
    }
  }

  async getInquiryCounts(): Promise<InquiryCountsResponse> {
    const counts = { new: 0, in_progress: 0, closed: 0 }
    const groups = await this.db
      .select({ status: inquiries.status, total: count() })
      .from(inquiries)
      .groupBy(inquiries.status)
    for (const group of groups) counts[group.status] = group.total
    return counts
  }

  async getInquiryById(id: string): Promise<InquiryDetail | null> {
    const [inquiry] = await this.db
      .select()
      .from(inquiries)
      .where(eq(inquiries.id, id))
    if (!inquiry) return null

    const notes = await this.db
      .select({
        id: inquiryNotes.id,
        body: inquiryNotes.body,
        createdAt: inquiryNotes.createdAt,
        author: { id: user.id, name: user.name },
      })
      .from(inquiryNotes)
      .innerJoin(user, eq(user.id, inquiryNotes.authorId))
      .where(eq(inquiryNotes.inquiryId, id))
      .orderBy(asc(inquiryNotes.createdAt), asc(inquiryNotes.id))
    return {
      ...inquiry,
      createdAt: inquiry.createdAt.toISOString(),
      updatedAt: inquiry.updatedAt.toISOString(),
      notes: notes.map((note) => ({
        ...note,
        createdAt: note.createdAt.toISOString(),
      })),
    }
  }

  async updateInquiryStatus(
    id: string,
    dto: UpdateInquiryRequest,
  ): Promise<UpdateInquiryResponse | null> {
    const [updated] = await this.db
      .update(inquiries)
      .set({ status: dto.status })
      .where(eq(inquiries.id, id))
      .returning({
        id: inquiries.id,
        status: inquiries.status,
        updatedAt: inquiries.updatedAt,
      })
    return updated
      ? { ...updated, updatedAt: updated.updatedAt.toISOString() }
      : null
  }

  async addInquiryNote(
    inquiryId: string,
    authorId: string,
    dto: AddInquiryNoteRequest,
  ): Promise<Note | null> {
    return this.db.transaction(async (tx) => {
      const [inquiry] = await tx
        .select({ id: inquiries.id })
        .from(inquiries)
        .where(eq(inquiries.id, inquiryId))
        .for('key share')
      if (!inquiry) return null

      const [author] = await tx
        .select({ id: user.id, name: user.name })
        .from(user)
        .where(eq(user.id, authorId))
      if (!author) throw new Error('Inquiry note author does not exist')
      const [note] = await tx
        .insert(inquiryNotes)
        .values({ inquiryId, authorId, body: dto.body })
        .returning({
          id: inquiryNotes.id,
          body: inquiryNotes.body,
          createdAt: inquiryNotes.createdAt,
        })
      if (!note) throw new Error('Inquiry note insert returned no row')
      return { ...note, author, createdAt: note.createdAt.toISOString() }
    })
  }
}
