# TokenTrim — Requirements Traceability Checklist

| ID | Requirement | Target Artifact / Route | Status |
|---|---|---|---|
| REQ-01 | Next.js App Router + strict TS + Tailwind + Lucide + Recharts + RHF + Zod | `package.json`, `tsconfig.json` | Implemented & Verified |
| REQ-02 | Primary routes: `/`, `/optimizer`, `/results`, `/report/[id]`, `/pricing-sources`, `/methodology`, `/privacy` | `src/app/**/page.tsx` | Implemented & Verified |
| REQ-03 | API routes: `/api/intake`, `/api/reports`, `/api/reports/[id]`, `/api/leads`, `/api/price-alerts` | `src/app/api/**/route.ts` | Implemented (DB/AI/Email require env credentials) |
| REQ-04 | 6+ providers (OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Groq Llama), 18+ verified models (23 total) | `src/data/models.ts`, `PRICING_SOURCES.md` | Implemented & Verified |
| REQ-05 | Task-specific quality tiers backed by official docs/benchmarks | `src/data/quality-tiers.ts`, `MODEL_TIERS.md` | Implemented & Verified |
| REQ-06 | Multi-workload input form with add/remove/duplicate/reset/sample/sliders/localStorage | `src/components/workloads/` | Implemented & Verified |
| REQ-07 | Plain-English AI intake via Groq JSON mode + Zod + inferred-field review + fallback | `src/lib/ai/`, `src/app/api/intake/route.ts`, `PROMPTS.md` | Implemented (unit tested; live Groq awaiting key) |
| REQ-08 | Deterministic cost engine (current, downgrade, caching, batch, routing, 20% Meterline, no double-count) | `src/lib/engine/*.ts` | Implemented & Verified |
| REQ-09 | Results dashboard with headline stats, Recharts charts, top-3 table, conditional CTAs | `src/components/results/`, `src/app/results/page.tsx` | Implemented & Verified |
| REQ-10 | Supabase PostgreSQL schema (`reports`, `leads`, `price_alerts`, `rate_limits`, `daily_llm_usage`) | `supabase/migrations/` | Implemented (awaiting Supabase project provisioning) |
| REQ-11 | Resend transactional email with HTML + text fallback and verified link | `src/lib/email/` | Implemented (awaiting Resend API key & verified sender) |
| REQ-12 | Abuse protection: per-IP rate limits, <=2000 char input, atomic <=$4.50/day ($5 cap) fail-closed | `src/lib/security/` | Implemented & Unit Tested |
| REQ-13 | Public shareable `/report/[id]` sanitized of PII + dynamic OG image + Twitter/X metadata | `src/app/report/[id]/` | Implemented & Built |
| REQ-14 | Automated tests (26 tests covering engine, double-counting, AI Zod, budget safety, privacy) | `tests/*.test.ts`, `TESTS.md` | Implemented & Verified |
| REQ-15 | GitHub Actions CI (lint, typecheck, test, build) | `.github/workflows/ci.yml` | Implemented |
| REQ-16 | All 13 mandatory root Markdown files with exact names & constraints | Root `*.md` | Implemented (user-dependent items marked honestly) |
