# Pricing Sources

Catalog version `2026-12-20.v2`. USD per million text tokens. Source links and dates are per entry. GA = selected as generally available; legacy and enterprise entries are historical baseline estimates only, not current quotes or recommendation targets. The 19 December source dates come from the original catalog; 20 December entries were rechecked in this patch. Check prices before real migrations. Annual savings are a projection using snapshot rates, with announced January 2027 rates used for Gemini 3.8/3.6 Flash to be conservative.

## OpenAI

Current GPT-6 models: 1,024-token minimum cache prefix; 30-minute cache writes and 50% Batch pricing. Long context above 272K input has higher rates. Older models are historical baselines.

- `gpt-6.3-astra` (GPT-6.3 Astra; recommendation eligible): input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.3-astra ; https://developers.openai.com/api/docs/guides/prompt-caching — catalog checked 2026-12-20
  - Prompt caching: write $10 / read $0.4 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $4 / output $20 per 1M tokens; cache stacking not modeled.
  - Above 272000 input tokens: input $16, output $60, cache write $20, cache read $0.8, batch input $8, batch output $30 per 1M.
  - Limitations: Standard text pricing; 30-minute cache writes; above 272K input tokens all rates change. Output includes reasoning tokens. Batch caching not stacked in this conservative estimate.
- `gpt-6.2-sol` (GPT-6.2 Sol; recommendation eligible): input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.2-sol ; https://developers.openai.com/api/docs/guides/prompt-caching — catalog checked 2026-12-20
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $1 / output $5 per 1M tokens; cache stacking not modeled.
  - Above 272000 input tokens: input $4, output $15, cache write $5, cache read $0.2, batch input $2, batch output $7.5 per 1M.
  - Limitations: Standard text pricing; 30-minute cache writes; above 272K input tokens all rates change. Output includes reasoning tokens. Batch caching not stacked in this conservative estimate.
- `gpt-6.1-terra` (GPT-6.1 Terra; recommendation eligible): input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.1-terra ; https://developers.openai.com/api/docs/guides/prompt-caching — catalog checked 2026-12-20
  - Prompt caching: write $1.25 / read $0.05 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.5 / output $2.5 per 1M tokens; cache stacking not modeled.
  - Above 272000 input tokens: input $2, output $7.5, cache write $2.5, cache read $0.1, batch input $1, batch output $3.75 per 1M.
  - Limitations: Standard text pricing; 30-minute cache writes; above 272K input tokens all rates change. Output includes reasoning tokens. Batch caching not stacked in this conservative estimate.
- `gpt-6-luna` (GPT-6 Luna; recommendation eligible): input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6-luna ; https://developers.openai.com/api/docs/guides/prompt-caching — catalog checked 2026-12-20
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.05 / output $0.25 per 1M tokens; cache stacking not modeled.
  - Above 272000 input tokens: input $0.2, output $0.75, cache write $0.25, cache read $0.02, batch input $0.1, batch output $0.375 per 1M.
  - Limitations: Standard text pricing; 30-minute cache writes; above 272K input tokens all rates change. Output includes reasoning tokens. Batch caching not stacked in this conservative estimate.
- `gpt-5` (GPT-5; historical baseline only): input $1.25 / output $10 per 1M tokens — https://openai.com/api/pricing/ ; https://platform.openai.com/docs/pricing — original catalog date 2026-12-19
  - Prompt caching: write $1.25 / read $0.125 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.625 / output $5 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Internal reasoning tokens are billed at the $10.00/1M output rate; automatic caching requires >=1,024 prefix tokens.
- `gpt-4.1` (GPT-4.1; historical baseline only): input $2 / output $8 per 1M tokens — https://openai.com/api/pricing/ — original catalog date 2026-12-19
  - Prompt caching: write $2 / read $0.5 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $1 / output $4 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Automatic prompt caching requires >=1,024 prefix tokens in 128-token increments; batch discount does not stack with cached input.
- `gpt-4o` (GPT-4o; historical baseline only): input $2.5 / output $10 per 1M tokens — https://openai.com/api/pricing/ — original catalog date 2026-12-19
  - Prompt caching: write $2.5 / read $1.25 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $1.25 / output $5 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Previous-generation GPT-4-class flagship; superseded on price-performance by GPT-5 and GPT-4.1.
