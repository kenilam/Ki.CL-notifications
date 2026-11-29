# Ki.CL-notifications

The notifications of [ki-cl.com](https://ki-cl.com): a GraphQL subgraph that keeps them, and a federated bell that shows them.

Work that carries on after its page is left, such as a sheet being read or a picture being drawn, sends a notice for each step through Pub/Sub. This service keeps one row for each visitor and piece of work, and the bell shows them, links each one to its page, and follows the work while it runs. When an account is deleted, an event from Ki.CL-identity removes that account's rows.

A page adds the bell with `import { Notification } from 'notification'`. Run on its own, the repo serves a page with the bell, a preview of each kind of notification and a demo job.

See `CLAUDE.md` for how it works and how to run it.

## Release

A merge into `develop` runs `cloudbuild.yaml` on the `ki-cl-notifications-develop` trigger, which deploys `ki-cl-notifications-dev`. The Release workflow fast-forwards `main` to `develop`, and `ki-cl-notifications-main` deploys `ki-cl-notifications`. Each build checks the schema against the other services in the registry (`Check`), stops if the service lets anyone invoke it (`Private`), sends its English (`Words`), deploys, then publishes its record and schema to the registry (`Publish`).

The `Words` step runs `scripts/words.mjs`, which sends `Client/src/locales` to Ki.CL-i18n before the deploy. Dev's Ki.CL-i18n translates what's new at once, and production's copies dev's translations, so a change reaches dev first. A failed send doesn't stop the deploy, and the nightly run fills in what's missing. Locally, `make words` sends the same files to `I18N_URL` in `.env`, and `make words.prune` removes keys a release after the code stops reading them.
