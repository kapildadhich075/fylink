# Fylink security architecture

Status: proposed controls and acceptance criteria. [Existing security boundaries and gaps](repository-audit.md).

| Surface | Control and acceptance evidence |
| --- | --- |
| Content and join secrets | Keep file bytes and raw join codes off the SaaS API, billing, audit and telemetry paths. Preserve Noise, role-bound topic proofs and chunk integrity. Test compatibility across installed versions and test direct/both-relay paths with logging capture. Keep the browser receive fragment out of analytics and third-party scripts. |
| Device identity | Keep cryptographic device identity local. Account sign-in, switching and logout preserve local keys and remembered peers. Link an account device with proof of possession of its public identity. Test logout, storage recovery, upgrade and unavailable keychain cases on supported targets. |
| SaaS identity | Verify provider signature, issuer, audience, validity and authentication state. Resolve internal user IDs by provider and subject. Use a separate platform-admin authorization path with audited privileged access. |
| Tenant isolation | Resolve active membership on the server for every tenant operation. Enforce tenant predicates and constraints and scope PostgreSQL RLS context to the transaction. Test cross-tenant reads/writes, concurrent membership changes and connection reuse. Use separate runtime and migration database roles. |
| Billing | Verify webhook signature before parsing untrusted event data for business use. Persist idempotency keys and reconcile stale provider events. Test duplicates, reordered events, provider outages and retries after partial work. |
| Relay grants | Bind grants to an issuer, audience, scope, expiry and applicable session or relay context. Cover rotation, expired/incompatible grants and policy changes. Distinguish dashboard permissions from the relay token contract. |
| Custom domains | Verify ownership and reconcile TLS and DNS. Match the canonical hostname against an active record and trust forwarded host headers only from configured ingress. Isolate tenant caches. |
| Audit and observability | Log request ID, operation, outcome and approved actor/tenant identifiers. Redact bearer tokens, join codes, file names and private keys. Collect operational metrics with bounded retention and approved access. |

## Initial permissions

| Action | OWNER | ADMIN | MEMBER | BILLING_ADMIN |
| --- | --- | --- | --- | --- |
| Read basic organization information and use granted transfer features | Yes | Yes | Yes | Yes |
| Manage member invitations and ordinary members | Yes | Yes | No | No |
| Change ownership or grant privileged roles | Yes | No | No | No |
| Manage organization settings, brand and domains | Yes | Yes | No | No |
| Manage subscriptions and payment configuration | Yes | No | No | Yes |

Role transitions require a transactional last-owner invariant. Operations involving sensitive audit data need explicit permissions. Account deletion must resolve ownership and documented retention obligations before revoking identities and access.
