# Build Log

> **Note:** Update each daily entry with your actual hours worked, commits made on that calendar date, and genuine learnings across the 6-day assignment window.

## Day 1 — 2026-12-19
**Hours worked:** [Developer to enter actual hours]
**Shipped today:** Initialized Next.js 16 + TypeScript + Tailwind v4 foundation, CI workflow (`.github/workflows/ci.yml`), verified 23-model catalog across 6 providers (`src/data/models.ts`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`), pure deterministic cost engine (`src/lib/engine/*`) with double-counting prevention, 26 Vitest tests, full frontend (`/`, `/optimizer`, `/results`, `/report/[id]`, `/pricing-sources`, `/methodology`, `/privacy`), Groq structured intake + atomic daily `$4.50` (`$5.00` ceiling) budget RPC, Supabase SQL migration, Resend email template, and dynamic OG image route.
**Learned:** `eslint-config-next@16.5.3` includes React Compiler lint rules (`react-hooks/set-state-in-effect` and `react-hooks/incompatible-library`), which caught synchronous `setState` in `useEffect` and `form.watch()` in React Hook Form; switching to `useSyncExternalStore` and `useWatch` resolved both cleanly. Also verified that DeepSeek retired `deepseek-chat`/`deepseek-reasoner` aliases in favor of V4 models (`deepseek-v4-pro`, `deepseek-flash`) with Peak vs Off-Peak rates.
**Stuck on:** Awaiting live Supabase, Groq, and Resend credentials to run end-to-end tests against external services and deploy to Vercel.
**Tomorrow:** Provision Supabase project, apply `supabase/migrations/202612190001_initial_schema.sql`, configure Groq & Resend keys, test live AI intake prompts, and begin customer interviews.

## Day 2 — YYYY-MM-DD
**Hours worked:** [Pending]
**Shipped today:** [Pending — live Supabase/Groq/Resend integration tests, prompt tuning experiments documented in PROMPTS.md]
**Learned:** [Pending]
**Stuck on:** [Pending]
**Tomorrow:** [Pending]

## Day 3 — YYYY-MM-DD
**Hours worked:** [Pending]
**Shipped today:** [Pending — Customer Conversation #1 & #2, product refinements based on real user feedback]
**Learned:** [Pending]
**Stuck on:** [Pending]
**Tomorrow:** [Pending]

## Day 4 — YYYY-MM-DD
**Hours worked:** [Pending]
**Shipped today:** [Pending — Customer Conversation #3, mobile responsiveness & Lighthouse accessibility/performance audit]
**Learned:** [Pending]
**Stuck on:** [Pending]
**Tomorrow:** [Pending]

## Day 5 — YYYY-MM-DD
**Hours worked:** [Pending]
**Shipped today:** [Pending — Vercel production deployment, Resend domain verification, live OG card & Twitter/X preview checks]
**Learned:** [Pending]
**Stuck on:** [Pending]
**Tomorrow:** [Pending]

## Day 6 — YYYY-MM-DD
**Hours worked:** [Pending]
**Shipped today:** [Pending — Capture 3+ live deployment screenshots into `public/screenshots/`, record demo walkthrough video, finalize `RETRO.md`, `BUILD_LOG.md`, and `README.md` links]
**Learned:** [Pending]
**Stuck on:** [Pending]
**Tomorrow:** Submission complete.
