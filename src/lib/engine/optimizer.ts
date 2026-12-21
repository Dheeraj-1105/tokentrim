import {
  PRICING_CATALOG_VERSION,
  getModelById,
} from "@/data/models";
import { QUALITY_TIER_LABELS, TASK_LABELS } from "@/data/quality-tiers";
import type {
  AggregatedOptimizationReport,
  LeverBreakdown,
  ModelCatalogEntry,
  WorkloadInput,
  WorkloadOptimizationResult,
} from "@/types";
import { evaluateCachingAndBatching } from "./batching";
import { calculateCommittedCapacityImpact, METERLINE_DISCOUNT_ASSUMPTION } from "./committed-capacity";
import { calculateBaseMonthlyCost } from "./current-cost";
import { findEligibleAlternatives } from "./model-selection";
import { evaluatePartialRoutingStrategy } from "./routing";
import type { StrategyCandidate } from "./types";

function buildReasonSentence(
  workload: WorkloadInput,
  currentModel: ModelCatalogEntry,
  best: StrategyCandidate,
  currentCost: number,
): string {
  if (currentCost <= 0) {
    return "Zero monthly requests entered; add traffic volume to calculate potential LLM cost savings.";
  }
  if (best.strategy === "keep_current") {
    if (currentModel.availabilityStatus !== "ga") {
      return "No cheaper eligible option was found at the modeled historical baseline rates; verify your contract and migration options.";
    }
    return `${currentModel.displayName} is already the most cost-effective verified option meeting your ${QUALITY_TIER_LABELS[currentModel.taskTiers[workload.taskType]].toLowerCase()} quality requirement for ${TASK_LABELS[workload.taskType].toLowerCase()}.`;
  }
  if (best.strategy === "pricing_levers_only") {
    const levers: string[] = [];
    if (best.promptCachingSavings > 0) levers.push("prompt caching");
    if (best.batchPricingSavings > 0) levers.push("batch pricing");
    return `Keep ${currentModel.displayName} to preserve output behavior while enabling ${levers.join(" and ")} on eligible traffic.`;
  }
  if (best.strategy === "partial_routing" && best.routingTargetModel) {
    return `Route ${best.routingSplitPct}% of routine ${TASK_LABELS[workload.taskType].toLowerCase()} requests to ${best.routingTargetModel.displayName} while keeping complex turns on ${currentModel.displayName}.`;
  }
  return `Switch to ${best.recommendedModel.displayName} (${QUALITY_TIER_LABELS[best.recommendedModel.taskTiers[workload.taskType]]} tier for ${TASK_LABELS[workload.taskType].toLowerCase()})${best.promptCachingSavings > 0 || best.batchPricingSavings > 0 ? " combined with eligible caching/batching" : ""} to cut estimated spend while meeting the modeled quality tier; validate on representative tasks.`;
}

/**
 * Optimizes a single workload by evaluating mutually compatible scenarios:
 * 1) Baseline (current model, no levers)
 * 2) Current model with compatible caching & batching
 * 3) Full replacement to cheapest quality-eligible model + compatible levers
 * 4) Partial routing of easy requests to a smaller model + compatible levers
 *
 * Strictly prevents double-counting: every lever's incremental contribution is
 * computed sequentially along the winning scenario path so:
 *   sum(leverBreakdown) === currentMonthlyCost - optimizedMonthlyCost
 */
