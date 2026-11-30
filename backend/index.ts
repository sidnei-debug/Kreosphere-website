import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import { auth } from './lib/auth'
import { fromNodeHeaders } from 'better-auth/node'

import { db } from './lib/db'
import { InquiryRepository } from './repositories/inquiry.repository'
import { InquiryService } from './services/inquiry.service'
import { inquiryRoutes } from './routes/inquiry.routes'

export const app = Fastify({
  logger: true,
})

await app.register(swagger, {
  openapi: {
    openapi: '3.0.3',
    info: { title: 'Kreosphere API', version: '1.0.0' },
    components: {
      securitySchemes: {
        staffSession: {
          type: 'apiKey',
          in: 'cookie',
          name: (await auth.$context).authCookies.sessionToken.name,
          description:
            'Sign in as an admin on this origin before trying protected requests.',
        },
      },
    },
  },
})
await app.register(swaggerUi, { routePrefix: '/docs' })

app.get(
  '/health',
  {
    schema: {
      tags: ['Health'],
      summary: 'Check API health',
      response: {
        200: {
          type: 'object',
          required: ['timestamp', 'status', 'message'],
          properties: {
            timestamp: { type: 'string', format: 'date' },
            status: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
    },
  },
  (req: FastifyRequest, res: FastifyReply) => {
    const timestamp = new Date().toISOString().split('T')[0]
    res.send({
      timestamp,
      status: 'ok',
      message: 'API up and running',
    })
  },
)

app.route({
  method: ['GET', 'POST'],
  url: '/api/auth/*',
  schema: { hide: true },
  async handler(request, reply) {
    try {
      // Construct request URL
      const url = new URL(request.url, `http://${request.headers.host}`)

      // Convert Fastify headers to standard Headers object
      const headers = fromNodeHeaders(request.headers)
      // Create Fetch API-compatible request
      const req = new Request(url.toString(), {
        method: request.method,
        headers,
        ...(request.body ? { body: JSON.stringify(request.body) } : {}),
      })
      // Process authentication request
      const response = await auth.handler(req)
      // Forward response to client
      reply.status(response.status)
      response.headers.forEach((value, key) => reply.header(key, value))
      return reply.send(response.body ? await response.text() : null)
    } catch (error) {
      request.log.error({ err: error }, 'Authentication request failed')
      return reply.status(500).send({
        error: 'Internal authentication error',
        code: 'AUTH_FAILURE',
      })
    }
  },
})

app.register(inquiryRoutes, {
  prefix: '/api/v1',
  service: new InquiryService(
    new InquiryRepository(db),
    process.env.INQUIRY_NOTIFICATION_EMAIL,
  ),
})

if (import.meta.main) await app.listen({ port: 8000 })
