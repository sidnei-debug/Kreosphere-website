export const string = { type: 'string' }
export const uuid = { type: 'string', format: 'uuid' }
export const revision = { type: 'integer', minimum: 1 }
export function object(properties: Record<string, object>) {
  return {
    type: 'object',
    required: Object.keys(properties),
    additionalProperties: false,
    properties,
  }
}
export function array(items: object) {
  return { type: 'array', items }
}
export const orderBody = object({ ids: array(uuid) })
export const idParams = object({ id: uuid })
const image = object({ assetId: uuid, altText: string })
const narrative = { challenge: string, solution: string, outcome: string }
const caseStudy = object({ ...narrative, screenshots: array(image) })
export const projectDraft = object({
  title: string,
  summary: string,
  liveUrl: {
    type: 'string',
    nullable: true,
    pattern: '^https?://',
    format: 'uri',
  },
  cover: { ...image, nullable: true },
  caseStudy: { ...caseStudy, nullable: true },
})
export const saved = object({ id: uuid, revision })
export const published = object({ id: uuid, publishedRevision: revision })
export const summaries = object({
  items: array(
    object({
      id: uuid,
      label: string,
      draftRevision: revision,
      publishedRevision: { ...revision, nullable: true },
      displayOrder: { type: 'integer', nullable: true },
      updatedAt: { type: 'string', format: 'date-time' },
    }),
  ),
})
const publicImage = object({ url: string, altText: string })
const card = {
  id: uuid,
  slug: string,
  title: string,
  summary: string,
  liveUrl: { ...string, nullable: true },
  cover: publicImage,
  hasCaseStudy: { type: 'boolean' },
}
export const cards = object({ items: array(object(card)) })
export const publicStudy = object({
  ...card,
  ...narrative,
  screenshots: array(publicImage),
})
