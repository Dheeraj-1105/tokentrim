# TokenTrim System Architecture

## 1. System Architecture Diagram

```mermaid
flowchart TD
    U[Visitor Browser] -->|1. Plain-English or Manual Form| OPT[/optimizer Client UI/]
    OPT -->|Persist drafts| LS[(Browser localStorage)]
    OPT -->|POST /api/intake| INTAKE[/api/intake Route Handler/]

    subgraph Security & Cost Guards
        INTAKE -->|HMAC IP Check| RL[(Supabase rate_limits RPC)]
        INTAKE -->|Atomic Worst-Case Reserve| DB[(Supabase daily_llm_usage RPC)]
    end

    INTAKE -->|Structured JSON Prompt| GROQ[Groq API]
    GROQ -->|JSON Response + Usage| INTAKE
    INTAKE -->|Zod Schema + Catalog Validation| OPT
    OPT -->|User Reviews & Confirms| RES[/results Dashboard/]

    RES -->|Pure TypeScript| ENGINE[Deterministic Cost Engine]
    ENGINE -->|Reads| CAT[Verified Model Catalog & Quality Tiers]

    RES -->|POST /api/reports| REP[/api/reports Route Handler/]
    REP -->|Sanitize + Server Recalculate| REPDB[(Supabase reports)]

    RES -->|POST /api/leads| LEADS[/api/leads Route Handler/]
    LEADS -->|Store Contact| LEADDB[(Supabase leads)]
    LEADS -->|Send HTML/Text Email| RESEND[Resend API]

    VIS2[Shared Link Visitor] -->|GET /report/:id| PUB[/report/id SSR + Dynamic OG Image/]
    PUB -->|Sanitized Snapshot Only| REPDB
```

## 2. Component Responsibilities

- **Presentation Layer (`src/app/**`, `src/components/**`)**: Next.js App Router pages and responsive UI. Server Components handle landing content, transparency pages (`/pricing-sources`, `/methodology`, `/privacy`), and public report snapshots (`/report/[id]`). Client Components handle dynamic multi-workload forms, AI draft review badges, `localStorage` persistence, and lazy-loaded Recharts visualizations.
- **Deterministic Cost Engine (`src/lib/engine/**`)**: Pure, side-effect-free TypeScript functions computing baseline spend, task-aware model downgrades, prompt caching, async batch pricing, partial model routing, and Meterline's assumed 20% committed capacity discount. Independent of React, HTTP, and database layers.
- **Verified Data Layer (`src/data/models.ts`, `src/data/quality-tiers.ts`)**: Single versioned source of truth (`2026-12-20.v2`) holding 30 catalog entries, including 18 generally available recommendation targets across 6 providers, context thresholds, cache rules, batch stacking flags, and task-specific quality tiers.
- **AI Extraction Layer (`src/lib/ai/**`)**: Server-only Groq SDK integration constrained strictly to parsing untrusted plain-English workload text into Zod-validated JSON drafts. Never computes pricing or recommendations.
- **Security & Database Layer (`src/lib/security/**`, `src/lib/database/**`)**: Supabase service-role client, HMAC-hashed IP rate limiter, fail-closed atomic daily LLM budget reservation (`$4.50/day` default, `$5.00/day` hard ceiling), and PII sanitization for public reports.
- **Email Layer (`src/lib/email/resend.ts`)**: Responsive HTML + plain-text transactional email builder with graceful error reporting.

## 3. End-to-End Data Flow (Plain-English Input to Final Report)

