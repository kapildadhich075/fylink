import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { expect, it } from 'vitest'
import { clerkVerifier } from '../src/auth.js'

it('accepts signed active sessions and rejects wrong claims and signatures', async () => {
  const keys = await generateKeyPair('RS256')
  const otherKeys = await generateKeyPair('RS256')
  const issuer = 'https://example.clerk.accounts.dev'
  const audience = 'fylink'
  const origin = 'https://app.example.com'
  const verify = clerkVerifier(
    issuer,
    audience,
    [origin],
    createLocalJWKSet({
      keys: [await exportJWK(keys.publicKey)]
    })
  )

  const base = {
    v: 2,
    sid: 'sess_alice',
    sub: 'user_alice',
    iss: issuer,
    aud: audience,
    azp: origin,
    iat: Math.floor(Date.now() / 1000),
    nbf: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60
  }
  const sign = (claims = {}, key = keys.privateKey) =>
    new SignJWT({ ...base, ...claims }).setProtectedHeader({ alg: 'RS256' }).sign(key)

  expect(await verify(await sign())).toEqual({ issuer, subject: 'user_alice' })
  for (const claims of [
    { sts: 'pending' },
    { aud: 'elsewhere' },
    { iss: 'https://other.example' },
    { azp: 'https://other.example' },
    { exp: 1 },
    { sid: undefined }
  ]) {
    expect(await verify(await sign(claims))).toBeNull()
  }
  expect(await verify(await sign({}, otherKeys.privateKey))).toBeNull()
})
