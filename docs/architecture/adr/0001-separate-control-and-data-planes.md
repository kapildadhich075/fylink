# ADR 0001 — Separate the control plane from file transfer

Status: proposed.

Keep the SaaS API responsible for account, tenant, policy and relay allocation metadata. Preserve the native Bare transfer path and browser DHT receiver, and deploy network services independently. Putting data transfer on the API would couple basic transfer availability to cloud account infrastructure and break the current privacy boundary.

Basic transfers retain their current entry points. Managed relay operations need independent availability, observability and support for the upstream protocols.