1. User enters plain-English text (<= 2,000 chars) on `/optimizer` and submits to `POST /api/intake`.
2. `/api/intake` checks payload size (<= 8 KB), validates length with Zod, verifies `GROQ_API_KEY`, enforces per-IP rate limit (5 req/min, fail-closed), and atomically reserves worst-case request cost in `daily_llm_usage`.
3. Server calls Groq with `response_format: { type: "json_object" }`, `max_completion_tokens: 4096`, `temperature: 0.1`, `reasoning_effort: "low"` and SDK retries disabled, and a 10-second `AbortController` timeout.
4. Response is parsed and validated against `ExtractedIntakeResponseSchema` (strict catalog model IDs and provider alignment). Token usage reconciles `daily_llm_usage`.
5. Client displays extracted workloads with `From prompt` / `Inferred` / `Uncertain` badges. User must edit/confirm before applying to the manual form.
6. Submitting the form saves validated workloads to `localStorage` and navigates to `/results`, where `optimizeWorkloads()` computes the deterministic report.
7. Clicking **Share** or **Save & Email** posts raw workloads to `POST /api/reports`, which sanitizes labels, **recalculates** the optimization report server-side, stores the snapshot in `reports`, and returns `/report/[uuid]`.

## 4. Technology Selection Justification

- **Next.js App Router + TypeScript (strict)**: Unifies SSR public reports, dynamic `ImageResponse` OG cards, and API Route Handlers in one deployable Vercel artifact with end-to-end type safety.
- **Tailwind CSS + Lucide + Recharts**: Enables custom, lightweight SaaS financial aesthetics without heavy prebuilt dashboard bloat, aiming to improve mobile Lighthouse performance via `next/dynamic` chart splitting.
- **Supabase PostgreSQL**: Provides durable relational constraints, RLS isolation between `reports` and `leads`, and atomic PL/pgSQL RPCs (`FOR UPDATE` row locking via `INSERT ... ON CONFLICT`) for concurrent budget safety.
- **Groq API**: Structured JSON extraction is bounded by a 10-second timeout and conservative per-call reservation. Real latency varies; production latency has not yet been benchmarked.
- **Resend**: Clean TypeScript SDK, reliable deliverability, and simple domain verification for transactional report links.

## 5. Database Schema & API Endpoints

Defined in [initial schema](supabase/migrations/202612190001_initial_schema.sql), with server-only RPC and table grants hardened in the two December 20 migrations:
- `reports`: `id (uuid)`, `pricing_catalog_version`, `sanitized_workloads (jsonb)`, `calculated_results (jsonb)`, `assumptions (jsonb)`, `created_at`.
- `leads`: `id (uuid)`, `report_id (FK -> reports.id)`, `email`, `company_name`, `role`, `monthly_spend_band`, `marketing_consent`, `email_sent`, `email_error`, `created_at`. Unique `(report_id, email)`.
- `price_alerts`: `id (uuid)`, `email`, `report_id (FK nullable)`, `watched_models (jsonb)`, `consent`, `created_at`.
- `rate_limits`: `(rate_key, window_start)` primary key with `request_count`.
- `daily_llm_usage`: `usage_date (date)` primary key with `reserved_usd`, `actual_usd`, `request_count`.

API Route Handlers:
- `POST /api/intake`: Rate-limited, budget-guarded Groq JSON workload extraction.
- `POST /api/reports`: Sanitizes workloads, recalculates savings server-side, persists public snapshot.
- `GET /api/reports/[id]`: Returns sanitized public report snapshot (zero PII).
- `POST /api/leads`: Stores lead separately from public reports and triggers Resend email.
- `POST /api/price-alerts`: Stores explicit opt-in for stack price-drop notifications.

## 6. Optimization Algorithm & Discount Interaction Rules

To guarantee **zero double-counting**, `optimizeWorkload()` evaluates four mutually compatible scenarios rather than summing independent discounts against baseline:

