# Book My Packers — Full Stack Developer Internship Assessment
## Mini Lead Distribution System: Technical Architecture & Implementation Report

- **Project Title:** Mini Lead Distribution System (`prowider-mini-lead-system`)
- **Prepared For:** Book My Packers — Full Stack Developer Internship Technical Assessment
- **Author:** Harsh Shivhare
- **Repository:** https://github.com/HarshShivhare14/Mini-Lead-Management
- **Live Deployment:** https://mini-lead-management.vercel.app/
- **Report Date:** December 22, 2026

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [System Architecture](#2-system-architecture)
3. [Setup Instructions](#3-setup-instructions)
4. [Allocation Algorithm](#4-allocation-algorithm)
5. [Concurrency Handling](#5-concurrency-handling)
6. [Webhook Idempotency](#6-webhook-idempotency)
7. [API Documentation](#7-api-documentation)
8. [Database Documentation](#8-database-documentation)
9. [UI Screenshots](#9-ui-screenshots)
10. [Testing and Security](#10-testing-and-security)
11. [Deployment](#11-deployment)
12. [Final Summary](#12-final-summary)

---

## 1. Project Overview

### 1.1 Purpose of the Application
The **Mini Lead Distribution System** is a full-stack web application built with Next.js (App Router), Prisma ORM, PostgreSQL (Neon), and Server-Sent Events (SSE). It simulates a lead-routing marketplace (inspired by Prowider) where customer service enquiries are persisted in PostgreSQL, automatically distributed to up to 3 service providers using mandatory rules and a persistent round-robin pool, and broadcast in real time to a provider dashboard.

### 1.2 Business Problem Solved
Service marketplaces face four recurring operational challenges when distributing incoming customer leads:
1. **Manual or biased distribution:** Without deterministic rotation, certain providers receive disproportionate lead volume.
2. **Duplicate enquiries:** A customer submitting the same request twice for the same service wastes provider quotas and causes duplicate outreach.
3. **Quota exhaustion:** Providers with exhausted monthly quotas should not continue receiving leads.
4. **Stale dashboards:** Providers and operations teams need live visibility into incoming assignments without manual page refreshes.

### 1.3 End-to-End Workflow (Lead Creation to Assignment)
1. **Customer Submission (`/request-service`):** Customer loads available services from `GET /api/services` and submits `name`, `phone`, `city`, `serviceId`, and `description` via `POST /api/leads`.
2. **Database Persistence & Duplicate Guard:** Inside `prisma.$transaction`, the API creates a `Lead` row. PostgreSQL enforces `@@unique([phone, serviceId])`; duplicate submissions fail with Prisma error `P2002` and return HTTP `400`.
3. **Mandatory Provider Assignment:** Configured mandatory providers for the selected `serviceId` are checked for existence and current assignment count (`< 10`). Eligible mandatory providers receive a `LeadAssignment` row.
4. **Round-Robin Pool Assignment:** The system reads `AllocationState.lastIndex` for the `serviceId`, iterates through the service's `providerPools` list until `assignedProviders.size === 3` (or `pool.length * 3` attempts), skipping already-assigned providers and providers with `>= 10` assignments, and upserts the updated `lastIndex`.
5. **Realtime Broadcast (`SSE`):** `broadcast({ type: "NEW_LEAD", leadId: lead.id })` notifies all connected `/api/sse` subscribers.
6. **Dashboard Sync (`/dashboard`):** Connected `EventSource("/api/sse")` clients receive the message event and re-fetch `GET /api/dashboard` to display updated provider counts, remaining quotas, and assigned leads.

### 1.4 Actual Technology Stack (Verified from `package.json`)

| Layer | Technology | Version (from `package.json`) |
|---|---|---|
| Framework | Next.js (App Router) | `16.2.6` |
| UI Library | React & React DOM | `19.2.4` |
| Styling | Tailwind CSS (`@tailwindcss/postcss`) | `^4` |
| Animations | Framer Motion | `^12.38.0` |
| Icons | Lucide React | `^1.47.0` |
| ORM | Prisma (`prisma`, `@prisma/client`) | `^6.19.3` |
| Database | PostgreSQL (Neon Serverless Pooler) | PostgreSQL |
| Realtime Transport | Server-Sent Events (`ReadableStream` + `EventSource`) | Native Web API |
| Environment Config | `dotenv` | `^17.4.2` |
| Linting | ESLint + `eslint-config-next` | `^9` / `16.2.6` |

---

## 2. System Architecture

### 2.1 High-Level Architecture

```
+-------------------------------------------------------------------+
|                        CLIENT (Browser)                           |
|  / (Overview)  |  /request-service  |  /dashboard  |  /test-tools |
|  React 19 + Tailwind CSS v4 + Framer Motion + EventSource (SSE)   |
+---------------------------------+---------------------------------+
                                  | HTTP / JSON & text/event-stream
                                  v
+-------------------------------------------------------------------+
|                 NEXT.JS 16 APP ROUTER (Route Handlers)            |
|  GET  /api/services            -> List services                   |
|  POST /api/leads               -> Tx: Lead + Mandatory + RR + SSE |
|  GET  /api/dashboard           -> Providers + Leads + Quota calc  |
|  GET  /api/sse                 -> ReadableStream SSE subscriber   |
|  POST /api/webhook/reset-quota -> Idempotent WebhookEvent + Reset |
+---------------------------------+---------------------------------+
                                  |
          +-----------------------+-----------------------+
          | In-Memory Pub/Sub                             | Prisma Client (ORM)
          v                                               v
+-------------------------+             +---------------------------+
|   src/lib/sse.js        |             | PostgreSQL (Neon Pooler)  |
|   Set<listener>         |             | Service, Provider, Lead,  |
|   subscribe / broadcast |             | LeadAssignment,           |
+-------------------------+             | AllocationState,          |
                                        | WebhookEvent              |
+---------------------------------------+---------------------------+
```

### 2.2 Next.js to PostgreSQL (Neon) Communication
- Connection string is configured via `DATABASE_URL` in `.env` and referenced in `prisma/schema.prisma` (`provider = "postgresql"`, `url = env("DATABASE_URL")`).
- `src/lib/prisma.js` exports a singleton `PrismaClient` instance cached on `global` in non-production environments to avoid exhausting connections during Next.js hot reloads.
- Note on current codebase consistency: `src/app/api/webhook/reset-quota/route.js` imports the singleton from `src/lib/prisma.js`, whereas `src/app/api/leads/route.js`, `src/app/api/dashboard/route.js`, and `src/app/api/services/route.js` instantiate `new PrismaClient()` directly at module scope.

### 2.3 Core Database Tables & Relationships
- `Service` (1) ──< `Lead` (N): Each lead belongs to one service.
- `Service` (1) ─── `AllocationState` (0..1): Stores `lastIndex` per service for round-robin rotation.
- `Lead` (1) ──< `LeadAssignment` (N) >── (1) `Provider`: Many-to-many join table mapping leads to assigned providers with composite uniqueness `@@unique([leadId, providerId])`.
- `WebhookEvent`: Standalone idempotency table keyed by `idempotencyKey`.

---

## 3. Setup Instructions

All commands below are verified directly against `package.json` and `prisma/` configuration.

### 3.1 Prerequisites
- **Node.js** (v18+ or v20+ recommended for Next.js 16) and **npm**
- **PostgreSQL database** (e.g., Neon PostgreSQL connection string with `sslmode=require`)

### 3.2 Clone Repository & Install Dependencies
```bash
git clone https://github.com/HarshShivhare14/Mini-Lead-Management.git
cd Mini-Lead-Management
npm install
```

### 3.3 Environment Variable Configuration
Create a `.env` file in the project root:
```env
DATABASE_URL="postgresql://<user>:<password>@<neon-host>/<dbname>?sslmode=require&channel_binding=require"
```

### 3.4 Prisma Client Generation, Migration & Seeding
```bash
# Generate Prisma Client
npx prisma generate

# Apply existing migrations (development)
npx prisma migrate dev

# Or apply migrations in production/CI
npx prisma migrate deploy

# Seed initial Services (1-3), Providers (1-8), and AllocationState
node prisma/seed.js
```
*(Note: `package.json` also configures `"prisma": { "seed": "node prisma/seed.js" }`, so `npx prisma db seed` executes the same script.)*

### 3.5 Development & Production Startup
```bash
# Development server (uses webpack flag as configured in package.json)
npm run dev

# Linting
npm run lint

# Production build & start (Note: on Windows, use --webpack if Turbopack hits @prisma/client junction error)
npm run build
npm run start
```
Application runs at `http://localhost:3000`.

---

## 4. Allocation Algorithm

Inspected from `src/app/api/leads/route.js`.

### 4.1 Strategy & Configuration
The system uses a **hybrid Mandatory + Persistent Round-Robin** allocation strategy targeting **3 providers per lead**, capped by a per-provider assignment limit of `10`.

| Service ID | Mandatory Providers | Round-Robin Pool |
|---|---|---|
| `1` | `[1]` | `[2, 3, 4]` |
| `2` | `[5]` | `[6, 7, 8]` |
| `3` | `[1, 4]` | `[2, 3, 5, 6, 7, 8]` |

### 4.2 Execution Flow (Pseudocode from `src/app/api/leads/route.js`)
```text
BEGIN TRANSACTION (timeout: 60000ms, maxWait: 60000ms)
  1. lead = INSERT INTO Lead (name, phone, city, description, serviceId)
     -- Throws P2002 if (phone, serviceId) already exists
  2. assignedProviders = new Set()

  3. FOR providerId IN mandatoryProviders[serviceId]:
       IF provider exists AND count(LeadAssignment where providerId) < 10:
         INSERT INTO LeadAssignment (leadId, providerId)
         assignedProviders.add(providerId)

  4. allocation = SELECT AllocationState WHERE serviceId
     index = allocation?.lastIndex ?? 0
     attempts = 0
     maxAttempts = pool.length * 3

  5. WHILE assignedProviders.size < 3 AND attempts < maxAttempts:
       attempts++
       providerId = pool[index % pool.length]
       index++
       IF providerId IN assignedProviders: CONTINUE
       IF provider NOT exists: CONTINUE
       IF count(LeadAssignment where providerId) >= 10: CONTINUE
       INSERT INTO LeadAssignment (leadId, providerId)
       assignedProviders.add(providerId)

  6. UPSERT AllocationState (serviceId -> lastIndex = index)
COMMIT TRANSACTION
7. broadcast({ type: "NEW_LEAD", leadId: lead.id })
```

### 4.3 Fairness & Implementation Observations
- **Persistent Rotation:** `AllocationState.lastIndex` is stored in PostgreSQL, so rotation order survives server restarts.
- **No Favoritism:** Pool candidates are cycled sequentially via `pool[index % pool.length]`.
- **Verified Limitation:** The quota ceiling `10` is hardcoded (`if (count >= 10)`) in `src/app/api/leads/route.js` instead of reading `provider.monthlyQuota` dynamically from the `Provider` table, and `count` queries all historical `LeadAssignment` rows without a date/month filter.

---

## 5. Concurrency Handling

Inspected from `src/app/api/leads/route.js` and `prisma/migrations/20260524072305_init/migration.sql`.

### 5.1 Mechanisms Implemented
1. **Prisma Interactive Transactions:** Lead creation, quota checks, `LeadAssignment` inserts, and `AllocationState` updates execute inside `prisma.$transaction(..., { timeout: 60000, maxWait: 60000 })`.
2. **Database-Level Unique Constraints:**
   - `Lead_phone_serviceId_key` (`@@unique([phone, serviceId])`): Guarantees two concurrent requests with the same phone and service cannot both succeed; the losing transaction fails atomically with `P2002`.
   - `LeadAssignment_leadId_providerId_key` (`@@unique([leadId, providerId])`): Prevents duplicate assignment of the same lead to the same provider.
3. **Graceful Error Mapping:** Handles `P2002` (duplicate, HTTP `400`), `P2003` (foreign key violation, HTTP `400`), and `P2028` (transaction timeout, HTTP `503`).

### 5.2 Identified Concurrency Risks
- **Default Isolation Level (`ReadCommitted`):** `prisma.$transaction` does not specify `isolationLevel: "Serializable"` or execute `SELECT ... FOR UPDATE` row locks on `AllocationState` or `Provider`. Under heavy concurrent traffic for *different* leads, two simultaneous transactions can read the same `AllocationState.lastIndex` or the same `leadAssignment.count` (e.g., `9`) before either commits, potentially causing slight round-robin skew or allowing a provider to reach `11` assignments.
- **Single-Instance SSE Pub/Sub:** `src/lib/sse.js` stores listeners in an in-memory `Set()`. On multi-instance serverless platforms (such as Vercel), a `POST /api/leads` invocation in one function instance will not notify `/api/sse` streams connected to a different instance without an external broker (e.g., Redis Pub/Sub).

---

## 6. Webhook Idempotency

Inspected from `src/app/api/webhook/reset-quota/route.js` and `prisma/schema.prisma`.

### 6.1 Validation & Duplicate Detection Flow
1. **Payload Check:** Extracts `body.idempotencyKey`. If missing/falsy, returns HTTP `400` (`{ success: false, message: "Missing idempotency key" }`).
2. **Atomic Event Recording & Reset:** Inside `prisma.$transaction`:
   - Inserts `idempotencyKey` into `WebhookEvent` (where `idempotencyKey` is the `@id` primary key).
   - Executes `tx.provider.updateMany({ data: { monthlyQuota: 10 } })`.
3. **Duplicate Handling:** If the same `idempotencyKey` arrives again, `tx.webhookEvent.create` throws Prisma `P2002`. The handler catches `P2002` and returns HTTP `200` with `{ success: true, message: "Webhook already processed" }`, skipping the quota reset.

### 6.2 Missing Protections (Honest Assessment)
- **No Signature / Authentication Verification:** The endpoint does not verify an HMAC signature header (e.g., Stripe-style signature) or API secret; any client knowing the URL can invoke it.
- **Quota Reset Discrepancy:** `updateMany` resets `Provider.monthlyQuota` to `10`, which updates `GET /api/dashboard`'s `quotaRemaining` calculation (`provider.monthlyQuota - provider.leadAssignments.length`), but because `POST /api/leads` checks `leadAssignment.count >= 10` rather than `provider.monthlyQuota`, providers who already have `10` rows in `LeadAssignment` remain blocked until assignments are archived or the check is updated.

---

## 7. API Documentation

All routes are unauthenticated in the current implementation.

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| `GET` | `/api/services` | Fetch all available services | None |
| `POST` | `/api/leads` | Create lead & assign up to 3 providers | None |
| `GET` | `/api/dashboard` | Fetch providers with quota & assigned leads | None |
| `GET` | `/api/sse` | Server-Sent Events stream for live updates | None |
| `POST` | `/api/webhook/reset-quota` | Idempotent provider quota reset | None |

### Endpoint Details
- **`GET /api/services`**
  - **Response (`200`):** `[{ "id": 1, "name": "Service 1" }, ...]`
- **`POST /api/leads`**
  - **Request Body (JSON):** `{ "name": "Aarav", "phone": "9876543210", "city": "Delhi", "description": "Need packing", "serviceId": 1 }`
  - **Response (`200`):** `{ "success": true, "lead": { ... }, "assignedProviders": [1, 2, 3] }`
  - **Errors:** `400` (`P2002` duplicate message or `P2003` invalid provider assignment), `503` (`P2028` system busy), `500` (unexpected error).
- **`GET /api/dashboard`**
  - **Response (`200`):** `[{ "id": 1, "name": "Provider 1", "quotaRemaining": 10, "leadsReceived": 0, "leads": [] }]`
- **`GET /api/sse`**
  - **Response (`200`, `text/event-stream`):** Streams `data: {"type":"NEW_LEAD","leadId":12}\n\n` whenever `broadcast()` fires.
- **`POST /api/webhook/reset-quota`**
  - **Request Body (JSON):** `{ "idempotencyKey": "payment-event-123" }`
  - **Response (`200`):** `{ "success": true, "message": "Provider quotas reset successfully" }` or `{ "success": true, "message": "Webhook already processed" }`
  - **Errors:** `400` (`Missing idempotency key`), `500` (`Webhook failed`).

---

## 8. Database Documentation

Verified from `prisma/schema.prisma` and `prisma/migrations/20260524072305_init/migration.sql`.

| Table | Primary Key | Key Columns | Foreign Keys | Unique / Indexes |
|---|---|---|---|---|
| `Service` | `id` (`SERIAL`) | `name` (`TEXT`) | — | `Service_pkey` |
| `Provider` | `id` (`SERIAL`) | `name` (`TEXT`), `monthlyQuota` (`INT`, default `10`) | — | `Provider_pkey` |
| `Lead` | `id` (`SERIAL`) | `name`, `phone`, `city`, `description`, `serviceId` | `serviceId -> Service(id)` (`RESTRICT`/`CASCADE`) | `Lead_pkey`, `Lead_phone_serviceId_key` (`phone, serviceId`) |
| `LeadAssignment` | `id` (`SERIAL`) | `leadId` (`INT`), `providerId` (`INT`) | `leadId -> Lead(id)`, `providerId -> Provider(id)` | `LeadAssignment_pkey`, `LeadAssignment_leadId_providerId_key` (`leadId, providerId`) |
| `AllocationState` | `serviceId` (`INT`) | `lastIndex` (`INT`, default `0`) | `serviceId -> Service(id)` | `AllocationState_pkey` |
| `WebhookEvent` | `idempotencyKey` (`TEXT`) | `createdAt` (`TIMESTAMP(3)`, default `now()`) | — | `WebhookEvent_pkey` |

---

## 9. UI Screenshots

Captured from the live running production build (`next start`) on `http://localhost:3099`.

- **Overview (`/`)**: `docs/screenshots/home.png`
- **Provider Dashboard (`/dashboard`)**: `docs/screenshots/dashboard.png`
- **Request Service (`/request-service`)**: `docs/screenshots/request-service.png`
- **System Test Tools (`/test-tools`)**: `docs/screenshots/test-tools.png`

---

## 10. Testing and Security

### 10.1 Existing Testing Capabilities
The application does not include an automated unit/integration test runner (e.g., Jest, Vitest, or Playwright). Instead, it provides an interactive **`/test-tools`** diagnostic page with three live tests:
1. **Duplicate Lead Prevention:** Submits two identical `(phone, serviceId: 1)` requests and verifies the second returns HTTP `400` via `P2002`.
2. **Concurrent Request Safety:** Fires 3 parallel `POST /api/leads` requests via `Promise.all` to test transaction behavior.
3. **Webhook Idempotency:** Sends `{ idempotencyKey: "payment-event-123" }` to `/api/webhook/reset-quota` to verify single execution and duplicate suppression.

**Verified Build & Lint Checks (December 22, 2026):**
- `npm run lint`: Passed with `0` errors (`1` pre-existing unused `err` warning in `src/app/api/sse/route.js`).
- `npx next build --webpack`: Succeeded cleanly across all 4 app routes and 5 API routes.
- Live HTTP Probe (`next start`): All pages and API endpoints returned `200 OK`.

### 10.2 Security & Validation Posture
- **Input Validation:** Frontend uses HTML5 `required` attributes; backend relies on `Number(body.serviceId)` and Prisma schema/foreign-key errors (`P2003`) without a schema validator like Zod.
- **Authentication & Authorization:** Not implemented. All UI routes and API endpoints (including `/api/webhook/reset-quota` and `/test-tools`) are publicly accessible.
- **Database Security:** Parameterized queries via Prisma ORM protect against SQL injection; Neon connection requires `sslmode=require&channel_binding=require`.

---

## 11. Deployment

- **Platform:** Vercel (Next.js App Router) + Neon PostgreSQL (Pooler endpoint).
- **Environment Variable Required:** `DATABASE_URL` (PostgreSQL connection string with SSL enabled).
- **Repository:** https://github.com/HarshShivhare14/Mini-Lead-Management
- **Live URL:** https://mini-lead-management.vercel.app/
- **Serverless Caveat:** `src/lib/sse.js` uses in-memory `Set` state, which does not synchronize across multiple serverless function instances on Vercel.

---

## 12. Final Summary

### Implemented Features
- Public customer enquiry form (`/request-service`) backed by PostgreSQL & Prisma.
- Database-enforced duplicate lead prevention (`@@unique([phone, serviceId])`).
- Hybrid mandatory + persistent round-robin 3-provider allocation inside `prisma.$transaction`.
- Real-time Provider Dashboard (`/dashboard`) with KPI metrics, quota visualization, search/table views, and SSE auto-refresh.
- Idempotent webhook endpoint (`/api/webhook/reset-quota`) backed by `WebhookEvent`.
- Interactive diagnostic suite (`/test-tools`) with live JSON response inspection.

### Limitations & Recommended Future Improvements
1. **Authentication & RBAC:** Protect `/dashboard`, `/test-tools`, and `/api/webhook/reset-quota` with session/JWT auth and webhook HMAC signature verification.
2. **Row-Level Locking:** Add `SELECT ... FOR UPDATE` or `Serializable` isolation for `AllocationState` updates under high concurrency.
3. **Dynamic Monthly Quotas:** Compare against `provider.monthlyQuota` with a monthly date window on `LeadAssignment` (add `createdAt` to `LeadAssignment`).
4. **Shared Prisma Singleton & Distributed SSE:** Use `src/lib/prisma.js` across all API routes and replace in-memory `sse.js` with Redis Pub/Sub for multi-instance Vercel deployments.
5. **Automated Test Suite:** Add Vitest/Playwright tests for API routes and allocation invariants.
