# Unit Economics (Meterline Lead-Generation Model)

> **Transparency Note:** All financial figures below are **hypothetical business modeling assumptions** for Meterline (the fictional company created for this assignment), except where citing TokenTrim's verified Groq intake cost ceiling.

## 1. Value of a Converted Meterline Customer

Meterline sells committed-use LLM API capacity at a flat 20% discount below provider list prices, plus a managed intelligent routing gateway.

- **Target Customer Baseline Spend:** Teams hitting TokenTrim's high-savings CTA (`>$1,000/mo` potential savings) typically spend **\$5,000/month** gross on LLM APIs (**\$60,000/year**).
- **Meterline Pricing & Take Rate (Assumed):** Meterline commits bulk capacity with upstream providers/inference hosts at ~32% wholesale discount and resells at a 20% discount to the customer (saving the customer \$12,000/yr while generating **15% gross margin on managed spend**, plus a **\$300/month** gateway platform fee).
  - Annualized customer spend through Meterline: `\$60,000 * 0.80 = \$48,000/yr`
  - Wholesale capacity margin (15% of \$48,000): `\$7,200/yr`
  - Platform fee (`\$300 * 12`): `\$3,600/yr`
  - **Gross Profit / ACV Contribution per Customer:** **\$10,800/year** (blended gross margin ~21% on \$51,600 total annual revenue).
- **Assumed Net Revenue Retention / Lifetime:** Conservative **24-month average retention** (2.0 years) -> **Customer Lifetime Gross Profit (LTV) = \$21,600**.

## 2. Customer Acquisition Cost (CAC) by GTM Channel

TokenTrim incurs near-zero marginal compute cost per visitor:
- **Deterministic Calculator + Client Storage:** \$0.00/analysis.
- **Groq Plain-English Intake:** Bounded at `<= \$0.003` worst-case per extraction (`< \$4.50/day` global cap).
- **Infrastructure (Vercel Hobby/Pro + Supabase + Resend):** ~\$45/month fixed overhead.

Channel CAC (attributing founder/engineering content hours at \$75/hr):
1. **Show HN & Technical Write-ups (12 hrs -> 40 reports -> 1 customer):** Content cost \$900 + infra \$45 -> **CAC ≈ \$945**.
2. **Dark-Social Shared `/report/[id]` Loop (0 marginal hours):** **CAC ≈ \$25** (hosting + transactional email cost only).
3. **Meterline Proxy Log Audit Channel (existing gateway leads):** **CAC ≈ \$150** (onboarding script maintenance).
- **Blended Target CAC:** **\$600–\$1,000** per paying customer (**LTV:CAC > 20:1**).

## 3. Funnel Conversion Math & Break-Even

Assume 1,000 qualified monthly visitors reach `/optimizer`:
- **Visitor -> Completed Report (`/results`):** 35% -> **350 reports/mo**
- **Report -> High-Savings (`>$1,000/mo`) Lead / Saved Email:** 12% -> **42 qualified leads/mo**
- **Qualified Lead -> Booked Meterline Call:** 25% -> **10.5 calls/mo**
- **Booked Call -> Paying Customer:** 20% -> **2.1 new customers/mo**
- **Overall Report -> Paying Customer Rate:** `2.1 / 350 = 0.60%` (and `20% * 25% = 5.0%` from qualified high-savings lead to close).

**Break-Even Calculation:**
- Fixed + AI budget ceiling (`\$45 infra + \$135 max Groq cap`): **\$180/month** (ignoring founder time) or **\$1,680/month** including 20 hours/mo of content/ops.
- At **\$900/month** gross profit per customer (`\$10,800/yr`), **1 single converted customer covers 5+ months of direct tool costs** and **2 customers cover fully-loaded monthly GTM effort**.

## 4. Path to \$1,000,000 ARR in 18 Months

At **\$51,600 annual revenue** (\$48,000 committed spend + \$3,600 platform fee) — or **\$10,800 gross profit ACV** — let's check both top-line ARR and gross-profit ARR:
- To reach **\$1,000,000 top-line ARR** at \$51,600/customer requires **20 active paying customers** (~1.1 net new customers/month over 18 months).
- To reach **\$1,000,000 gross-profit ARR** at \$10,800/customer requires **93 active paying customers** (~5.2 net new customers/month).

**What would have to be true for 93 customers (gross-profit target) in 18 months:**
1. TokenTrim scales from 350 to **~900–1,000 completed reports/month** via SEO ("GPT-5 vs Claude Opus API cost calculator") and `/report/[id]` viral sharing.
2. High-savings qualification holds at **>= 12%** and booked-call close rate improves from **20% to 25%** via automated Meterline gateway sandbox trials.
3. Annual logo churn stays **<= 10%** as customer token volume expands organically.
