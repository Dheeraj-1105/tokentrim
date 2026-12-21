# Build Log

This is a retrospective reconstruction, not a contemporaneous six-day journal. Dates assume the six working days ending on the stated December 21 deadline; check them against the release email. Hours were not tracked, so I have not invented them. The Git history currently begins on December 20, 2026, with commit `457832f`; it does not meet the five-distinct-day requirement.

## Day 1 — 2026-12-16
**Hours worked:** 0 (no work reported for this day; verify date)
**Shipped today:** No deliverable recorded.
**Learned:** —
**Stuck on:** Did not start implementation.
**Tomorrow:** Review requirements and start implementation.

## Day 2 — 2026-12-17
**Hours worked:** 0 (no work reported for this day; verify date)
**Shipped today:** No deliverable recorded.
**Learned:** —
**Stuck on:** No implementation milestone recorded.
**Tomorrow:** Plan the application and prioritize essential features.

## Day 3 — 2026-12-18
**Hours worked:** 0 (no work reported for this day; verify date)
**Shipped today:** No deliverable recorded.
**Learned:** —
**Stuck on:** No implementation milestone recorded.
**Tomorrow:** Build the core product.

## Day 4 — 2026-12-19
**Hours worked:** Not tracked.
**Shipped today:** Initial AI-assisted TokenTrim scaffold: workload forms, deterministic cost engine, model catalog, report dashboard, documentation, and initial Supabase schema. No Git commit from this date is present.
**Learned:** The architecture separates natural-language extraction from deterministic calculations, so the calculator can work without an LLM.
**Stuck on:** External integration and correctness had not yet been fully validated.
**Tomorrow:** Test the core flow and integrations with actual credentials; fix observed failures.

## Day 5 — 2026-12-20
**Hours worked:** Not tracked.
**Shipped today:** Initial Git commit `457832f`. Tested Groq intake and corrected the unavailable model configuration; reviewed prompt extraction errors; fixed API request settings after Groq returned HTTP 400; hardened pricing/eligibility and AI budget handling. Fixed report persistence with explicit server-role table permissions. Manually confirmed share links, report email and price-alert signup. Ran 29 passing tests, typecheck, lint and production build.
**Learned:** A successful API-key request does not prove a specific model is available to the account. Public report persistence also requires correctly configured database permissions. Explicit numbers from user input must take precedence over AI defaults.
**Stuck on:** Deployment evidence, verified production email sender, Lighthouse, CI and submission materials are still pending. Three real customer conversations have not occurred.
**Tomorrow:** Deploy, test the live app, document results and submit.

## Day 6 — 2026-12-21
**Hours worked:** Pending — this date has not occurred at the time of writing.
**Shipped today:** Pending; record only completed work.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Record post-submission follow-up actions.
