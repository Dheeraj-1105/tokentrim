# Landing Page Copy

Final proposed copy for `/` (`src/app/page.tsx`). Apply the revised hero and privacy FAQ in the component before deployment to keep the UI and documentation aligned.

## Hero Section

- **Hero Headline (6 words, <= 10 words):**
  Find savings across your LLM workloads.

- **Hero Subheadline (18 words, <= 25 words):**
  Describe your workloads in plain English. Compare estimated model, caching, batch, and routing costs before switching production traffic.

- **Primary CTA:**
  Optimize my costs

- **Secondary CTA:**
  Explore example report

- **Trust Microcopy:**
  No login required. Email is optional for report delivery or price-alert signup.

## Illustrative Social Proof & Example Block (Mocked / Illustrative)

> **Label in UI:** *Illustrative Example Data* (clearly labeled on both the Hero preview card and the `#example-report` section; never presented as real customer testimonials).

- **Illustrative Scenario:** 3-Workload SaaS Stack (Customer Support Chatbot on GPT-4o, Nightly Ticket Classification on Claude Sonnet 5.5, and PR Code Review Assistant on Claude Opus 5.5) computed live via `optimizeWorkloads(SAMPLE_WORKLOADS)`.

## Frequently Asked Questions (5 Questions)

1. **Is my data stored?**
   Your draft stays in browser storage. AI extraction sends your description to our server and Groq; usage and rate-limit metadata may be stored. Sharing creates a sanitized report with generic workload names, model IDs, token volumes and calculated savings. Raw descriptions and contact details are excluded from public reports. Report email and price-alert subscriptions store contact details separately. Avoid entering confidential data.

2. **How accurate is this?**
   Every baseline and optimized figure is computed by deterministic TypeScript math against verified official provider rate cards (no LLM guesses financial numbers). Because actual savings depend on real prefix cache hit rates, latency tolerances, and your internal quality evals, treat these figures as engineering-grade estimates and validate recommended models on a golden prompt sample before switching production traffic.

3. **Do I need an account or API key to use TokenTrim?**
   No. TokenTrim requires zero login, zero credit card, and zero access to your provider API keys. You can run unlimited manual analyses and inspect your full results dashboard before ever entering an email address.

4. **How do you avoid double-counting caching, batching, and model downgrades?**
   We evaluate mutually compatible optimization scenarios in sequence: if we recommend switching from Model A to Model B, caching and batching are calculated strictly on Model B's pricing—never on the replaced Model A. And on providers where Batch API does not stack with prompt caching (such as OpenAI and Groq), the engine segments batch and real-time traffic separately.

5. **What is Meterline and why is a 20% discount shown separately?**
   Meterline is a fictional company created for this assignment that offers committed-use LLM API capacity at an assumed flat 20% discount off list price plus an intelligent routing gateway. We isolate that hypothetical 20% discount as a separate line item so your core technical optimization savings remain transparent and verifiable.
