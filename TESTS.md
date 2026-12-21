# Automated Tests

All automated tests run via **Vitest** (`npm run test`) without requiring external API keys or network access. Total suite: **29 tests** across 3 files.

## How to Run

```bash
npm run test        # Single CI run (exits cleanly)
npm run test:watch  # Watch mode for local development
```

---

## Test Inventory

### 1. `tests/cost-engine.test.ts` (15 tests)

| # | Test Name | Requirement Verified | Expected Behavior |
|---|---|---|---|
| 1 | `calculates input token cost, output token cost, and combined monthly cost accurately` | Baseline input/output/combined math | 100k reqs * (2k in @ $2 + 500 out @ $10) = $400 + $500 = $900/mo on isolated fixture. |
| 2 | `applies provider context-length threshold pricing (Gemini 2.5 Pro > 200K tokens)` | Context threshold rules | <=200K uses $1.25/$10.00; >200K switches to $2.50/$15.00. |
| 3 | `returns zero costs and zero savings for a zero-request workload` | Zero-request edge case | Returns $0 current/optimized cost, $0 savings, `keep_current`. |
| 4 | `enforces quality tier rules and context/output window constraints` | Quality-tier & context gating | `must_stay_frontier` blocks economy models; `agentic` blocks economy even on `cheapest_that_works`; >131K input blocks 128K Groq models. |
| 5 | `selects cheapest eligible alternative and populates top-three comparison` | Model downgrade & top-3 ranking | Returns 3 alternatives sorted ascending by estimated monthly cost. |
| 6 | `calculates Anthropic explicit cache writes (1.25x) and cache reads (0.05x)` | Explicit cache write/read math | Models 85% cache read @ $0.10 and 15% cache write @ $2.50 for Claude Sonnet 5.5. |
| 7 | `skips caching when prefix is shorter than provider minimum or model does not support caching` | Min cache length & unsupported caching | Prefixes <1,024 tokens and non-caching models return uncached cost. |
| 8 | `applies batch pricing only to batch-eligible fraction and skips unsupported providers (DeepSeek)` | Batch segmentation & unsupported batch | Splits 50% standard / 50% batch on fixture; skips DeepSeek batching. |
| 9 | `prevents double-counting: lever breakdown sums strictly to totalSavings and batch+cache do not over-stack` | No double-counting invariant | Asserts `sum(leverBreakdown) === currentCost - optimizedCost` per workload and aggregate, `annual === 12 * monthly`, and OpenAI 100% batch does not stack caching. |
| 10 | `calculates Meterline 20% committed-capacity savings separately on top of optimized spend` | Meterline 20% discount isolation | $1,000 optimized cost -> $200 incremental Meterline savings, $800 final. |
| 11 | `honestly returns zero invented savings for an already-efficient workload` | Honest zero-savings & low CTA | An already-efficient workload with 0% prefix/batch yields $0 savings and `low_savings` CTA tier. |
| 12 | `routes easy requests in partial_routing when current model is preserved for hard turns` | Frontier downgrade + high CTA | High-volume GPT-4o frontier chat finds valid frontier optimization and triggers `high_savings` CTA. |
| 13 | `covers all 6 providers and at least 18 verified models in the catalog` | Catalog completeness | Confirms >=6 providers and >=18 verified models. |
| 14 | `excludes non-GA targets and enforces combined context limits` | Recommendation availability and combined context | Rejects non-GA targets and workloads whose input + output exceed the context window. |
| 15 | `uses corrected Groq pricing and long-context GPT-6 rates` | Pricing regression | Asserts corrected GPT-OSS 20B and long-context catalog rates. |

### 2. `tests/catalog-and-validation.test.ts` (5 tests)

| # | Test Name | Requirement Verified | Expected Behavior |
|---|---|---|---|
| 16 | `accepts valid structured AI intake JSON matching the catalog` | Valid AI schema | Accepts properly typed intake draft with `fieldSources`. |
| 17 | `rejects AI output with invalid model identifiers or mismatched provider-model pairs` | Catalog grounding | Rejects unknown model `gpt-99-magic` and mismatched `anthropic` + `gpt-4o`. |
| 18 | `rejects missing required fields in AI output and overly long descriptions` | Input & AI field bounds | Rejects incomplete AI object and descriptions >2,000 chars. |
| 19 | `rejects negative, NaN, and out-of-range percentages in manual workload input` | Manual form validation | Rejects negative requests, >100% percentages, and `NaN`. |
| 20 | `validates lead capture email and UUID report references` | Lead validation | Rejects malformed email and non-UUID `reportId`. |

### 3. `tests/security-and-ai.test.ts` (9 tests)

| # | Test Name | Requirement Verified | Expected Behavior |
|---|---|---|---|
| 21 | `parses and validates valid structured JSON from Groq` | End-to-end JSON intake parser | Valid JSON parses and validates cleanly. |
| 22 | `rejects malformed JSON responses cleanly` | Malformed JSON fallback | Returns `invalid_json` error without throwing. |
| 23 | `rejects AI JSON missing required fields or containing unknown model identifiers` | Schema rejection fallback | Returns `schema_validation_failed` cleanly. |
| 24 | `falls back cleanly without throwing when Groq API key is missing` | AI disabled fallback | Returns `not_configured` error so manual mode stays active. |
| 25 | `never permits configured daily budget above the $5.00 hard ceiling` | Hard $5/day cap | Clamps `LLM_DAILY_BUDGET_USD=99.00` to `5.0`. |
| 26 | `fails closed when persistent budget store is unavailable` | Fail-closed budget safety | Returns `allowed: false` (`accounting_unavailable`) if DB store fails. |
| 27 | `enforces atomic budget limit under concurrent reservation attempts` | Concurrent race protection | 10 parallel reservations against a 3-request cap allow exactly 3 and reject 7. |
| 28 | `removes caller-supplied workload names and IDs before saving public reports` | Public report privacy | Replaces untrusted names and IDs with generic values. |
| 29 | `allowlists only priced Groq intake models and reserves the full prompt bound` | AI spend guard | Rejects unapproved models and checks the $0.028672 reservation. |

## Local verification — December 20, 2026

Developer terminal output: 3 files passed, 29 tests passed (15 engine, 5 validation, 9 security/AI); duration 3.38s. Typecheck, lint and production build also completed successfully. The live intake, share link, report email and price-alert signup were manually tested. Unit tests use fixtures, not a production vendor API or database concurrency test. CI and deployed smoke-test evidence remain pending.
