# Go-To-Market Plan (GTM)

> Proposed launch plan; targets and scenario are hypotheses, not measured results or customer interview findings.

## Target User & Trigger Moment

**Exact Target User:** **VP of Engineering, Founding Engineer, or Staff ML/Platform Engineer** at a **Seed to Series B B2B SaaS company (10–80 employees)** running 2–5 customer-facing LLM features in production (e.g., support copilots, document extraction, ticket classification).

**The Trigger Moment:** It is the first Tuesday of the month. The finance lead or CEO slacks a screenshot of the OpenAI/Anthropic invoice jumping from \$2,800 to \$9,400 month-over-month after onboarding two mid-market customers. The engineer opens Google and searches:
- *"how to reduce OpenAI Anthropic API bill without hurting quality"*
- *"LLM prompt caching vs batch API cost calculator"*
- *"cheaper alternative to GPT-4o / Claude Sonnet for classification"*

They do not want a sales demo yet—they need an engineering-credible breakdown in 90 seconds to bring to their CTO.

## Where They Spend Time Online

1. **Hacker News (`news.ycombinator.com`)**: Show HN launches and "Ask HN: How are you controlling LLM API bills?" threads.
2. **Engineering Newsletters**: *Latent Space* (swyx), *TLDR AI*, and *Simon Willison's Weblog* / newsletter readers.
3. **Developer Communities & Discords**: Latent Space Discord, MLOps Community Slack (`#llm-ops`), r/LocalLLaMA, and r/MachineLearning.
4. **X / Twitter Engineering Lists**: Practitioners following applied AI engineering accounts discussing evals, prompt caching, and inference latency.

## Zero-Budget Plan: First 100 Users in 30 Days

- **Days 1–7 (Launch & Proof-First Content, Target: 35 users):** Publish a "Show HN: TokenTrim — Deterministic LLM cost optimizer (no AI in the math)" post alongside a short technical write-up dissecting *why teams double-count caching + batching savings* using our live example report. Cross-post the breakdown (with a direct link to `/pricing-sources`) in the MLOps Community `#llm-ops` and Latent Space Discord showcase channels.
- **Days 8–18 (Programmatic Provider Teardowns & Open Pricing Diffs, Target: 40 users):** Whenever OpenAI, Anthropic, Gemini, or DeepSeek updates pricing or context thresholds, publish a concise X thread + LinkedIn engineering post showing the exact dollar impact on a 100K-request workload, linking directly to a pre-filled `/optimizer?sample=1` scenario.
- **Days 19–30 (Shareable Report Viral Loop, Target: 25 users):** Every `/report/[id]` URL renders a clean savings card (`-$X/yr`) via dynamic Open Graph previews. Engineers share these snapshots in internal `#eng-infra` Slack channels and founder peer groups, creating natural dark-social referrals back to `/optimizer`.

## Unique Meterline Distribution Channel

**Meterline Committed-Capacity "Bill Audit" Integration:** Because Meterline operates a routing gateway and sells discounted committed-use capacity, Meterline already sits in front of customer API traffic and sees *actual* request-level token distributions (prefix repetition, 24h latency tolerance, and model-by-task mix). A future Meterline integration could offer an opt-in **one-click CLI / Proxy Log Export** that reads 7 days of anonymized gateway metadata (never prompt payloads) and pre-populates a TokenTrim `/report/[id]` audit link automatically—turning existing Meterline prospects and trial gateway users into zero-friction referrals.

## Week-1 Success Metrics

- **150+ unique visitors** from Hacker News / community posts.
- **40+ completed workload analyses** reaching `/results` (landing-to-results activation >= 25%).
- **10+ public reports shared or saved by email** (share/save rate >= 25% of completed analyses).
- **3+ high-savings (`>$1,000/mo`) reports generated**, validating ICP alignment.
