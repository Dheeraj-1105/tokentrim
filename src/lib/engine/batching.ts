import type { ModelCatalogEntry, WorkloadInput } from "@/types";
import { getEffectiveRates } from "./current-cost";
import { calculateSegmentCostWithCaching } from "./caching";

export interface BatchAndCacheEvaluation {
  baseCost: number;
  costAfterCachingOnly: number;
  costAfterCachingAndBatch: number;
  cachingApplied: boolean;
  batchApplied: boolean;
  assumedCacheHitRate: number;
}

/**
 * Evaluates a traffic fraction on a single model with:
 * 1) Baseline (no caching, no batch)
 * 2) Caching only
 * 3) Compatible Batch + Caching combination
 *
 * Strictly prevents double-counting by computing batch traffic separately from
 * real-time traffic and only stacking batch + caching on providers that allow it
 * (e.g., Anthropic Message Batch API).
 */
export function evaluateCachingAndBatching(
  model: ModelCatalogEntry,
  workload: Pick<
    WorkloadInput,
    | "requestsPerMonth"
    | "avgInputTokens"
    | "avgOutputTokens"
    | "repeatedPrefixPct"
    | "batchEligiblePct"
  >,
  trafficShare = 1,
): BatchAndCacheEvaluation {
  const effectiveRequests = workload.requestsPerMonth * trafficShare;
  const rates = getEffectiveRates(model, workload.avgInputTokens);

  const baseInputCost =
    (effectiveRequests * workload.avgInputTokens * rates.inputPerMillion) /
    1_000_000;
  const baseOutputCost =
    (effectiveRequests * workload.avgOutputTokens * rates.outputPerMillion) /
    1_000_000;
  const baseCost = baseInputCost + baseOutputCost;

  if (effectiveRequests <= 0) {
    return {
      baseCost: 0,
      costAfterCachingOnly: 0,
      costAfterCachingAndBatch: 0,
      cachingApplied: false,
      batchApplied: false,
      assumedCacheHitRate: 0,
    };
  }

  // Step 1: Caching across 100% of this traffic share (before batching)
  const fullCacheEval = calculateSegmentCostWithCaching(
    model,
    workload,
    trafficShare,
    1,
  );
  const costAfterCachingOnly = Math.min(baseCost, fullCacheEval.cost);

  // Step 2: Split traffic into batch-eligible vs real-time standard
  const rawBatchPct = Math.min(100, Math.max(0, workload.batchEligiblePct));
  const batchEligible =
    model.batchSupported &&
    rates.batchInputPerMillion !== null &&
    rates.batchOutputPerMillion !== null &&
    rawBatchPct > 0;

  if (!batchEligible) {
    return {
      baseCost,
      costAfterCachingOnly,
      costAfterCachingAndBatch: costAfterCachingOnly,
      cachingApplied: fullCacheEval.cachingApplied,
      batchApplied: false,
      assumedCacheHitRate: fullCacheEval.assumedCacheHitRate,
    };
  }

  const batchShare = trafficShare * (rawBatchPct / 100);
  const standardShare = trafficShare - batchShare;

  const standardEval =
    standardShare > 0
      ? calculateSegmentCostWithCaching(model, workload, standardShare, 1)
      : {
          cost: 0,
          cachingApplied: false,
          assumedCacheHitRate: 0,
          storageCost: 0,
        };

  let batchSegmentCost: number;
  if (model.batchStacksWithCaching) {
    // Provider explicitly applies batch multiplier (0.5x) on top of cache rates
    const batchMultiplier =
      rates.batchInputPerMillion! / rates.inputPerMillion;
    const stackedBatchEval = calculateSegmentCostWithCaching(
      model,
      workload,
      batchShare,
      batchMultiplier,
    );
    batchSegmentCost = stackedBatchEval.cost;
  } else {
    // Batch discount does NOT stack with prompt caching; use pure batch rates
    const batchRequests = workload.requestsPerMonth * batchShare;
    const batchInput =
      (batchRequests *
        workload.avgInputTokens *
        rates.batchInputPerMillion!) /
      1_000_000;
    const batchOutput =
      (batchRequests *
        workload.avgOutputTokens *
        rates.batchOutputPerMillion!) /
      1_000_000;
    batchSegmentCost = batchInput + batchOutput;
  }

  const combinedCost = standardEval.cost + batchSegmentCost;

  // Only adopt batching if it lowers cost relative to caching-only
  if (combinedCost >= costAfterCachingOnly) {
    return {
      baseCost,
      costAfterCachingOnly,
      costAfterCachingAndBatch: costAfterCachingOnly,
      cachingApplied: fullCacheEval.cachingApplied,
      batchApplied: false,
      assumedCacheHitRate: fullCacheEval.assumedCacheHitRate,
    };
  }

  return {
    baseCost,
    costAfterCachingOnly,
    costAfterCachingAndBatch: combinedCost,
    cachingApplied: fullCacheEval.cachingApplied || standardEval.cachingApplied,
    batchApplied: true,
    assumedCacheHitRate: fullCacheEval.assumedCacheHitRate,
  };
}
