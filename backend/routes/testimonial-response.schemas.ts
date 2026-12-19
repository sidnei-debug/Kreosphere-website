const string = { type: 'string' }
const nullableString = { type: 'string', nullable: true }
const id = { type: 'string', format: 'uuid' }

const dateTime = { type: 'string', format: 'date-time' }

function object(properties: Record<string, object>) {
  return { type: 'object', properties, required: Object.keys(properties) }
}

function array(items: object) {
  return { type: 'array', items }
}
const error = object({
  error: object({
    code: string,
    message: string,
  }),
})

const adminErrors = { 401: error, 403: error, 500: error }
const itemErrors = { ...adminErrors, 400: error, 404: error }

export const testimonialResponses = {
  list: {
    200: object({
      items: array(
        object({
          id,
          attribution: { type: 'string' },
          quote: string,
          clientRole: nullableString,
          company: nullableString,
        }),
      ),
    }),
  },
  submit: {
    201: object({ id, revision: { type: 'number', value: 1 } }),
  },

  getDraft: {
    200: object({
      id,
      revision: { type: 'number' },
      draft: object({
        attribution: string,
        quote: string,
        clientRole: nullableString,
        company: nullableString,
      }),
    }),
    404: error,
  },
  saveDraft: {
    200: object({
      id,
      revision: { type: 'number' },
    }),
    404: error,
    409: error,
  },
  publish: {
    200: object({
      id,
      publishedRevision: { type: 'number' },
    }),
    401: error,
    409: error,
    403: error,
    422: object({
      error: object({
        code: string,
        message: string,
        fields: { type: 'object', additionalProperties: string },
      }),
    }),
    404: error,
  },
  listDrafts: {
    200: object({
      items: {
        type: 'array',
        items: object({
          id,
          label: string,
          draftRevision: { type: 'integer' },
          publishedRevision: { type: 'integer', nullable: true },
          displayOrder: { type: 'integer', nullable: true },
          updatedAt: dateTime,
        }),
      },
    }),
  },

  delete: {
    204: { type: 'null' },

    404: error,
  },
}
