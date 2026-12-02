import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose'

export type Identity = { issuer: string; subject: string }
export type VerifySession = (token: string) => Promise<Identity | null>

export function clerkVerifier(
  issuer: string,
  audience: string,
  authorizedParties: readonly string[],
  keys: JWTVerifyGetKey = createRemoteJWKSet(new URL('.well-known/jwks.json', issuer + '/'))
): VerifySession {
  return async (token) => {
    try {
      const { payload } = await jwtVerify(token, keys, {
        algorithms: ['RS256'],
        issuer,
        audience,
        requiredClaims: ['exp', 'iat', 'nbf', 'sub', 'sid', 'azp']
      })

      if (
        payload.v !== 2 ||
        payload.sts === 'pending' ||
        (payload.sts !== undefined && payload.sts !== 'active') ||
        typeof payload.sid !== 'string' ||
        !payload.sid.startsWith('sess_') ||
        typeof payload.sub !== 'string' ||
        !payload.sub.startsWith('user_') ||
        typeof payload.azp !== 'string' ||
        !authorizedParties.includes(payload.azp)
      )
        return null

      return { issuer, subject: payload.sub }
    } catch (error) {
      if (error instanceof errors.JWKSTimeout || !(error instanceof errors.JOSEError)) throw error
      return null
    }
  }
}
