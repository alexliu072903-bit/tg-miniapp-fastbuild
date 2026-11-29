# Telegram Mini App Fastbuild

**English | [中文](README.zh-CN.md)**

A deployment guide and small runnable example for a Telegram Mini App. Use it with Claude Code, Codex, Cursor, another Agent that reads `SKILL.md`, or as a developer guide.

![A paper plane passing three checked service modules and reaching a phone](docs/assets/cover.webp)

The example separates a webhook backend, a bilingual frontend, and an optional personality quiz. It does not require a quiz, database, or new platform runtime for every Mini App.

## Start with the right route

- **Fresh project:** inspect existing bot/repository/domain first, then adapt the example. Initialize a repository only when there is none.
- **Existing deployment:** preserve its repository, remote, services, and history. Compare its actual files and settings with this guide; do not recreate them.
- **Debugging:** locate the failing boundary—build, listener, registration, authenticated update, app load, or launch link—before changing configuration.

The [Skill](SKILL.md) routes these tasks. [Implementation contract](docs/contract.md) defines states and verification limits.

## Install the Skill

Claude Code:

```bash
git clone https://github.com/alexliu072903-bit/tg-miniapp-fastbuild ~/.claude/skills/tg-miniapp-fastbuild
```

Codex:

```bash
git clone https://github.com/alexliu072903-bit/tg-miniapp-fastbuild ~/.codex/skills/tg-miniapp-fastbuild
```

For another host, use its skills directory or ask it to read `SKILL.md`. Reuse an existing checkout instead of cloning over it. Installing the guide does not authorize a BotFather action, Git push, webhook change, or Railway deployment.

## Run and verify locally

Requires Node.js 22+ and npm. From this repository:

```bash
npm ci --prefix backend
npm ci --prefix frontend
npm test
npm run build
```

Tests use real loopback HTTP through the backend startup entry with an injected Telegram client. No Telegram request, real bot, or Railway deployment is made. A sandbox that blocks listening will report `EPERM`; run the unchanged HTTP tests in an environment that allows loopback, rather than skipping them. CI runs tests and the frontend build.

For the UI, run `npm --prefix frontend run dev`. For local backend setup, copy `backend/.env.example` to `backend/.env`, edit it, then run `npm --prefix backend run dev`. An empty webhook URL starts a listener without contacting Telegram or claiming the bot is ready. Setting a public webhook URL enables a real registration call; do that only for a bot you are authorized to configure.

## Files to adapt

- [backend/config.js](backend/config.js) validates settings; [backend/index.js](backend/index.js) runs HTTP and registration; [backend/bot.js](backend/bot.js) provides the English/Russian `/start` reply.
- [frontend/src/App.jsx](frontend/src/App.jsx) declares language, page, result, loading, and error state. It starts with a generic app screen; the quiz is optional.
- [Link builder](frontend/src/lib/links.mjs) and [optional scoring](frontend/src/optional/quiz.mjs) are pure modules. `example.js` now only re-exports these functions and starts no server.
- Backend and frontend have separate manifests, lockfiles, and Railway configs. `VITE_*` values are public build-time values; never put a token or webhook secret in them.

## Deploy in stages

1. **BotFather and repository.** Create or reuse the intended bot. Keep its token out of source control. Configure a Main Mini App or a named app as appropriate. Reuse an existing Git repository; choose remote visibility and push only when authorized.
2. **Frontend.** Use a Railway service rooted at `/frontend`, with config file `/frontend/railway.json`. Build and serve `dist`; generate its HTTPS domain. Set the public `VITE_BOT_USERNAME`, `VITE_MINI_APP_KIND` (`main` or `named`), and named short name when needed, then rebuild. This frontend has no business API or database dependency.
3. **Backend.** Use a service rooted at `/backend`, config file `/backend/railway.json`. Set `BOT_TOKEN`, the frontend HTTPS `MINI_APP_URL`, and a separate random `WEBHOOK_SECRET`. Leave `WEBHOOK_URL` empty while acquiring the backend domain. The listener reports `listening_unconfigured`, and `/ready` is 503.
4. **Register.** Set `WEBHOOK_URL` to the backend's HTTPS origin, with no path or query. The example appends `/bot/webhook` and registers `secret_token`. Only Telegram accepting the registration produces `registered`. A configured registration failure logs a safe failure message and makes the CLI exit nonzero.
5. **Check delivery and client behavior.** `/health` is liveness; `/ready` must be 200. Missing/wrong webhook secrets receive 403 before `handleUpdate`. Inspect webhook status securely, then test the authorized bot's `/start`, app opening, language switching, and intended launch links. Check the actual target client/version, including desktop if relevant.

A database is optional. Add PostgreSQL as a separate service only for a product that needs persistent data, and keep credentials server-side. The existing mechanism image shows the original three-service deployment, not a requirement of this starter.

![Original deployment route with bot, code, services, webhook, and public-link checks](docs/assets/mechanism.en.svg)

*The mechanism image explains the original deployment path; it is not a deployed-system screenshot.*

## Correct links and trust boundaries

After configuring a Main Mini App in BotFather, its link is `https://t.me/BOT_USERNAME?startapp`. A separately configured named app uses `https://t.me/BOT_USERNAME/SHORT_NAME`. The helper encodes a non-empty start parameter and does not invent a short name. These are distinct entry points; `/app` works only when that is the configured name. [Telegram launch documentation](https://core.telegram.org/bots/webapps#launching-the-main-mini-app), [named links](https://core.telegram.org/bots/webapps#direct-link-mini-apps).

The frontend calls the Telegram SDK's `ready()` when available. It has no identity-sensitive API. If one is added, validate raw `initData` on the server before trusting identity; neither `initDataUnsafe` nor a share parameter authenticates a user. Test client-specific capabilities rather than declaring every desktop unsupported. [Telegram initialization and validation](https://core.telegram.org/bots/webapps#initializing-mini-apps), [client debugging](https://core.telegram.org/bots/webapps#debug-mode-for-mini-apps).

## Platform notes checked November 29, 2026

- Railway supports GitHub deployment. Check service roots and the source branch instead of forbidding import. Config-file paths remain repository-absolute even with a service root. [Monorepo deployment](https://docs.railway.com/deployments/monorepo).
- The example selects current Railpack configuration; existing projects may have a different supported builder. [Railway configuration](https://docs.railway.com/config-as-code/reference).
- Consume Railway's `PORT`. A manual override must be an integer, with the app and domain targeting the same port. [Railway networking walkthrough](https://docs.railway.com/deployments/monorepo).
- Keep lockfiles consistent and use `npm ci` for repeatability. The old production project hit an `EBUSY` cache conflict; `npm install` was a workaround there. Inspect current logs and cache configuration before using it. Railpack now documents cache handling for commands such as `npm ci`. [Railpack Node support](https://railpack.com/languages/node/).
- Registration uses an independent `secret_token` and the incoming header. Token shape checks are not proof of BotFather ownership or delivery. [Telegram webhook API](https://core.telegram.org/bots/api#setwebhook).

## Scope and origin

The original guide grew out of an English/Russian personality-test deployment on Railway. This revision turns its mixed snippets into testable examples and updates advice that was specific to that deployment. Local tests and builds do not establish live cloud delivery, authenticated user APIs, or a tested client compatibility matrix. No live BotFather or Railway deployment is part of this repository's local checks.

MIT licensed. See [CHANGELOG](CHANGELOG.md).
