# TokenTrim — AI-Powered LLM Cost Optimizer

**TokenTrim** (built for fictional company **Meterline**) helps developers, engineering leads, and startup founders audit their Large Language Model API spend and uncover concrete savings while making modeled quality constraints and trade-offs explicit. Users can describe workloads in plain English or enter parameters manually, inspect a deterministic breakdown across model downgrades, prompt caching, batch pricing, and intelligent routing, and share sanitized public savings reports.

-## Live Demo

- **Live Application:** https://tokentrim-two-tau.vercel.app/
- **GitHub Repository:** https://github.com/Dheeraj-1105/tokentrim

-## Screenshots

### Landing Page
![Landing Page](public/screenshots/01-landing.png)

### Workload Configuration
![Workload Configuration](public/screenshots/02-optimizer.png)

### AI Extraction
![AI Extraction](public/screenshots/03-ai-extraction.png)

### Results Dashboard
![Results Dashboard](public/screenshots/04-results.png)

### Shareable Report
![Shareable Report](public/screenshots/05-shared-report.png)


## Lighthouse Audit

Mobile audit conducted on December 21, 2026
against the production landing page.

| Category | Score |
|---|---:|
| Performance | 100/100 |
| Accessibility | 100/100 |
| Best Practices | 100/100 |
| SEO | 100/100 |

![Lighthouse Results](public/screenshots/lighthouse.webp.png)
---

## Key Features

- **Plain-English AI Intake (`/optimizer`)**: Server-side Groq JSON extraction converts natural language into editable workload drafts with `From prompt` / `Inferred` / `Uncertain` badges, strict Zod catalog validation, and full manual fallback when AI is disabled or budgeted out.
- **30 Catalog Entries Across 6 Providers (18 GA recommendation targets) (`/pricing-sources`)**: OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, and Groq (hosted open-weight), including context thresholds, cache write/read pricing, and batch stacking rules.
- **Deterministic Cost Engine (`src/lib/engine/`)**: Pure TypeScript calculations with zero LLM involvement in math, preventing double-counting across model downgrades, partial routing, prompt caching, batch APIs, and Meterline's assumed 20% committed-capacity discount.
- **Report Email & Price Alerts**: Opt-in report email delivery and stored price-alert subscriptions. An automated provider-price monitoring and alert delivery service is not implemented. Resend test-sender delivery is limited until an authorized sending domain is verified.
- **Shareable Public Reports (`/report/[id]`)**: Sanitized PostgreSQL snapshots with dynamic `ImageResponse` Open Graph cards and Twitter/X metadata—strictly excluding emails, company names, and raw descriptions.
- **Abuse & Cost Safety**: Persistent per-IP rate limiting (`rate_limits` RPC) and atomic worst-case daily LLM budget reservations (`$4.50/day` default, `$5.00/day` hard ceiling) that fail closed if accounting is unavailable.

---

## Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Lucide React, Recharts, React Hook Form, Zod v4
- **Backend**: Next.js Route Handlers (`/api/intake`, `/api/reports`, `/api/reports/[id]`, `/api/leads`, `/api/price-alerts`)
- **Database**: Supabase PostgreSQL with RLS & PL/pgSQL atomic RPCs
- **AI & Email**: Groq SDK (`openai/gpt-oss-20b` default; allowlisted `openai/gpt-oss-120b` alternative), Resend
- **Testing & CI**: Vitest (29 tests), ESLint, TypeScript `tsc --noEmit`, GitHub Actions

---

## Quick Start

### 1. Install Dependencies

