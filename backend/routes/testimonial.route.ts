import type { FastifyPluginAsync, FastifyReply } from 'fastify'

import { testimonialResponses } from './testimonial-response.schemas'
import { TestimonialService } from '../services/testimonial.service'
import { auth } from '../lib/auth'
import type {
  CreateTestimonialRequest,
  SaveTestimonialDraftRequest,
} from '../dto/content-requests'
import { fromNodeHeaders } from 'better-auth/node'
import { orderBody } from './content-schemas'

const text = { type: 'string' }

function failure(
  reply: FastifyReply,
  httpStatus: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
) {
  return reply.code(httpStatus).send({ error: { code, message, fields } })
}
export const testimonialRoutes: FastifyPluginAsync<{
  service: TestimonialService
}> = async (app, { service }) => {
  app.get(
    '/testimonials',
    {
      schema: {
        tags: ['Testimonials'],
        summary: 'List public testimonials',
        response: testimonialResponses.list,
      },
    },
    () => service.list(),
  )

  // Only routes registered on this child inherit the staff session check.
  await app.register(
    async (staff) => {
      staff.decorateRequest('testimonialStaffId', '')
      staff.decorateRequest('testimonialStaffRole', '')
      staff.addHook('onRequest', async (request, reply) => {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        })
        if (!session)
          return failure(reply, 401, 'UNAUTHORIZED', 'Staff sign-in required')
        if (session.user.role !== 'admin' && session.user.role !== 'editor') {
          return failure(reply, 403, 'FORBIDDEN', 'Staff access required')
        }
        // Attribute the draft to the authenticated account.
        request.setDecorator('testimonialStaffId', session.user.id)
        request.setDecorator('testimonialStaffRole', session.user.role)
      })

      staff.post<{ Body: CreateTestimonialRequest }>(
        '/testimonials',
        {
          schema: {
            tags: ['Testimonials'],
            summary: 'Create a testimonial draft',
            security: [{ staffSession: [] }],
            response: testimonialResponses.submit,
            body: {
              type: 'object',
              required: ['draft'],
              additionalProperties: false,
              properties: {
                draft: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['quote', 'attribution', 'clientRole', 'company'],
                  properties: {
                    quote: text,
                    attribution: text,
                    clientRole: { type: 'string', nullable: true },
                    company: { type: 'string', nullable: true },
                  },
                },
              },
            },
          },
        },
        async (request, reply) => {
          // Respond after the repository commits the new testimonial and draft together.
          const created = await service.add(
            request.body.draft,
            request.getDecorator<string>('testimonialStaffId'),
          )
          return reply.code(201).send(created)
        },
      )

      staff.get<{ Params: { testimonialId: string } }>(
        '/testimonials/:testimonialId/draft',
        {
          schema: {
            tags: ['Testimonials'],
            summary: 'Get a testimonial draft',
            security: [{ staffSession: [] }],
            response: testimonialResponses.getDraft,
            params: {
              type: 'object',
              required: ['testimonialId'],
              additionalProperties: false,
              properties: {
                testimonialId: { type: 'string', format: 'uuid' },
              },
            },
          },
        },
        async (request, reply) => {
          const draft = await service.getTestimonialDraft(
            request.params.testimonialId,
          )

          if (!draft) return failure(reply, 404, 'NOT_FOUND', 'Draft not found')

          reply.code(200).send(draft)
        },
      )

      staff.put<{
        Params: { testimonialId: string }
        Body: SaveTestimonialDraftRequest
      }>(
        '/testimonials/:testimonialId/draft',
        {
          schema: {
            tags: ['Testimonials'],
            description: 'Save a new testimonial draft',
            response: testimonialResponses.saveDraft,
            security: [{ staffSession: [] }],
            params: {
              type: 'object',
              required: ['testimonialId'],
              additionalProperties: false,
              properties: {
                testimonialId: { type: 'string', format: 'uuid' },
              },
            },
            body: {
              type: 'object',
              required: ['draft', 'expectedRevision'],
              properties: {
                expectedRevision: { type: 'number' },
                draft: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['quote', 'attribution', 'clientRole', 'company'],
                  properties: {
                    quote: text,
                    attribution: text,
                    clientRole: { type: 'string', nullable: true },
                    company: { type: 'string', nullable: true },
                  },
                },
              },
            },
          },
        },
        async (request, reply) => {
          const userId = request.getDecorator<string>('testimonialStaffId')

          if (!userId)
            return failure(
              reply,
              403,
              'UNAUTHORIZED',
              'Please login to save a draft',
            )

          const res = await service.saveTestimonialDraft(
            request.body,
            request.params.testimonialId,
            userId,
          )

          if (res === 'conflict')
            return failure(
              reply,
              409,
              'CONFLICT',
              'Testimonial draft has been modified by another user',
            )

          if (!res)
            return failure(
              reply,
              404,
              'NOT_FOUND',
              'Testimonial draft not found',
            )

          return reply.code(200).send(res)
        },
      )

      staff.post<{
        Params: { testimonialId: string }
        Body: { expectedRevision: number }
      }>(
        '/testimonials/:testimonialId/publish',
        {
          schema: {
            tags: ['Testimonials'],
            description: 'Publish a testimonial draft to the public endpoint',
            response: testimonialResponses.publish,
            security: [{ staffSession: [] }],
            params: {
              type: 'object',
              required: ['testimonialId'],
              additionalProperties: false,
              properties: {
                testimonialId: { type: 'string', format: 'uuid' },
              },
            },
            body: {
              type: 'object',
              additionalProperties: false,
              required: ['expectedRevision'],
              properties: {
                expectedRevision: { type: 'number' },
              },
            },
          },
        },
        async (request, reply) => {
          const userId = request.getDecorator<string>('testimonialStaffId')

          const role = request.getDecorator<string>('testimonialStaffRole')

          if (role !== 'admin')
            return failure(
              reply,
              403,
              'FORBIDDEN',
              'Only admins are allowed to publish a testimonial',
            )

          const testimonialId = request.params.testimonialId
          const expectedRevision = request.body.expectedRevision

          const res = await service.publishTestimonialDraft(
            testimonialId,
            expectedRevision,
            userId,
          )

          if (!res)
            return failure(reply, 404, 'NOT_FOUND', 'Testimonial not found')

          if (res === 'conflict')
            return failure(
              reply,
              409,
              'Conflict',
              'Testimonial draft has been modified, please refresh and try again',
            )

          if (!('publishedRevision' in res)) {
            return failure(
              reply,
              422,
              'INVALID_DRAFT',
              'Complete the required fields before publishing.',
              res,
            )
          }

          return reply.code(200).send(res)
        },
      )

      staff.get(
        '/testimonials',
        {
          schema: {
            tags: ['Testimonials'],
            response: testimonialResponses.listDrafts,
            security: [{ staffSession: [] }],
            description: 'List all possible testimonial drafts',
          },
        },
        async (request, reply) => {
          const staffId = request.getDecorator<string>('testimonialStaffId')

          if (!staffId)
            return failure(
              reply,
              401,
              'UNAUTHORIZED',
              'Login to see testimonial drafts',
            )
          const drafts = await service.getTestimonialDrafts()

          reply.code(200).send({ items: drafts })
        },
      )

      staff.delete<{ Params: { testimonialId: string } }>(
        '/testimonials/:testimonialId/publication',
        {
          schema: {
            tags: ['Testimonials'],
            description: 'Delete a publicly listed testimonial',
            response: testimonialResponses.delete,
            security: [{ staffSession: [] }],
            params: {
              type: 'object',
              required: ['testimonialId'],
              additionalProperties: false,
              properties: {
                testimonialId: { type: 'string', format: 'uuid' },
              },
            },
          },
        },
        async (request, reply) => {
          const testimonialId = request.params.testimonialId
          const role = request.getDecorator<string>('testimonialStaffRole')

          if (role !== 'admin')
            return failure(
              reply,
              403,
              'FORBIDDEN',
              'Only admins can delete a testimonial',
            )

          await service.deleteTestimonialDraft(testimonialId)
          return reply.code(204).send()
        },
      )
      staff.put<{ Body: { ids: string[] } }>(
        '/testimonials/order',
        {
          schema: {
            tags: ['Testimonials'],
            security: [{ staffSession: [] }],
            body: orderBody,
            response: { 204: { type: 'null' } },
          },
        },
        async (request, reply) => {
          if (request.getDecorator('testimonialStaffRole') !== 'admin')
            return failure(reply, 403, 'FORBIDDEN', 'Admin access required')
          await service.reorderTestimonials(request.body.ids)
          return reply.code(204).send()
        },
      )
    },
    { prefix: '/staff' },
  )
}
