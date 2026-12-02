# Altersend repository audit

Baseline: [Altersend 2.1.0, commit 8ce6743a609c3230df577c8a004e830a2634313e](https://github.com/denislupookov/altersend/tree/8ce6743a609c3230df577c8a004e830a2634313e). The checkout has 1,121 tracked files. The source locations below are relative to that commit. The supplied product brief ends at `branding.mobile` in section 12.

## Workspace inventory

| Path | Role |
| --- | --- |
| `package.json`, `package-lock.json`, `tsconfig.json` | npm workspaces under `packages/*` and `apps/*`, lockfile, shared TypeScript settings |
| `apps/desktop` | Electron main process, preload bridge, renderer, Pear Runtime worklet launcher, Forge and platform packaging |
| `apps/mobile` | Expo / React Native, Metro and Expo configuration, iOS and Android transfer modules, platform-specific Bare bundles |
| `apps/web` | React / Vite receive-only client, browser relay transport, service worker, OPFS and streaming download adapters |
| `packages/core` | Bare entry point, typed RPC, Hyperswarm orchestration, peer authentication, relay setup, pairing and device identity |
| `packages/drive` | Transport-independent Protomux-compatible chunk protocol, disk adapters, restart and resume |
| `packages/domain` | Zustand and transfer reducers, join links, account client and purchase flow, UI relay allowance state |
| `packages/components`, `packages/locales` | React Strict DOM / Tailwind, Storybook, i18next and 13 locale catalogs |
| `.github/workflows`, `packaging/aur`, `flatpak`, `scripts` | Checks, CodeQL, desktop and Android releases, web deploy, AUR updates, Linux packaging and maintenance scripts |
| `docs`, `assets`, `LICENSE`, `NOTICE`, `SECURITY.md` | Architecture, localization, bundled assets, Apache-2.0 and upstream notices, private vulnerability reporting |

Desktop and web extend the root TypeScript config. Desktop main adds `apps/desktop/src/tsconfig.electron.json`. Mobile extends `expo/tsconfig.base`. All five packages extend the root config; components adds a build config. Root scripts build shared libraries before desktop. Mobile uses `bare-pack` and `react-native-bare-kit` with distinct Android/iOS bundles. Desktop uses main/preload for typed IPC between renderer and the isolated Bare worklet. CI runs npm ci, lint, format, token checks, Knip, package and desktop build, per-workspace type checks, and tests. Existing tests cover drive loopback and restart, topic proof, control validation, resume, pairing, relay discovery/configuration, domain state and purchases, localization, and the browser streaming sink.

## Source findings

| Discovery question | Finding |
| --- | --- |
| Transfer topic generation | `packages/core/src/worklet/transfer/swarm.ts` generates 32 random bytes in `TransferSwarm.generateKey()` for the sender, derives `crypto.discoveryKey(topic)`, and joins that discovery topic. Receiver and browser derive the same key from the shared code. |
| Join-code validation | `packages/domain/src/receive/joinCode.ts` checks the 64-hex format and accepts pasted links. The native worklet also validates its inputs. Browser receive logic lives under `apps/web/src/transfer`. |
| Noise authentication | Hyperswarm/HyperDHT opens encrypted native peer sockets. The browser opens a non-custodial relayed DHT connection. `packages/core/src/worklet/transfer/topic-auth.ts` and `orchestrator.ts` bind app-level code possession to the Noise handshake hash, role and nonce. `apps/web/src/transfer/peerProtocol.ts` handles browser peer protocol. The sender maintains a legacy proof branch for older receivers. |
| Device key storage | `packages/core/src/worklet/identity/device-identity-store.ts` owns the worklet-side device key lifecycle. Packaged desktop uses Electron `safeStorage` and `device.key` when available, with a legacy mode that can persist the secret in the worklet identity file otherwise (`apps/desktop/src/electron/runtime.ts`). Mobile uses Expo SecureStore (`apps/mobile/src/api/mobileApi.ts`). Pairing, recognition and remembered-device discovery live under `packages/core/src/worklet/peers` and are independent of subscription identity. |
| Relay discovery | Native `relay/dht.ts` constructs a shared HyperDHT with dependency defaults. `relay/conf.ts` reads a signed mutable record using the configured public key. `relay/config.ts` supplies path candidates to HyperDHT, which can upgrade a relayed path to direct. No bootstrap or native relay deployment source was found in this checkout. |
| Relay authorization | The upstream account client calls `/api/pro/token`. `tokenSync.ts` caches and refreshes tokens and reads cached expiry for UI state. Native `relay/announce.ts` forwards tokens over the `altersend-pro` Protomux channel. `relay/upgradeWebRelay.ts` handles the native sender's browser-relay upgrade path. Upstream architecture describes relay-side signature enforcement. Issuer and verifier implementations are external to this checkout and were not directly verified. |
| Browser receiver | The complete receiver workspace exists at `apps/web` and has a dedicated deployment workflow. Reuse its existing entry point. |
| Browser networking | `apps/web/src/transfer/relay.ts` uses `@hyperswarm/dht-relay` with `custodial: false`. It races Frankfurt and Singapore WebSocket gateways, looks up discovery keys, and reads advertised limits from `/limits.json`. Browser download code supports streaming and OPFS depending on capability. Gateway endpoints and service APIs are external dependencies. |
| Entitlement reuse | Reuse the token refresh/cache, client transport and relay announcement as compatibility seams. The local expiry decoder and UI state provide no authority for SaaS permissions. Tenant entitlements require their own server-side policy and audience-scoped grants. |
| Readiness | Native transfer and resume, pairing, browser receive, localization, packaging and client CI already have implemented paths and test coverage. Their operational availability and production security still require runtime verification. The PostgreSQL/Fastify control plane, tenant authorization, billing adapter, domain verification, managed relay registration and self-hosted deployment are absent from this checkout. |

## Transfer lifecycle

The sender selects files and opens a session through typed worklet RPC. Both peers rendezvous on the derived discovery key. The encrypted connection precedes mutual topic proof. The sender releases metadata to an authenticated receiver, and the receiver opens one drive channel per requested file. The drive transfers fixed-size hashed chunks using random-access writes and resumes from a chunk bitmap. Progress and cancellation travel over the control channel. Remembered devices can negotiate a fresh transfer over their paired-device discovery path. Browser receivers perform their own network and storage adaptation while sharing the drive engine.

## Dependencies and distribution

Native networking uses Hyperswarm, HyperDHT, hypercore-crypto, Bare and Protomux. The UI and host stack uses Electron, Expo, React Native, React, Vite, Zustand, i18next, React Strict DOM and Tailwind. The browser's relay and sodium dependencies are separate from the native runtime. The root lockfile has 2,170 package records including root/workspace links and optional platform variants. 126 records lack a license field. The declared-license inventory includes 1,555 MIT, 175 Apache-2.0, 158 ISC, 25 MPL-2.0 and four FSL-1.1-MIT records, including Sentry CLI copies/platform packages. It also contains attribution-bearing and alternative-license expressions. Inventory the files actually redistributed per target and review their license and NOTICE files and assets. Lockfile metadata alone cannot establish redistribution obligations. Preserve the upstream Apache-2.0 LICENSE and NOTICE, applicable attribution and modification notices.

## Risks and implementation order

1. **Baseline and compatibility.** Establish desktop, mobile and browser smoke tests, with direct, native-relayed, browser-relayed and resumed transfers. Capture version compatibility and verify build provenance. Confirm Linux key storage behavior and record the rollout criteria for retiring legacy topic proof.
2. **Identity and tenancy.** Add an independent Fastify workspace and PostgreSQL schema, internal identity mapping, Clerk verification, membership-derived permissions and migration tests. Cross-tenant constraints, role changes and pooled-connection RLS deserve integration coverage before tenant data ships.
3. **Paid control plane.** Add Razorpay event ingestion and reconciliation, plan entitlements and dashboard administration. Recover from duplicate and out-of-order events and verify the external relay issuer/verifier contract before switching token issuers.
4. **Browser branding.** Reuse the Vite receiver. Serve a public configuration projection only on verified hostnames. Test TLS, host canonicalization, cache partitioning and deletion or reassignment.
5. **Hybrid operations.** Choose maintained upstream-compatible relay/bootstrap implementations, pin versions, validate native/browser interoperability, then add managed and customer-operated deployments. Verify quota enforcement, failure modes, and minimized telemetry across each relay type.

Release blockers include unknown external relay service contracts, legacy protocol compatibility, tenant isolation, domain ownership verification, and commercial dependency/license review. This is a source audit. See the companion documents for proposed Fylink architecture and security controls.

## Baseline verification

On macOS with Node 22.23.1 and npm 10.9.8, the locked dependencies installed, `npm run build:libs` succeeded, and `npm test` passed 722 tests across 69 suites. Electron's binary installation used a workspace-local cache because the sandbox denied writes to the system user cache. The checks did not launch packaged apps, run mobile device builds, exercise live cross-network transfers, or verify external services. The upstream tracked files, including the npm lockfile, match the baseline.
