"use client";

import {
  AlertCircle,
  Check,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useState } from "react";
import { MODEL_CATALOG, PROVIDER_META, getAllProviderIds, getModelsByProvider } from "@/data/models";
import { QUALITY_REQUIREMENT_LABELS, TASK_LABELS } from "@/data/quality-tiers";
import { SAMPLE_PLAIN_ENGLISH_DESCRIPTION } from "@/lib/utils/sample-workloads";
import type {
  ExtractedWorkloadDraft,
  IntakeConfidence,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadInput,
} from "@/types";

interface AiIntakePanelProps {
  onApplyReviewedWorkloads: (workloads: WorkloadInput[]) => void;
}

const CONFIDENCE_STYLES: Record<
  IntakeConfidence,
  { label: string; className: string }
> = {
  provided: {
    label: "From prompt",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  inferred: {
    label: "Inferred",
    className: "bg-amber-50 text-amber-900 border-amber-200",
  },
  uncertain: {
    label: "Uncertain — verify",
    className: "bg-rose-50 text-rose-800 border-rose-200",
  },
};

function ConfidenceBadge({ status }: { status: IntakeConfidence }) {
  const meta = CONFIDENCE_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export function AiIntakePanel({ onApplyReviewedWorkloads }: AiIntakePanelProps) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<ExtractedWorkloadDraft[] | null>(null);

  const remainingChars = 2000 - description.length;

  async function handleExtract(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setDrafts(null);

    if (description.trim().length < 10) {
      setErrorMsg(
        "Please describe your workload in at least 10 characters, or use the manual form below.",
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: description.trim() }),
      });

      const data = (await res.json()) as {
        workloads?: ExtractedWorkloadDraft[];
        error?: string;
        code?: string;
      };

      if (!res.ok || !data.workloads || data.workloads.length === 0) {
        setErrorMsg(
          data.error ||
            "Plain-English extraction is currently unavailable. Please enter or edit your workloads manually below.",
        );
        return;
      }

      setDrafts(data.workloads);
    } catch {
      setErrorMsg(
        "Network or timeout error while reaching the AI extractor. Your manual form below remains fully operational.",
      );
    } finally {
      setLoading(false);
    }
  }

  function updateDraft(
    index: number,
    patch: Partial<ExtractedWorkloadDraft>,
  ) {
    setDrafts((prev) => {
      if (!prev) return prev;
      return prev.map((d, i) => (i === index ? { ...d, ...patch } : d));
    });
  }

  function handleConfirmReview() {
    if (!drafts) return;
    const confirmed: WorkloadInput[] = drafts.map((d, idx) => ({
      id:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `ai-${Date.now()}-${idx}`,
      name: d.name.trim() || `Extracted Workload ${idx + 1}`,
      provider: d.provider,
      modelId: d.modelId,
      requestsPerMonth: Math.max(0, Math.round(d.requestsPerMonth || 0)),
      avgInputTokens: Math.max(1, Math.round(d.avgInputTokens || 1000)),
      avgOutputTokens: Math.max(1, Math.round(d.avgOutputTokens || 300)),
      taskType: d.taskType,
      qualityRequirement: d.qualityRequirement,
      repeatedPrefixPct: Math.min(100, Math.max(0, d.repeatedPrefixPct || 0)),
      batchEligiblePct: Math.min(100, Math.max(0, d.batchEligiblePct || 0)),
    }));
    onApplyReviewedWorkloads(confirmed);
    setDrafts(null);
  }

  return (
    <section
      aria-labelledby="ai-intake-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-800">
            <Sparkles className="h-3.5 w-3.5" />
            Option 1: Describe with AI
          </div>
          <h2
            id="ai-intake-heading"
            className="mt-1 text-lg font-semibold text-slate-900"
          >
            Plain-English Workload Extractor
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Describe your LLM features in your own words. AI only extracts
            structured fields for your review—never prices or savings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDescription(SAMPLE_PLAIN_ENGLISH_DESCRIPTION);
            setErrorMsg(null);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <Wand2 className="h-3.5 w-3.5 text-emerald-700" />
          Paste example prompt
        </button>
      </div>

      <form onSubmit={handleExtract} className="mt-4">
        <label htmlFor="plain-english-input" className="sr-only">
          Describe your LLM workloads in plain English
        </label>
        <textarea
          id="plain-english-input"
          rows={3}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder='e.g. "We run a support chatbot using GPT-4-class models with 40,000 conversations per month, a long system prompt, and a nightly classification job processing 200,000 tickets."'
          className="w-full rounded-xl border border-slate-300 bg-[#fafaf9] p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none"
        />

        <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <span className="text-xs text-slate-500 tabular-nums">
            {remainingChars} / 2,000 characters remaining
          </span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting fields...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-emerald-400" />
                Extract workloads for review
              </>
            )}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-medium">AI intake fallback active</p>
            <p className="mt-0.5 text-amber-900">{errorMsg}</p>
          </div>
        </div>
      )}

      {drafts && drafts.length > 0 && (
        <div className="mt-6 rounded-xl border-2 border-emerald-700/30 bg-emerald-50/40 p-5">
          <div className="flex flex-col justify-between gap-2 border-b border-emerald-200/70 pb-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Review Extracted Workloads ({drafts.length})
              </h3>
              <p className="text-xs text-slate-600">
                Verify inferred or uncertain values before applying them to the
                cost calculator.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrafts(null)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleConfirmReview}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                Confirm &amp; Apply to Form
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {drafts.map((draft, idx) => {
              const providerModels = getModelsByProvider(draft.provider);
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Workload Name
                      </label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) =>
                          updateDraft(idx, { name: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-medium text-slate-700">
                          Provider
                        </label>
                        <ConfidenceBadge status={draft.fieldSources.provider} />
                      </div>
                      <select
                        value={draft.provider}
                        onChange={(e) => {
                          const newProv = e.target.value as ProviderId;
                          const firstModel =
                            getModelsByProvider(newProv)[0]?.id ??
                            MODEL_CATALOG[0]!.id;
                          updateDraft(idx, {
                            provider: newProv,
                            modelId: firstModel,
                          });
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        {getAllProviderIds().map((pid) => (
                          <option key={pid} value={pid}>
                            {PROVIDER_META[pid].name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-medium text-slate-700">
                          Model
                        </label>
                        <ConfidenceBadge status={draft.fieldSources.modelId} />
                      </div>
                      <select
                        value={draft.modelId}
                        onChange={(e) =>
                          updateDraft(idx, { modelId: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        {providerModels.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.displayName}{m.availabilityStatus !== "ga" ? " (historical baseline only)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-medium text-slate-700">
                          Requests / Month
                        </label>
                        <ConfidenceBadge
                          status={draft.fieldSources.requestsPerMonth}
                        />
                      </div>
                      <input
                        type="number"
                        min={1}
                        value={draft.requestsPerMonth}
                        onChange={(e) =>
                          updateDraft(idx, {
                            requestsPerMonth: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-medium text-slate-700">
                          Avg Input Tokens
                        </label>
                        <ConfidenceBadge
                          status={draft.fieldSources.avgInputTokens}
                        />
                      </div>
                      <input
                        type="number"
                        min={1}
                        value={draft.avgInputTokens}
                        onChange={(e) =>
                          updateDraft(idx, {
                            avgInputTokens: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-medium text-slate-700">
                          Avg Output Tokens
                        </label>
                        <ConfidenceBadge
                          status={draft.fieldSources.avgOutputTokens}
                        />
                      </div>
                      <input
                        type="number"
                        min={1}
                        value={draft.avgOutputTokens}
                        onChange={(e) =>
                          updateDraft(idx, {
                            avgOutputTokens: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-medium text-slate-700">
                          Task Type
                        </label>
                        <ConfidenceBadge status={draft.fieldSources.taskType} />
                      </div>
                      <select
                        value={draft.taskType}
                        onChange={(e) =>
                          updateDraft(idx, {
                            taskType: e.target.value as TaskType,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        {(Object.keys(TASK_LABELS) as TaskType[]).map((t) => (
                          <option key={t} value={t}>
                            {TASK_LABELS[t]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-medium text-slate-700">
                          Quality Requirement
                        </label>
                        <ConfidenceBadge
                          status={draft.fieldSources.qualityRequirement}
                        />
                      </div>
                      <select
                        value={draft.qualityRequirement}
                        onChange={(e) =>
                          updateDraft(idx, {
                            qualityRequirement: e.target
                              .value as QualityRequirement,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        {(
                          Object.keys(
                            QUALITY_REQUIREMENT_LABELS,
                          ) as QualityRequirement[]
                        ).map((q) => (
                          <option key={q} value={q}>
                            {QUALITY_REQUIREMENT_LABELS[q]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          Repeated Prefix (%)
                        </label>
                        <ConfidenceBadge
                          status={draft.fieldSources.repeatedPrefixPct}
                        />
                      </div>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.repeatedPrefixPct}
                        onChange={(e) =>
                          updateDraft(idx, {
                            repeatedPrefixPct: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">
                          24h Batch-Eligible (%)
                        </label>
                        <ConfidenceBadge
                          status={draft.fieldSources.batchEligiblePct}
                        />
                      </div>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.batchEligiblePct}
                        onChange={(e) =>
                          updateDraft(idx, {
                            batchEligiblePct: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  {draft.notes && (
                    <p className="mt-2.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">
                        AI extraction note:
                      </span>{" "}
                      {draft.notes}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
