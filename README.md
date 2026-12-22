# ==============================================================
# Created & Owned by: officialum1
# Suite: umiskills
# Project: InlookLive.com (Hardened Local Documentation)
# ==============================================================

# InlookLive.com

Private webmail platform built with Next.js 16 (App Router) and TypeScript.

> **Security notice:** Outbound SMTP delivery and external Gmail/Microsoft OAuth account linking are currently **disabled** until real verified transport, provider OAuth consent, and encrypted server-side token storage are configured.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure values locally (never commit real secrets).
3. Run the development server:
   ```bash
   npm run dev
   ```

## Storage & Persistence

- **MySQL mode (recommended for multi-instance):** Set `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, and `MYSQL_PASSWORD`. Tables are created automatically on first request.
- **Local JSON mode (single instance/dev):** When MySQL env vars are omitted, state is persisted atomically to `data/mail_store.json` (or `INLOOK_DATA_DIR`). Disk write failures throw explicit errors.

## Inbound Worker Prerequisites

The Cloudflare Email Worker (`cloudflare-worker/email-worker.js`) requires:
- `INLOOK_WORKER_SECRET` (must match the server's `INLOOK_WORKER_SECRET`)
- `INLOOK_WEBHOOK_URL` (defaults to `https://inlooklive.com/api/emails`)

Plain text fallback bodies are HTML-escaped, a deterministic `providerMessageId` is generated for idempotent deduplication, and non-2xx responses throw so the worker never silently drops failures.

## Verification & Tests

```bash
# Isolated dummy-data security & persistence regression tests
npm test

# Type check
npx tsc --noEmit --incremental false

# Lint
npm run lint

# Production build (webpack)
npm run build
```

## Backup & Restore

- **Local JSON:** Back up `data/mail_store.json` and `data/sessions.json` while the server is stopped.
- **MySQL:** Use `mysqldump` for logical backups and verify restore into an isolated test database before production changes.
