import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  GitFork,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Timer,
  TrendingDown,
} from "lucide-react";
import Link from "next/link";
import { MODEL_CATALOG, PROVIDER_META, getAllProviderIds } from "@/data/models";
import { optimizeWorkloads } from "@/lib/engine/optimizer";
import { formatPercent, formatUsd } from "@/lib/utils/format";
import { SAMPLE_WORKLOADS } from "@/lib/utils/sample-workloads";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";

const FAQS = [
  {
    q: "Is my data stored?",
    a: "Your workload form is saved only in your browser's localStorage while you work. Nothing is written to our database unless you click Share or Save Report by Email. Public report links strip emails, company names, and raw plain-English descriptions—only sanitized workload shapes, models, token volumes, and calculated savings are stored.",
  },
  {
    q: "How accurate is this?",
    a: "Every baseline and optimized figure is computed by deterministic TypeScript math against verified official provider rate cards (no LLM guesses financial numbers). Because actual savings depend on real prefix cache hit rates, latency tolerances, and your internal quality evals, treat these figures as engineering-grade estimates and validate recommended models on a golden prompt sample before switching production traffic.",
  },
  {
    q: "Do I need an account or API key to use TokenTrim?",
    a: "No. TokenTrim requires zero login, zero credit card, and zero access to your provider API keys. You can run unlimited manual analyses and inspect your full results dashboard before ever entering an email address.",
  },
  {
    q: "How do you avoid double-counting caching, batching, and model downgrades?",
    a: "We evaluate mutually compatible optimization scenarios in sequence: if we recommend switching from Model A to Model B, caching and batching are calculated strictly on Model B's pricing—never on the replaced Model A. And on providers where Batch API does not stack with prompt caching (such as OpenAI and Groq), the engine segments batch and real-time traffic separately.",
  },
  {
    q: "What is Meterline and why is a 20% discount shown separately?",
    a: "Meterline is a fictional company created for this assignment that offers committed-use LLM API capacity at an assumed flat 20% discount off list price plus an intelligent routing gateway. We isolate that hypothetical 20% discount as a separate line item so your core technical optimization savings remain transparent and verifiable.",
  },
];

