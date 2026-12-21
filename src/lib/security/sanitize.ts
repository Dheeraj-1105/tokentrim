import type { WorkloadInput } from "@/types";
import { TASK_LABELS } from "@/data/quality-tiers";

/** Public reports omit all caller-provided free-text names and identifiers. */
export function sanitizeWorkloadsForPublicReport(workloads: WorkloadInput[]): WorkloadInput[] {
  return workloads.map((w, idx) => ({
    ...w,
    id: `workload-${idx + 1}`,
    name: `${TASK_LABELS[w.taskType]} ${idx + 1}`,
  }));
}
