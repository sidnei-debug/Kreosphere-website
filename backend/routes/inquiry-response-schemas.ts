const string = { type: 'string' }
const nullableString = { type: 'string', nullable: true }
const id = { type: 'string', format: 'uuid' }
const dateTime = { type: 'string', format: 'date-time' }
export const inquiryStatus = {
  type: 'string',
  enum: ['new', 'in_progress', 'closed'],
}

function object(properties: Record<string, object>) {
  return { type: 'object', properties, required: Object.keys(properties) }
}
function array(items: object) {
  return { type: 'array', items }
}

const summary = {
  id,
  name: string,
  company: nullableString,
  email: string,
  service: string,
  status: inquiryStatus,
  createdAt: dateTime,
}
const note = object({
  id,
  body: string,
  author: object({ id: string, name: string }),
  createdAt: dateTime,
})
const error = object({ error: object({ code: string, message: string }) })
const adminErrors = { 401: error, 403: error, 500: error }
const itemErrors = { ...adminErrors, 400: error, 404: error }
export const inquiryResponses = {
  submit: {
    201: object({ received: { type: 'boolean', enum: [true] } }),
    400: error,
    500: error,
  },
  list: {
    200: object({ items: array(object(summary)), nextCursor: nullableString }),
    400: error,
    ...adminErrors,
  },
  counts: {
    200: object({
      new: { type: 'integer' },
      in_progress: { type: 'integer' },
      closed: { type: 'integer' },
    }),
    ...adminErrors,
  },
  detail: {
    200: object({
      ...summary,
      phone: string,
      message: string,
      budget: nullableString,
      timeline: nullableString,
      source: nullableString,
      updatedAt: dateTime,
      notes: array(note),
    }),
    ...itemErrors,
  },
  update: {
    200: object({ id, status: inquiryStatus, updatedAt: dateTime }),
    ...itemErrors,
  },
  note: { 201: note, ...itemErrors },
}
