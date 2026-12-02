# Fylink control plane

The first slice exposes health, organization creation and membership-scoped organization reads. Desktop, mobile and web transfers use their existing entry points.

## Run locally

1. Create a PostgreSQL database and a migration-owner login. Apply the migration with the owner URL using `DATABASE_URL=… npm run db:migrate -w apps/api` from the repository root.
2. As the database owner, create a separate login for the API with a securely provisioned password. Grant only the privileges below. The runtime login needs no bypass-RLS privileges or role memberships.
3. Configure a Clerk session token v2 with a custom `aud` claim matching `CLERK_AUDIENCE`. Use the Clerk frontend API origin as `CLERK_ISSUER` and set `CLERK_AUTHORIZED_PARTIES` to the comma-separated frontend origins that may obtain API tokens. The API fetches signing keys from the issuer's JWKS endpoint. See the [Clerk session verification guide](https://clerk.com/docs/guides/sessions/manual-jwt-verification).
4. Export the variables from `.env.example` with values for your deployment. Set `DATABASE_URL` to the restricted runtime login. Run `npm run db:generate -w apps/api` and `npm start -w apps/api`.

```sql
CREATE ROLE fylink_runtime LOGIN NOSUPERUSER NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO fylink_runtime;
GRANT SELECT, INSERT ON "User", "ExternalIdentity", "Organization", "Membership" TO fylink_runtime;
```

## API

| Method | Path                        | Result                                                                                             |
| ------ | --------------------------- | -------------------------------------------------------------------------------------------------- |
| GET    | `/health`                   | Process liveness                                                                                   |
| POST   | `/api/v1/organizations`     | Creates an organization and its initial OWNER membership. The body is `{"name":"Team name"}`.      |
| GET    | `/api/v1/organizations/:id` | Returns organization ID, name and the caller's role. Returns 404 for an inaccessible organization. |

Organization routes require a Clerk bearer token. The first successful organization creation maps the Clerk issuer and subject to an internal UUID. The API applies a per-process rate limit.

## Verification

Run `npm run db:generate -w apps/api`, then `npm run typecheck -w apps/api` and `npm test -w apps/api`. Integration tests run the migration and Fastify/Prisma requests using embedded PostgreSQL and a restricted role. Token tests use generated signing keys.
