# Model Quality Tiers & Evidence

TokenTrim assigns **task-specific quality tiers** (`Frontier`, `Balanced`, `Economy`) in `src/data/models.ts` and enforces eligibility rules in `src/data/quality-tiers.ts`. A model that is `Frontier` for structured ticket classification is not automatically `Frontier` for multi-step coding or agentic tool use.

> **Evaluation Disclaimer:** Model tier placements are directional engineering estimates derived from public documentation and independent benchmarks. Production teams should always validate a candidate replacement on a golden evaluation dataset before migrating live traffic.

## Eligibility Rules

1. **Must stay frontier (`must_stay_frontier`)**: Only models rated `Frontier` for the selected task type (and matching context/output limits) are eligible.
2. **Good enough is fine (`good_enough`)**: Models rated `Balanced` or `Frontier` for the task type are eligible.
3. **Cheapest that works (`cheapest_that_works`)**: `Economy` models are eligible for `chat`, `classification`, `summarization`, and `rag_qa`. However, `code_generation` and `agentic` tasks enforce a minimum `Balanced` floor because tiny 3B–8B models suffer compounding syntax and tool-calling failures.
4. **Hard Technical Filters**: Any model whose `contextWindow < avgInputTokens + avgOutputTokens` or `maxOutputTokens < avgOutputTokens` is automatically excluded.

5. Only GA entries can be replacement or routing targets. Legacy/enterprise entries are retained solely for historical comparison; partial routing will not keep an unavailable baseline in production.

## Task-Specific Quality Tier Placements

