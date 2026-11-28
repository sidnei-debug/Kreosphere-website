import type { ProjectDraft, TestimonialDraft } from './content-drafts'
export type CreateProjectRequest = { slug: string; draft: ProjectDraft }
export type CreateTestimonialRequest = { draft: TestimonialDraft }
export type PublishRequest = { expectedRevision: number }
export type SaveProjectDraftRequest = PublishRequest & { draft: ProjectDraft }
export type SaveTestimonialDraftRequest = PublishRequest & {
  draft: TestimonialDraft
}
export type ReorderContentRequest = { ids: string[] }
