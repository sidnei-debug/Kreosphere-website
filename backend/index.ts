import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify'
import { auth } from './lib/auth'
import { fromNodeHeaders } from 'better-auth/node'

const app = Fastify({
  logger: true,
})

app.get('/health', (req: FastifyRequest, res: FastifyReply) => {
  const timestamp = new Date().toISOString().split('T')[0]
  res.send({
    timestamp,
    status: 'ok',
    message: 'API up and running',
  })
})

app.route({
  method: ['GET', 'POST'],
  url: '/api/auth/*',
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

app.listen({ port: 8000 }, () => {
  console.log('app is running on port 8000')
})