- `gpt-5-mini` (GPT-5 mini; historical baseline only): input $0.25 / output $2 per 1M tokens — https://openai.com/api/pricing/ — original catalog date 2026-12-19
  - Prompt caching: write $0.25 / read $0.03 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.125 / output $1 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Reasoning tokens bill at $2.00/1M output; caching activates at >=1,024 tokens.
- `gpt-4.1-mini` (GPT-4.1 mini; historical baseline only): input $0.4 / output $1.6 per 1M tokens — https://openai.com/api/pricing/ — original catalog date 2026-12-19
  - Prompt caching: write $0.4 / read $0.1 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.2 / output $0.8 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. 1M context window; caching requires >=1,024 prefix tokens.
- `gpt-5-nano` (GPT-5 nano; historical baseline only): input $0.05 / output $0.4 per 1M tokens — https://openai.com/api/pricing/ — original catalog date 2026-12-19
  - Prompt caching: write $0.05 / read $0.01 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.025 / output $0.2 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Best suited for structured classification, routing, and short extractions rather than deep reasoning.
- `gpt-4.1-nano` (GPT-4.1 nano; historical baseline only): input $0.1 / output $0.4 per 1M tokens — https://openai.com/api/pricing/ — original catalog date 2026-12-19
  - Prompt caching: write $0.1 / read $0.025 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.05 / output $0.2 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Economy-tier model; evaluate on multi-step or nuanced generation before migrating.

## Anthropic

Prompt caching charges 1.25x input on 5-min TTL writes and 0.05x–0.10x on reads. Message Batch API provides 50% off and stacks with caching.

- `claude-opus-5-5` (Claude Opus 5.5; recommendation eligible): input $4 / output $20 per 1M tokens — https://www.anthropic.com/pricing ; https://docs.anthropic.com/ — catalog checked 2026-12-19
  - Prompt caching: write $5 / read $0.2 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $2 / output $10 per 1M tokens; cache stacking modeled.
  - Limitations: 5-min TTL cache writes cost 1.25x ($5.00/1M); US-only data residency incurs 1.1x multiplier.
- `claude-sonnet-5-5` (Claude Sonnet 5.5; recommendation eligible): input $2 / output $10 per 1M tokens — https://www.anthropic.com/pricing ; https://docs.anthropic.com/ — catalog checked 2026-12-19
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $1 / output $5 per 1M tokens; cache stacking modeled.
  - Limitations: 5-min TTL cache writes cost 1.25x ($2.50/1M); Message Batch API stacks with caching for 50% off.
- `claude-haiku-5-5` (Claude Haiku 5.5; recommendation eligible): input $0.1 / output $0.5 per 1M tokens — https://www.anthropic.com/pricing ; https://docs.anthropic.com/ — catalog checked 2026-12-19
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens; minimum 4096 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.05 / output $0.25 per 1M tokens; cache stacking modeled.
  - Above 100000 input tokens: input $0.5, output $2.5, cache write $0.625, cache read $0.05, batch input $0.25, batch output $1.25 per 1M.
  - Limitations: Prompts >100K input tokens increase 5x to $0.50/$2.50 per 1M; prompt caching requires >=4,096 tokens.

## Google Gemini

Gemini 2.5 access is limited to existing projects. Current Flash rates are modeled with the announced January 2027 rates where applicable, conservatively; Batch offers 50% off.

- `gemini-3.8-flash` (Gemini 3.8 Flash; recommendation eligible): input $1.5 / output $7.5 per 1M tokens — https://aistudio.google.com/docs/models/gemini-3.8-flash ; https://aistudio.google.com/docs/pricing#gemini-3.8-flash ; https://aistudio.google.com/docs/caching — catalog checked 2026-12-20
  - Prompt caching: write $1.5 / read $0.15 per 1M tokens; minimum 4096 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.75 / output $3.75 per 1M tokens; cache stacking modeled.
  - Limitations: Conservative annual projection uses announced January 1, 2027 rates (December 2026 promotional rates are $0.75 input / $3.75 output). Output includes thinking tokens. Implicit cache hit pricing (no storage fees), 4096-token minimum; batch and implicit caching stack. Explicit storage caching is not modeled.