export default function HomePage() {
  const exampleReport = optimizeWorkloads(SAMPLE_WORKLOADS);
  const providerIds = getAllProviderIds();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  Verified pricing across 6 providers &amp; {MODEL_CATALOG.length} models
                </div>

                <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
                  Cut LLM API spend without compromising output quality.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  Describe your workloads in plain English. Get a verified,
                  deterministic breakdown of model downgrades, caching, batching,
                  and routing savings in seconds.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/optimizer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-5 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-700"
                  >
                    Optimize my costs
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/#example-report"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Explore example report
                  </Link>
                </div>

                <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5 text-emerald-700" />
                  No login required. Email is asked only if you choose to save or
                  export your report.
                </p>
              </div>

              {/* HERO ILLUSTRATIVE PREVIEW CARD */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-[#fafaf9] p-6 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                        Illustrative Example Preview
                      </span>
                      <h2 className="mt-0.5 text-sm font-semibold text-slate-900">
                        3-Workload SaaS Stack
                      </h2>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900 tabular-nums">
                      -{formatPercent(exampleReport.totalSavingsPct, 0)} spend
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <p className="text-xs text-slate-500">Current monthly</p>
                      <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                        {formatUsd(exampleReport.totalCurrentMonthlyCost)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                      <p className="text-xs text-emerald-900">Optimized monthly</p>
                      <p className="mt-1 font-mono text-lg font-semibold text-emerald-900 tabular-nums">
                        {formatUsd(exampleReport.totalOptimizedMonthlyCost)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-medium text-slate-600">
                        Projected annual savings
                      </span>
                      <span className="font-mono text-base font-semibold text-emerald-800 tabular-nums">
                        {formatUsd(exampleReport.totalAnnualSavings)}/yr
                      </span>
                    </div>
                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
                      {exampleReport.workloads.map((w) => (
                        <div
                          key={w.workloadId}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="truncate text-slate-700">
                            {w.workloadName}
                          </span>
                          <span className="shrink-0 font-mono font-medium text-emerald-800 tabular-nums">
                            -{formatUsd(w.monthlySavings)}/mo
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                    <span>Deterministic math • No double-counting</span>
                    <Link
                      href="/optimizer?sample=1"
                      className="font-medium text-emerald-800 hover:text-emerald-700"
                    >
                      Load in optimizer &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SUPPORTED PROVIDERS */}
        <section className="border-b border-slate-200/80 bg-[#fafaf9] py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
              Verified Official Rate Cards Across Six Providers
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {providerIds.map((pid) => {
                const meta = PROVIDER_META[pid];
                const count = MODEL_CATALOG.filter(
                  (m) => m.provider === pid,
                ).length;
                return (
                  <div
                    key={pid}
                    className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-center"
                  >
                    <span className="text-sm font-semibold text-slate-900">
                      {meta.shortName}
                    </span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      {count} verified models
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="bg-white py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                How TokenTrim works
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Built for engineers who want verifiable numbers rather than black-box
                estimates.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-[#fafaf9] p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                  <Sparkles className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Step 1
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  Describe workload
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Paste a plain-English description of your AI features—or enter
                  exact token counts manually. Inferred values are flagged so you
                  can review and edit before running math.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#fafaf9] p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                  <Cpu className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Step 2
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  Analyze costs
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Our deterministic TypeScript engine models your baseline spend,
                  filters alternatives by task-specific quality tiers, and evaluates
                  caching, batching, and routing without double-counting.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#fafaf9] p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                  <TrendingDown className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Step 3
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  Discover savings
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Inspect a line-by-line cost breakdown, top-three eligible model
                  trade-offs, and a shareable public report URL you can drop into
                  Slack or a quarterly engineering review.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* OPTIMIZATION TECHNIQUES */}
        <section className="border-t border-slate-200/80 bg-[#fafaf9] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Five optimization levers, evaluated in strict sequence
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Most teams leave 40–80% of their LLM budget on the table by sending
                every request to a default frontier endpoint.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <Layers className="h-5 w-5 text-emerald-800" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  Task-Aware Model Downgrade
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Match classification, summarization, or chat lines to verified
                  Balanced or Economy models backed by public benchmarks.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <Database className="h-5 w-5 text-emerald-800" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  Prompt Caching
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Models real write multipliers, read discounts, minimum token
                  thresholds (e.g., 1,024 or 4,096), and volume-scaled cache hit
                  rates.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <Timer className="h-5 w-5 text-emerald-800" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  Async Batch Pricing
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Applies verified 50% batch discounts strictly to the traffic
                  share that can tolerate a 24-hour window, respecting provider
                  stacking rules.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <GitFork className="h-5 w-5 text-emerald-800" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  Intelligent Routing &amp; Capacity
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Routes easy requests to compact models while preserving your
                  primary model for hard turns—plus Meterline&apos;s optional 20%
                  committed-use discount.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* EXAMPLE SAVINGS REPORT */}
        <section
          id="example-report"
          className="border-t border-slate-200/80 bg-white py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  Illustrative Example Data
                </span>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  See what a TokenTrim breakdown looks like
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-600">
                  Calculated live using our deterministic engine on three common
                  SaaS workloads (Support Chat, Nightly Ticket Triage, and PR Code
                  Review).
                </p>
              </div>
              <Link
                href="/optimizer?sample=1"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                Customize this workload
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-[#fafaf9]">
              <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">
                    Current Monthly Spend
                  </p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {formatUsd(exampleReport.totalCurrentMonthlyCost)}
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">
                    Optimized Monthly Spend
                  </p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
                    {formatUsd(exampleReport.totalOptimizedMonthlyCost)}
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">
                    Monthly Savings
                  </p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
                    {formatUsd(exampleReport.totalMonthlySavings)}
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">
                    Annualized Savings
                  </p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {formatUsd(exampleReport.totalAnnualSavings)}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto border-t border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Workload</th>
                      <th className="px-6 py-3">Current</th>
                      <th className="px-6 py-3">Recommended</th>
                      <th className="px-6 py-3 text-right">Monthly Savings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {exampleReport.workloads.map((row) => (
                      <tr key={row.workloadId}>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-900">
                            {row.workloadName}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {row.oneSentenceReason}
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-slate-700 tabular-nums">
                          <div>{row.currentModelName}</div>
                          <div className="text-slate-500">
                            {formatUsd(row.currentMonthlyCost)}/mo
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-emerald-900 tabular-nums">
                          <div>
                            {row.routingTargetModelName
                              ? `${row.routingSplitPct}% ${row.routingTargetModelName}`
                              : row.recommendedModelName}
                          </div>
                          <div className="text-emerald-700">
                            {formatUsd(row.optimizedMonthlyCost)}/mo
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right font-mono font-semibold text-emerald-800 tabular-nums">
                          {formatUsd(row.monthlySavings)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* PRIVACY & TRUST */}
        <section className="border-t border-slate-200/80 bg-[#fafaf9] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10">
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-800">
                    <ShieldCheck className="h-4 w-4" />
                    Privacy &amp; Calculation Integrity
                  </div>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900 sm:text-2xl">
                    Built to earn engineering trust
                  </h2>
                  <ul className="mt-4 space-y-2 text-sm text-slate-600">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        No LLM touches your math: AI only parses plain-English
                        descriptions into editable form fields.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        Public report links strip emails, company names, and raw
                        prompt descriptions automatically.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>
                        Every list price, cache rule, and quality tier links to an
                        official provider page or public benchmark.
                      </span>
                    </li>
                  </ul>
                </div>
                <div className="flex shrink-0 flex-col gap-2.5">
                  <Link
                    href="/methodology"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Read methodology
                  </Link>
                  <Link
                    href="/pricing-sources"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Inspect pricing sources
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section className="border-t border-slate-200/80 bg-white py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Frequently asked questions
            </h2>
            <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-[#fafaf9]">
              {FAQS.map((item) => (
                <details key={item.q} className="group p-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 sm:text-base">
                    <span>{item.q}</span>
                    <span className="text-slate-400 transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
