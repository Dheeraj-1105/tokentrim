import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";
import {
  MODEL_CATALOG,
  PRICING_CATALOG_VERSION,
  PROVIDER_META,
  getAllProviderIds,
  getModelsByProvider,
} from "@/data/models";
import { formatUsd } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Pricing Sources",
  description:
    "Verified official per-million-token API pricing, prompt caching rates, batch discounts, and context thresholds across six LLM providers.",
};

export default function PricingSourcesPage() {
  const providerIds = getAllProviderIds();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Single Source of Truth &bull; Version {PRICING_CATALOG_VERSION}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              Verified Model Pricing Sources
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Catalog of {MODEL_CATALOG.length} model entries, including current recommendations and historical baselines. Dates and sources are listed per model. Historical prices are illustrative, not live quotes.
            </p>
          </div>
          <Link
            href="/optimizer"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Open Cost Optimizer
          </Link>
        </div>

        <div className="mt-10 space-y-10">
          {providerIds.map((pid) => {
            const meta = PROVIDER_META[pid];
            const models = getModelsByProvider(pid);

            return (
              <section
                key={pid}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {meta.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">{meta.notes}</p>
                  </div>
                  <a
                    href={meta.officialPricingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-emerald-800 hover:underline"
                  >
                    Official rate card
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-3">Model</th>
                        <th className="px-4 py-3 text-right">Input / 1M</th>
                        <th className="px-4 py-3 text-right">Output / 1M</th>
                        <th className="px-4 py-3 text-right">Cache Read</th>
                        <th className="px-4 py-3 text-right">Batch In / Out</th>
                        <th className="px-4 py-3 text-right">Context</th>
                        <th className="px-6 py-3">Limitations &amp; Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {models.map((m) => (
                        <tr key={m.id} className="align-top">
                          <td className="px-6 py-3.5">
                            <div className="font-medium text-slate-900">
                              {m.displayName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500">
                              {m.id} &bull; {m.availabilityStatus === "ga" ? m.tierLabel : "Historical baseline only"}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                            {formatUsd(m.inputPerMillion, 3)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                            {formatUsd(m.outputPerMillion, 3)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                            {m.cachingSupported && m.cacheReadPerMillion !== null
                              ? formatUsd(m.cacheReadPerMillion, 3)
                              : "Unsupported"}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                            {m.batchSupported &&
                            m.batchInputPerMillion !== null &&
                            m.batchOutputPerMillion !== null
                              ? `${formatUsd(m.batchInputPerMillion, 3)} / ${formatUsd(m.batchOutputPerMillion, 3)}`
                              : "Unsupported"}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                            {Math.round(m.contextWindow / 1000).toLocaleString()}K
                          </td>
                          <td className="px-6 py-3.5 text-xs text-slate-600">
                            {m.pricingLimitations}
                            <div className="mt-1 text-[11px]">Catalog date: {m.dateVerified}</div>
                            <div className="mt-1 flex flex-wrap gap-2">
                              {m.sourceUrls.map((url, i) => <a key={url} href={url} target="_blank" rel="noreferrer" className="text-emerald-800 underline">Source {i + 1}</a>)}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
