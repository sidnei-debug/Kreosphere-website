import type { FastifyPluginAsync } from 'fastify'
import { fromNodeHeaders } from 'better-auth/node'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { problem, reorder, unpublish } from '../repositories/publication'
import * as projects from '../repositories/project.repository'
import * as schema from './content-schemas'
import { uploadImage, serveImage } from '../services/media'
import multipart from '@fastify/multipart'
import type {
  CreateProjectRequest,
  SaveProjectDraftRequest,
  PublishRequest,
  ReorderContentRequest,
} from '../dto/content-requests'

type Id = { id: string }
export const projectRoutes: FastifyPluginAsync = async (app) => {
  const docs = { tags: ['Projects'] }
  app.get(
    '/projects',
    { schema: { ...docs, response: { 200: schema.cards } } },
    projects.projectCards,
  )
  app.get<{ Params: { slug: string } }>(
    '/projects/:slug',
    {
      schema: {
        ...docs,
        params: schema.object({ slug: schema.string }),
        response: { 200: schema.publicStudy },
      },
    },
    (req) => projects.publicCaseStudy(req.params.slug),
  )
  app.get<{ Params: Id }>(
    '/media/:id',
    { schema: { tags: ['Media'], params: schema.idParams } },
    (req, reply) => serveImage(req.params.id, false, reply),
  )
  await app.register(
    async (staff) => {
      await staff.register(multipart, {
        limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 0, parts: 2 },
      })
      staff.decorateRequest('contentUser', '')
      staff.decorateRequest('contentRole', '')
      staff.addHook('onRequest', async (req) => {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(req.headers),
        })
        if (!session) throw problem(401, 'Staff sign-in required')
        const role = session.user.role
        if (role !== 'admin' && role !== 'editor')
          throw problem(403, 'Staff access required')
        req.setDecorator('contentUser', session.user.id)
        req.setDecorator('contentRole', role)
      })
      const secured = { ...docs, security: [{ staffSession: [] }] }
      staff.post(
        '/media',
        {
          schema: {
            ...secured,
            tags: ['Media'],
            consumes: ['multipart/form-data'],
            response: {
              201: schema.object({
                id: schema.uuid,
                mimeType: schema.string,
                sizeBytes: { type: 'integer' },
              }),
            },
          },
        },
        async (req, reply) => reply.code(201).send(await uploadImage(req)),
      )
      staff.get<{ Params: Id }>(
        '/media/:id',
        { schema: { ...secured, tags: ['Media'], params: schema.idParams } },
        (req, reply) => serveImage(req.params.id, true, reply),
      )
      staff.get(
        '/projects',
        { schema: { ...secured, response: { 200: schema.summaries } } },
        projects.projectSummaries,
      )
      staff.post<{ Body: CreateProjectRequest }>(
        '/projects',
        {
          schema: {
            ...secured,
            body: schema.object({
              slug: { type: 'string', pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' },
              draft: schema.projectDraft,
            }),
            response: { 201: schema.saved },
          },
        },
        async (req, reply) =>
          reply
            .code(201)
            .send(
              await projects.createProject(
                req.body.slug,
                req.body.draft,
                req.getDecorator('contentUser'),
              ),
            ),
      )
      staff.get<{ Params: Id }>(
        '/projects/:id/draft',
        {
          schema: {
            ...secured,
            params: schema.idParams,
            response: {
              200: schema.object({
                id: schema.uuid,
                revision: schema.revision,
                slug: schema.string,
                draft: schema.projectDraft,
              }),
            },
          },
        },
        (req) => projects.readProjectDraft(req.params.id),
      )
      staff.put<{ Params: Id; Body: SaveProjectDraftRequest }>(
        '/projects/:id/draft',
        {
          schema: {
            ...secured,
            params: schema.idParams,
            body: schema.object({
              expectedRevision: schema.revision,
              draft: schema.projectDraft,
            }),
            response: { 200: schema.saved },
          },
        },
        (req) =>
          projects.saveProject(
            req.params.id,
            req.body.expectedRevision,
            req.body.draft,
            req.getDecorator('contentUser'),
          ),
      )
      await staff.register(async (admin) => {
        admin.addHook('onRequest', async (req) => {
          if (req.getDecorator('contentRole') !== 'admin')
            throw problem(403, 'Admin access required')
        })
        admin.post<{ Params: Id; Body: PublishRequest }>(
          '/projects/:id/publish',
          {
            schema: {
              ...secured,
              params: schema.idParams,
              body: schema.object({ expectedRevision: schema.revision }),
              response: { 200: schema.published },
            },
          },
          (req) =>
            projects.publishProject(
              req.params.id,
              req.body.expectedRevision,
              req.getDecorator('contentUser'),
            ),
        )
        admin.delete<{ Params: Id }>(
          '/projects/:id/publication',
          {
            schema: {
              ...secured,
              params: schema.idParams,
              response: { 204: { type: 'null' } },
            },
          },
          async (req, reply) => {
            await unpublish(db, 'projects', req.params.id)
            return reply.code(204).send()
          },
        )
        admin.put<{ Body: ReorderContentRequest }>(
          '/projects/order',
          {
            schema: {
              ...secured,
              body: schema.orderBody,
              response: { 204: { type: 'null' } },
            },
          },
          async (req, reply) => {
            await reorder(db, 'projects', req.body.ids)
            return reply.code(204).send()
          },
        )
      })
    },
    { prefix: '/staff' },
  )
}
