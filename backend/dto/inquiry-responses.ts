import type { Status } from './inquiry-requests'
export type InquirySummary = {
  id: string
  name: string
  company: string | null
  email: string
  service: string
  status: Status
  createdAt: string
}
export type Note = {
  id: string
  body: string
  author: { id: string; name: string }
  createdAt: string
}
export type InquiryDetail = InquirySummary & {
  phone: string
  message: string
  budget: string | null
  timeline: string | null
  source: string | null
  updatedAt: string
  notes: Note[]
}

export type SubmitInquiryResponse = { received: true }
export type ListInquiriesResponse = {
  items: InquirySummary[]
  nextCursor: string | null
}
export type InquiryCountsResponse = Record<Status, number>
export type UpdateInquiryResponse = Pick<
  InquiryDetail,
  'id' | 'status' | 'updatedAt'
>
