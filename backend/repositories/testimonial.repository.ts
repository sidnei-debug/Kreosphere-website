import { and, eq } from 'drizzle-orm'
import type { TestimonialDraft } from '../dto/content-drafts'
import type {
  CreateContentResponse,
  SaveDraftResponse,
  TestimonialDraftResponse,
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
}
