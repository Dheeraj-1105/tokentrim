"use client";

import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Info,
  Loader2,
  Mail,
  Share2,
  ShieldCheck,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { QUALITY_TIER_LABELS, TASK_LABELS } from "@/data/quality-tiers";
import { formatNumber, formatPercent, formatTokensCompact, formatUsd } from "@/lib/utils/format";
import type { AggregatedOptimizationReport, WorkloadInput } from "@/types";

const CostCharts = dynamic(
  () => import("@/components/charts/cost-charts"),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-76 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
        <div className="h-76 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
      </div>
    ),
  },
);

interface ResultsDashboardProps {
  report: AggregatedOptimizationReport;
  workloads: WorkloadInput[];
  mode: "interactive" | "public_report";
  publicReportId?: string;
  meterlineBookingUrl?: string;
}

export function ResultsDashboard({
  report,
  workloads,
  mode,
  publicReportId,
  meterlineBookingUrl = "https://cal.com/meterline/llm-capacity-review",
}: ResultsDashboardProps) {
  const [savedReportId, setSavedReportId] = useState<string | null>(
    publicReportId ?? null,
  );
  const [sharing, setSharing] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Lead / Email capture state
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<string>("1000_to_5000");
  const [marketingConsent, setMarketingConsent] = useState(true);
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadStatus, setLeadStatus] = useState<{
    type: "success" | "warning" | "error";
    message: string;
  } | null>(null);

  // Price-drop alert state (for <$50/mo or already-efficient setups)
  const [alertEmail, setAlertEmail] = useState("");
  const [alertConsent, setAlertConsent] = useState(true);
  const [submittingAlert, setSubmittingAlert] = useState(false);
  const [alertStatus, setAlertStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function ensurePublicReportCreated(): Promise<string | null> {
    if (savedReportId) return savedReportId;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workloads }),
    });
    const data = (await res.json()) as { id?: string; error?: string };
    if (!res.ok || !data.id) {
      throw new Error(
        data.error || "Unable to save report to database right now.",
      );
    }
    setSavedReportId(data.id);
    return data.id;
  }

  async function handleShareReport() {
    setSharing(true);
    setShareMsg(null);
    try {
      const id = await ensurePublicReportCreated();
      if (!id) return;
      const shareUrl = `${window.location.origin}/report/${id}`;

      if (navigator.share) {
        try {
          await navigator.share({
            title: `TokenTrim Savings Report (${formatPercent(report.totalSavingsPct, 0)} potential reduction)`,
            text: `Estimated ${formatUsd(report.totalAnnualSavings)}/yr in LLM API savings analyzed on TokenTrim.`,
            url: shareUrl,
          });
          setShareMsg(`Shared public link: ${shareUrl}`);
          return;
        } catch {
          // Fall through to clipboard copy if user dismissed native share
        }
      }

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
      setShareMsg(`Public report created and link ready: ${shareUrl}`);
    } catch (err) {
      setShareMsg(
        err instanceof Error
          ? err.message
          : "Sharing requires database configuration.",
      );
    } finally {
      setSharing(false);
    }
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingLead(true);
    setLeadStatus(null);
    try {
      const id = await ensurePublicReportCreated();
      if (!id) throw new Error("Report could not be saved.");

      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: id,
          email,
          companyName,
          role,
          monthlySpendBand: spendBand,
          marketingConsent,
        }),
      });

      const data = (await res.json()) as {
        saved?: boolean;
        emailSent?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        setLeadStatus({
          type: "error",
          message: data.error || "Could not save lead details.",
        });
        return;
      }

      if (data.emailSent) {
        setLeadStatus({
          type: "success",
          message:
            data.message ||
            "Report saved and transactional email sent with your public link.",
        });
      } else {
        setLeadStatus({
          type: "warning",
          message:
            data.message ||
            "Report and lead details were saved in the database, but transactional email delivery is currently unavailable or not configured.",
        });
      }
    } catch (err) {
      setLeadStatus({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Database is not configured; cannot persist report remotely.",
      });
    } finally {
      setSubmittingLead(false);
    }
  }

  async function handlePriceAlertSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingAlert(true);
    setAlertStatus(null);
    try {
      const watchedModels = Array.from(
        new Set(workloads.map((w) => w.modelId)),
      );
      const res = await fetch("/api/price-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: alertEmail,
          reportId: savedReportId ?? undefined,
          watchedModels,
          consent: alertConsent,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setAlertStatus({
          type: "error",
          message: data.error || "Unable to register price alert.",
        });
        return;
      }
      setAlertStatus({
        type: "success",
        message:
          data.message ||
          "Subscribed! We will notify you when verified pricing drops for your stack.",
      });
      setAlertEmail("");
    } catch {
      setAlertStatus({
        type: "error",
        message: "Price alert service unavailable right now.",
      });
    } finally {
      setSubmittingAlert(false);
    }
  }

  const publicUrl =
    savedReportId && typeof window !== "undefined"
      ? `${window.location.origin}/report/${savedReportId}`
      : savedReportId
        ? `/report/${savedReportId}`
        : null;

  return (
    <div className="space-y-8">
      {/* ACTION BAR */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-800">
            <span>Deterministic Cost Report</span>
            <span>&bull;</span>
            <span className="font-mono">{report.catalogVersion}</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {report.ctaTier === "low_savings"
              ? "Your LLM stack is already lean"
              : `Potential savings of ${formatUsd(report.totalAnnualSavings)}/year`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === "interactive" ? (
            <>
              <Link
                href="/optimizer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-4 w-4" />
                Edit workloads
              </Link>
              <button
                type="button"
                onClick={handleShareReport}
                disabled={sharing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {sharing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : copied ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Share2 className="h-4 w-4" />
                )}
                {copied ? "Copied link" : "Share report"}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={async () => {
                  if (navigator.clipboard) {
                    await navigator.clipboard.writeText(window.location.href);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 3000);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-700" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? "Copied URL" : "Copy link"}
              </button>
              <Link
                href="/optimizer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Analyze another workload
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>
      </div>

      {shareMsg && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950"
        >
          <span>{shareMsg}</span>
          {publicUrl && savedReportId && (
            <Link
              href={`/report/${savedReportId}`}
              className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
            >
              Open public report
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}

      {/* HEADLINE METRICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Current Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {formatUsd(report.totalCurrentMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {report.workloads.length} workload
            {report.workloads.length > 1 ? "s" : ""}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
          <p className="text-xs font-medium text-emerald-900">
            Optimized Monthly Spend
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-emerald-900 tabular-nums">
            {formatUsd(report.totalOptimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-emerald-800">
            {formatPercent(report.totalSavingsPct, 1)} reduction on list rates
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Monthly Savings</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-emerald-800 tabular-nums">
            {formatUsd(report.totalMonthlySavings)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Zero double-counting applied
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Annual Savings</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {formatUsd(report.totalAnnualSavings)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Up to {formatUsd(report.totalMeterlineAnnualSavings)} with Meterline
          </p>
        </div>
      </div>

      {/* CONDITIONAL HIGH-SAVINGS OR LOW-SAVINGS CALLOUT */}
      {report.ctaTier === "high_savings" && (
        <section className="rounded-2xl border border-emerald-800/30 bg-slate-900 p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                Meterline Committed Capacity &amp; Gateway
              </span>
              <h2 className="mt-3 text-xl font-semibold sm:text-2xl">
                Unlock an extra {formatUsd(report.totalMeterlineAdditionalMonthlySavings)}
                /mo ({formatUsd(report.totalMeterlineAdditionalMonthlySavings * 12)}
                /yr) with Meterline
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Because your team can save over \$1,000/month, you qualify for
                Meterline&apos;s committed-use API capacity (modeled here at a
                fictional flat 20% discount off optimized list rates, bringing
                spend down to{" "}
                <strong className="font-mono text-emerald-300">
                  {formatUsd(report.totalMeterlineOptimizedMonthlyCost)}/mo
                </strong>
                ) plus managed prompt routing without re-architecting your
                codebase.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2.5">
              <a
                href={meterlineBookingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <Calendar className="h-4 w-4" />
                Book Meterline capacity call
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <span className="text-center text-[11px] text-slate-400">
                Fictional company booking action for assignment
              </span>
            </div>
          </div>
        </section>
      )}

      {report.ctaTier === "low_savings" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <Bell className="h-3.5 w-3.5 text-emerald-700" />
                Honest Assessment
              </div>
              <h2 className="mt-2 text-xl font-semibold text-slate-900">
                Limited savings available today ({formatUsd(report.totalMonthlySavings)}/mo)
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Your current models and token footprint are already close to the
                efficient frontier for your quality constraints—we will not
                manufacture fake savings. Leave your email and we will alert you
                the next time providers cut rates or release a cheaper tier for
                your stack.
              </p>
            </div>

            {mode === "interactive" && (
              <form
                onSubmit={handlePriceAlertSubmit}
                className="space-y-3 rounded-xl border border-slate-200 bg-[#fafaf9] p-4 lg:col-span-5"
              >
                <label
                  htmlFor="price-alert-email"
                  className="block text-xs font-semibold text-slate-900"
                >
                  Tell me when prices drop for my stack
                </label>
                <input
                  id="price-alert-email"
                  type="email"
                  required
                  value={alertEmail}
                  onChange={(e) => setAlertEmail(e.target.value)}
                  placeholder="engineer@company.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={alertConsent}
                    onChange={(e) => setAlertConsent(e.target.checked)}
                    className="mt-0.5 accent-emerald-700"
                  />
                  <span>
                    Email me only when verified pricing changes for my watched
                    models.
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={submittingAlert || !alertConsent}
                  className="w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submittingAlert ? "Subscribing..." : "Notify me on price drops"}
                </button>
                {alertStatus && (
                  <p
                    className={`text-xs ${
                      alertStatus.type === "success"
                        ? "text-emerald-800"
                        : "text-rose-700"
                    }`}
                  >
                    {alertStatus.message}
                  </p>
                )}
              </form>
            )}
          </div>
        </section>
      )}

      {/* CHARTS */}
      <CostCharts report={report} />

      {/* PER-WORKLOAD BREAKDOWN + TOP 3 ALTERNATIVES */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Per-Workload Optimization Breakdown
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Strategy comparisons, incremental lever savings, and top-three
            eligible alternatives per workload.
          </p>
        </div>

        {report.workloads.map((wl) => (
          <div
            key={wl.workloadId}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {wl.workloadName}
                  </h3>
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                    {TASK_LABELS[wl.taskType]}
                  </span>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-900 ring-1 ring-emerald-200">
                    {QUALITY_TIER_LABELS[wl.recommendedQualityTier]} tier
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {formatNumber(wl.requestsPerMonth)} req/mo &bull;{" "}
                  {formatTokensCompact(wl.avgInputTokens)} in /{" "}
                  {formatTokensCompact(wl.avgOutputTokens)} out
                </p>
              </div>

              <div className="flex items-center gap-6 font-mono text-sm tabular-nums">
                <div>
                  <span className="block text-[11px] font-sans text-slate-500">
                    Current
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatUsd(wl.currentMonthlyCost)}/mo
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-sans text-slate-500">
                    Recommended
                  </span>
                  <span className="font-semibold text-emerald-800">
                    {formatUsd(wl.optimizedMonthlyCost)}/mo
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-sans text-slate-500">
                    Savings
                  </span>
                  <span className="font-semibold text-emerald-800">
                    -{formatUsd(wl.monthlySavings)}/mo
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                  Recommended Strategy:{" "}
                  {wl.routingTargetModelName
                    ? `Route ${wl.routingSplitPct}% to ${wl.routingTargetModelName}`
                    : wl.recommendedModelName}
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {wl.oneSentenceReason}
                </p>
                <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs text-slate-700 tabular-nums">
                  <span>
                    Downgrade:{" "}
                    {formatUsd(wl.leverBreakdown.modelDowngradeSavings)}
                  </span>
                  <span>&bull;</span>
                  <span>
                    Routing: {formatUsd(wl.leverBreakdown.routingSavings)}
                  </span>
                  <span>&bull;</span>
                  <span>
                    Caching: {formatUsd(wl.leverBreakdown.promptCachingSavings)}
                  </span>
                  <span>&bull;</span>
                  <span>
                    Batching: {formatUsd(wl.leverBreakdown.batchPricingSavings)}
                  </span>
                  <span>&bull;</span>
                  <span className="text-emerald-800">
                    Meterline (-20%): -
                    {formatUsd(wl.meterlineAdditionalMonthlySavings)}/mo extra
                  </span>
                </div>
              </div>

              {wl.topThreeAlternatives.length > 0 && (
                <div className="mt-5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Top Eligible Model Alternatives
                  </h4>
                  <div className="mt-2.5 overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Provider &amp; Model</th>
                          <th className="px-4 py-2.5 text-right">
                            Est. Monthly Cost
                          </th>
                          <th className="px-4 py-2.5 text-right">
                            List In / Out (1M)
                          </th>
                          <th className="px-4 py-2.5">Quality Tier</th>
                          <th className="px-4 py-2.5 text-right">
                            Potential Savings
                          </th>
                          <th className="px-4 py-2.5">Trade-offs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {wl.topThreeAlternatives.map((alt) => (
                          <tr key={alt.modelId}>
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {alt.providerName} &bull; {alt.displayName}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">
                              {formatUsd(alt.estimatedMonthlyCost)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                              {formatUsd(alt.inputPerMillion, 3)} /{" "}
                              {formatUsd(alt.outputPerMillion, 3)}
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                {QUALITY_TIER_LABELS[alt.qualityTierForTask]}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-800 tabular-nums">
                              {formatUsd(alt.monthlySavings)} (
                              {formatPercent(alt.savingsPct, 0)})
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {alt.tradeOff}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {wl.assumptionsApplied.length > 0 && (
                <div className="mt-4 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    Workload assumptions:
                  </span>{" "}
                  {wl.assumptionsApplied.join(" ")}
                </div>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* SAVE REPORT BY EMAIL (INTERACTIVE MODE) */}
      {mode === "interactive" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-800">
                <Mail className="h-3.5 w-3.5" />
                Save &amp; Export
              </div>
              <h2 className="mt-2 text-xl font-semibold text-slate-900">
                Email this savings report
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Receive a formatted copy of your savings breakdown and a
                permanent public URL you can share with engineering leadership.
                Your email and company name are stored separately and never
                appear on the public report page.
              </p>
            </div>

            <form
              onSubmit={handleLeadSubmit}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7"
            >
              <div>
                <label
                  htmlFor="lead-email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Work Email *
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-company"
                  className="block text-xs font-medium text-slate-700"
                >
                  Company Name (optional)
                </label>
                <input
                  id="lead-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme AI"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-role"
                  className="block text-xs font-medium text-slate-700"
                >
                  Role (optional)
                </label>
                <input
                  id="lead-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Staff Engineer / CTO"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-spend"
                  className="block text-xs font-medium text-slate-700"
                >
                  Monthly LLM Spend Band
                </label>
                <select
                  id="lead-spend"
                  value={spendBand}
                  onChange={(e) => setSpendBand(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="under_100">Under $100 / mo</option>
                  <option value="100_to_1000">$100 – $1,000 / mo</option>
                  <option value="1000_to_5000">$1,000 – $5,000 / mo</option>
                  <option value="5000_to_25000">$5,000 – $25,000 / mo</option>
                  <option value="over_25000">$25,000+ / mo</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="mt-0.5 accent-emerald-700"
                  />
                  <span>
                    Send me this report link and occasional Meterline capacity
                    updates (fictional assignment opt-in).
                  </span>
                </label>
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submittingLead}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submittingLead ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving &amp; sending...
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4" />
                      Save &amp; email report
                    </>
                  )}
                </button>
              </div>

              {leadStatus && (
                <div
                  role="status"
                  className={`sm:col-span-2 rounded-xl border p-3 text-xs ${
                    leadStatus.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                      : leadStatus.type === "warning"
                        ? "border-amber-200 bg-amber-50 text-amber-950"
                        : "border-rose-200 bg-rose-50 text-rose-900"
                  }`}
                >
                  {leadStatus.message}
                </div>
              )}
            </form>
          </div>
        </section>
      )}

      {/* ASSUMPTIONS, METHODOLOGY & TRANSPARENCY */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Info className="h-4 w-4 text-emerald-700" />
            Assumptions, Limitations &amp; Sources
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-emerald-800">
            <Link href="/methodology" className="hover:underline">
              Full methodology &rarr;
            </Link>
            <Link href="/pricing-sources" className="hover:underline">
              Verified pricing sources &rarr;
            </Link>
          </div>
        </div>
        <ul className="mt-4 space-y-2 text-xs leading-relaxed text-slate-600">
          {report.globalAssumptions.map((assumption, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
              <span>{assumption}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
