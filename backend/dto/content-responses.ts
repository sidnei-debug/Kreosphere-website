import type { ProjectDraft, TestimonialDraft } from './content-drafts'
export type PublicImage = { url: string; altText: string }
export type ProjectCard = {
  id: string
  slug: string
  title: string
  summary: string
  liveUrl: string | null
  cover: PublicImage
  hasCaseStudy: boolean
}
export type PublicCaseStudy = ProjectCard & {
  challenge: string
  solution: string
  outcome: string
  screenshots: PublicImage[]
}
export type DraftSummary = {
  id: string
  label: string
  draftRevision: number
  publishedRevision: number | null
  displayOrder: number | null
  updatedAt: string
}

export type ProjectListResponse = { items: ProjectCard[] }
export type PublicTestimonial = TestimonialDraft & { id: string }
export type TestimonialListResponse = { items: PublicTestimonial[] }
export type StaffContentListResponse = { items: DraftSummary[] }
export type CreateContentResponse = { id: string; revision: 1 }
export type SaveDraftResponse = { id: string; revision: number }
export type ProjectDraftResponse = SaveDraftResponse & {
  slug: string
  draft: ProjectDraft
}
export type TestimonialDraftResponse = SaveDraftResponse & {
  draft: TestimonialDraft
}
export type PublishResponse = { id: string; publishedRevision: number }
