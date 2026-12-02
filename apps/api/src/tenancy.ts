import { Prisma, type PrismaClient, type Role } from '@prisma/client'
import type { Identity } from './auth.js'

type Organization = { id: string; name: string; role: Role }

export interface Tenancy {
  create(identity: Identity, name: string): Promise<Organization>
  get(identity: Identity, id: string): Promise<Organization | null>
}

async function setUser(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT set_config('fylink.user_id', ${userId}, true)`
}

export function prismaTenancy(db: PrismaClient): Tenancy {
  return {
    async create(identity, name) {
      // Retry only if another request registered this external identity first.
      for (let attempt = 0; ; attempt++) {
        try {
          return await db.$transaction(async (tx) => {
            const external =
              (await tx.externalIdentity.findUnique({
                where: { issuer_subject: identity },
                select: { userId: true }
              })) ??
              (await tx.externalIdentity.create({
                data: { ...identity, user: { create: {} } },
                select: { userId: true }
              }))
            await setUser(tx, external.userId)
            const id = crypto.randomUUID()
            await tx.$queryRaw`SELECT set_config('fylink.new_organization_id', ${id}, true)`
            await tx.organization.createMany({ data: { id, name } })
            const { role } = await tx.membership.create({
              data: { organizationId: id, userId: external.userId, role: 'OWNER' },
              select: { role: true }
            })
            return { id, name, role }
          })
        } catch (error) {
          if (
            attempt > 0 ||
            !(error instanceof Prisma.PrismaClientKnownRequestError) ||
            error.code !== 'P2002' ||
            String(error.meta?.target) !== 'issuer,subject'
          )
            throw error
        }
      }
    },
    get(identity, id) {
      return db.$transaction(async (tx) => {
        const external = await tx.externalIdentity.findUnique({
          where: { issuer_subject: identity },
          select: { userId: true }
        })
        if (!external) return null
        await setUser(tx, external.userId)
        const membership = await tx.membership.findUnique({
          where: { organizationId_userId: { organizationId: id, userId: external.userId } },
          select: { role: true, organization: { select: { id: true, name: true } } }
        })
        return membership && { ...membership.organization, role: membership.role }
      })
    }
  }
}
