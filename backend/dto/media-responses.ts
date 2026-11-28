export type UploadMediaResponse = {
  id: string
  mimeType: string
  sizeBytes: number
}
// HTTP response body for both public and staff image reads.
export type MediaBytesResponse = Uint8Array