- `gemini-3.6-flash` (Gemini 3.6 Flash; recommendation eligible): input $1.5 / output $7.5 per 1M tokens — https://aistudio.google.com/docs/models/gemini-3.6-flash ; https://aistudio.google.com/docs/pricing#gemini-3.6-flash ; https://aistudio.google.com/docs/caching — catalog checked 2026-12-20
  - Prompt caching: write $1.5 / read $0.15 per 1M tokens; minimum 4096 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.75 / output $3.75 per 1M tokens; cache stacking modeled.
  - Limitations: Conservative annual projection uses announced January 1, 2027 rates (December 2026 promotional rates are $0.75 input / $3.75 output). Output includes thinking tokens. Implicit cache hit pricing (no storage fees), 4096-token minimum; batch and implicit caching stack. Explicit storage caching is not modeled.
- `gemini-3.5-flash-lite` (Gemini 3.5 Flash-Lite; recommendation eligible): input $0.3 / output $2.5 per 1M tokens — https://aistudio.google.com/docs/models/gemini-3.5-flash-lite ; https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite — catalog checked 2026-12-20
  - Prompt caching: write not modeled / read not modeled per 1M tokens; minimum not modeled tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.15 / output $1.25 per 1M tokens; cache stacking not modeled.
  - Limitations: Output includes thinking tokens. Explicit caching not modeled for these new entries pending cache TTL verification; batch rates modeled.
- `gemini-2.5-pro` (Gemini 2.5 Pro; historical baseline only): input $1.25 / output $10 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — original catalog date 2026-12-19
  - Prompt caching: write $1.25 / read $0.125 per 1M tokens; minimum 4096 tokens; storage $1 per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.625 / output $5 per 1M tokens; cache stacking not modeled.
  - Above 200000 input tokens: input $2.5, output $15, cache write not modeled, cache read $0.25, batch input $1.25, batch output $7.5 per 1M.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Prompts >200K tokens double input to $2.50 and raise output to $15.00/1M; explicit context caching incurs $1.00/1M tokens/hour storage.
- `gemini-2.5-flash` (Gemini 2.5 Flash; historical baseline only): input $0.3 / output $2.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — original catalog date 2026-12-19
  - Prompt caching: write $0.3 / read $0.03 per 1M tokens; minimum 4096 tokens; storage $1 per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.15 / output $1.25 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Explicit context caching requires >=4,096 tokens and $1.00/1M/hour storage; audio inputs carry higher rates.
- `gemini-2.5-flash-lite` (Gemini 2.5 Flash-Lite; historical baseline only): input $0.1 / output $0.4 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — original catalog date 2026-12-19
  - Prompt caching: write not modeled / read not modeled per 1M tokens; minimum not modeled tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.05 / output $0.2 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical baseline only; availability and quoted rates are not guaranteed for new projects. Prompt caching savings are conservatively excluded because explicit caching pricing is not verified for Flash-Lite.

## Mistral AI

Global endpoint list prices shown; regional EU/US residency endpoints carry a ~10% surcharge. Batch API offers 50% off.

- `mistral-large-4` (Mistral Large 4; recommendation eligible): input $0.7 / output $2.1 per 1M tokens — https://mistral.ai/pricing — catalog checked 2026-12-19
  - Prompt caching: write $0.7 / read $0.07 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.35 / output $1.05 per 1M tokens; cache stacking not modeled.
  - Limitations: Global endpoint pricing shown; EU/US regional endpoints carry +10% surcharge.
- `mistral-small-4` (Mistral Small 4; recommendation eligible): input $0.15 / output $0.6 per 1M tokens — https://mistral.ai/pricing — catalog checked 2026-12-19
  - Prompt caching: write not modeled / read not modeled per 1M tokens; minimum not modeled tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.075 / output $0.3 per 1M tokens; cache stacking not modeled.
  - Limitations: Cached input price not confirmed on official Small 4 row, so caching is conservatively disabled.
- `ministral-3-8b` (Ministral 3 8B; recommendation eligible): input $0.15 / output $0.15 per 1M tokens — https://mistral.ai/pricing — catalog checked 2026-12-19
  - Prompt caching: write not modeled / read not modeled per 1M tokens; minimum not modeled tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.075 / output $0.075 per 1M tokens; cache stacking not modeled.
  - Limitations: No verified prompt caching; edge-class 8B model.
