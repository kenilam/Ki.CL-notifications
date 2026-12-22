# CLAUDE.md

Ki.CL-notifications owns the site's notifications: a GraphQL subgraph behind [Ki.CL-api](https://github.com/kenilam/Ki.CL-api), and the `notification` remote: `NotificationProvider`, which a consumer puts around every page, and the bell, `Notification`, which it places once inside it. The service answers at its own root (`/api`, `/client`, `/internal/notices`, `/internal/accounts/deleted`), and Ki.CL strips its own prefix before forwarding. The rules in `Ki.CL/CLAUDE.md` apply here too. The design is under "Notifications" in `federation-plan.md` at the root of the workspace.

A notice is the message a service sends for one step of its work. A notification is the row this service keeps for it, which the bell shows.

## Commands

```bash
make start            # first run: copies .env.template to .env and stops for you to fill it in; then installs and runs the page
make run              # the page on PORT, with this service (`yarn serve`) and the remote's watch build (`yarn build:watch`)
make run.server       # the service on NOTIFICATIONS_SERVER_PORT
make words            # this repo's English to Ki.CL-i18n at KICL_I18N_URL; words.prune a release later
make typecheck        # both workspaces
make lint
```

## Environment

Every value that changes between machines or deployments comes from `.env`, and `.env.template` lists the names, each to be filled in or, where it's optional below, left empty. The dev server and the build (`Client/vite.config.ts`), the service (`Server/environment.ts`) and `scripts/words.mjs` each read what they need, and stop at startup with `<NAME> is not set in .env` when one is missing. A build needs only `KICL_HOST_URL`. On Cloud Run the service's values are set on the service.

- `PORT` is the page's port. `NOTIFICATIONS_SERVER_PORT` is this service's, since the page holds `PORT` locally. Cloud Run sets only `PORT`, and the service takes it there.
- `KICL_IDENTITY_URL` is Ki.CL-identity's root, dev's by default, which the page's api composes and asks for sessions.
- `PUSH_SERVICE_ACCOUNT`, optional, is the account Pub/Sub signs its pushes as. Empty, as locally, a push needs the client key like any other request.
- `KICL_CLIENT_KEY` is the key every service checks first, this one included. The deploy's `Words` step reads it from the secret named in the `_CLIENT_KEY_SECRET` substitution. The page's proxy and its own api send it as `x-client-key` on everything they forward or call, so a browser never sees it. It is the key of the environment the URLs point at.
- `KICL_HOST_URL` is the host the build reads the types of the api, the design system and i18n through, at `/api/client/@mf-types.zip`, `/design/client/@mf-types.zip` and `/i18n/client/@mf-types.zip`, since the host adds the client key and the build never holds it. Locally it's dev's, `https://dev.ki-cl.com`; the deploy passes the `_HOST_URL` substitution as a build argument, dev's or production's. The image stops when the build made no `@mf-types.zip` of its own, because the federation plugin only logs a failed type build.
- `KICL_API_URL`, `KICL_DESIGN_URL` and `KICL_I18N_URL` are the roots of the units the page places at `/api/client`, `/design` and `/i18n`. `KICL_CORE_URL` is core, for `/assets`. `KICL_NOTIFICATION_URL` is this repo's own service, for `/notification`. `make words` sends this repo's English to `KICL_I18N_URL` too.
- `MONGODB_ATLAS_URI` and `MONGODB_DATABASE` hold the `notifications` collection; locally it's the same database as core.
- Optional: `NOTIFICATIONS_TOPIC` is the Pub/Sub topic this service publishes its demo notices to; left empty, a notice is applied directly. `GRAPHQL_INTROSPECTION=true` opens the schema.

## Server

