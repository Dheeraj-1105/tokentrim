import { MODEL_CATALOG } from "@/data/models";
import {
  QUALITY_TIER_LABELS,
  isModelEligibleForWorkload,
} from "@/data/quality-tiers";
import type { AlternativeModelOption, ModelCatalogEntry, WorkloadInput } from "@/types";
import { evaluateCachingAndBatching } from "./batching";
import { getEffectiveRates } from "./current-cost";

function describeTradeOff(
  currentModel: ModelCatalogEntry,
  candidate: ModelCatalogEntry,
  workload: WorkloadInput,
): string {
  const currentTier = currentModel.taskTiers[workload.taskType];
  const candidateTier = candidate.taskTiers[workload.taskType];
  const notes: string[] = [];

  if (candidate.provider !== currentModel.provider) {
    notes.push(`Cross-provider migration (${currentModel.providerName} to ${candidate.providerName})`);
  } else {
    notes.push(`Same-provider ${candidate.providerName} model`);
  }

  if (candidateTier === currentTier) {
    notes.push(`maintains ${QUALITY_TIER_LABELS[candidateTier]} tier`);
  } else {
    notes.push(
      `steps down from ${QUALITY_TIER_LABELS[currentTier]} to ${QUALITY_TIER_LABELS[candidateTier]} tier`,
    );
  }

  if (candidate.availabilityStatus === "enterprise_gated") {
    notes.push("requires enterprise access on Groq");
  } else if (candidate.contextWindow < currentModel.contextWindow) {
    notes.push(`${Math.round(candidate.contextWindow / 1000)}K context window`);
  } else {
    notes.push("verify output quality on a golden eval set");
  }

  return `${notes.join("; ")}.`;
}

/**
 * Evaluates all verified models in the catalog against the workload's quality
 * requirement, context length, and output length, returning ranked cheaper
 * alternatives (top 3 for comparison) plus the single best replacement candidate.
 */
export function findEligibleAlternatives(
  currentModel: ModelCatalogEntry,
  workload: WorkloadInput,
  currentBaseCost: number,
): {
  topThreeAlternatives: AlternativeModelOption[];
  bestReplacement: {
    model: ModelCatalogEntry;
    baseCost: number;
    costAfterCachingOnly: number;
    finalCost: number;
    cachingApplied: boolean;
    batchApplied: boolean;
  } | null;
} {
  const eligible = MODEL_CATALOG.filter((candidate) => {
    if (candidate.id === currentModel.id) {
      return false;
    }
    return isModelEligibleForWorkload(
      candidate,
      workload.taskType,
      workload.qualityRequirement,
      workload.avgInputTokens,
      workload.avgOutputTokens,
    );
  });

  const evaluated = eligible
    .map((candidate) => {
      const evalResult = evaluateCachingAndBatching(candidate, workload, 1);
      const rates = getEffectiveRates(candidate, workload.avgInputTokens);
      return {
        candidate,
        evalResult,
        rates,
      };
    })
    .filter((entry) => entry.evalResult.costAfterCachingAndBatch < currentBaseCost)
    .sort((a, b) => {
      const diff =
        a.evalResult.costAfterCachingAndBatch -
        b.evalResult.costAfterCachingAndBatch;
      if (Math.abs(diff) > 1e-6) {
        return diff;
      }
      // Tie-breaker: prefer same provider first
      if (
        a.candidate.provider === currentModel.provider &&
        b.candidate.provider !== currentModel.provider
      ) {
        return -1;
      }
      return a.evalResult.baseCost - b.evalResult.baseCost;
    });

  const topThreeAlternatives: AlternativeModelOption[] = evaluated
    .slice(0, 3)
    .map(({ candidate, evalResult, rates }) => {
      const monthlySavings = Math.max(
        0,
        currentBaseCost - evalResult.costAfterCachingAndBatch,
      );
      const savingsPct =
        currentBaseCost > 0 ? (monthlySavings / currentBaseCost) * 100 : 0;

      return {
        modelId: candidate.id,
        displayName: candidate.displayName,
        provider: candidate.provider,
        providerName: candidate.providerName,
        qualityTierForTask: candidate.taskTiers[workload.taskType],
        estimatedMonthlyCost: evalResult.costAfterCachingAndBatch,
        monthlySavings,
        savingsPct,
        inputPerMillion: rates.inputPerMillion,
        outputPerMillion: rates.outputPerMillion,
        tradeOff: describeTradeOff(currentModel, candidate, workload),
      };
    });

  // For automated recommendation replacement, require lower base list cost too
  // so modelDowngradeSavings is strictly non-negative and clean.
  const bestEligible = evaluated.find(
    (entry) => entry.evalResult.baseCost < currentBaseCost,
  );

  if (!bestEligible) {
    return { topThreeAlternatives, bestReplacement: null };
  }

  return {
    topThreeAlternatives,
    bestReplacement: {
      model: bestEligible.candidate,
      baseCost: bestEligible.evalResult.baseCost,
      costAfterCachingOnly: bestEligible.evalResult.costAfterCachingOnly,
      finalCost: bestEligible.evalResult.costAfterCachingAndBatch,
      cachingApplied: bestEligible.evalResult.cachingApplied,
      batchApplied: bestEligible.evalResult.batchApplied,
    },
  };
}
