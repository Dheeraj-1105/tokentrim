import { ArrowRight, FileWarning } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ResultsDashboard } from "@/components/results/results-dashboard";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";
import { getPublicReportById } from "@/lib/database/reports";
import { formatPercent, formatUsd } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReportById(id);
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const canonicalUrl = `${baseUrl}/report/${id}`;

  if (!record) {
    return {
      title: "Report Not Found",
      description:
        "This TokenTrim LLM savings report could not be found or has expired.",
      alternates: { canonical: canonicalUrl },
    };
  }

  const annual = formatUsd(record.result.totalAnnualSavings);
  const pct = formatPercent(record.result.totalSavingsPct, 0);
  const current = formatUsd(record.result.totalCurrentMonthlyCost);
  const optimized = formatUsd(record.result.totalOptimizedMonthlyCost);

  const title = `${annual}/yr LLM Savings Report (-${pct})`;
  const description = `Deterministic LLM cost analysis across ${record.workloads.length} workload(s): reduce spend from ${current}/mo to ${optimized}/mo.`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      title: `TokenTrim Report — Save ${annual}/yr (-${pct})`,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: `TokenTrim Report — Save ${annual}/yr (-${pct})`,
      description,
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);
  const bookingUrl =
    process.env.METERLINE_BOOKING_URL ||
    "https://cal.com/meterline/llm-capacity-review";

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {!record ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <FileWarning className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-semibold text-slate-900">
              Shared report not found
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              This report identifier is invalid, unavailable, or database
              persistence is not configured on this environment.
            </p>
            <div className="mt-6">
              <Link
                href="/optimizer"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Create a new cost report
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
              <span>
                Public sanitized snapshot &bull; Generated{" "}
                <time dateTime={record.createdAt}>
                  {new Date(record.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </time>
              </span>
              <span>
                Personal contact details are excluded from public URLs.
              </span>
            </div>

            <ResultsDashboard
              report={record.result}
              workloads={record.workloads}
              mode="public_report"
              publicReportId={record.id}
              meterlineBookingUrl={bookingUrl}
            />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
