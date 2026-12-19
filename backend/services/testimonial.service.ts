import type { TestimonialDraft } from '../dto/content-drafts'
import type { SaveTestimonialDraftRequest } from '../dto/content-requests'
import type { TestimonialRepository } from '../repositories/testimonial.repository'

export class TestimonialService {
  constructor(readonly repository: TestimonialRepository) {}

  list() {
    return this.repository.listPublicTestimonials()
  }

  add(dto: TestimonialDraft, userId: string) {
    return this.repository.addTestimonial(dto, userId)
  }
  getTestimonialDraft(testimonialId: string) {
    return this.repository.getTestimonialDraft(testimonialId)
  }
  saveTestimonialDraft(
    dto: SaveTestimonialDraftRequest,
    testimonialId: string,
    userId: string,
  ) {
    return this.repository.saveTestimonialDraft(dto, testimonialId, userId)
  }

  publishTestimonialDraft(
    testimonialId: string,
    expectedRevision: number,
    userId: string,
  ) {
    return this.repository.publishTestimonialDraft(
      testimonialId,
      expectedRevision,
      userId,
    )
  }

  getTestimonialDrafts() {
    return this.repository.listTestimonialDraft()
  }
  deleteTestimonialDraft(testimonialId: string) {
    return this.repository.deleteTestimonialDraft(testimonialId)
  }
  reorderTestimonials(ids: string[]) {
    return this.repository.reorderTestimonials(ids)
  }
}
