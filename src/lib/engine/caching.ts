import type { ModelCatalogEntry, WorkloadInput } from "@/types";
import { getEffectiveRates } from "./current-cost";
import type { SegmentCostResult } from "./types";

/**
 * Estimates a realistic prompt cache hit rate based on monthly request frequency.
 * Low-frequency workloads miss short 5-minute TTL caches much more often than
 * steady high-volume traffic.
 */
export function estimateCacheHitRate(requestsPerMonth: number): number {
  if (requestsPerMonth < 60) {
    return 0;
  }
  if (requestsPerMonth < 500) {
    return 0.25;
  }
  if (requestsPerMonth < 5000) {
    return 0.65;
  }
  return 0.85;
}

/**
 * Calculates the monthly cost for a traffic fraction on a specific model when
 * prompt caching is applied to the repeated input prefix.
 *
 * Returns the uncached cost if caching is unsupported, below minimum token length,
 * or would increase cost (e.g., high cache storage/write overhead on tiny volume).
 */
export function calculateSegmentCostWithCaching(
  model: ModelCatalogEntry,
  workload: Pick<
    WorkloadInput,
    | "requestsPerMonth"
    | "avgInputTokens"
    | "avgOutputTokens"
    | "repeatedPrefixPct"
  >,
  trafficShare: number,
  priceMultiplier = 1,
): SegmentCostResult {
  const effectiveRequests = workload.requestsPerMonth * trafficShare;
  const rates = getEffectiveRates(model, workload.avgInputTokens);

  const uncachedInputCost =
    (effectiveRequests *
      workload.avgInputTokens *
      rates.inputPerMillion *
      priceMultiplier) /
    1_000_000;
  const outputCost =
    (effectiveRequests *
      workload.avgOutputTokens *
      rates.outputPerMillion *
      priceMultiplier) /
    1_000_000;
  const uncachedTotal = uncachedInputCost + outputCost;

  if (
    effectiveRequests <= 0 ||
    !model.cachingSupported ||
    rates.cacheReadPerMillion === null ||
    workload.repeatedPrefixPct <= 0
  ) {
    return {
      cost: uncachedTotal,
      cachingApplied: false,
      assumedCacheHitRate: 0,
      storageCost: 0,
    };
  }

  const clampedPrefixPct = Math.min(100, Math.max(0, workload.repeatedPrefixPct));
  const prefixTokensPerReq = workload.avgInputTokens * (clampedPrefixPct / 100);
  const minTokens = model.minCacheTokens ?? 0;

  if (prefixTokensPerReq < minTokens) {
    return {
      cost: uncachedTotal,
      cachingApplied: false,
      assumedCacheHitRate: 0,
      storageCost: 0,
    };
  }

  const hitRate = estimateCacheHitRate(effectiveRequests);
  if (hitRate <= 0) {
    return {
      cost: uncachedTotal,
      cachingApplied: false,
      assumedCacheHitRate: 0,
      storageCost: 0,
    };
  }

  const nonPrefixTokensPerReq = workload.avgInputTokens - prefixTokensPerReq;
  const writeRate = rates.cacheWritePerMillion ?? rates.inputPerMillion;
  const readRate = rates.cacheReadPerMillion;

  const nonPrefixInputCost =
    (effectiveRequests *
      nonPrefixTokensPerReq *
      rates.inputPerMillion *
      priceMultiplier) /
    1_000_000;

  const prefixWriteCost =
    (effectiveRequests *
      (1 - hitRate) *
      prefixTokensPerReq *
      writeRate *
      priceMultiplier) /
    1_000_000;

  const prefixReadCost =
    (effectiveRequests *
      hitRate *
      prefixTokensPerReq *
      readRate *
      priceMultiplier) /
    1_000_000;

  // Gemini explicit context caching charges hourly storage per 1M cached tokens
  const monthlyHours = 730;
  const storageCost =
    model.cacheStoragePerMillionPerHour !== null
      ? (prefixTokensPerReq / 1_000_000) *
        model.cacheStoragePerMillionPerHour *
        monthlyHours
      : 0;

  const cachedTotal =
    nonPrefixInputCost +
    prefixWriteCost +
    prefixReadCost +
    outputCost +
    storageCost;

  // Never recommend caching if storage + write fees exceed uncached cost
  if (cachedTotal >= uncachedTotal) {
    return {
      cost: uncachedTotal,
      cachingApplied: false,
      assumedCacheHitRate: hitRate,
      storageCost: 0,
    };
  }

  return {
    cost: cachedTotal,
    cachingApplied: true,
    assumedCacheHitRate: hitRate,
    storageCost,
  };
}
