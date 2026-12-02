# ADR 0002 — Use a modular control-plane monolith

Status: proposed.

Keep identity, tenancy, billing, branding, relay policy and auditing in a Fastify application with domain boundaries and a shared PostgreSQL database. Use a worker process for asynchronous reconciliation and domain verification. Retain Clerk and Razorpay provider interfaces at the integration boundaries.

Membership, role enforcement and state changes can share database transactions. Separate API and worker startup and deployment lifecycles where their workloads differ.