| Model | Chat | Classification | Summarization | Code Gen | RAG / Q&A | Agentic | Primary Evidence & Reasoning |
|---|---|---|---|---|---|---|---|
| **GPT-5** | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | OpenAI flagship reasoning architecture; top-tier Artificial Analysis Intelligence Index & SWE-bench coding performance (https://openai.com/api/pricing/). |
| **GPT-4.1** | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | OpenAI 1M-context flagship tuned for coding, instruction following, and agentic tool reliability (https://openai.com/api/pricing/). |
| **GPT-4o** | Balanced | Frontier | Frontier | Balanced | Balanced | Balanced | Previous-generation multimodal GPT-4-class workhorse; still Frontier-grade on classification/summarization, superseded by GPT-5/4.1 on hard coding/agentic tasks. |
| **GPT-5 mini** | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | High-efficiency reasoning mini model; Frontier accuracy on classification/extraction at 5x lower cost than GPT-5. |
| **GPT-4.1 mini** | Balanced | Frontier | Balanced | Balanced | Balanced | Economy | Strong 1M-context instruction follower for chat/RAG/classification; conservative `Economy` rating on deep multi-step agentic loops. |
| **GPT-5 nano / 4.1 nano** | Economy | Balanced | Economy | Economy | Economy | Economy | Ultra-low-latency nano models designed for classification, routing, and short extractions (https://openai.com/api/pricing/). |
| **Claude Opus 5.5** | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | Anthropic flagship for complex agentic coding, SWE-bench software engineering, and long-horizon reasoning (https://www.anthropic.com/pricing). |
| **Claude Sonnet 5.5** | Frontier | Frontier | Frontier | Frontier | Frontier | Balanced | Anthropic primary speed/intelligence model; Frontier across chat, code, RAG, and classification; rated Balanced vs. Opus on longest-horizon agentic tasks. |
| **Claude Haiku 5.5** | Balanced | Frontier | Balanced | Economy | Balanced | Economy | High-volume low-latency Claude tier; Frontier for classification/extraction, Balanced for chat/RAG/summaries, Economy for complex coding. |
| **Gemini 2.5 Pro** | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | Google flagship 1M-context reasoning model with native thinking tokens (https://ai.google.dev/gemini-api/docs/pricing). |
| **Gemini 2.5 Flash** | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | Fast 1M-context workhorse; strong price-performance on Artificial Analysis across RAG, summarization, and classification. |
| **Gemini 2.5 Flash-Lite** | Economy | Balanced | Economy | Economy | Economy | Economy | Optimized for cost and throughput on high-volume tagging, filtering, and simple Q&A. |
| **Mistral Large 4** | Frontier | Frontier | Frontier | Balanced | Frontier | Balanced | Mistral 1M-context flagship; Frontier for multilingual chat/RAG/summarization, conservatively rated Balanced on hardest SWE-bench coding/agentic tasks (https://mistral.ai/pricing). |
| **Mistral Small 4** | Balanced | Balanced | Balanced | Economy | Balanced | Economy | Compact 256K generalist model suited for standard summarization, RAG, and classification. |
| **Ministral 3 8B / 3B** | Economy | Balanced (8B) / Economy (3B) | Economy | Economy | Economy | Economy | Edge-class small models intended for classification, intent routing, and lightweight extraction (https://mistral.ai/pricing). |
| **DeepSeek V4 Pro** | Frontier | Frontier | Frontier | Frontier | Frontier | Balanced | Flagship DeepSeek-V4 reasoning model; strong coding/math performance on public leaderboards (https://api-docs.deepseek.com/quick_start/pricing). |
| **DeepSeek V4.1 Flash** | Balanced | Frontier | Balanced | Balanced | Balanced | Economy | High-throughput V4 Flash tier; strong classification/coding-assist value, conservative Economy rating for multi-step agentic control. |
| **GPT-OSS 120B (Groq)** | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | 120B open-weight model hosted on Groq LPUs; strong Balanced all-rounder and Frontier-capable on classification (https://groq.com/pricing). |
| **Llama 3.3 70B (Groq)** | Balanced | Frontier | Balanced | Balanced | Balanced | Economy | Proven 70B open-weight baseline; note self-serve enterprise gating on Groq for new accounts. |
| **GPT-OSS 20B / Llama 3.1 8B** | Economy | Balanced (20B) / Economy (8B) | Economy | Economy | Economy | Economy | High-speed open-weight models best suited for intent routing, tagging, and lightweight extraction. |

## Current additions (checked 2026-12-20)

| Model | Chat | Classification | Summarization | Code Gen | RAG / Q&A | Agentic | Evidence / judgment |
|---|---|---|---|---|---|---|---|
| GPT-6.3 Astra | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier | [Provider model documentation](https://developers.openai.com/api/docs/models/gpt-6.3-astra); directional estimate based on the model’s stated intended workloads and relative capability, not an independently measured score. |
| GPT-6.2 Sol | Frontier | Frontier | Frontier | Balanced | Frontier | Balanced | [Provider model documentation](https://developers.openai.com/api/docs/models/gpt-6.2-sol); directional estimate based on the model’s stated intended workloads and relative capability, not an independently measured score. |
| GPT-6.1 Terra | Balanced | Balanced | Balanced | Balanced | Balanced | Balanced | [Provider model documentation](https://developers.openai.com/api/docs/models/gpt-6.1-terra); directional estimate based on the model’s stated intended workloads and relative capability, not an independently measured score. |
| GPT-6 Luna | Economy | Balanced | Economy | Economy | Economy | Economy | [Provider model documentation](https://developers.openai.com/api/docs/models/gpt-6-luna); directional estimate based on the model’s stated intended workloads and relative capability, not an independently measured score. |
| Gemini 3.8 Flash | Frontier | Frontier | Frontier | Frontier | Frontier | Balanced | [Provider model documentation](https://aistudio.google.com/docs/models/gemini-3.8-flash); directional estimate based on the model’s stated intended workloads and relative capability, not an independently measured score. |
| Gemini 3.6 Flash | Balanced | Frontier | Balanced | Balanced | Balanced | Balanced | [Provider model documentation](https://aistudio.google.com/docs/models/gemini-3.6-flash); directional estimate based on the model’s stated intended workloads and relative capability, not an independently measured score. |
| Gemini 3.5 Flash-Lite | Economy | Balanced | Economy | Economy | Economy | Economy | [Provider model documentation](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite); directional estimate based on the model’s stated intended workloads and relative capability, not an independently measured score. |

Historical GPT-4/5 and Gemini 2.5 rows above are retained to explain existing workload baselines, not to recommend unavailable APIs.

## Judgment Calls & Limitations

1. **Cross-generational calibration:** Because providers release models on different cadences (e.g., GPT-5, Claude 5.5, Gemini 2.5, DeepSeek V4, Mistral Large 4), placements rely on public Artificial Analysis Intelligence Index trends (https://artificialanalysis.ai/) and SWE-bench software engineering evaluations (https://www.vals.ai/) rather than a single universal benchmark score.
2. **Enterprise gating on Groq Llama models:** `llama-3.3-70b-versatile` and `llama-3.1-8b-instant` remain in the catalog for teams with existing or enterprise Groq contracts, with clear historical baseline labels; excluded from replacement/routing targets.
3. **Conservative agentic floor:** Even under `cheapest_that_works`, `agentic` and `code_generation` exclude `Economy` models to prevent misleading recommendations that fail in multi-step tool execution.
