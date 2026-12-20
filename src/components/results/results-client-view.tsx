"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ResultsDashboard } from "@/components/results/results-dashboard";
import { optimizeWorkloads } from "@/lib/engine/optimizer";
import { SAMPLE_WORKLOADS } from "@/lib/utils/sample-workloads";
import {
  loadWorkloadsFromStorage,
  saveWorkloadsToStorage,
} from "@/lib/utils/storage";
import type { WorkloadInput } from "@/types";

const subscribeNoop = () => () => {};

export function ResultsClientView({
  meterlineBookingUrl,
}: {
  meterlineBookingUrl: string;
}) {
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const [overrideWorkloads, setOverrideWorkloads] = useState<
    WorkloadInput[] | null
  >(null);

  const workloads = useMemo(() => {
    if (overrideWorkloads) return overrideWorkloads;
    if (!isClient) return null;
    return loadWorkloadsFromStorage().workloads;
  }, [isClient, overrideWorkloads]);

  const report = useMemo(() => {
    if (!workloads || workloads.length === 0) return null;
    return optimizeWorkloads(workloads);
  }, [workloads]);

  if (!isClient) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-72 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (!report || !workloads) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">
          No workloads configured yet
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Describe your LLM stack in plain English or add workload lines in the
          optimizer to generate your cost breakdown.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/optimizer"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Open Workload Optimizer
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              saveWorkloadsToStorage(SAMPLE_WORKLOADS);
              setOverrideWorkloads(SAMPLE_WORKLOADS);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-emerald-700" />
            Load sample report
          </button>
        </div>
      </div>
    );
  }

  return (
    <ResultsDashboard
      report={report}
      workloads={workloads}
      mode="interactive"
      meterlineBookingUrl={meterlineBookingUrl}
    />
  );
}
