# TokenTrim — Implementation Plan

## 1. Product Overview
**TokenTrim** (by fictional company **Meterline**) is an AI-powered LLM Cost Optimizer and lead-generation SaaS web application. It enables developers, engineering leads, and startup founders to describe their LLM workloads in plain English or structured form, receive an instant deterministic cost breakdown and optimization recommendations (model downgrades, prompt caching, batch pricing, model routing, and Meterline committed-capacity discounts), save/email reports, and share sanitized public report URLs with dynamic Open Graph previews.

## 2. System Architecture & Tech Stack
- **Frontend**: Next.js (App Router), React, TypeScript (strict), Tailwind CSS, custom accessible UI primitives (inspired by shadcn/ui patterns with Radix/accessible semantics), Lucide React icons, Recharts, React Hook Form + Zod.
- **Backend**: Next.js Route Handlers (`/api/intake`, `/api/reports`, `/api/reports/[id]`, `/api/leads`, `/api/price-alerts`), server-side TypeScript.
- **Database**: Supabase PostgreSQL (`reports`, `leads`, `price_alerts`, `rate_limits`, `daily_llm_usage`) with SQL migrations, RLS enabled, service-role server-side access, and atomic RPCs for rate limiting and daily budget reservation.
- **AI Intake**: Groq API (server-side only) using a supported structured-JSON-capable model + Zod validation. Used strictly for extracting workload parameters from natural language—never for math, pricing, or model recommendations.
- **Email**: Resend transactional email service with HTML + plain-text fallback.
- **Testing & CI**: Vitest + React Testing Library, ESLint, `tsc --noEmit`, GitHub Actions (`.github/workflows/ci.yml`).

## 3. External Services & Environment Variables
- `NEXT_PUBLIC_APP_URL`: Canonical base URL for OG images and share links.
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: Server-side database persistence, rate limits, and daily budget accounting.
- `GROQ_API_KEY`, `GROQ_MODEL`: Plain-English intake extraction.
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`: Transactional report emails.
- `METERLINE_BOOKING_URL`: Configurable consultation booking link for high-savings leads (`>$1,000/mo`).
- `LLM_DAILY_BUDGET_USD`: Daily ceiling (default `4.50`, hard-capped <= `5.00`).
- `RATE_LIMIT_SECRET`: HMAC salt for hashing client IP addresses before persisting rate-limit records.

## 4. Technical Risks & Mitigations
1. **Double-counting optimization levers**:
   - *Mitigation*: Evaluate mutually compatible scenario trees in a strict order (Baseline -> Existing-model levers -> Full replacement + compatible levers -> Partial routing + compatible levers -> Meterline 20% committed capacity on top), ensuring `totalSavings = baselineCost - optimizedCost` and incremental lever breakdown sums identically to `totalSavings`.
2. **LLM daily spend exceeding $5/day**:
   - *Mitigation*: Atomic database reservation (`reserve_llm_budget`) of worst-case token cost *before* calling Groq, fail-closed when budget DB is unavailable or exhausted, strict 2,000-char input limit, bounded `max_tokens`, and 10s request timeout.
3. **Unverified or hallucinated pricing/quality data**:
   - *Mitigation*: Source all prices from official provider pages via live verification; store single-source-of-truth versioned catalog in `src/data/models.ts` synchronized with `PRICING_SOURCES.md`; back quality tiers in `MODEL_TIERS.md` with public benchmarks/docs.
4. **Missing credentials during local dev / CI**:
   - *Mitigation*: Manual calculator, deterministic cost engine, and local storage persistence operate 100% client/server without external keys. DB/AI/Email endpoints degrade gracefully with clear status messages, and unit tests use isolated deterministic fixtures.
5. **PII leakage on public `/report/[id]`**:
   - *Mitigation*: Separate `leads` table from `reports`; sanitize workload labels on report creation/display; never store or return email, company name, or raw AI description on public endpoints.

## 5. Phased Execution Plan
- **Phase 1 — Foundation**: Initialize Next.js, TypeScript, Tailwind, Vitest, ESLint, design tokens, `.env.example`, `.gitignore`, `.github/workflows/ci.yml`.
- **Phase 2 — Research & Data**: Verify official pricing across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (hosted Llama); create `src/data/models.ts`, `src/data/quality-tiers.ts`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`.
- **Phase 3 — Cost Engine**: Build pure TypeScript deterministic modules (`current-cost.ts`, `model-selection.ts`, `caching.ts`, `batching.ts`, `routing.ts`, `committed-capacity.ts`, `optimizer.ts`) + comprehensive unit tests.
- **Phase 4 — Frontend**: Build landing page (`/`), optimizer (`/optimizer`), results dashboard (`/results`), `/methodology`, `/pricing-sources`, `/privacy`, responsive charts, localStorage persistence.
- **Phase 5 — AI Integration**: Build `src/lib/ai/` + `/api/intake`, centralized prompts in `src/lib/ai/prompts.ts`, Zod extraction schema, inferred-field review UI, timeout & manual fallback, rate-limiting & atomic budget reservation, `PROMPTS.md`.
- **Phase 6 — Database & Email**: Create Supabase SQL migrations (`supabase/migrations/`), server-side DB helpers, `/api/reports`, `/api/leads`, `/api/price-alerts`, Resend HTML/text email template.
- **Phase 7 — Sharing**: Build `/report/[id]`, `/report/[id]/opengraph-image.tsx`, Twitter/X metadata, copy/native share actions, server-side report recalculation/validation.
- **Phase 8 — QA**: Run Vitest, `tsc --noEmit`, ESLint, `next build`, verify user flows and privacy guarantees.
- **Phase 9 — Documentation**: Finalize all 13 root Markdown files (marking personal/user-dependent fields honestly without fabrication).
- **Phase 10 — Deployment Prep**: Verify Vercel readiness, audit `.env.example`, provide setup instructions and demo script.
