# Fylink data flows

## Account-free transfer

1. The sender selects local content. The native worklet generates a join code and joins on the derived discovery key.
2. The receiver obtains the code from a QR or link. For web, the fragment remains client-side. The receiver joins via Hyperswarm on native or via the browser DHT gateway.
3. Peers establish an encrypted Noise connection and prove code possession on that connection. Native peers attempt a direct path and can use configured blind relay fallback.
4. Sender and receiver exchange metadata and drive chunks through the peer connection. Native writes occur at file offsets with a resume bitmap. Browser writes use a supported local download sink.
5. Local clients display progress. Account-free transfer initiation and peer authentication have no control-plane dependency.

## Tenant API and paid relay

1. A client authenticates with the identity provider and presents its access token to the API. The API resolves the external subject to an internal user and verifies the user's active membership for the selected organization.
2. A protected operation checks the role and entitlement against server-owned state. For a managed relay grant, the API issues a short-lived capability for the selected relay audience.
3. The client presents the capability over the relay control path. The relay verifies it and keeps full authority over local admission and quotas. The relay forwards encrypted traffic on the data plane.
4. Where usage accounting is enabled, the relay submits authenticated usage deltas or aggregates with replay-safe identifiers. Retain the minimum metering data needed for the product.

## Billing and hostname publishing

The API authenticates provider webhooks against their raw request bytes, durably records the event, and queues idempotent reconciliation. The worker applies canonical provider state before recomputing grants. Hostname setup begins with an authorized tenant action, requires ownership verification and TLS readiness, and publishes a public brand projection only after activation. Cache entries partition by canonical hostname and invalidate on removal or reassignment.
