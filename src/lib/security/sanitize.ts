import type { WorkloadInput } from "@/types";

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const URL_PATTERN = /https?:\/\/\S+/gi;

/**
 * Strips accidental emails, URLs, and excess whitespace from workload labels
 * before persisting public shareable reports.
 */
export function sanitizeWorkloadLabel(label: string, fallbackIndex: number): string {
  const cleaned = label
    .replace(EMAIL_PATTERN, "[redacted]")
    .replace(URL_PATTERN, "[link]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  return cleaned || `LLM Workload ${fallbackIndex + 1}`;
}

export function sanitizeWorkloadsForPublicReport(
  workloads: WorkloadInput[],
): WorkloadInput[] {
  return workloads.map((w, idx) => ({
    ...w,
    name: sanitizeWorkloadLabel(w.name, idx),
  }));
}
