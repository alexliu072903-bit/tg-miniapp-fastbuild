# Runnable-example contract

The guide and example are not a hosting platform, deployment controller, or identity backend. The two services can be adapted independently; PostgreSQL is needed only when the application has persistent data. The personality quiz is an optional local demonstration.

## Configuration and state

`backend/config.js` validates the BotFather token shape, a separate `WEBHOOK_SECRET`, HTTPS URLs, and an integer port. `WEBHOOK_URL` is a public origin, with no path, query, credentials, or fragment. An empty value is an intentional first-domain state.

`backend/index.js` owns the HTTP listener and the registration state:

- `starting` → `listening_unconfigured` when the public webhook origin is absent; no Telegram registration call is made.
- `starting` → `registering` → `registered` only after `setWebhook` returns `true`.
- Registration rejection or exception → `registration_failed`; the CLI closes and exits nonzero.
- Closing → `closed`; a late registration response cannot make a closed listener ready.

`GET /health` reports listener state. `GET /ready` is 200 only when registered, otherwise 503. Liveness is not a bot-readiness claim. Startup with no public URL does not delete an old remote webhook; it merely skips registration in this process.

The sample registers `secret_token` and checks the corresponding request header before body processing or `handleUpdate`. Missing and wrong secrets return 403. A valid secret is not a user login. JSON/content-type/update-shape failures are rejected before dispatch. Bodies use bounded memory and requests have a timeout. Handler failures return 500 so Telegram may retry; applications adding non-idempotent effects must deduplicate `update_id` durably before those effects. This starter does not implement payment, session, or business-data storage.

Logs never print the token, webhook secret, update body, or raw Telegram exceptions. Shutdown closes the listener, without deleting the remote webhook or discarding pending updates. Changing Telegram configuration is a separate authorized action.

## Frontend, links, and optional scoring

The frontend calls `Telegram.WebApp.ready()` when the SDK is present. It does not trust or send identity claims to a business API. If identity-sensitive endpoints are added, validate raw `initData` on the server according to Telegram's current specification, including the appropriate time/replay policy. `initDataUnsafe`, query strings, share parameters, and webhook secrets are not user authentication.

`frontend/src/lib/links.mjs` builds distinct main-app and named-app links. The corresponding app must already be configured in BotFather. Start parameters are query-encoded; use Telegram-supported values and never put credentials or authorization decisions in them.

`frontend/src/optional/quiz.mjs` is pure and has no platform effects. Empty types, no valid contributions, or no eligible type return `null`. Minimum-score checks filter candidates before selection. The last answer can break a tie only if its primary belongs to the tied eligible highest scorers; otherwise object declaration order is the deterministic fallback. Super-type rules apply only to defined, eligible types at their threshold.

## Verification boundary

Node tests exercise the actual `startBackend` entry over loopback HTTP with an injected Telegram client, plus configuration, links, and scoring. They never call Telegram, BotFather, Railway, a live bot, or a production database. CI runs those tests and the actual frontend build. Passing them does not establish a successful cloud deployment, client compatibility, or production bot delivery; those require the explicit post-deploy checks in the guide.
