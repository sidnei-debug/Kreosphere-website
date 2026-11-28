export type IdParams = { id: string }
export type ProjectSlugParams = { slug: string }
export type NoContentResponse = void
export type ApiErrorResponse = {
  error: { code: string; message: string; fields?: Record<string, string> }
}
