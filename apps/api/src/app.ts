import Fastify, { type FastifyError } from 'fastify'
import rateLimit from '@fastify/rate-limit'
import { z } from 'zod'
import type { VerifySession } from './auth.js'
import type { Tenancy } from './tenancy.js'

const createOrganization = z.strictObject({ name: z.string().trim().min(1).max(100) })
const organizationParams = z.object({ id: z.uuid() })

export function buildApp({
  verify,
  tenancy,
  logger = false
}: {
  verify: VerifySession
  tenancy: Tenancy
  logger?: boolean
}) {
  const app = Fastify({
    bodyLimit: 16_384,
    logger: logger && { redact: ['req.headers.authorization'] }
  })

  app.register(rateLimit, { max: 120, timeWindow: '1 minute' })
  app.setErrorHandler<FastifyError>((error, request, reply) => {
    const status =
      typeof error.statusCode === 'number' && error.statusCode >= 400 && error.statusCode < 500
        ? error.statusCode
        : 500
    if (status === 500) request.log.error({ code: error.code }, 'Request failed')
    return reply.code(status).send({
      error: status === 500 ? 'internal_error' : 'request_rejected',
      requestId: request.id
    })
  })

  app.get('/health', async () => ({ status: 'ok' }))

  app.register(
    async (routes) => {
      routes.decorateRequest('identity', null)
      routes.addHook('onRequest', async (request, reply) => {
        const token = /^Bearer ([^\s]+)$/i.exec(request.headers.authorization ?? '')?.[1]
        request.identity = token ? await verify(token) : null
        if (!request.identity) {
          return reply
            .header('www-authenticate', 'Bearer')
            .code(401)
            .send({ error: 'unauthenticated', requestId: request.id })
        }
      })

      routes.post('/organizations', async (request, reply) => {
        const body = createOrganization.safeParse(request.body)
        if (!body.success)
          return reply.code(400).send({ error: 'invalid_request', requestId: request.id })
        return reply.code(201).send(await tenancy.create(request.identity!, body.data.name))
      })

      routes.get('/organizations/:id', async (request, reply) => {
        const params = organizationParams.safeParse(request.params)
        if (!params.success)
          return reply.code(400).send({ error: 'invalid_request', requestId: request.id })
        const organization = await tenancy.get(request.identity!, params.data.id)
        if (!organization)
          return reply.code(404).send({ error: 'not_found', requestId: request.id })
        return organization
      })
    },
    { prefix: '/api/v1' }
  )

  return app
}

declare module 'fastify' {
  interface FastifyRequest {
    identity: Awaited<ReturnType<VerifySession>>
  }
}
