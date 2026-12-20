# Pricing Sources

Every price in TokenTrim's deterministic cost engine (`src/data/models.ts`, catalog version `2026-12-19.v1`) traces directly to official provider pricing documentation verified on `2026-12-19`. Unsupported discounts or unverified cache rates are conservatively disabled rather than extrapolated.

## OpenAI

- `gpt-5` (GPT-5): input $1.25 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- Prompt caching (`gpt-5`): write $1.25 (automatic) / read $0.125 per 1M tokens (min 1,024 prefix tokens, 128-token increments) — https://openai.com/api/pricing/ — checked 2026-12-19
- Batch API (`gpt-5`): input $0.625 / output $5.00 per 1M tokens (50% off; does not stack with prompt caching) — https://openai.com/api/pricing/ — checked 2026-12-19
- `gpt-4.1` (GPT-4.1): input $2.00 / output $8.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- Prompt caching (`gpt-4.1`): read $0.50 per 1M tokens; Batch API: input $1.00 / output $4.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- `gpt-4o` (GPT-4o): input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- Prompt caching (`gpt-4o`): read $1.25 per 1M tokens; Batch API: input $1.25 / output $5.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- `gpt-5-mini` (GPT-5 mini): input $0.25 / output $2.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- Prompt caching (`gpt-5-mini`): read $0.03 per 1M tokens; Batch API: input $0.125 / output $1.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- `gpt-4.1-mini` (GPT-4.1 mini): input $0.40 / output $1.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- Prompt caching (`gpt-4.1-mini`): read $0.10 per 1M tokens; Batch API: input $0.20 / output $0.80 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- `gpt-5-nano` (GPT-5 nano): input $0.05 / output $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- Prompt caching (`gpt-5-nano`): read $0.01 per 1M tokens; Batch API: input $0.025 / output $0.20 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- `gpt-4.1-nano` (GPT-4.1 nano): input $0.10 / output $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19
- Prompt caching (`gpt-4.1-nano`): read $0.025 per 1M tokens; Batch API: input $0.05 / output $0.20 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-19

## Anthropic

- `claude-opus-5-5` (Claude Opus 5.5): input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-19
- Prompt caching (`claude-opus-5-5`): write $5.00 (5-min TTL, 1.25x) / read $0.20 (0.05x) per 1M tokens (min 1,024 tokens) — https://docs.anthropic.com/ — checked 2026-12-19
- Batch API (`claude-opus-5-5`): input $2.00 / output $10.00 per 1M tokens (50% off; stacks with prompt caching) — https://www.anthropic.com/pricing — checked 2026-12-19
- `claude-sonnet-5-5` (Claude Sonnet 5.5): input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-19
- Prompt caching (`claude-sonnet-5-5`): write $2.50 / read $0.10 per 1M tokens; Batch API: input $1.00 / output $5.00 per 1M tokens — https://docs.anthropic.com/ — checked 2026-12-19
- `claude-haiku-5-5` (Claude Haiku 5.5, <=100K input tokens): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-19
- `claude-haiku-5-5` (Claude Haiku 5.5, >100K input tokens threshold): input $0.50 / output $2.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-19
- Prompt caching (`claude-haiku-5-5`): write $0.125 (<=100K) / $0.625 (>100K), read $0.01 (<=100K) / $0.05 (>100K) per 1M tokens (min 4,096 tokens); Batch API: 50% off and stacks with caching — https://docs.anthropic.com/ — checked 2026-12-19

## Google Gemini

- `gemini-2.5-pro` (Gemini 2.5 Pro, <=200K input tokens): input $1.25 / output $10.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- `gemini-2.5-pro` (Gemini 2.5 Pro, >200K input tokens threshold): input $2.50 / output $15.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Context caching (`gemini-2.5-pro`): read $0.125 (<=200K) / $0.25 (>200K) per 1M tokens + $1.00 per 1M tokens/hour storage (min 4,096 tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Batch API (`gemini-2.5-pro`): input $0.625 (<=200K) / $1.25 (>200K), output $5.00 (<=200K) / $7.50 (>200K) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- `gemini-2.5-flash` (Gemini 2.5 Flash): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Context caching (`gemini-2.5-flash`): read $0.03 per 1M tokens + $1.00/1M/hour storage; Batch API: input $0.15 / output $1.25 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- `gemini-2.5-flash-lite` (Gemini 2.5 Flash-Lite): input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Batch API (`gemini-2.5-flash-lite`): input $0.05 / output $0.20 per 1M tokens; prompt caching conservatively marked unsupported — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19

## Mistral AI

- `mistral-large-4` (Mistral Large 4): input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-19
- Prompt caching (`mistral-large-4`): read $0.07 per 1M tokens; Batch API: input $0.35 / output $1.05 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-19
- `mistral-small-4` (Mistral Small 4): input $0.15 / output $0.60 per 1M tokens; Batch API: input $0.075 / output $0.30 per 1M tokens (caching conservatively disabled) — https://mistral.ai/pricing — checked 2026-12-19
- `ministral-3-8b` (Ministral 3 8B): input $0.15 / output $0.15 per 1M tokens; Batch API: input $0.075 / output $0.075 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-19
- `ministral-3-3b` (Ministral 3 3B): input $0.10 / output $0.10 per 1M tokens; Batch API: input $0.05 / output $0.05 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-19
- Note: Mistral regional EU/US residency endpoints add a ~10% surcharge; global list prices are used here.

## DeepSeek

- `deepseek-v4-pro` (DeepSeek V4 Pro, conservative Peak UTC rates): input $1.32 / output $3.96 per 1M tokens (Off-Peak UTC: $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
- Context caching (`deepseek-v4-pro`, automatic): cache hit $0.044 per 1M tokens Peak ($0.022 Off-Peak); no Batch API — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
- `deepseek-flash` (DeepSeek V4.1 Flash, conservative Peak UTC rates): input $0.30 / output $1.20 per 1M tokens (Off-Peak UTC: $0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
- Context caching (`deepseek-flash`, automatic): cache hit $0.006 per 1M tokens Peak ($0.003 Off-Peak); no Batch API — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-19
- Limitation: DeepSeek retired legacy `deepseek-chat` and `deepseek-reasoner` aliases and currently offers 2 active V4 models. Peak rates are modeled by default to avoid overstating savings.

## Groq (Hosted Open-Weight)

- `openai/gpt-oss-120b`: input $0.15 / output $0.60 per 1M tokens — https://groq.com/pricing — checked 2026-12-19
- Prompt caching (`openai/gpt-oss-120b`): read $0.075 per 1M tokens; Batch API: input $0.075 / output $0.30 per 1M tokens (does not stack with caching) — https://groq.com/pricing — checked 2026-12-19
- `llama-3.3-70b-versatile`: input $0.59 / output $0.79 per 1M tokens; Batch API: input $0.295 / output $0.395 per 1M tokens (enterprise-gated on self-serve) — https://groq.com/pricing — checked 2026-12-19
- `openai/gpt-oss-20b`: input $0.075 / output $0.30 per 1M tokens; cached read $0.0375; Batch API: input $0.0375 / output $0.15 per 1M tokens — https://groq.com/pricing — checked 2026-12-19
- `llama-3.1-8b-instant`: input $0.05 / output $0.08 per 1M tokens; Batch API: input $0.025 / output $0.04 per 1M tokens (enterprise-gated on self-serve) — https://groq.com/pricing — checked 2026-12-19