- `ministral-3-3b` (Ministral 3 3B; recommendation eligible): input $0.1 / output $0.1 per 1M tokens — https://mistral.ai/pricing — catalog checked 2026-12-19
  - Prompt caching: write not modeled / read not modeled per 1M tokens; minimum not modeled tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.05 / output $0.05 per 1M tokens; cache stacking not modeled.
  - Limitations: 3B edge model; suitable only for simple classification/extraction under 'cheapest that works'.

## DeepSeek

DeepSeek-V4 lineup uses 2 models (deepseek-v4-pro, deepseek-flash). Engine uses conservative Peak UTC rates; Off-Peak hours are 50% lower. No Batch API.

- `deepseek-v4-pro` (DeepSeek V4 Pro; recommendation eligible): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — catalog checked 2026-12-19
  - Prompt caching: write $1.32 / read $0.044 per 1M tokens; minimum 64 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input not modeled / output not modeled per 1M tokens; cache stacking not modeled.
  - Limitations: Conservative Peak UTC rates ($1.32/$3.96) used; Off-Peak UTC is 50% cheaper ($0.66/$1.98). No Batch API; DeepSeek has 2 active V4 models.
- `deepseek-flash` (DeepSeek V4.1 Flash; recommendation eligible): input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — catalog checked 2026-12-19
  - Prompt caching: write $0.3 / read $0.006 per 1M tokens; minimum 64 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input not modeled / output not modeled per 1M tokens; cache stacking not modeled.
  - Limitations: Conservative Peak UTC rates ($0.30/$1.20) used; Off-Peak UTC is $0.15/$0.60. Automatic prefix caching only; no Batch API.

## Groq (Hosted Open-Weight)

High-throughput open-weight inference. Batch API offers 50% off and does not stack with caching. Meta Llama 3.1/3.3 are enterprise-gated for new self-serve tiers.

- `openai/gpt-oss-120b` (GPT-OSS 120B (Groq); recommendation eligible): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-120b ; https://console.groq.com/docs/batch — catalog checked 2026-12-20
  - Prompt caching: no separate write rate modeled (uncached input $0.33); cached read $0.17 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.165 / output $0.355 per 1M tokens; cache stacking not modeled.
  - Limitations: Batch API (50% off) does not stack with prompt caching on Groq; 128K context ceiling.
- `llama-3.3-70b-versatile` (Llama 3.3 70B Versatile (Groq); historical baseline only): input $0.59 / output $0.79 per 1M tokens — https://groq.com/pricing — original catalog date 2026-12-19
  - Prompt caching: write not modeled / read not modeled per 1M tokens; minimum not modeled tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.295 / output $0.395 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical illustrative rates only; enterprise contract required. Not a recommendation target. Self-serve availability transitioned to enterprise gating for new accounts; no prompt caching; 128K context.
- `openai/gpt-oss-20b` (GPT-OSS 20B (Groq); recommendation eligible): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-20b ; https://console.groq.com/docs/batch — catalog checked 2026-12-20
  - Prompt caching: no separate write rate modeled (uncached input $0.17); cached read $0.09 per 1M tokens; minimum 1024 tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.085 / output $0.18 per 1M tokens; cache stacking not modeled.
  - Limitations: Batch discount does not stack with prompt caching on Groq; 128K context ceiling.
- `llama-3.1-8b-instant` (Llama 3.1 8B Instant (Groq); historical baseline only): input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing — original catalog date 2026-12-19
  - Prompt caching: write not modeled / read not modeled per 1M tokens; minimum not modeled tokens; storage not modeled per 1M tokens/hour (null = not charged or not modeled).
  - Batch: input $0.025 / output $0.04 per 1M tokens; cache stacking not modeled.
  - Limitations: Historical illustrative rates only; enterprise contract required. Not a recommendation target. Enterprise-gated for new self-serve accounts on Groq; best limited to simple classification/extraction.

## Catalog limitations

DeepSeek publishes two current text API models; Groq publishes two self-serve general-purpose production text models. Contract-only Llama prices are historical, not verified live rates. We do not invent a third generally available model or misclassify speech/safety models as general purpose. See https://api-docs.deepseek.com/quick_start/pricing and https://console.groq.com/docs/models. New Gemini explicit cache storage is not modeled; implicit 3.8/3.6 cache rates are modeled.
