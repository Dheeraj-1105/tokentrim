# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 0 
**Shipped today:** No deliverable recorded.
**Learned:** —
**Stuck on:** Did not start implementation.
**Tomorrow:** Review requirements and start implementation.

## Day 2 — 2026-12-17
**Hours worked:** 0
**Shipped today:** No deliverable recorded. 
**Learned:** —
**Stuck on:** No implementation milestone recorded.
**Tomorrow:** Plan the application and prioritize essential features.

## Day 3 — 2026-12-18
**Hours worked:** 0 
**Shipped today:** No deliverable recorded.
**Learned:** —
**Stuck on:** No implementation milestone recorded.
**Tomorrow:** Build the core product.

## Day 4 — 2026-12-19
**Hours worked:** 4
**Shipped today:** Initial AI-assisted TokenTrim scaffold: workload forms, deterministic cost engine, model catalog, report dashboard, documentation, and initial Supabase schema. No Git commit from this date is present.
**Learned:** The architecture separates natural-language extraction from deterministic calculations, so the calculator can work without an LLM.
**Stuck on:** External integration and correctness had not yet been fully validated.
**Tomorrow:** Test the core flow and integrations with actual credentials; fix observed failures.

## Day 5 — 2026-12-20
**Hours worked:** 7
**Shipped today:** Initial Git commit `457832f`. Tested Groq intake and corrected the unavailable model configuration; reviewed prompt extraction errors; fixed API request settings after Groq returned HTTP 400; hardened pricing/eligibility and AI budget handling. Fixed report persistence with explicit server-role table permissions. Manually confirmed share links, report email and price-alert signup. Ran 29 passing tests, typecheck, lint and production build.
**Learned:** A successful API-key request does not prove a specific model is available to the account. Public report persistence also requires correctly configured database permissions. Explicit numbers from user input must take precedence over AI defaults.
**Stuck on:** Deployment evidence, verified production email sender, Lighthouse, CI and submission materials are still pending. Three real customer conversations have not occurred.
**Tomorrow:** Deploy, test the live app, document results and submit.

## Day 6 — 2026-12-21

**Hours worked:** 6
**Shipped today:** Pushed the implementation to GitHub,
deployed TokenTrim on Vercel, verified core production workflows,
fixed the missing favicon, achieved Lighthouse scores of 100
across all four categories, captured application screenshots,
and recorded the project demonstration video.
**Learned:** The importance of production testing, environment
configuration, performance auditing, and maintaining honest
project documentation.
**Stuck on:** Unable to complete the required customer
conversations and five-distinct-day Git commit history within
the assignment timeline.
**Tomorrow:** Review feedback and identify further opportunities
to improve the product.