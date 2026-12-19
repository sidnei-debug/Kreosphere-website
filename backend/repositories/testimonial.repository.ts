import { lockCollection, reorder, unpublish } from './publication'
import { and, asc, desc, eq, max } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { TestimonialDraft } from '../dto/content-drafts'
import type {
  CreateContentResponse,
  DraftSummary,
  SaveDraftResponse,
  TestimonialDraftResponse,
  TestimonialListResponse,
} from '../dto/content-responses'
import type { SaveTestimonialDraftRequest } from '../dto/content-requests'
import type { Database } from '../lib/db'
import { testimonialVersions } from '../schema/testimonial-versions'
import { testimonials } from '../schema/testimonials'

export class TestimonialRepository {
  constructor(private readonly db: Database) {}

  async addTestimonial(
    dto: TestimonialDraft,
    userId: string,
  ): Promise<CreateContentResponse> {
    return this.db.transaction(async (tx) => {
      const [newTestimonial] = await tx
        .insert(testimonials)
        .values({
          createdAt: new Date(),
        })
        .returning({ id: testimonials.id })

      if (!newTestimonial) throw new Error('Error adding testimonial')

      const [testimonialDraft] = await tx
        .insert(testimonialVersions)
        .values({
          testimonialId: newTestimonial.id,
          revision: 1,
          quote: dto.quote,
          attribution: dto.attribution,
          clientRole: dto.clientRole,
          stage: 'draft',
          company: dto.company,
          updatedBy: userId,
        })
        .returning()

      if (!testimonialDraft) throw new Error('Error creating testimonial draft')

      return {
        id: newTestimonial.id,
        revision: 1,
      }
    })
  }

  async getTestimonialDraft(
    testimonialId: string,
  ): Promise<TestimonialDraftResponse | null> {
    const [testimonialDraft] = await this.db
      .select()
      .from(testimonialVersions)
      .where(
        and(
          eq(testimonialVersions.testimonialId, testimonialId),
          eq(testimonialVersions.stage, 'draft'),
        ),
      )
    if (!testimonialDraft) return null

    return {
      id: testimonialId,
      revision: testimonialDraft.revision,
      draft: {
        quote: testimonialDraft.quote,
        attribution: testimonialDraft.attribution,
        company: testimonialDraft.company,
        clientRole: testimonialDraft.clientRole,
      },
    }
  }

  async saveTestimonialDraft(
    dto: SaveTestimonialDraftRequest,
    testimonialId: string,
    userId: string,
  ): Promise<SaveDraftResponse | 'conflict' | null> {
    // Match the editor's revision in the write so concurrent saves cannot overwrite it.
    const { quote, attribution, company, clientRole } = dto.draft
    const [saved] = await this.db
      .update(testimonialVersions)
      .set({
        quote,
        attribution,
        company,
        clientRole,
        updatedBy: userId,
        revision: dto.expectedRevision + 1,
      })
      .where(
        and(
          eq(testimonialVersions.testimonialId, testimonialId),
          eq(testimonialVersions.stage, 'draft'),
          eq(testimonialVersions.revision, dto.expectedRevision),
        ),
      )
      .returning({
        id: testimonialVersions.testimonialId,
        revision: testimonialVersions.revision,
      })
    if (saved) return saved

    // A missed write means the draft is either missing or already at another revision.
    const draft = await this.getTestimonialDraft(testimonialId)
    return draft ? 'conflict' : null
  }

  private isPositionCollision(error?: unknown) {
    const e = error instanceof Error && error.cause ? error.cause : error

    if (typeof e !== 'object' || e === null) return false

    const dbError = e as {
      code?: string
      constraint?: string
      constraint_name?: string
    }

    const constraint = dbError.constraint ?? dbError.constraint_name

    return (
      dbError.code === '23505' &&
      constraint === 'testimonials_display_order_key'
    )
  }

