"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ArrowRight,
  Copy,
  HelpCircle,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import {
  PROVIDER_META,
  getAllProviderIds,
  getModelById,
  getModelsByProvider,
} from "@/data/models";
import {
  QUALITY_REQUIREMENT_LABELS,
  TASK_LABELS,
} from "@/data/quality-tiers";
import { formatUsd } from "@/lib/utils/format";
import { SAMPLE_WORKLOADS } from "@/lib/utils/sample-workloads";
import {
  clearWorkloadsStorage,
  createEmptyWorkload,
  loadWorkloadsFromStorage,
  saveWorkloadsToStorage,
} from "@/lib/utils/storage";
import {
  WorkloadsFormSchema,
  type WorkloadsFormValues,
} from "@/schemas/workload";
import type { ProviderId, QualityRequirement, TaskType, WorkloadInput } from "@/types";
import { AiIntakePanel } from "./ai-intake-panel";

function FieldLabel({
  htmlFor,
  label,
  hint,
}: {
  htmlFor: string;
  label: string;
  hint: string;
}) {
  return (
    <div className="flex items-center justify-between gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-slate-700"
      >
        {label}
      </label>
      <span
        title={hint}
        aria-label={hint}
        className="inline-flex cursor-help text-slate-400 hover:text-slate-600"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}

export function WorkloadOptimizerClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hydratedRef = useRef(false);
  const [corruptedNotice, setCorruptedNotice] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const form = useForm<WorkloadsFormValues>({
    resolver: zodResolver(WorkloadsFormSchema),
    defaultValues: {
      workloads: [createEmptyWorkload(1)],
    },
    mode: "onChange",
  });

  const { fields, append, remove, insert } = useFieldArray({
    control: form.control,
    name: "workloads",
  });

  const watchedWorkloads = useWatch({
    control: form.control,
    name: "workloads",
  });

  // Restore saved workloads or load sample when ?sample=1
  useEffect(() => {
    const loadSample = searchParams.get("sample") === "1";
    if (loadSample) {
      form.reset({ workloads: SAMPLE_WORKLOADS });
      saveWorkloadsToStorage(SAMPLE_WORKLOADS);
      hydratedRef.current = true;
      return;
    }

    const { workloads, wasCorrupted } = loadWorkloadsFromStorage();
    if (wasCorrupted) {
      queueMicrotask(() => setCorruptedNotice(true));
    }
    if (workloads && workloads.length > 0) {
      form.reset({ workloads });
    }
    hydratedRef.current = true;
  }, [form, searchParams]);

  // Persist valid or in-progress form changes cleanly to localStorage
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (watchedWorkloads && watchedWorkloads.length > 0) {
      saveWorkloadsToStorage(watchedWorkloads);
    }
  }, [watchedWorkloads]);

  function handleApplyAiWorkloads(extracted: WorkloadInput[]) {
    form.reset({ workloads: extracted });
    saveWorkloadsToStorage(extracted);
    setAppliedBanner(
      `Applied ${extracted.length} reviewed workload${extracted.length > 1 ? "s" : ""} to the calculator. Review numbers below and click Calculate Savings.`,
    );
  }

  function handleLoadSample() {
    form.reset({ workloads: SAMPLE_WORKLOADS });
    saveWorkloadsToStorage(SAMPLE_WORKLOADS);
    setAppliedBanner("Loaded 3-workload SaaS sample stack.");
  }

  function handleReset() {
    const initial = [createEmptyWorkload(1)];
    form.reset({ workloads: initial });
    clearWorkloadsStorage();
    setAppliedBanner(null);
    setCorruptedNotice(false);
  }

  function handleDuplicate(index: number) {
    const current = form.getValues(`workloads.${index}`);
    if (!current) return;
    const copy: WorkloadInput = {
      ...current,
      id: createEmptyWorkload(index + 2).id,
      name: `${current.name} (Copy)`.slice(0, 80),
    };
    insert(index + 1, copy);
  }

  function onSubmit(values: WorkloadsFormValues) {
    saveWorkloadsToStorage(values.workloads);
    router.push("/results");
  }

  const errors = form.formState.errors.workloads;

  return (
    <div className="space-y-8">
      {corruptedNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Saved browser state was corrupted or outdated and was safely reset to
            a clean workload.
          </span>
        </div>
      )}

      <AiIntakePanel onApplyReviewedWorkloads={handleApplyAiWorkloads} />

      {appliedBanner && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          {appliedBanner}
        </div>
      )}

      <section
        aria-labelledby="manual-workload-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Option 2: Enter or Refine Manually
            </p>
            <h2
              id="manual-workload-heading"
              className="mt-1 text-lg font-semibold text-slate-900"
            >
              Workload Configuration ({fields.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
              Load sample workload
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset form
            </button>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-6">
          {fields.map((field, index) => {
            const currentProvider =
              watchedWorkloads[index]?.provider ?? field.provider;
            const currentModelId =
              watchedWorkloads[index]?.modelId ?? field.modelId;
            const providerModels = getModelsByProvider(currentProvider);
            const selectedModel = getModelById(currentModelId);
            const rowErrors = Array.isArray(errors) ? errors[index] : undefined;
            const prefixPct =
              Number(watchedWorkloads[index]?.repeatedPrefixPct) || 0;
            const batchPct =
              Number(watchedWorkloads[index]?.batchEligiblePct) || 0;

            return (
              <div
                key={field.id}
                className="rounded-xl border border-slate-200 bg-[#fafaf9] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 font-mono text-xs font-semibold text-white">
                      {index + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {watchedWorkloads[index]?.name || `Workload ${index + 1}`}
                    </span>
                    {selectedModel && (
                      <span className="hidden rounded bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200 sm:inline">
                        {formatUsd(selectedModel.inputPerMillion, 3)} in /{" "}
                        {formatUsd(selectedModel.outputPerMillion, 3)} out per 1M
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(index)}
                      aria-label={`Duplicate workload ${index + 1}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </button>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        aria-label={`Remove workload ${index + 1}`}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <FieldLabel
                      htmlFor={`wl-name-${index}`}
                      label="Workload Name"
                      hint="Descriptive label for this feature or background job (e.g., Support Chatbot)."
                    />
                    <input
                      id={`wl-name-${index}`}
                      type="text"
                      {...form.register(`workloads.${index}.name`)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                    {rowErrors?.name && (
                      <p className="mt-1 text-xs text-rose-600">
                        {rowErrors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor={`wl-provider-${index}`}
                      label="Current Provider"
                      hint="Select the API vendor currently serving this workload."
                    />
                    <select
                      id={`wl-provider-${index}`}
                      value={currentProvider}
                      onChange={(e) => {
                        const newProvider = e.target.value as ProviderId;
                        const defaultModel =
                          getModelsByProvider(newProvider)[0]?.id ?? "";
                        form.setValue(`workloads.${index}.provider`, newProvider, {
                          shouldValidate: true,
                        });
                        form.setValue(`workloads.${index}.modelId`, defaultModel, {
                          shouldValidate: true,
                        });
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      {getAllProviderIds().map((pid) => (
                        <option key={pid} value={pid}>
                          {PROVIDER_META[pid].name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor={`wl-model-${index}`}
                      label="Current Model"
                      hint="Verified catalog model currently running this workload."
                    />
                    <select
                      id={`wl-model-${index}`}
                      {...form.register(`workloads.${index}.modelId`)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.displayName} ({m.availabilityStatus === "ga" ? m.tierLabel : "Historical baseline only"})
                        </option>
                      ))}
                    </select>
                    {rowErrors?.modelId && (
                      <p className="mt-1 text-xs text-rose-600">
                        {rowErrors.modelId.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor={`wl-reqs-${index}`}
                      label="Requests per Month"
                      hint="Total monthly API calls for this workload."
                    />
                    <input
                      id={`wl-reqs-${index}`}
                      type="number"
                      min={0}
                      step={1}
                      {...form.register(`workloads.${index}.requestsPerMonth`, {
                        valueAsNumber: true,
                      })}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                    />
                    {rowErrors?.requestsPerMonth && (
                      <p className="mt-1 text-xs text-rose-600">
                        {rowErrors.requestsPerMonth.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor={`wl-in-${index}`}
                      label="Avg Input Tokens / Request"
                      hint="Average prompt length including system instructions, RAG chunks, and user message (~4 chars = 1 token)."
                    />
                    <input
                      id={`wl-in-${index}`}
                      type="number"
                      min={1}
                      step={1}
                      {...form.register(`workloads.${index}.avgInputTokens`, {
                        valueAsNumber: true,
                      })}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                    />
                    {rowErrors?.avgInputTokens && (
                      <p className="mt-1 text-xs text-rose-600">
                        {rowErrors.avgInputTokens.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor={`wl-out-${index}`}
                      label="Avg Output Tokens / Request"
                      hint="Average completion tokens generated per call (including reasoning tokens if applicable)."
                    />
                    <input
                      id={`wl-out-${index}`}
                      type="number"
                      min={1}
                      step={1}
                      {...form.register(`workloads.${index}.avgOutputTokens`, {
                        valueAsNumber: true,
                      })}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                    />
                    {rowErrors?.avgOutputTokens && (
                      <p className="mt-1 text-xs text-rose-600">
                        {rowErrors.avgOutputTokens.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <FieldLabel
                      htmlFor={`wl-task-${index}`}
                      label="Task Type"
                      hint="Determines task-specific model quality tiers and safe partial routing splits."
                    />
                    <select
                      id={`wl-task-${index}`}
                      {...form.register(`workloads.${index}.taskType`)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      {(Object.keys(TASK_LABELS) as TaskType[]).map((t) => (
                        <option key={t} value={t}>
                          {TASK_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <FieldLabel
                      htmlFor={`wl-quality-${index}`}
                      label="Quality Requirement"
                      hint="Strictness of quality floor when filtering cheaper replacement models."
                    />
                    <select
                      id={`wl-quality-${index}`}
                      {...form.register(`workloads.${index}.qualityRequirement`)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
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

                {/* PERCENTAGE SLIDERS SYNCED WITH NUMERIC INPUTS */}
                <div className="mt-5 grid grid-cols-1 gap-5 border-t border-slate-200 pt-4 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel
                        htmlFor={`wl-prefix-num-${index}`}
                        label="Repeated Input Prefix (%)"
                        hint="Share of input tokens that stay identical across calls (system prompt, few-shot examples, shared docs) for prompt caching."
                      />
                      <div className="flex items-center gap-1">
                        <input
                          id={`wl-prefix-num-${index}`}
                          type="number"
                          min={0}
                          max={100}
                          value={prefixPct}
                          onChange={(e) => {
                            const val = Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0),
                            );
                            form.setValue(
                              `workloads.${index}.repeatedPrefixPct`,
                              val,
                              { shouldValidate: true },
                            );
                          }}
                          className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-right font-mono text-xs tabular-nums"
                        />
                        <span className="text-xs text-slate-500">%</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      aria-label={`Repeated input prefix percentage slider for workload ${index + 1}`}
                      min={0}
                      max={100}
                      value={prefixPct}
                      onChange={(e) =>
                        form.setValue(
                          `workloads.${index}.repeatedPrefixPct`,
                          Number(e.target.value),
                          { shouldValidate: true },
                        )
                      }
                      className="mt-2 w-full accent-emerald-700"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel
                        htmlFor={`wl-batch-num-${index}`}
                        label="Wait up to 24h / Batch Eligible (%)"
                        hint="Share of requests tolerant of asynchronous 24-hour completion (e.g., nightly jobs, bulk evals, offline tagging)."
                      />
                      <div className="flex items-center gap-1">
                        <input
                          id={`wl-batch-num-${index}`}
                          type="number"
                          min={0}
                          max={100}
                          value={batchPct}
                          onChange={(e) => {
                            const val = Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0),
                            );
                            form.setValue(
                              `workloads.${index}.batchEligiblePct`,
                              val,
                              { shouldValidate: true },
                            );
                          }}
                          className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-right font-mono text-xs tabular-nums"
                        />
                        <span className="text-xs text-slate-500">%</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      aria-label={`Batch eligible percentage slider for workload ${index + 1}`}
                      min={0}
                      max={100}
                      value={batchPct}
                      onChange={(e) =>
                        form.setValue(
                          `workloads.${index}.batchEligiblePct`,
                          Number(e.target.value),
                          { shouldValidate: true },
                        )
                      }
                      className="mt-2 w-full accent-emerald-700"
                    />
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => append(createEmptyWorkload(fields.length + 1))}
              disabled={fields.length >= 20}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add another workload
            </button>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-6 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-700"
            >
              Calculate deterministic savings
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
