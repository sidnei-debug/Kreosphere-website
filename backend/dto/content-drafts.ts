export type ImageRef = { assetId: string; altText: string }
export type ProjectDraft = {
  title: string
  summary: string
  liveUrl: string | null
  cover: ImageRef | null
  caseStudy: {
    challenge: string
    solution: string
    outcome: string
    screenshots: ImageRef[]
  } | null
}
export type TestimonialDraft = {
  quote: string
  attribution: string
  clientRole: string | null
  company: string | null
}
