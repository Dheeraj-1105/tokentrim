import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";
import { TASK_LABELS, TASK_ROUTING_CONFIG } from "@/data/quality-tiers";
import type { TaskType } from "@/types";

export const metadata: Metadata = {
  title: "Calculation Methodology",
  description:
    "How TokenTrim calculates baseline LLM spend, evaluates non-overlapping optimization levers, and prevents double-counting.",
};

export default function MethodologyPage() {
  const tasks = Object.keys(TASK_ROUTING_CONFIG) as TaskType[];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
          Deterministic Cost Engine
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Calculation Methodology
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          TokenTrim keeps AI strictly out of the financial math. Every dollar
          figure is computed by pure TypeScript functions using verified list
          rates, explicit context-length thresholds, and non-overlapping traffic
          segments.
        </p>

        <div className="mt-10 space-y-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900">
              1. Baseline Monthly Cost
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Monthly input and output token volumes are computed separately and
              multiplied by the model&apos;s verified per-million-token rates. If a
              workload&apos;s average input tokens cross a provider&apos;s
              long-context pricing threshold (such as &gt;200K tokens on Gemini
              2.5 Pro or &gt;100K tokens on Claude Haiku 5.5), the higher rate
              tier is applied automatically.
            </p>
            <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100">
{`monthlyInputCost  = (requestsPerMonth * avgInputTokens * inputRatePerMillion) / 1_000_000
monthlyOutputCost = (requestsPerMonth * avgOutputTokens * outputRatePerMillion) / 1_000_000
currentMonthlyCost = monthlyInputCost + monthlyOutputCost`}
            </pre>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900">
              2. Preventing Double-Counting Across Optimization Levers
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Adding independent discounts together exaggerates savings (for
              example, claiming caching savings on a model you just recommended
              replacing, or stacking batch + caching on providers that disallow
              it). TokenTrim instead compares complete, mutually compatible
              scenarios:
            </p>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700">
              <li>
                <strong>Keep Current + Compatible Levers:</strong> Applies prompt
                caching and batching only where supported by the current model.
              </li>
              <li>
                <strong>Full Model Replacement + Compatible Levers:</strong>{" "}
                Selects the cheapest quality-eligible model and applies caching
                and batching strictly on that replacement model&apos;s rate card.
              </li>
              <li>
                <strong>Partial Model Routing + Compatible Levers:</strong> Routes
                the task&apos;s routine share to a compact model while retaining
                your primary model for complex requests.
              </li>
            </ol>
            <p className="mt-4 text-sm text-slate-600">
              Incremental lever bars are calculated sequentially along the winning
              scenario path so that{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
                downgrade + routing + caching + batch === currentCost - optimizedCost
              </code>
              .
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900">
              3. Prompt Caching &amp; Batch Assumptions
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
              <li>
                <strong>Minimum Prefix Gate:</strong> Caching activates only when{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">
                  avgInputTokens * repeatedPrefixPct
                </code>{" "}
                meets the model&apos;s minimum prefix requirement (e.g., 1,024
                tokens on OpenAI/Anthropic Sonnet, 4,096 tokens on Gemini/Haiku
                5.5).
              </li>
              <li>
                <strong>Realistic Cache Hit Rate:</strong> Because short 5-minute
                TTLs expire on low-traffic endpoints, assumed hit rates scale with
                monthly request volume: 85% (&ge;5,000 req/mo), 65% (500–4,999),
                25% (60–499), and 0% (&lt;60 req/mo). Cache writes and Gemini
                hourly storage ($1.00/1M/hr) are deducted from gross read savings.
              </li>
              <li>
                <strong>Batch Stacking:</strong> Only Anthropic Message Batch API
                stacks 50% batch discounts with prompt caching. On OpenAI, Groq,
                Gemini, and Mistral, batch-eligible traffic is modeled separately
                from real-time cached traffic. DeepSeek has no Batch API.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900">
              4. Task-Specific Partial Routing Splits
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Task Type</th>
                    <th className="py-2 pr-4">Routed Share</th>
                    <th className="py-2">Engineering Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map((task) => {
                    const cfg = TASK_ROUTING_CONFIG[task];
                    return (
                      <tr key={task} className="align-top">
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {TASK_LABELS[task]}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-emerald-800 tabular-nums">
                          {cfg.easyTrafficSharePct}%
                        </td>
                        <td className="py-3 text-xs text-slate-600">
                          {cfg.rationale}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="mt-10 flex justify-end">
          <Link
            href="/optimizer"
            className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Run an analysis &rarr;
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