- `Server/schema.graphql`: `notifications`, `notificationsDismiss`, `notificationsDemo` and `notificationsUpdated`. Every root field starts with `notifications`, so none clashes with another service's in the api's graph. `Server/federation.ts` adds Apollo Federation's `_service` field: `{ _service { sdl } }` on `/api` answers this schema, behind the client key, and an api composes notifications from it. The api checks the session, so the service reads the visitor from the access token cookie without verifying it (`Server/visitor.ts`). The service checks one thing first: every request and WebSocket upgrade must carry `x-client-key` matching `KICL_CLIENT_KEY` (`Server/client-key.ts`). Cloud Run lets anyone reach it, so the key is what keeps it closed.
- Records (`Server/model.ts`) are one visitor's row for one source. The same rows are the list of who is waiting on a source.
- Other services publish notices to the `notifications` Pub/Sub topic (`notifications-dev` for dev), which pushes each one to `POST /internal/notices` (`Server/notices.ts`). Pub/Sub can't send the client key, so this route and `/internal/accounts/deleted` also take a push token signed as `PUSH_SERVICE_ACCOUNT` for the service's own address (`Server/push.ts`); a local service posting there sends the key instead. A notice with an `owner` is that visitor's row; one without goes to everyone watching its `source`. Each carries `at`, the time of its step, and a notice older than the stored row is ignored. A notice that can't be read, or that a unique index other than the one row per visitor and source refuses, is acknowledged and logged, so Pub/Sub doesn't retry it forever. Any other error fails the delivery, so Pub/Sub retries it.
- When an account is deleted, Ki.CL-identity publishes `{ userGUID, email, at }` with the attribute `event: account-deleted` to the `accounts` topic (`accounts-dev` for dev), which pushes it to `POST /internal/accounts/deleted` (`Server/accounts.ts`). Every row that account owns is deleted, so a repeated event changes nothing. Locally, identity posts the same JSON there without the Pub/Sub envelope. An event that can't be read is acknowledged and logged, like a notice.
- The service runs one instance, so `notificationsUpdated` publishes in-process, and the demo's allowance is kept in memory.
- `notificationsDemo` runs a short pretend job for the caller, sent through the same topic, and holds its request open until the job ends, because Cloud Run only runs code while a request is in flight.
- The image bundles the server with esbuild (`yarn build:server`, into `Server/dist/index.js`) and starts it with `node` alone. Starting it through `yarn serve` kept two yarn processes, tsx's CLI and esbuild running beside it, about 140 MiB in a 512 MiB container. The server runs from the repo root, in the image and under `yarn serve`, and opens its files by paths from there (`Server/schema.graphql`, `Client/dist`, `.env`), because inside the bundle every module's `import.meta.url` is the bundle's own.

## Client

- `Client/src/notification`: the bell. It runs its documents through the consumer's Apollo client (Apollo finds the host's provider through the shared React), reads the list again on navigation and on focus, subscribes only while something is running, and translates each notification with `useTranslation(namespace)` in its own `Suspense`. Each level maps to one icon; a running one shows a spinner.
- `Client/src/notification/context`: `NotificationProvider` takes `resolve`, and its value adds what a page says to the visitor while they're on it. `useNotificationContext().push(...notices)` shows notices that live only in the page, each with an id, a level, the sender's namespace and its title and message keys; pushing an id already shown replaces that notice, and `clear(...ids)` takes notices back. The bell lists them above the stored ones until they're cleared, and closing the bell clears them with everything that has ended. They don't link anywhere and are gone after a reload.
- Words: `Client/src/locales/en-US/notification.json` holds this repo's own, the page's and the demo's. The words of a notification belong to its sender. The build sends this file to Ki.CL-i18n before deploying (the `Words` step in `cloudbuild.yaml`), and `make words` sends it to Ki.CL-i18n at `KICL_I18N_URL`, dev's by default.

## The page

`Client` is a Vite app: `index.html` loads `src/index.tsx`, and `src` holds the page beside the remote's own parts, which are all the federation config exposes, so `yarn development` and the build both land on it: the bell, a preview of each level, a button that starts the demo job, and one that pushes a notice with a random message, so several queue up. `vite.config.ts` places the other units the way Ki.CL does, with Vite's own proxy. `/api/client`, `/design` and `/i18n` go to the units at `KICL_API_URL`, `KICL_DESIGN_URL` and `KICL_I18N_URL`, and `/notification` goes to this repo's own service, so the remote loads from `/notification/client` and its graph answers at `/notification/api`. The page itself is at `/`, since `/notification` belongs to the service.

The page imports the remote's own source, so it updates as it's edited. `/api` is the page's own api, `api.ts`, a Vite plugin beside the config. It composes this service, identity and i18n from their `KICL_<NAME>_URL`, dev's or this machine's, through Apollo Federation's `{ _service { sdl } }`. The page always runs it, and it sends `KICL_CLIENT_KEY` to every service it calls.

`/api/session` verifies the access token and asks identity for what the browser's session lacks: its `aud`, a renewal, or a new anonymous session, with no Turnstile check here. Identity writes the cookies, and the page's api passes on `Set-Cookie` from identity alone. Beyond that token, the page's api runs none of Ki.CL-api's checks, since nothing outside this machine reaches it.

`KICL_API_URL` is only where Ki.CL-api's client comes from. That client, the design system, the languages and `/assets` come from wherever `.env` points them, dev's or this machine's, while the page's code and this unit's own service stay on this machine. The page uses Ki.CL-api's client (`api/client`) for its queries, as Ki.CL does. It sets up i18next itself with [Ki.CL-i18n](https://github.com/kenilam/Ki.CL-i18n)'s `backend` and places that remote's `LanguageSelect` in its header; inside Ki.CL the host does both. `/assets` goes to core, at `KICL_CORE_URL`.

The page's route is guarded by `checkSession` (`src/session`), which asks `/api/session` before the page shows. When the browser still has no session, the page shows a 401 with a Try again button. `Session` around the page repairs the session when the page's api refuses it, and tells the visitor in the bell when their signed-in session ended.
