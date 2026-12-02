# Identity and tenancy implementation plan

**Goal** Let verified users create and read organizations through the control plane.

**Architecture** Fastify routes delegate policy and persistence to a Prisma service. Clerk v2 session tokens map by issuer and subject. PostgreSQL policies scope membership to the current user and scope organization reads to that membership.

- Add signed-token and PostgreSQL integration tests, including pooled transaction isolation.
- Add Prisma models and a migration with row policies.
- Add the Fastify routes, verifier and transactional tenancy service.
- Run the migrations twice, test using a non-owner role, and rerun the upstream suite.

See [security architecture](../../architecture/security-architecture.md).