```bash
npm ci
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in values:

```bash
cp .env.example .env.local  # PowerShell: Copy-Item .env.example .env.local
```

| Variable | Required For | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Share links, OG cards, emails | Canonical URL (e.g. `http://localhost:3000` or Vercel URL) |
| `SUPABASE_URL` | Persistence, rate limits, budget | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side DB access | Server-only Supabase service role key |
| `GROQ_API_KEY` | Plain-English AI intake | Groq API key (manual calculator works without it) |
| `GROQ_MODEL` | Plain-English AI intake | Defaults to `openai/gpt-oss-20b` (must be available to your Groq account) |
| `RESEND_API_KEY` | Report email delivery | Resend API key |
| `RESEND_FROM_EMAIL` | Report email delivery | Verified sender address in Resend |
| `METERLINE_BOOKING_URL` | High-savings (`>$1,000/mo`) CTA | Consultation booking link |
| `LLM_DAILY_BUDGET_USD` | Daily AI spend safety | Defaults to `4.50` (hard-clamped `<= 5.00`) |
| `RATE_LIMIT_SECRET` | Privacy-safe IP hashing | Random 32+ char secret for HMAC-SHA256 IP keys |

### 3. Database Setup (Supabase)

1. Create a Supabase project.
2. Apply the migrations in order using Supabase SQL Editor or `supabase db push`:
   - [Initial schema](supabase/migrations/202612190001_initial_schema.sql)
   - [Restrict budget RPC](supabase/migrations/202612200001_restrict_budget_rpc.sql)
   - [Grant server table access](supabase/migrations/202612200002_grant_server_table_access.sql)
3. Verify RLS is enabled on all 5 tables (`reports`, `leads`, `price_alerts`, `rate_limits`, `daily_llm_usage`) and RPC functions (`check_and_increment_rate_limit`, `reserve_llm_budget`, `reconcile_llm_budget`) are created.

### 4. Run Locally & Test

```bash
npm run dev        # Start local development server
npm run test       # Run all 29 Vitest automated tests
npm run typecheck  # Run TypeScript strict validation
npm run lint       # Run ESLint
npm run build      # Build production bundle
```

### 5. Deploy to Vercel

1. Push repository to GitHub (`main` branch runs CI checks automatically).
2. Import project in Vercel, add all environment variables from `.env.example`, and set `NEXT_PUBLIC_APP_URL` to your production domain.
3. Deploy and verify `/`, `/optimizer`, `/results`, `/pricing-sources`, `/methodology`, and `/report/[id]` Open Graph previews.

---

## Verification status (2026-12-20)

Local checks: 29/29 tests passed (15 engine, 5 validation, 9 security/AI); typecheck, lint and production build passed. Live local Groq intake, Supabase sharing, email and price-alert signup were manually tested. Production deployment, public CI results, Lighthouse scores, demo and screenshots still require verification. Customer interviews and five-distinct-day Git history are incomplete. API keys and the service-role key belong only in server-side environment variables; never commit `.env.local`.

## Decisions

1. **Scenario-tree optimization instead of additive lever discounts:** Computing caching, batching, and model downgrades independently against the original cost and summing them double-counts savings (for example, claiming caching savings on a model you just replaced). Evaluating four complete scenarios in strict order guarantees `sum(leverBreakdown) === currentCost - optimizedCost` and enforces provider-specific stacking rules.
2. **Groq restricted strictly to field extraction with human-in-the-loop review:** Keeping AI completely out of pricing and financial math eliminates hallucinated dollar figures. Requiring users to inspect `From prompt` / `Inferred` / `Uncertain` badges before calculating builds engineering trust and ensures 100% functionality when AI is disabled.
3. **Fail-closed atomic PostgreSQL budget reservation over in-memory counters:** Serverless functions on Vercel do not share memory across instances. Using an atomic `INSERT ... ON CONFLICT DO UPDATE` RPC in Supabase (`reserve_llm_budget`) before calling Groq prevents concurrent requests from exceeding the \$5.00/day safety ceiling, even under burst traffic.
4. **Recommendation eligibility separate from historical cost modeling:** Older or restricted models can represent an existing workload but are excluded as new recommendation targets. This makes estimates more actionable at the cost of potentially excluding a customer-specific negotiated deal.
5. **Server-side report recalculation and separate `leads` table:** Client-submitted savings figures are never trusted when saving a public `/report/[id]`. `POST /api/reports` replaces caller-supplied workload names and IDs and re-runs `optimizeWorkloads()` server-side, while `leads` lives behind RLS in a separate table so public share links can never leak PII.