1. **Scenario 1 (Baseline)**: Exact current monthly cost using verified input/output rates and long-context thresholds (e.g., Gemini 2.5 Pro > 200K, Haiku 5.5 > 100K).
2. **Scenario 2 (Current Model + Levers)**: Evaluates prompt caching (only when `prefixTokens >= minCacheTokens` and volume-scaled hit rate yields net savings after cache writes and Gemini hourly storage) and batch pricing (only on `batchEligiblePct` for batch-supported models).
3. **Scenario 3 (Full Replacement + Levers)**: Filters `MODEL_CATALOG` by `isModelEligibleForWorkload()` (task-specific quality tier + context/output window), and generally available recommendation status, then runs compatible caching and batching strictly on the *replacement* model's pricing.
4. **Scenario 4 (Partial Routing + Levers)**: Routes a task-specific share of routine traffic (e.g., 80% for classification, 25% for agentic) to a compact target model while keeping hard requests on the current model, applying caching/batching independently to each slice.

**Discount Stacking Rules:**
- The versioned catalog models stacking for eligible Anthropic Message Batch and selected Gemini models (`batchStacksWithCaching: true`); check each individual model flag.
- Non-stacking models segment eligible batch traffic separately from real-time cached traffic.
- DeepSeek has no Batch API (`batchSupported: false`).
- Meterline's assumed 20% committed-capacity discount is computed separately on top of `optimizedMonthlyCost` and never mixed into core technical lever totals.
- Telescopic invariant: `modelDowngradeSavings + routingSavings + promptCachingSavings + batchPricingSavings === currentMonthlyCost - optimizedMonthlyCost`.

## 7. AI Cost, Latency, Failure Handling & Privacy

- **Cost Safety**: `reserve_llm_budget` reserves worst-case request cost (32,768-input-token and 4,096-output-token conservative bounds at $0.75/$1.00 per million, or $0.028672 per reservation) *before* calling Groq against a UTC daily cap (`$4.50` default, hard-clamped `<= $5.00`). Fails closed if Supabase is unreachable.
- **Request safeguards**: Only approved GPT-OSS 20B/120B intake models can be called. Check bounded prompt size before sending and disable SDK retries. Rate limits and budget accounting fail closed if the persistent store is unavailable; reconcile complete usage metadata against the original UTC reservation date, retain the reservation when usage is unknown.
- **Latency Management**: 10s `AbortController` timeout on Groq; deterministic engine runs locally without a network call; Recharts lazy-loaded via `next/dynamic`.
- **Failure Handling**: Missing API keys, timeouts, invalid JSON, Zod rejections, or exhausted budgets display clear fallback notices while keeping manual calculation 100% functional.
- **Privacy & Security**: RLS enabled on all Supabase tables with zero `anon` policies; `SUPABASE_SERVICE_ROLE_KEY` server-only; client IPs HMAC-hashed; caller-supplied workload names and IDs are replaced before public persistence; contact records stay separate. Raw descriptions are not persisted in public snapshots. Rate-limit and budget metadata is stored separately.

## 8. Scaling to 10,000 Reports per Day

At 10,000 reports/day (~7 reports/min average; assume a hypothetical 50 reports/min peak), the current architecture hits three bottlenecks that I would evolve as follows:
1. **Rate limiting & budget locks**: Hot-row contention on a single daily `daily_llm_usage` row in Postgres under spikes. Consider a durable, atomic Redis limiter for per-IP windows and keep a single authoritative, fail-closed atomic budget ledger. Do not rely on an eventually consistent flush to enforce a hard spend cap; preserve reservations on unknown usage and reconcile against their original UTC date.
2. **Deterministic computation & caching**: Cache identical `(catalogVersion, normalizedWorkloadsHash)` report payloads or avoid redundant DB writes by deduplicating identical snapshots.
3. **OG image generation**: Vercel's edge `ImageResponse` works well up to moderate traffic, but at 10K viral shares/day, enable immutable `Cache-Control: public, max-age=31536000, immutable` on `/report/[id]/opengraph-image` since report snapshots are immutable per UUID.
4. **Queueing emails**: Decouple Resend API latency from `POST /api/leads` using an async queue (e.g., Upstash QStash or Inngest) with exponential backoff retries.
