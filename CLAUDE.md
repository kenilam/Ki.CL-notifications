# CLAUDE.md

Ki.CL-notifications owns the site's notifications: a GraphQL subgraph behind [Ki.CL-api](https://github.com/kenilam/Ki.CL-api)'s gateway, and the `notification` remote, the bell any page places with `import { Notification } from 'notification'`. The rules in `Ki.CL/CLAUDE.md` apply here too. The design is under "Notifications" in `federation-plan.md` at the root of the workspace.

## Commands

```bash
make start            # first run: copies .env.template, installs, runs the standalone page
make run              # the standalone page on PORT (3400), the bell with previews and a live demo
make run.server       # the service on NOTIFICATIONS_SERVER_PORT (3401)
make registry.local   # this service's record in the local registry, ~/.kicl/registry, for a local gateway
make words            # this repo's English to the local Ki.CL-i18n at I18N_URL; words.prune a release later
make typecheck        # both workspaces
make lint
```

## Server

- `Server/schema.graphql`: `notifications`, `notificationsDismiss`, `notificationsDemo` and `notificationsUpdated`. Every root field starts with `notifications`, and `Server/scripts/registry.ts check` fails one that doesn't. The gateway checks the session, so the service reads the visitor from the access token cookie without verifying it (`Server/visitor.ts`). It must stay private behind Cloud Run's invoker check, and `cloudbuild.yaml` stops a deploy that grants `allUsers`.
- Records (`Server/model.ts`) are one visitor's row for one source. The same rows are the list of who is waiting on a source.
- Other services publish notices to the `notifications` Pub/Sub topic (`notifications-dev` for dev), which pushes each one to `POST /internal/notices` (`Server/notices.ts`). A notice with an `owner` is that visitor's row; one without goes to everyone watching its `source`. Each carries `at`, the time of its step, and a notice older than the stored row is ignored. A notice that can't be read, or that a unique index other than the one row per visitor and source refuses, is acknowledged and logged, so Pub/Sub doesn't retry it forever. Any other error fails the delivery, so Pub/Sub retries it.
- When an account is deleted, Ki.CL-identity publishes `{ userGUID, email, at }` with the attribute `event: account-deleted` to the `accounts` topic (`accounts-dev` for dev), which pushes it to `POST /internal/accounts/deleted` (`Server/accounts.ts`). Every row that account owns is deleted, so a repeated event changes nothing. Locally, identity posts the same JSON there without the Pub/Sub envelope. An event that can't be read is acknowledged and logged, like a notice.
- The service runs one instance, so `notificationsUpdated` publishes in-process, and the demo's allowance is kept in memory.
- `notificationsDemo` runs a short pretend job for the caller, sent through the same topic, and holds its request open until the job ends, because Cloud Run only runs code while a request is in flight.

## Client

- `Client/src/notification`: the bell. It runs its documents through the consumer's Apollo client (Apollo finds the host's provider through the shared React), reads the list again on navigation and on focus, subscribes only while something is running, and translates each notification with `useTranslation(namespace)` in its own `Suspense`. Each level maps to one icon; a running one shows a spinner.
- `Client/src/standalone`: the page this repo serves on its own, at `/client/`, with its own session gate and Apollo client, the bell, a preview of each level, and a button that starts the demo job. It sets up i18next itself with [Ki.CL-i18n](https://github.com/kenilam/Ki.CL-i18n)'s `backend`, keeping the bundled English as the fallback, and places that remote's `LanguageSelect` in its header. Inside Ki.CL the host does both. The service answers at its own root (`/api`, `/client`, `/internal/notices`, `/internal/accounts/deleted`), and Ki.CL strips its own prefix before forwarding.
- Words: `Client/src/locales/en-US/notification.json` holds this repo's own, the standalone page's and the demo's. The words of a notification belong to its sender. The build sends this file to Ki.CL-i18n before deploying (the `Words` step in `cloudbuild.yaml`), and `make words` sends it to the local service.
