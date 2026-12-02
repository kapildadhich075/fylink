import { readFile } from 'node:fs/promises'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { PrismaClient } from '@prisma/client'
import { buildApp } from '../src/app.js'
import { prismaTenancy } from '../src/tenancy.js'
import { PGlite } from '@electric-sql/pglite'
import { expect, it } from 'vitest'

it('applies the migration and limits tenant reads and writes to the request context', async () => {
  const db = new PGlite()
  const owner = 'a10d813a-9b4c-43ad-b832-e24435e2d7ea'
  const outsider = 'b20d813a-9b4c-43ad-b832-e24435e2d7ea'
  const organization = 'c30d813a-9b4c-43ad-b832-e24435e2d7ea'
  try {
    const migration = await readFile(
      new URL(
        '../prisma/migrations/20261201000000_identity_tenancy/migration.sql',
        import.meta.url
      ),
      'utf8'
    )
    await db.exec(migration)
    await db.exec(`
      CREATE ROLE fylink_runtime;
      GRANT SELECT, INSERT ON "User", "ExternalIdentity", "Organization", "Membership" TO fylink_runtime;
      INSERT INTO "User" ("id") VALUES ('${owner}'), ('${outsider}');
      SET ROLE fylink_runtime;
    `)

    await db.transaction(async (tx) => {
      await tx.query(
        "SELECT set_config('fylink.user_id', $1, true), set_config('fylink.new_organization_id', $2, true)",
        [owner, organization]
      )
      await tx.query('INSERT INTO "Organization" VALUES ($1, $2)', [organization, 'Team'])
      await tx.query('INSERT INTO "Membership" VALUES ($1, $2, $3) RETURNING "role"', [
        organization,
        owner,
        'OWNER'
      ])
      expect((await tx.query('SELECT "id" FROM "Organization"')).rows).toEqual([
        { id: organization }
      ])
    })

    expect((await db.query('SELECT "id" FROM "Organization"')).rows).toEqual([])
    await db.transaction(async (tx) => {
      await tx.query("SELECT set_config('fylink.user_id', $1, true)", [outsider])
      expect(
        (await tx.query('SELECT "id" FROM "Organization" WHERE "id" = $1', [organization])).rows
      ).toEqual([])
      expect((await tx.query('SELECT * FROM "Membership"')).rows).toEqual([])
    })

    await expect(
      db.query('INSERT INTO "Membership" VALUES ($1, $2, $3)', [organization, outsider, 'OWNER'])
    ).rejects.toMatchObject({ code: '42501' })

    const server = new PGLiteSocketServer({ db, port: 0, host: '127.0.0.1' })
    await server.start()
    const prisma = new PrismaClient({
      datasourceUrl: `postgresql://fylink_runtime:unused@${server.getServerConn()}/postgres?connection_limit=1`
    })
    const app = buildApp({
      verify: async (token) =>
        ['alice', 'bob'].includes(token) ? { issuer: 'test', subject: token } : null,
      tenancy: prismaTenancy(prisma)
    })
    try {
      expect(await prisma.$queryRaw`SELECT current_user`).toEqual([
        { current_user: 'fylink_runtime' }
      ])
      const url = '/api/v1/organizations'
      const alice = { authorization: 'Bearer alice' }
      const bob = { authorization: 'Bearer bob' }
      const first = await app.inject({
        method: 'POST',
        url,
        headers: alice,
        payload: { name: 'Alice' }
      })
      const second = await app.inject({
        method: 'POST',
        url,
        headers: bob,
        payload: { name: 'Bob' }
      })
      expect(first.statusCode).toBe(201)
      expect(second.statusCode).toBe(201)
      const target = `${url}/${first.json().id}`
      expect((await app.inject({ url: target, headers: alice })).json()).toEqual(first.json())
      expect((await app.inject({ url: target, headers: bob })).statusCode).toBe(404)
      expect(await prisma.organization.findMany()).toEqual([])
    } finally {
      await app.close()
      await prisma.$disconnect()
      await server.stop()
    }
  } finally {
    await db.close()
  }
}, 20_000)
