import { WorkloadsFormSchema } from "@/schemas/workload";
import type { WorkloadInput } from "@/types";
import { getModelById } from "@/data/models";

const STORAGE_KEY = "tokentrim_workloads_v1";

export function createEmptyWorkload(index = 1): WorkloadInput {
  return {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `wl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: `LLM Workload ${index}`,
    provider: "openai",
    modelId: "gpt-6-luna",
    requestsPerMonth: 50_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 40,
    batchEligiblePct: 0,
  };
}

export function loadWorkloadsFromStorage(): {
  workloads: WorkloadInput[] | null;
  wasCorrupted: boolean;
} {
  if (typeof window === "undefined") {
    return { workloads: null, wasCorrupted: false };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { workloads: null, wasCorrupted: false };
    }
    const parsed: unknown = JSON.parse(raw);
    const validated = WorkloadsFormSchema.safeParse({ workloads: parsed });
    if (!validated.success) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { workloads: null, wasCorrupted: true };
    }
    // Ensure every modelId still resolves in catalog
    const allValid = validated.data.workloads.every(
      (w) => getModelById(w.modelId) !== undefined,
    );
    if (!allValid) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { workloads: null, wasCorrupted: true };
    }
    return { workloads: validated.data.workloads, wasCorrupted: false };
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage access errors
    }
    return { workloads: null, wasCorrupted: true };
  }
}

export function saveWorkloadsToStorage(workloads: WorkloadInput[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
  } catch {
    // ignore quota errors
  }
}

export function clearWorkloadsStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage access errors
  }
}
