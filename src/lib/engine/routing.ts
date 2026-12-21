import { MODEL_CATALOG } from "@/data/models";
import {
  TASK_ROUTING_CONFIG,
  isModelEligibleForRoutingTarget,
} from "@/data/quality-tiers";
import type { ModelCatalogEntry, WorkloadInput } from "@/types";
import { evaluateCachingAndBatching } from "./batching";
import type { StrategyCandidate } from "./types";

/**
 * Evaluates partial model routing: sending a documented task-specific share of
 * straightforward requests to a cheaper eligible model while keeping complex
 * requests on the user's current model.
 */
export function evaluatePartialRoutingStrategy(
  currentModel: ModelCatalogEntry,
  workload: WorkloadInput,
): StrategyCandidate | null {
  if (workload.requestsPerMonth <= 0 || currentModel.availabilityStatus !== "ga") {
    return null;
  }

  const routingConfig = TASK_ROUTING_CONFIG[workload.taskType];
  const easyShare = routingConfig.easyTrafficSharePct / 100;
  const hardShare = 1 - easyShare;

  const currentBaseHard = evaluateCachingAndBatching(
    currentModel,
    workload,
    hardShare,
  );

  const routingCandidates = MODEL_CATALOG.filter((candidate) => {
    if (candidate.id === currentModel.id) {
      return false;
    }
    return isModelEligibleForRoutingTarget(
      candidate,
      workload.taskType,
      workload.qualityRequirement,
      workload.avgInputTokens,
      workload.avgOutputTokens,
    );
  });

  let bestTarget: {
    model: ModelCatalogEntry;
    easyEval: ReturnType<typeof evaluateCachingAndBatching>;
    totalBase: number;
    totalAfterCache: number;
    totalFinal: number;
  } | null = null;

  const fullCurrentBaseline =
    evaluateCachingAndBatching(currentModel, workload, 1).baseCost;

  for (const candidate of routingCandidates) {
    const easyEval = evaluateCachingAndBatching(candidate, workload, easyShare);
    const totalBase = currentBaseHard.baseCost + easyEval.baseCost;
    const totalAfterCache =
      currentBaseHard.costAfterCachingOnly + easyEval.costAfterCachingOnly;
    const totalFinal =
      currentBaseHard.costAfterCachingAndBatch +
      easyEval.costAfterCachingAndBatch;

    // Only consider routing targets that genuinely reduce base cost
    if (totalBase >= fullCurrentBaseline) {
      continue;
    }

    if (!bestTarget || totalFinal < bestTarget.totalFinal) {
      bestTarget = {
        model: candidate,
        easyEval,
        totalBase,
        totalAfterCache,
        totalFinal,
      };
    }
  }

  if (!bestTarget) {
    return null;
  }

  const routingSavings = Math.max(0, fullCurrentBaseline - bestTarget.totalBase);
  const promptCachingSavings = Math.max(
    0,
    bestTarget.totalBase - bestTarget.totalAfterCache,
  );
  const batchPricingSavings = Math.max(
    0,
    bestTarget.totalAfterCache - bestTarget.totalFinal,
  );

  const assumptionsApplied: string[] = [
    `Assumed ${routingConfig.easyTrafficSharePct}% easy-request routing split (${100 - routingConfig.easyTrafficSharePct}% retained on ${currentModel.displayName}): ${routingConfig.rationale}`,
  ];

  if (promptCachingSavings > 0) {
    assumptionsApplied.push(
      `Prompt caching applied to repeated prefix (>=${workload.repeatedPrefixPct}%) on compatible routing slices without double-counting.`,
    );
  }
  if (batchPricingSavings > 0) {
    assumptionsApplied.push(
      `Batch API pricing applied to ${workload.batchEligiblePct}% deferrable requests on compatible slices.`,
    );
  }

  return {
    strategy: "partial_routing",
    recommendedModel: currentModel,
    routingTargetModel: bestTarget.model,
    routingSplitPct: routingConfig.easyTrafficSharePct,
    baseCost: bestTarget.totalBase,
    costAfterCache: bestTarget.totalAfterCache,
    finalCost: bestTarget.totalFinal,
    modelDowngradeSavings: 0,
    routingSavings,
    promptCachingSavings,
    batchPricingSavings,
    assumptionsApplied,
  };
}
