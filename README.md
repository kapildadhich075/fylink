# Fylink

<img src="assets/fylink.png" alt="Fylink logo" width="96" height="96" />

Fylink sends files directly between devices, with end-to-end encryption and no cloud file storage. Send from the desktop or mobile app and receive on another device or in a browser. Basic transfers work without an account.

## What works today

- **Desktop and mobile.** Send files, folders, or text using a code, QR code, or paired device. A native receiver can resume an interrupted file transfer.
- **Browser receiver.** Open a share link or paste a code to download. Keep the sender online until the transfer finishes.
- **Optional organization API.** Fylink can verify Clerk sessions, create organizations, and return organization information to members. The API stores account and organization metadata in PostgreSQL. Relay billing, tenant branding, and team administration are future work.

Native clients discover peers using Hyperswarm and try a direct connection. A blind relay can forward encrypted traffic when needed. The browser uses a non-custodial DHT gateway. Relay limits and browser capabilities can affect downloads.

## Run locally

Use Node.js 22 LTS and npm 10 or later. Install the locked workspace dependencies from the repository root.

```sh
npm ci
npm run build:libs
```

| Target           | Command                   | Notes                                                                                          |
| ---------------- | ------------------------- | ---------------------------------------------------------------------------------------------- |
| Desktop          | `npm run desktop:dev`     | Electron on macOS, Windows, and Linux                                                          |
| Mobile           | `npm run mobile:start`    | Use a native Expo development build. See the [mobile guide](apps/mobile/README.md).            |
| Browser receiver | `npm run dev -w apps/web` | Open the URL printed by Vite. Set `VITE_PRODUCT_NAME` to override the receiver's display name. |
| Organization API | `npm start -w apps/api`   | Configure PostgreSQL and Clerk first. See the [API guide](apps/api/README.md).                 |

Run `npm run db:generate -w apps/api` before running the full test suite with `npm test`.

## Repository

| Path                                                         | Purpose                                                                    |
| ------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `apps/desktop`, `apps/mobile`, `apps/web`                    | Native clients and browser receiver                                        |
| `apps/api`                                                   | Organization control plane                                                 |
| `packages/core`, `packages/drive`                            | Bare worklet, peer discovery, encrypted connections, and chunked transfers |
| `packages/domain`, `packages/components`, `packages/locales` | Shared application state, UI, and translations                             |

The [repository audit](docs/architecture/repository-audit.md) records the upstream baseline. The [data-flow guide](docs/architecture/data-flow.md) describes how file transfers and the account API operate independently.

## License and attribution

Fylink builds on [AlterSend](https://github.com/denislupookov/altersend). The project is distributed under [Apache-2.0](LICENSE). See [NOTICE](NOTICE) for upstream attribution and [SECURITY.md](SECURITY.md) for vulnerability reporting. Existing protocol names, app identifiers, and upstream service endpoints support compatibility with the transfer network.
