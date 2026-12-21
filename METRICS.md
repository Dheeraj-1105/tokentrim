# Product & Growth Metrics

TokenTrim is an episodic, high-intent engineering tool—most teams audit their LLM stack once per quarter or after an unexpected API bill spike. Tracking Daily Active Users (DAU) would create vanity noise and reward addictive gimmicks over real financial accuracy.

## 1. North Star Metric

**Qualified Monthly Reports Shared or Saved (`QMRS`)** — defined as the weekly/monthly count of unique analyses with **>= \$250/month in identified savings** where the user either **saves the report by email** or **generates a shareable `/report/[id]` link**.

**Why this metric:**
- It filters out empty/toy test runs (`< \$250/mo` identified savings) and requires a concrete user value signal: the user trusted the calculation enough to save or share it. Either action may lead to a Meterline inquiry or a referral.
- It aligns product quality directly with Meterline's revenue pipeline without optimizing for premature email gating.

## 2. Three Input Metrics Driving the North Star

1. **Optimizer Completion Rate (`% of /optimizer sessions reaching /results`):** Measures whether plain-English AI intake + manual validation friction is low enough for engineers to finish entering workloads.
2. **AI-to-Manual Review Confirmation Rate (`% of /api/intake calls applied to form`):** Measures extraction accuracy and prompt quality; if users discard AI drafts instead of applying them, intake prompts or alias mappings need work.
3. **High-Savings CTA Conversion Rate (`% of > \$1,000/mo reports clicking "Book Meterline capacity call" or submitting work email`):** Measures whether engineering leads trust the optimization breakdown enough to engage Meterline.

## 3. Initial Instrumentation Plan

Proposed instrumentation only; this document does not claim a deployed analytics pipeline or measured conversion rates. Deduplicate completed analysis sessions using privacy-safe identifiers.

Instrument first using lightweight, privacy-safe server events and database timestamps (no invasive session replay or raw prompt logging):
- Log server-side counts on `POST /api/intake` (success vs fallback reason), `POST /api/reports` (tier bucket: `low_savings`, `standard`, `high_savings`), and `POST /api/leads` (conversion by spend band).
- Track client funnel transitions (`/optimizer` -> `Confirm AI Draft` -> `/results` -> `Share / Book Call`) via privacy-respecting event counters (Vercel Analytics or lightweight first-party event endpoint).

## 4. Pivot Thresholds (When to Change Direction)

- **If Optimizer Completion Rate < 20% after 200 visitors:** Token input friction is still too high; prioritize CSV usage import from OpenAI/Anthropic billing exports before any new features.
- **If AI-to-Manual Confirmation Rate < 50%:** Groq extraction heuristics are mis-mapping models or token defaults; audit failed/discarded mappings and tighten few-shot aliases in `src/lib/ai/prompts.ts`.
- **If QMRS >= 30/month but High-Savings Booked Call Rate < 5%:** Engineers trust the savings math for DIY fixes (downgrades/caching) but do not see sufficient incremental value in Meterline's 20% capacity pitch; pivot the high-savings CTA toward a self-serve routing gateway benchmark rather than a sales call.