export function optimizeWorkload(
  workload: WorkloadInput,
): WorkloadOptimizationResult {
  const currentModel = getModelById(workload.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model identifier in catalog: "${workload.modelId}"`);
  }

  const base = calculateBaseMonthlyCost(currentModel, workload);
  const currentMonthlyCost = base.totalMonthlyCost;

  if (currentMonthlyCost <= 0) {
    return {
      workloadId: workload.id,
      workloadName: workload.name,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      requestsPerMonth: workload.requestsPerMonth,
      avgInputTokens: workload.avgInputTokens,
      avgOutputTokens: workload.avgOutputTokens,
      currentModelId: currentModel.id,
      currentModelName: currentModel.displayName,
      currentProvider: currentModel.provider,
      currentMonthlyCost: 0,
      recommendedStrategy: "keep_current",
      recommendedModelId: currentModel.id,
      recommendedModelName: currentModel.displayName,
      recommendedProvider: currentModel.provider,
      recommendedQualityTier: currentModel.taskTiers[workload.taskType],
      optimizedMonthlyCost: 0,
      monthlySavings: 0,
      annualSavings: 0,
      savingsPct: 0,
      leverBreakdown: {
        modelDowngradeSavings: 0,
        routingSavings: 0,
        promptCachingSavings: 0,
        batchPricingSavings: 0,
      },
      routingSplitPct: null,
      routingTargetModelId: null,
      routingTargetModelName: null,
      meterlineAdditionalMonthlySavings: 0,
      meterlineOptimizedMonthlyCost: 0,
      oneSentenceReason:
        "Zero monthly requests entered; add traffic volume to calculate potential LLM cost savings.",
      assumptionsApplied: [],
      topThreeAlternatives: [],
    };
  }

  // Scenario 1 & 2: Keep current model (+ compatible caching & batching)
  const currentLeversEval = evaluateCachingAndBatching(currentModel, workload, 1);
  const currentCacheSavings = Math.max(
    0,
    currentMonthlyCost - currentLeversEval.costAfterCachingOnly,
  );
  const currentBatchSavings = Math.max(
    0,
    currentLeversEval.costAfterCachingOnly -
      currentLeversEval.costAfterCachingAndBatch,
  );

  const currentAssumptions: string[] = [];
  if (base.thresholdApplied) {
    currentAssumptions.push(
      `Long-context pricing threshold applied for ${currentModel.displayName} (> ${currentModel.longContextThreshold?.aboveInputTokens.toLocaleString()} input tokens).`,
    );
  }
  if (currentCacheSavings > 0) {
    currentAssumptions.push(
      `Prompt caching on ${currentModel.displayName} assumes ~${Math.round(currentLeversEval.assumedCacheHitRate * 100)}% prefix cache hit rate on ${workload.repeatedPrefixPct}% repeated prefix.`,
    );
  }
  if (currentBatchSavings > 0) {
    currentAssumptions.push(
      `Batch API pricing applied to ${workload.batchEligiblePct}% deferrable requests on ${currentModel.displayName}${currentModel.batchStacksWithCaching ? " (stacks with caching)" : " (no cache stacking on batch segment)"}.`,
    );
  }

  const keepOrLeversCandidate: StrategyCandidate = {
    strategy:
      currentCacheSavings > 0 || currentBatchSavings > 0
        ? "pricing_levers_only"
        : "keep_current",
    recommendedModel: currentModel,
    routingTargetModel: null,
    routingSplitPct: null,
    baseCost: currentMonthlyCost,
    costAfterCache: currentLeversEval.costAfterCachingOnly,
    finalCost: currentLeversEval.costAfterCachingAndBatch,
    modelDowngradeSavings: 0,
    routingSavings: 0,
    promptCachingSavings: currentCacheSavings,
    batchPricingSavings: currentBatchSavings,
    assumptionsApplied: currentAssumptions,
  };

  // Scenario 3: Full model replacement (+ compatible caching & batching)
  const { topThreeAlternatives, bestReplacement } = findEligibleAlternatives(
    currentModel,
    workload,
    currentMonthlyCost,
  );

  const candidates: StrategyCandidate[] = [keepOrLeversCandidate];

  if (bestReplacement) {
    const downgradeSavings = Math.max(
      0,
      currentMonthlyCost - bestReplacement.baseCost,
    );
    const repCacheSavings = Math.max(
      0,
      bestReplacement.baseCost - bestReplacement.costAfterCachingOnly,
    );
    const repBatchSavings = Math.max(
      0,
      bestReplacement.costAfterCachingOnly - bestReplacement.finalCost,
    );
    const repAssumptions: string[] = [
      `Replaced ${currentModel.displayName} with ${bestReplacement.model.displayName} (${QUALITY_TIER_LABELS[bestReplacement.model.taskTiers[workload.taskType]]} tier for ${TASK_LABELS[workload.taskType]}).`,
    ];
    if (repCacheSavings > 0) {
      repAssumptions.push(
        `Prompt caching evaluated on ${bestReplacement.model.displayName} (not on the replaced model) to prevent double-counting.`,
      );
    }
    if (repBatchSavings > 0) {
      repAssumptions.push(
        `Batch pricing applied to ${workload.batchEligiblePct}% deferrable traffic on ${bestReplacement.model.displayName}.`,
      );
    }
    candidates.push({
      strategy: "full_replacement",
      recommendedModel: bestReplacement.model,
      routingTargetModel: null,
      routingSplitPct: null,
      baseCost: bestReplacement.baseCost,
      costAfterCache: bestReplacement.costAfterCachingOnly,
      finalCost: bestReplacement.finalCost,
      modelDowngradeSavings: downgradeSavings,
      routingSavings: 0,
      promptCachingSavings: repCacheSavings,
      batchPricingSavings: repBatchSavings,
      assumptionsApplied: repAssumptions,
    });
  }

  // Scenario 4: Partial routing (+ compatible caching & batching)
  // Note: If quality requirement is "must_stay_frontier", routing only considers
  // frontier targets; if a full frontier replacement exists at lower cost, Scenario 3
  // will naturally beat partial routing.
  const routingCandidate = evaluatePartialRoutingStrategy(currentModel, workload);
  if (routingCandidate) {
    candidates.push(routingCandidate);
  }

  // Pick strictly lowest final cost; preserve candidate order on near-ties
  let winningCandidate = keepOrLeversCandidate;
  for (const candidate of candidates) {
    if (candidate.finalCost + 1e-9 < winningCandidate.finalCost) {
      winningCandidate = candidate;
    }
  }

  // Never allow negative savings or exceeding currentMonthlyCost
  const optimizedMonthlyCost = Math.min(
    currentMonthlyCost,
    Math.max(0, winningCandidate.finalCost),
  );
  const monthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);
  const annualSavings = monthlySavings * 12;
  const savingsPct =
    currentMonthlyCost > 0 ? (monthlySavings / currentMonthlyCost) * 100 : 0;

  const leverBreakdown: LeverBreakdown = {
    modelDowngradeSavings: winningCandidate.modelDowngradeSavings,
    routingSavings: winningCandidate.routingSavings,
    promptCachingSavings: winningCandidate.promptCachingSavings,
    batchPricingSavings: winningCandidate.batchPricingSavings,
  };

  const committed = calculateCommittedCapacityImpact(optimizedMonthlyCost);

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    requestsPerMonth: workload.requestsPerMonth,
    avgInputTokens: workload.avgInputTokens,
    avgOutputTokens: workload.avgOutputTokens,
    currentModelId: currentModel.id,
    currentModelName: currentModel.displayName,
    currentProvider: currentModel.provider,
    currentMonthlyCost,
    recommendedStrategy: winningCandidate.strategy,
    recommendedModelId: winningCandidate.recommendedModel.id,
    recommendedModelName: winningCandidate.recommendedModel.displayName,
    recommendedProvider: winningCandidate.recommendedModel.provider,
    recommendedQualityTier:
      winningCandidate.recommendedModel.taskTiers[workload.taskType],
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    savingsPct,
    leverBreakdown,
    routingSplitPct: winningCandidate.routingSplitPct,
    routingTargetModelId: winningCandidate.routingTargetModel?.id ?? null,
    routingTargetModelName:
      winningCandidate.routingTargetModel?.displayName ?? null,
    meterlineAdditionalMonthlySavings:
      committed.meterlineAdditionalMonthlySavings,
    meterlineOptimizedMonthlyCost: committed.meterlineOptimizedMonthlyCost,
    oneSentenceReason: buildReasonSentence(
      workload,
      currentModel,
      winningCandidate,
      currentMonthlyCost,
    ),
    assumptionsApplied: [
      ...(currentModel.availabilityStatus !== "ga" ? ["Current model uses historical/contract baseline rates; confirm actual access and billing before acting on savings."] : []),
      ...winningCandidate.assumptionsApplied,
    ],
    topThreeAlternatives,
  };
}

/**
 * Aggregates deterministic optimization results across all workload rows.
 */
export function optimizeWorkloads(
  workloads: WorkloadInput[],
): AggregatedOptimizationReport {
  const results = workloads.map(optimizeWorkload);

  let totalCurrentMonthlyCost = 0;
  let totalOptimizedMonthlyCost = 0;
  let totalMeterlineAdditionalMonthlySavings = 0;
  let totalMeterlineOptimizedMonthlyCost = 0;

  const totalLeverBreakdown: LeverBreakdown = {
    modelDowngradeSavings: 0,
    routingSavings: 0,
    promptCachingSavings: 0,
    batchPricingSavings: 0,
  };

  for (const r of results) {
    totalCurrentMonthlyCost += r.currentMonthlyCost;
    totalOptimizedMonthlyCost += r.optimizedMonthlyCost;
    totalMeterlineAdditionalMonthlySavings +=
      r.meterlineAdditionalMonthlySavings;
    totalMeterlineOptimizedMonthlyCost += r.meterlineOptimizedMonthlyCost;
    totalLeverBreakdown.modelDowngradeSavings +=
      r.leverBreakdown.modelDowngradeSavings;
    totalLeverBreakdown.routingSavings += r.leverBreakdown.routingSavings;
    totalLeverBreakdown.promptCachingSavings +=
      r.leverBreakdown.promptCachingSavings;
    totalLeverBreakdown.batchPricingSavings +=
      r.leverBreakdown.batchPricingSavings;
  }

  const totalMonthlySavings = Math.max(
    0,
    totalCurrentMonthlyCost - totalOptimizedMonthlyCost,
  );
  const totalAnnualSavings = totalMonthlySavings * 12;
  const totalSavingsPct =
    totalCurrentMonthlyCost > 0
      ? (totalMonthlySavings / totalCurrentMonthlyCost) * 100
      : 0;
  const totalMeterlineAnnualSavings =
    (totalMonthlySavings + totalMeterlineAdditionalMonthlySavings) * 12;

  const ctaTier: AggregatedOptimizationReport["ctaTier"] =
    totalMonthlySavings > 1000
      ? "high_savings"
      : totalMonthlySavings < 50
        ? "low_savings"
        : "standard";

  return {
    catalogVersion: PRICING_CATALOG_VERSION,
    generatedAt: new Date().toISOString(),
    totalCurrentMonthlyCost,
    totalOptimizedMonthlyCost,
    totalMonthlySavings,
    totalAnnualSavings,
    totalSavingsPct,
    totalLeverBreakdown,
    totalMeterlineAdditionalMonthlySavings,
    totalMeterlineOptimizedMonthlyCost,
    totalMeterlineAnnualSavings,
    workloads: results,
    globalAssumptions: [
      `Catalog ${PRICING_CATALOG_VERSION}: see Pricing Sources for per-model dates and historical baseline limitations. Annual estimates are projections, not guarantees.`,
      "Optimization levers are evaluated along mutually compatible scenario paths (Downgrade or Routing -> Prompt Caching -> Batch API) so savings are never double-counted.",
      "Prompt caching assumes volume-scaled hit rates (85% at >=5k req/mo, 65% at 500–4,999 req/mo, 25% at 60–499 req/mo, 0% below 60 req/mo) when prefix length meets provider minimums.",
      "Quality recommendations are directional estimates; always validate target models on a representative evaluation set before switching production traffic.",
      METERLINE_DISCOUNT_ASSUMPTION,
    ],
    ctaTier,
  };
}
