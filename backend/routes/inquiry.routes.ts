import type { FastifyPluginAsync, FastifyReply } from 'fastify'
import { fromNodeHeaders } from 'better-auth/node'
import { auth } from '../lib/auth'
import type { InquiryService } from '../services/inquiry.service'
import type {
  InquiryInput,
  ListInquiriesQuery,
  UpdateInquiryRequest,
  AddInquiryNoteRequest,
} from '../dto/inquiry-requests'

import {
  inquiryResponses,
  inquiryStatus as status,
} from './inquiry-response-schemas'

const text = { type: 'string', pattern: '\\S' }
const adminDocs = {
  tags: ['Admin inquiries'],
  security: [{ staffSession: [] }],
}
const params = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', format: 'uuid' } },
}
type Id = { id: string }

function failure(
  reply: FastifyReply,
  httpStatus: number,
  code: string,
  message: string,
) {
  return reply.code(httpStatus).send({ error: { code, message } })
}

export const inquiryRoutes: FastifyPluginAsync<{
  service: InquiryService
}> = async (app, { service }) => {
  app.setErrorHandler((error, request, reply) => {
    if (
      error instanceof Error &&
      'statusCode' in error &&
      typeof error.statusCode === 'number' &&
      error.statusCode >= 400 &&
      error.statusCode < 500
    )
      return failure(reply, error.statusCode, 'INVALID_REQUEST', error.message)
    request.log.error({ err: error }, 'Inquiry request failed')
    return failure(reply, 500, 'INTERNAL_ERROR', 'Inquiry request failed')
  })

  app.post<{ Body: InquiryInput }>(
    '/inquiries',
    {
      schema: {
        tags: ['Inquiries'],
        summary: 'Submit an inquiry',
        response: inquiryResponses.submit,
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['name', 'email', 'phone', 'service', 'message'],
          properties: {
            name: text,
            email: { type: 'string', format: 'email' },
            phone: text,
            service: text,
            message: text,
            company: { type: 'string' },
            budget: { type: 'string' },
            timeline: { type: 'string' },
            source: { type: 'string' },
          },
        },
      },
    },
    async (request, reply) =>
      reply.code(201).send(await service.submit(request.body)),
  )

  await app.register(
    async (admin) => {
      admin.decorateRequest('inquiryAdminId', '')
      admin.addHook('onRequest', async (request, reply) => {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        })
        if (!session)
          return failure(
            reply,
            401,
            'UNAUTHORIZED',
            'Sign in to access inquiries',
          )
        if (session.user.role !== 'admin')
          return failure(reply, 403, 'FORBIDDEN', 'Admin access required')
        request.setDecorator('inquiryAdminId', session.user.id)
      })

      admin.get<{ Querystring: ListInquiriesQuery }>(
        '/inquiries',
        {
          schema: {
            ...adminDocs,
            summary: 'List inquiries, newest first',
            response: inquiryResponses.list,
            querystring: {
              type: 'object',
              properties: {
                status,
                cursor: {
                  type: 'string',
                  minLength: 1,
                  pattern: '^[a-zA-Z0-9_-]+$',
                },
                limit: { type: 'integer', minimum: 1, maximum: 100 },
              },
            },
          },
        },
        (request) => service.list(request.query),
      )
      admin.get(
        '/inquiries/counts',
        {
          schema: {
            ...adminDocs,
            summary: 'Count inquiries by status',
            response: inquiryResponses.counts,
          },
        },
        () => service.repository.getInquiryCounts(),
      )
      admin.get<{ Params: Id }>(
        '/inquiries/:id',
        {
          schema: {
            ...adminDocs,
            summary: 'Get inquiry details and notes',
            response: inquiryResponses.detail,
            params,
          },
        },
        async (request, reply) =>
          (await service.repository.getInquiryById(request.params.id)) ??
          failure(reply, 404, 'NOT_FOUND', 'Inquiry not found'),
      )
      admin.patch<{ Params: Id; Body: UpdateInquiryRequest }>(
        '/inquiries/:id',
        {
          schema: {
            ...adminDocs,
            summary: 'Update inquiry status',
            response: inquiryResponses.update,
            params,
            body: {
              type: 'object',
              required: ['status'],
              additionalProperties: false,
              properties: { status },
            },
          },
        },
        async (request, reply) =>
          (await service.repository.updateInquiryStatus(
            request.params.id,
            request.body,
          )) ?? failure(reply, 404, 'NOT_FOUND', 'Inquiry not found'),
      )
      admin.post<{ Params: Id; Body: AddInquiryNoteRequest }>(
        '/inquiries/:id/notes',
        {
          schema: {
            ...adminDocs,
            summary: 'Add an internal note',
            response: inquiryResponses.note,
            params,
            body: {
              type: 'object',
              required: ['body'],
              additionalProperties: false,
              properties: { body: text },
            },
          },
        },
        async (request, reply) => {
          const note = await service.repository.addInquiryNote(
            request.params.id,
            request.getDecorator<string>('inquiryAdminId'),
            request.body,
          )
          return note
            ? reply.code(201).send(note)
            : failure(reply, 404, 'NOT_FOUND', 'Inquiry not found')
        },
      )
    },
    { prefix: '/admin' },
  )
}