  async publishTestimonialDraft(
    testimonialId: string,
    expectedRevision: number,
    userId: string,
  ) {
    const condition = and(
      eq(testimonialVersions.testimonialId, testimonialId),
      eq(testimonialVersions.stage, 'draft'),
    )

    for (let i = 1; i <= 3; i++) {
      try {
        return await this.db.transaction(async (tx) => {
          await lockCollection(tx, 'testimonials')
          const [draft] = await tx
            .select()
            .from(testimonialVersions)
            .where(condition)
            .for('update')

          if (!draft) return null

          if (draft.revision !== expectedRevision) return 'conflict'

          const errors: { attribution?: string; quote?: string } = {}

          if (draft.attribution.trim() === '')
            errors.attribution = 'attribution: Enter client attribution'
          if (draft.quote.trim() === '')
            errors.quote = "Quote: Enter client's quote"

          if (Object.keys(errors).length > 0) return errors

          const { testimonialId, stage, ...content } = draft

          const publishedValues = {
            ...content,
            updatedBy: userId,
            updatedAt: new Date(),
          }

          await tx
            .insert(testimonialVersions)
            .values({ ...publishedValues, testimonialId, stage: 'published' })
            .onConflictDoUpdate({
              target: [
                testimonialVersions.testimonialId,
                testimonialVersions.stage,
              ],
              set: publishedValues,
            })

          const [testimonialLookup] = await tx
            .select({ displayOrder: testimonials.displayOrder })
            .from(testimonials)
            .where(eq(testimonials.id, testimonialId))

          if (!testimonialLookup) return null

          const { displayOrder } = testimonialLookup

          if (displayOrder === null) {
            const [result] = await tx
              .select({
                highestOrder: max(testimonials.displayOrder),
              })
              .from(testimonials)

            if (!result) return null

            const { highestOrder } = result

            await tx
              .update(testimonials)
              .set({ displayOrder: (highestOrder ?? 0) + 1 })
              .where(eq(testimonials.id, testimonialId))
          }

          // Both first publish and republish confirm the revision that went live.
          return { id: testimonialId, publishedRevision: draft.revision }
        })
      } catch (error) {
        if (!this.isPositionCollision(error) || i === 3) throw error
        continue
      }
    }
  }

  async listPublicTestimonials(): Promise<TestimonialListResponse> {
    const publicTestimonials = await this.db
      .select({
        id: testimonialVersions.testimonialId,
        quote: testimonialVersions.quote,
        attribution: testimonialVersions.attribution,
        company: testimonialVersions.company,
        clientRole: testimonialVersions.clientRole,
      })
      .from(testimonialVersions)
      .innerJoin(
        testimonials,
        eq(testimonialVersions.testimonialId, testimonials.id),
      )
      .where(eq(testimonialVersions.stage, 'published'))
      .orderBy(asc(testimonials.displayOrder))

    return {
      items: publicTestimonials,
    }
  }

  async listTestimonialDraft(): Promise<DraftSummary[]> {
    // Read the published snapshot alongside the editable row in the same table.
    const draft = testimonialVersions
    const published = alias(testimonialVersions, 'published')
    const rows = await this.db
      .select({
        id: draft.testimonialId,
        label: draft.attribution,
        draftRevision: draft.revision,
        publishedRevision: published.revision,
        displayOrder: testimonials.displayOrder,
        updatedAt: draft.updatedAt,
      })
      .from(draft)
      .innerJoin(testimonials, eq(testimonials.id, draft.testimonialId))
      // Keep unpublished drafts, whose published revision will be null.
      .leftJoin(
        published,
        and(
          eq(published.testimonialId, draft.testimonialId),
          eq(published.stage, 'published'),
        ),
      )
      .where(eq(draft.stage, 'draft'))
      .orderBy(desc(draft.updatedAt), asc(draft.testimonialId))

    // DraftSummary uses an ISO timestamp for the dashboard.
    return rows.map((row) => ({
      ...row,
      updatedAt: row.updatedAt.toISOString(),
    }))
  }

  deleteTestimonialDraft(id: string) {
    return unpublish(this.db, 'testimonials', id)
  }

  reorderTestimonials(ids: string[]) {
    return reorder(this.db, 'testimonials', ids)
  }
}
