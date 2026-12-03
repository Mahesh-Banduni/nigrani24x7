# Nigrani24x7

**Know before your customers do.**

Nigrani24x7 is a multi-tenant monitoring SaaS for websites, REST APIs, and scheduled cron jobs, built with **Next.js**, **Hono**, **Cloudflare Workers**, **Neon PostgreSQL**, and **Drizzle ORM**.

---

## Features

- **Website Monitoring**: Periodic HTTP/HTTPS availability checks, status code validation, response time tracking, and two-consecutive-failure incident detection.
- **API Monitoring**: `GET` and `POST` checks with custom headers, JSON request payloads, and AES-256-GCM encrypted Bearer tokens or API keys.
- **Cron Heartbeat Monitoring**: Unique high-entropy heartbeat URLs (`/heartbeat/:token`) with configurable interval and grace-period missed-job detection.
- **Incident & Alerting Outbox**: Transactional incident creation/resolution with idempotent database-backed delivery via **Resend** and HMAC-signed webhooks (`X-Nigrani24x7-Signature`).
- **SSRF Protection**: Blocks private/loopback/link-local/metadata IP ranges, non-HTTP(S) schemes, custom ports, and unsafe redirect targets, with bounded 1 MB response streaming.
- **Dashboard & Analytics**: Multi-tenant workspace UI built with **Tailwind CSS**, **shadcn/ui**, and **Recharts** (`/dashboard`, `/monitors`, `/incidents`, `/notifications`, `/analytics`, `/team`, `/billing`, `/settings`).

---

## Monorepo Structure

```text
nigrani24x7/
├── apps/
│   ├── web/        # @nigrani24x7/web — Next.js App Router, shadcn/ui, Recharts
│   └── worker/     # @nigrani24x7/worker — Hono REST API & Cloudflare Cron Trigger
└── packages/
    ├── db/         # @nigrani24x7/db — Drizzle ORM schema, migrations, Neon client, seed
    └── shared/     # @nigrani24x7/shared — Shared Zod schemas, plan limits & defaults
```

---

## Local Development Setup

### 1. Prerequisites
- **Node.js** >= 22
- **Neon PostgreSQL** database URL
- **Resend** API key (optional for local dev; required for email delivery)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` for database migrations/seeding:

```bash
cp .env.example .env
```

For the Cloudflare Worker (`apps/worker`), create `apps/worker/.dev.vars`:

```ini
DATABASE_URL="postgresql://user:password@ep-example.us-east-2.aws.neon.tech/nigrani24x7?sslmode=require"
ENCRYPTION_KEY="your-32-byte-base64-encoded-key"
SESSION_SECRET="your-high-entropy-session-secret"
RESEND_API_KEY="re_xxxxxxxxxxxxxxxxxxxxxxxxx"
EMAIL_FROM="alerts@nigrani24x7.com"
APP_BASE_URL="http://localhost:3000"
```

> Generate a 32-byte base64 `ENCRYPTION_KEY`:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
> ```

### 4. Run Database Migrations & Seed Plans

```bash
npm run db:migrate
npm run db:seed
```

### 5. Start Development Servers

Start the Cloudflare Worker API (`http://localhost:8787`):

```bash
npm run dev:worker
```

In a separate terminal, start the Next.js frontend (`http://localhost:3000`):

```bash
npm run dev --workspace=@nigrani24x7/web
```

---

## Useful Commands

| Command | Description |
|---|---|
| `npm run typecheck` | Typecheck all workspaces (`db`, `shared`, `web`, `worker`) |
| `npm run test` | Run Vitest unit & route tests |
| `npm run build --workspace=@nigrani24x7/web` | Build the Next.js production app |
| `npm run db:generate` | Generate Drizzle SQL migrations from schema |
| `npm run db:migrate` | Apply migrations to Neon PostgreSQL |
| `npm run db:seed` | Seed default subscription plans (`Free`, `Starter`, `Pro`, `Business`) |
