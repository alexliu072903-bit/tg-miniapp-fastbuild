---
name: tg-miniapp-fastbuild
description: Create, deploy, or debug a Telegram Mini App with BotFather, GitHub, and Railway, using a small runnable backend/frontend example and optional quiz. Works with Claude Code, Codex, Cursor, or another Agent that reads SKILL.md. Use for webhook setup, Mini App launch links, service configuration, or deployment diagnosis; adapt to existing projects instead of reinitializing them.
---

# Telegram Mini App Fastbuild

Use the [English guide](README.md) or [中文指南](README.zh-CN.md). Start from the user's existing repository and deployment state. The source of truth for runnable code is the files below; do not maintain pasted copies of them in this Skill.

## Choose the route

- **New project:** establish the intended Mini App, existing bot/repository/domain, and which external changes are authorized. Use the example as a small starting point, not a required personality-test architecture. Initialize Git only if no repository exists; create or push a remote only when requested.
- **Existing project:** inspect its manifests, lockfiles, bot setup, Railway service roots, config-file paths, environment names, and current errors. Preserve its history and working configuration. Do not run `git init`, replace `origin`, recreate services, or change webhook ownership just to follow this guide.
- **Debug:** reproduce the failing boundary first: build, listen, register, authenticated update, frontend load, or Mini App link. Redact credentials and update bodies from output. Check current official docs before applying platform-specific advice.

## Read the implementation you need

- [backend/config.js](backend/config.js): required settings, HTTPS origins, independent secret, and port validation.
- [backend/index.js](backend/index.js): listener, registration states, liveness/readiness, request checks, shutdown, and the public testable startup entry.
- [backend/bot.js](backend/bot.js): Telegraf `/start` reply in English/Russian.
- [frontend/src/App.jsx](frontend/src/App.jsx): declared result/loading/error state and restart behavior. A quiz is an optional branch.
- [frontend/src/lib/links.mjs](frontend/src/lib/links.mjs): distinct main and named Mini App links, with encoded start parameters.
- [frontend/src/optional/quiz.mjs](frontend/src/optional/quiz.mjs): optional pure scoring and deterministic tie behavior.
- [docs/contract.md](docs/contract.md): state, authentication, retry, and verification boundaries.

Keep backend and frontend independently deployable. Add a database only if the product needs storage; this example has no database schema or user-authentication backend.

## Deployment checks

1. Inspect the current repo and authorize external actions separately. Never print or commit a bot token or secret.
2. Configure the intended main Mini App or named app in BotFather. A named path uses its actual short name, not a universal `/app` suffix.
3. Install the locked backend and frontend dependencies, run `npm test`, and run `npm run build`.
4. Configure each Railway service's source, root, config-file path, build/start commands, and domains. The example uses `/backend` and `/frontend` roots with explicit `/backend/railway.json` and `/frontend/railway.json` config paths.
5. Generate an independent `WEBHOOK_SECRET`; keep it server-side. An empty `WEBHOOK_URL` is allowed while acquiring a domain. It must not register a relative URL or claim readiness.
6. Set the backend public HTTPS origin and verify registration. Check `/ready` and authenticated delivery separately from `/health`. Failed registration is a failure, even if the listener started.
7. Verify the correct main/named link in the intended mobile, desktop, and web clients; record the client/version checked. Test the actual product path, not just a green deployment badge.

## Current platform advice

As of November 29, 2026, Railway documents GitHub import, configurable service roots, Railpack, and lockfile-based installs. A historical `npm ci`/`EBUSY` cache issue is a conditional troubleshooting lead, not a universal ban. An integer custom `PORT` is supported when app and domain agree. See the dated official links in the guide.

Telegram Desktop is not categorically unsupported. Client features and debugging facilities differ; use Telegram's current capability/version documentation and test the intended client. If a business API is added, validate raw `initData` server-side before trusting identity. The example does not grant authorization from a query parameter or `initDataUnsafe`.

## Completion

Report local tests/build, observed cloud state, Telegram registration, authenticated update delivery, and actual client checks separately. Never call a local fixture a live deployment. Do not create a bot, send messages, change a remote webhook, push, or deploy without authorization for that action.
