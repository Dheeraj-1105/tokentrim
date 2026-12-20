import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";
import { WorkloadOptimizerClient } from "@/components/workloads/workload-form";

export const metadata: Metadata = {
  title: "Workload Optimizer",
  description:
    "Describe your LLM workloads in plain English or enter token volumes manually to calculate deterministic savings.",
};

export default function OptimizerPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            No Login Required &bull; Local Auto-Save
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-900">
            Analyze Your LLM Workloads
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Describe your stack in plain English for automatic field extraction,
            or configure each workload row manually. Form state persists across
            reloads.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              Loading workload configuration...
            </div>
          }
        >
          <WorkloadOptimizerClient />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
