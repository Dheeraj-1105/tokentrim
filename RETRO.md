# Retrospective

> **Developer Review Required:** Drafts for Sections 1, 2, 3, and 4 reflect technical events from the build so far. Please expand/personalize them with your own voice, add live prompt test failures in Section 3 once tested against your `GROQ_API_KEY`, and complete Section 5 with your honest personal self-ratings before submission. Each final section must be **150–400 words**.

## 1. The Hardest Bug Encountered, Diagnosis, and Solution

During Phase 8 lint verification, `eslint` (`eslint-config-next@16.5.3` with React Compiler rules enabled) flagged a hard error in `src/components/results/results-client-view.tsx` (`react-hooks/set-state-in-effect`) and a compiler bailout warning in `src/components/workloads/workload-form.tsx` (`react-hooks/incompatible-library`). Because `/results` reads saved workload configurations from browser `localStorage`, our initial implementation initialized state as `null` on SSR and then called `setWorkloads(stored); setReady(true);` inside a `useEffect` on mount to prevent Next.js hydration mismatches. React 19's compiler lint rule flagged synchronous `setState` inside `useEffect` as an anti-pattern that triggers double-pass cascading renders. In parallel, `form.watch("workloads")` from React Hook Form returned an unmemoizable function reference.

To diagnose and fix both without disabling ESLint rules, we replaced the mount-effect `setReady` pattern with React's native `useSyncExternalStore` hook (`() => true` on client, `() => false` on server) and derived `workloads` via `useMemo` when `isClient` becomes `true`. On the optimizer form, we replaced `form.watch("workloads")` with React Hook Form's compiler-safe `useWatch({ control: form.control, name: "workloads" })`. Re-running `npm run lint` passed with zero errors and zero warnings while preserving clean SSR hydration.

*(Expand with any additional bugs encountered during live Supabase/Groq/Vercel integration to reach 150–400 words.)*

## 2. A Decision Reversed During Development and Why

Initially, we considered passing raw `localStorage` report totals or client-computed `AggregatedOptimizationReport` objects directly to `POST /api/reports` when creating a shareable `/report/[id]` link, reasoning that it would avoid duplicating the calculation on the server. However, while designing the public report trust boundary and database layer, we realized two problems with trusting client-submitted calculations: (1) any caller could POST fabricated savings numbers to generate misleading public OG cards under TokenTrim's domain, and (2) stale or corrupted browser state could persist mismatched `leverBreakdown` totals that failed our `sum(levers) === current - optimized` invariant.

We reversed that decision and kept `src/lib/engine/` strictly pure TypeScript so both client UI (`/results`) and server route handlers (`POST /api/reports`) execute the exact same `optimizeWorkloads()` function. Now `POST /api/reports` accepts only validated `WorkloadInput[]`, sanitizes labels via `sanitizeWorkloadsForPublicReport()`, and recalculates every number server-side before writing to Supabase. This ensures public reports and transactional emails can never display forged or out-of-sync figures.

*(Expand with final deployment/product observations to reach 150–400 words.)*

## 3. Intake Prompt Evolution (Failed Input & Fix)

*(Pending live `GROQ_API_KEY` testing: run at least 5 real messy plain-English inputs against `/api/intake` once your Groq key is configured, record an actual failed/unexpected input and how you updated `src/lib/ai/prompts.ts` or `src/schemas/intake.ts` to fix it, and update both `PROMPTS.md` and this section to 150–400 words.)*

**Current Design Baseline:** In `src/lib/ai/prompts.ts`, early schema design uncovered that an LLM parsing `"GPT-4-class"` or `"Llama 70B"` without explicit catalog IDs would invent aliases like `"gpt-4-turbo"` or `"llama3-70b"` that fail `getModelById()` lookup. We added an explicit `ALLOWED PROVIDER AND MODEL IDENTIFIERS` table plus `COMMON ALIAS MAPPING RULES` directly into `INTAKE_SYSTEM_PROMPT` and paired it with strict Zod `superRefine` validation checking both `modelId` existence and `model.provider === data.provider`.

## 4. AI Coding Tools Used, Responsibilities, Limitations & Caught Mistake

**Tools Used:** Antigravity AI coding assistant (Gemini Hydrogen) was used for initial scaffolding, TypeScript interface design, deterministic engine implementation, Tailwind UI components, and Vitest test authoring, while official provider pricing pages were verified via live web search (`search_web`) prior to writing `src/data/models.ts`.

**What Was Not Trusted Blindly:** Pricing figures, cache thresholds, and peer-dependency compatibility were never accepted from memory. Specifically, when checking `npm view` for latest packages, `typescript` resolved to `7.1.2`, which would have broken `eslint-config-next@16.5.3` (`peerDependencies: typescript >=4.8.4 <6.1.0`). Checking peer dependencies before writing `package.json` caught that incompatibility upfront and pinned `typescript` to `^5.9.3`. Similarly, every lever calculation in `src/lib/engine/` was verified with explicit hand-calculated assertions in `tests/cost-engine.test.ts`.

*(Personalize with your own review notes and any additional manual catches during Days 2–6 to reach 150–400 words.)*

## 5. Self-Rating (1–10) with Reasoning

*(Developer to complete honestly after finishing the 6-day build; each rating requires one genuine sentence of reasoning, 150–400 words total):*

- **Discipline:** [X/10] — [Pending developer reasoning]
- **Code Quality:** [X/10] — [Pending developer reasoning]
- **Design Sense:** [X/10] — [Pending developer reasoning]
- **Problem-Solving:** [X/10] — [Pending developer reasoning]
- **Product Thinking:** [X/10] — [Pending developer reasoning]
