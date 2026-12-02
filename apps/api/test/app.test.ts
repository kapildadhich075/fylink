import { describe, expect, it, vi } from 'vitest'
import { buildApp } from '../src/app.js'

describe('organization routes', () => {
  it('authenticates, creates an organization and hides foreign tenants', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'b85d813a-9b4c-43ad-b832-e24435e2d7ea',
      name: 'Team',
      role: 'OWNER'
    })
    const get = vi.fn().mockResolvedValue(null)
    const app = buildApp({
      verify: async (token) => (token === 'valid' ? { issuer: 'test', subject: 'alice' } : null),
      tenancy: { create, get }
    })
    try {
      const url = '/api/v1/organizations'
      const headers = { authorization: 'Bearer valid' }
      expect(
        (await app.inject({ method: 'POST', url, payload: { name: 'Team' } })).statusCode
      ).toBe(401)
      expect(
        (
          await app.inject({
            method: 'POST',
            url,
            headers,
            payload: { name: 'Team', role: 'OWNER' }
          })
        ).statusCode
      ).toBe(400)
      const created = await app.inject({
        method: 'POST',
        url,
        headers,
        payload: { name: ' Team ' }
      })
      expect(created.statusCode).toBe(201)
      expect(create).toHaveBeenCalledExactlyOnceWith({ issuer: 'test', subject: 'alice' }, 'Team')
      expect((await app.inject({ url: `${url}/${created.json().id}`, headers })).statusCode).toBe(
        404
      )
      expect(get).toHaveBeenCalledWith({ issuer: 'test', subject: 'alice' }, created.json().id)
    } finally {
      await app.close()
    }
  })
})
