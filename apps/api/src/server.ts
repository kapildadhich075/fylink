import { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import { buildApp } from './app.js'
import { clerkVerifier } from './auth.js'
import { prismaTenancy } from './tenancy.js'

const config = z
  .object({
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
    CLERK_ISSUER: z.url({ protocol: /^https$/ }).refine((url) => new URL(url).origin === url),
    CLERK_AUDIENCE: z.string().min(1),
    CLERK_AUTHORIZED_PARTIES: z
      .string()
      .transform((value) => value.split(',').map((part) => part.trim()))
      .pipe(z.array(z.url().refine((url) => new URL(url).origin === url)).min(1)),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    HOST: z.string().default('127.0.0.1')
  })
  .parse(process.env)

const db = new PrismaClient()
const app = buildApp({
  logger: true,
  verify: clerkVerifier(
    config.CLERK_ISSUER,
    config.CLERK_AUDIENCE,
    config.CLERK_AUTHORIZED_PARTIES
  ),
  tenancy: prismaTenancy(db)
})
app.addHook('onClose', () => db.$disconnect())

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    void app.close().catch(() => {
      process.exitCode = 1
    })
  })
}

try {
  await db.$connect()
  await app.listen({ host: config.HOST, port: config.PORT })
} catch (error) {
  app.log.error({ name: error instanceof Error ? error.name : undefined }, 'API startup failed')
  await app.close()
  process.exitCode = 1
}
