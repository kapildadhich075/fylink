# Fylink system architecture

Status: proposed. Fylink is a configurable product identity. [Repository baseline](repository-audit.md).

## System boundaries

| Boundary | Implementation direction |
| --- | --- |
| Native clients | Existing Electron desktop and Expo mobile workspaces. Preserve typed RPC and the isolated Bare worklet, local key handling, pairing, discovery and resume. Add SaaS integration to the hosts only where a user opts in. |
| Browser receiver | Existing `apps/web` and `packages/drive`. Add verified-host branding through a public, cacheable configuration projection. Keep browser transport and download adapters. |
| Management UI | Next.js dashboard for accounts, organizations, devices, branding and billing. Use the same versioned API as other control-plane clients. |
| API | Fastify modular monolith under `/api/v1`, using TypeScript, Zod, OpenAPI, structured request IDs and Pino. Organize modules around identity, tenancy, branding/domains, billing/entitlements, relay/usage and operations. Use Redis for distributed rate limits and BullMQ for durable workflows. Keep auth and billing provider seams, starting with Clerk and Razorpay. |
| Data stores | PostgreSQL and Prisma own durable metadata and policy. Redis owns transient limits and queued jobs. Initialize immutable provider event IDs and database-backed retry state before acknowledging billing writes. |
| Network services | Native bootstrap and blind relays and browser WebSocket-to-DHT gateways deploy independently. Customer-managed deployments need their own configured trust, health and credential rotation. |
| Deployment | Keep npm workspaces and its lockfile. Use Docker Compose for local API/database/Redis, managed stores in production, and Terraform for independently deployed services. |

## Data ownership

Use UUID identifiers, explicit FK deletion rules and tenant-leading indexes on scoped data. Identity owns User, ExternalIdentity and Device. Tenancy owns Organization, Membership, Invitation and OrganizationSettings. Branding owns BrandConfig, CustomDomain and DomainVerification. Billing owns Plan, PlanPrice, Subscription, PaymentCustomer, PaymentEvent and Entitlement. Relay and metering own RelayRegion, RelayNode, RelayPool, OrganizationRelayAssignment, TransferSession, TransferParticipant and UsageRecord. Operations own AuditLog, WebhookEvent and IdempotencyRecord.

Treat transfer records as optional metadata for paid/managed features. Scope participant, usage and relay-pool assignments to their owning organization with composite constraints where appropriate. Uniquely constrain provider event IDs, external identity provider/subject pairs and canonical hostnames. Use aggregate usage and short retention where possible.

## Delivery stages

Land the account and tenancy slice and cross-tenant tests first. Follow with billing and controlled managed relay access, then browser branding and custom domains, followed by customer-managed infrastructure. Keep the native and browser compatibility matrix as a release check at each stage.
