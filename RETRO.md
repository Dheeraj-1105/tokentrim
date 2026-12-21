# Retrospective

Retrospective draft written from the implementation and observed test results. The self-assessment is proposed for my review before submission; it is not an external evaluation.

## 1. The hardest bug I hit, and how I found it

The most difficult integration issue was the AI intake endpoint repeatedly returning HTTP 502. At first I suspected that the Groq API key was invalid or the Supabase budget guard was preventing execution. Checking the Groq models endpoint returned HTTP 200, which indicated that the supplied key could reach that endpoint. However, the configured `llama-3.3-70b-versatile` was not among the models available to my account. This distinction was important: an authenticated request can still fail when a specific model is unavailable.

I switched to a supported GPT-OSS model and obtained extraction results. After subsequent changes, Groq returned a 400 during an intake call, while my application continued returning a generic 502. I inspected the sanitized server-side error information and adjusted the request parameters to the working configuration, including temperature 0.1 and low reasoning effort. I did not have a detailed provider error code, so I cannot confidently isolate the exact original rejected parameter. The sample then extracted successfully.

I also encountered a separate report-saving failure in Supabase. Applying the server-role table access migration resolved that problem, and I manually verified that the generated share URL worked. These issues taught me to investigate each boundary separately: availability, request format, database permissions, and user-facing fallback. Successful compilation alone was not sufficient evidence of working external integrations.

## 2. A decision I reversed and what changed my mind

The first version treated models in the catalog as candidates based on pricing and task-specific quality tiers. This produced impressive savings on the example workload, but the review exposed a product credibility problem: a cheap alternative is not useful if the intended customer cannot access it. In the original results, a Groq-hosted Llama model that could be enterprise-gated was recommended for classification, even though ordinary self-serve availability was uncertain. At the same time, the sample used older GPT-4o pricing as its baseline.

The revised approach distinguishes models that are generally available for recommendations from older, historical or restricted models. Existing workloads may still use a historical baseline for estimated comparison, but the recommendation filter must not silently select a non-GA target. Long-context limits and the intended task quality tier are also checked before estimating savings.

This reduced the apparent savings on the example: the earlier optimized estimate was $49.80 per month, while the later corrected report showed $54.00 per month on a $1,600 baseline. The revised figure was more conservative. It reminded me that the goal is not to maximize the number on the results page; the goal is to give the user a plausible decision to validate against actual access, contracts and quality evaluations. The catalog remains a snapshot rather than a guarantee of future pricing or model performance.

## 3. How the intake prompt evolved

The first live example included the text: “We use OpenAI for a customer support chatbot with 100,000 requests per month, 2,000 input tokens and 500 output tokens per request. About 40% of input tokens are repeated system prompts.” The extraction got the request volume and token counts right, but displayed a repeated-prefix value of 55%. Its own note still mentioned 40%. That was a specific contradiction rather than a subjective quality concern: an explicit numerical input had been replaced by a default heuristic.

The prompt was revised to state that explicitly supplied values always override heuristic defaults, including an example where a stated 40% repeated prefix must stay 40%. Unknown values must be marked uncertain, and inferred values should not be presented as directly provided. Catalog-constrained model identifiers and Zod validation remain necessary because a plausible-looking model name may not exist or may belong to a different provider.

A second failure during retesting was a Groq HTTP 400, which required request configuration changes before the revised extraction could run. After the repair, I manually confirmed that the sample produced usable results. I have not recorded a comprehensive extraction accuracy benchmark across diverse prompts; that is a remaining improvement. The important design decision is that even a structurally valid AI response is a draft, not a source of truth, and the user can review and correct the fields before calculation.

## 4. How I used AI coding tools, and what I did not trust blindly

I used Antigravity to generate the first version of the application based on a master prompt containing the assignment's requirements, intended stack, documentation and constraints. This helped establish the Next.js structure, frontend, TypeScript engine, tests and supporting documentation quickly. When the Antigravity model quota was exhausted, I continued using ChatGPT as a debugging and code-review guide, applying the changes manually and testing the application on my local machine.

I did not treat the generated application or its documentation as proof of correctness. The first extraction output showed the 40% versus 55% contradiction, which was visible only by comparing the displayed output with the input. During review, the assistant also identified issues in model recommendation eligibility and Groq rates; I applied the corrections and tested the resulting report. The original generated code also failed during real Groq and Supabase integration, requiring changes rather than simple regeneration.

I ran the actual local checks: 29 automated tests passed, TypeScript reported no errors, ESLint completed successfully, and the production build succeeded. I separately tested sharing, report email and price-alert signup. I learned that AI tools are most helpful when paired with observable evidence and narrow debugging tasks. I still need a broader live evaluation and deployment verification, and I cannot claim that passing unit tests proves every pricing assumption correct.

## 5. Self-rating (1–10)

These are draft self-ratings supported by the current state of the project, not scores awarded by the hiring team.

- **Discipline: 5/10.** I completed a substantial implementation but did not start early enough to follow the expected five-day Git history, track daily effort, or complete real customer interviews. Meeting those process requirements would have made the work much stronger.
- **Code quality: 8/10.** The deterministic TypeScript engine is separated from the AI parsing layer, runtime inputs are validated, and the 29-test suite, lint, typecheck and production build pass; further independent review and live monitoring are still necessary.
- **Design sense: 7/10.** The interface prioritizes a no-login workflow, clear review states, financial summary cards, comparison tables and visualizations, but I have not yet gathered independent usability feedback or verified the production Lighthouse thresholds.
- **Problem-solving: 8/10.** I investigated real Groq, extraction and Supabase integration failures, applied targeted corrections and validated the affected flows rather than stopping at a successful build.
- **Product thinking: 6/10.** The tool has a clear engineering use case, transparent estimates and a relevant Meterline CTA, but the audience and conversion assumptions remain unvalidated because the required customer conversations were missed.

My main improvement would be to schedule customer discovery and deployment much earlier, maintain a contemporaneous build log, and make smaller commits throughout the assignment window.
