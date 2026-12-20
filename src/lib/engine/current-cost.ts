import type { ModelCatalogEntry, WorkloadInput } from "@/types";
import type { EffectiveRates } from "./types";

/**
 * Resolves the effective per-1M token prices for a model given the workload's
 * average input prompt size, honoring provider-specific context thresholds.
 */
export function getEffectiveRates(
  model: ModelCatalogEntry,
  avgInputTokens: number,
): EffectiveRates {
  const threshold = model.longContextThreshold;
  const thresholdTriggered =
    threshold !== undefined && avgInputTokens > threshold.aboveInputTokens;

  if (thresholdTriggered && threshold) {
    return {
      inputPerMillion: threshold.inputPerMillion,
      outputPerMillion: threshold.outputPerMillion,
      cacheReadPerMillion:
        threshold.cacheReadPerMillion ??
        threshold.cachedInputPerMillion ??
        model.cacheReadPerMillion ??
        model.cachedInputPerMillion,
      cacheWritePerMillion:
        threshold.cacheWritePerMillion ?? model.cacheWritePerMillion,
      batchInputPerMillion:
        threshold.batchInputPerMillion ?? model.batchInputPerMillion,
      batchOutputPerMillion:
        threshold.batchOutputPerMillion ?? model.batchOutputPerMillion,
      thresholdApplied: true,
    };
  }

  return {
    inputPerMillion: model.inputPerMillion,
    outputPerMillion: model.outputPerMillion,
    cacheReadPerMillion:
      model.cacheReadPerMillion ?? model.cachedInputPerMillion,
    cacheWritePerMillion: model.cacheWritePerMillion,
    batchInputPerMillion: model.batchInputPerMillion,
    batchOutputPerMillion: model.batchOutputPerMillion,
    thresholdApplied: false,
  };
}

/**
 * Calculates baseline monthly input, output, and combined cost for a model
 * without caching or batch discounts.
 */
export function calculateBaseMonthlyCost(
  model: ModelCatalogEntry,
  workload: Pick<
    WorkloadInput,
    "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens"
  >,
): {
  totalInputTokens: number;
  totalOutputTokens: number;
  monthlyInputCost: number;
  monthlyOutputCost: number;
  totalMonthlyCost: number;
  thresholdApplied: boolean;
} {
  if (workload.requestsPerMonth <= 0) {
    return {
      totalInputTokens: 0,
      totalOutputTokens: 0,
      monthlyInputCost: 0,
      monthlyOutputCost: 0,
      totalMonthlyCost: 0,
      thresholdApplied: false,
    };
  }

  const rates = getEffectiveRates(model, workload.avgInputTokens);
  const totalInputTokens =
    workload.requestsPerMonth * Math.max(0, workload.avgInputTokens);
  const totalOutputTokens =
    workload.requestsPerMonth * Math.max(0, workload.avgOutputTokens);

  const monthlyInputCost =
    (totalInputTokens * rates.inputPerMillion) / 1_000_000;
  const monthlyOutputCost =
    (totalOutputTokens * rates.outputPerMillion) / 1_000_000;

  return {
    totalInputTokens,
    totalOutputTokens,
    monthlyInputCost,
    monthlyOutputCost,
    totalMonthlyCost: monthlyInputCost + monthlyOutputCost,
    thresholdApplied: rates.thresholdApplied,
  };
}
