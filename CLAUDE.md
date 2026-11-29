# CLAUDE.md

Ki.CL-notifications owns the site's notifications: a GraphQL subgraph behind [Ki.CL-api](https://github.com/kenilam/Ki.CL-api), and the `notification` remote, the bell any page places with `import { Notification } from 'notification'`. The service answers at its own root (`/api`, `/client`, `/internal/notices`, `/internal/accounts/deleted`), and Ki.CL strips its own prefix before forwarding. The rules in `Ki.CL/CLAUDE.md` apply here too. The design is under "Notifications" in `federation-plan.md` at the root of the workspace.

## Commands

```bash
make start            # first run: copies .env.template, installs, runs the standalone page
make run              # the standalone page on PORT (3400), with this service (`yarn serve`) and the remote's watch build (`yarn build:watch`)
make run.server       # the service on NOTIFICATIONS_SERVER_PORT (3401)
make registry.local   # this service's record in the local registry, ~/.kicl/registry, for a local api
make words            # this repo's English to the local Ki.CL-i18n at I18N_URL; words.prune a release later
make typecheck        # both workspaces
make lint
```

## Server

- `Server/schema.graphql`: `notifications`, `notificationsDismiss`, `notificationsDemo` and `notificationsUpdated`. Every root field starts with `notifications`, and `Server/scripts/registry.ts check` fails one that doesn't. The api checks the session, so the service reads the visitor from the access token cookie without verifying it (`Server/visitor.ts`). It must stay private behind Cloud Run's invoker check, and `cloudbuild.yaml` stops a deploy that grants `allUsers`.
- Records (`Server/model.ts`) are one visitor's row for one source. The same rows are the list of who is waiting on a source.
- Other services publish notices to the `notifications` Pub/Sub topic (`notifications-dev` for dev), which pushes each one to `POST /internal/notices` (`Server/notices.ts`). A notice with an `owner` is that visitor's row; one without goes to everyone watching its `source`. Each carries `at`, the time of its step, and a notice older than the stored row is ignored. A notice that can't be read, or that a unique index other than the one row per visitor and source refuses, is acknowledged and logged, so Pub/Sub doesn't retry it forever. Any other error fails the delivery, so Pub/Sub retries it.
- When an account is deleted, Ki.CL-identity publishes `{ userGUID, email, at }` with the attribute `event: account-deleted` to the `accounts` topic (`accounts-dev` for dev), which pushes it to `POST /internal/accounts/deleted` (`Server/accounts.ts`). Every row that account owns is deleted, so a repeated event changes nothing. Locally, identity posts the same JSON there without the Pub/Sub envelope. An event that can't be read is acknowledged and logged, like a notice.
- The service runs one instance, so `notificationsUpdated` publishes in-process, and the demo's allowance is kept in memory.
- `notificationsDemo` runs a short pretend job for the caller, sent through the same topic, and holds its request open until the job ends, because Cloud Run only runs code while a request is in flight.

## Client

- `Client/src/notification`: the bell. It runs its documents through the consumer's Apollo client (Apollo finds the host's provider through the shared React), reads the list again on navigation and on focus, subscribes only while something is running, and translates each notification with `useTranslation(namespace)` in its own `Suspense`. Each level maps to one icon; a running one shows a spinner.
- Words: `Client/src/locales/en-US/notification.json` holds this repo's own, the standalone page's and the demo's. The words of a notification belong to its sender. The build sends this file to Ki.CL-i18n before deploying (the `Words` step in `cloudbuild.yaml`), and `make words` sends it to the local service.

## Standalone

`Client/src/standalone` is the page this repo runs on its own, at the root of `Client/index.html`, so `yarn development` and the build both land on it: the bell, a preview of each level, and a button that starts the demo job. The same Vite config places the other units the way Ki.CL does (`Client/src/standalone/units.ts`). `/api/client`, `/design` and `/i18n` go to the units at `KICL_API_CLIENT_URL`, `KICL_DESIGN_URL` and `KICL_I18N_URL`, and `/notification` goes to this repo's own service, so the remote loads from `/notification/client` and its graph answers at `/notification/api`. The page itself is at `/`, since `/notification` belongs to the service. In development `Client/src/standalone/remotes.ts` points every remote registration, the remotes' own included, at those addresses.

The page imports the remote's own source, so it updates as it's edited. `/api` is a slim api inside the dev server (`Client/src/standalone/api.ts`). It composes this service, identity and i18n from `~/.kicl/registry`, so each runs on this machine with `make registry.local` done, and `/api/session` asks identity for an anonymous session when the access token is missing. It runs none of the site api's checks, since nothing outside this machine reaches it. It only runs with an empty `KICL_API_URL`: by default `/api` goes to dev's api, and so do the API's client, the design system, the languages and `/assets`, while the page's code and this unit's own service stay on this machine. Point any of them at this machine while you work on it. Dev's api wants a Turnstile pass for a new session, so only then does the page get `TURNSTILE_SITE_KEY` and show the check. The page uses the API's client (`api/client`) for its queries, as Ki.CL does. It sets up i18next itself with [Ki.CL-i18n](https://github.com/kenilam/Ki.CL-i18n)'s `backend` and places that remote's `LanguageSelect` in its header; inside Ki.CL the host does both. `/assets` goes to core, at `KICL_CORE_URL`.
