import { projectRoutes } from './routes/project.routes'
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import { auth } from './lib/auth'
import { fromNodeHeaders } from 'better-auth/node'

import { db } from './lib/db'
import { InquiryRepository } from './repositories/inquiry.repository'
import { InquiryService } from './services/inquiry.service'
import { inquiryRoutes } from './routes/inquiry.routes'
import { testimonialRoutes } from './routes/testimonial.route'
import { TestimonialService } from './services/testimonial.service'
import { TestimonialRepository } from './repositories/testimonial.repository'

export const app = Fastify({
  logger: true,
})

app.setErrorHandler((error, request, reply) => {
  const err = error as Error & {
    statusCode?: number
    fields?: Record<string, string>
    cause?: { code?: string }
  }
  const status = err.statusCode ?? (err.cause?.code === '23503' ? 400 : 500)
  if (status >= 500) request.log.error({ err }, 'Request failed')
  const codes: Record<number, string> = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    413: 'TOO_LARGE',
    415: 'UNSUPPORTED_MEDIA',
    422: 'INVALID_DRAFT',
  }
  return reply.code(status).send({
    error: {
      code: codes[status] ?? 'INTERNAL_ERROR',
      message: status >= 500 ? 'Request failed' : err.message,
      fields: err.fields,
    },
  })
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
await app.register(swaggerUi, {
  routePrefix: '/docs',
  // Let Swagger UI load each API's native OpenAPI document.
  uiConfig: {
    urls: [
      { name: 'Kreosphere API', url: '/docs/json' },
      { name: 'Better Auth', url: '/api/auth/open-api/generate-schema' },
    ],
  },
})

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
      response.headers.forEach((value, key) => {
        if (key !== 'set-cookie') reply.header(key, value)
      })
      const cookies = response.headers.getSetCookie()
      if (cookies.length) reply.header('set-cookie', cookies)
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
app.register(testimonialRoutes, {
  prefix: '/api/v1',
  service: new TestimonialService(new TestimonialRepository(db)),
})

app.register(projectRoutes, { prefix: '/api/v1' })

if (import.meta.main)
  await app.listen({
    port: Number(process.env.PORT || 5050),
    host: process.env.HOST || '127.0.0.1',
  })
