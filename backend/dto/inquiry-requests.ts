export type Status = 'new' | 'in_progress' | 'closed'
export type InquiryInput = {
  name: string
  email: string
  phone: string
  service: string
  message: string
  company?: string
  budget?: string
  timeline?: string
  source?: string
}

export type ListInquiriesQuery = {
  status?: Status
  cursor?: string
  limit?: number
}
export type UpdateInquiryRequest = { status: Status }
export type AddInquiryNoteRequest = { body: string }
