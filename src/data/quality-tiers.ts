import type {
  ModelCatalogEntry,
  ModelQualityTier,
  QualityRequirement,
  TaskType,
} from "@/types";

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Customer / Assistant Chat",
  classification: "Classification & Extraction",
  summarization: "Summarization",
  code_generation: "Code Generation",
  rag_qa: "RAG & Document Q&A",
  agentic: "Agentic / Multi-step Reasoning",
};

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

export const QUALITY_TIER_LABELS: Record<ModelQualityTier, string> = {
  frontier: "Frontier",
  balanced: "Balanced",
  economy: "Economy",
};

/**
 * Deterministic task-specific routing assumptions:
 * Represents the defensible share of requests in a workload that are structurally
 * simple enough to route to a cheaper model while keeping complex requests on the current model.
 */
export const TASK_ROUTING_CONFIG: Record<
  TaskType,
  {
    easyTrafficSharePct: number;
    rationale: string;
  }
> = {
  chat: {
    easyTrafficSharePct: 55,
    rationale:
      "Routine greetings, FAQ lookups, and single-turn clarifications typically account for ~55% of support chat traffic, leaving ~45% multi-turn edge cases on the primary model.",
  },
  classification: {
    easyTrafficSharePct: 80,
    rationale:
      "Most ticket tagging and schema extraction inputs match clear patterns (~80%), while ambiguous boundary cases (~20%) benefit from the primary model.",
  },
  summarization: {
    easyTrafficSharePct: 60,
    rationale:
      "Short/medium single-document summaries (~60%) rarely require flagship reasoning; dense multi-doc synthesis (~40%) stays on the primary model.",
  },
  code_generation: {
    easyTrafficSharePct: 35,
    rationale:
      "Boilerplate, unit test scaffolding, and syntax fixes represent ~35% of coding turns; architectural edits and debugging (~65%) remain on the primary model.",
  },
  rag_qa: {
    easyTrafficSharePct: 60,
    rationale:
      "Direct fact retrieval from retrieved chunks (~60%) succeeds on balanced/economy models, while multi-hop synthesis (~40%) remains on the primary model.",
  },
  agentic: {
    easyTrafficSharePct: 25,
    rationale:
      "Multi-step tool loops are error-compounding; only ~25% of deterministic sub-steps (e.g., formatting/status checks) can safely route to smaller models.",
  },
};

const TIER_RANK: Record<ModelQualityTier, number> = {
  frontier: 3,
  balanced: 2,
  economy: 1,
};

/**
 * Minimum allowed model tier for a given (taskType, qualityRequirement) combination.
 */
export function getMinimumRequiredTier(
  taskType: TaskType,
  requirement: QualityRequirement,
): ModelQualityTier {
  if (requirement === "must_stay_frontier") {
    return "frontier";
  }
  if (requirement === "good_enough") {
    return "balanced";
  }
  // "cheapest_that_works": economy models are acceptable for straightforward tasks,
  // but agentic/multi-step and complex code generation require at least "balanced"
  // to avoid compounding tool-call and syntax failures.
  if (taskType === "agentic" || taskType === "code_generation") {
    return "balanced";
  }
  return "economy";
}

export function isModelEligibleForWorkload(
  model: ModelCatalogEntry,
  taskType: TaskType,
  requirement: QualityRequirement,
  avgInputTokens: number,
  avgOutputTokens: number,
): boolean {
  if (model.availabilityStatus !== "ga" ||
      avgInputTokens > (model.maxInputTokens ?? model.contextWindow) ||
      avgInputTokens + avgOutputTokens > model.contextWindow) {
    return false;
  }
  if (avgOutputTokens > model.maxOutputTokens) {
    return false;
  }
  const minTier = getMinimumRequiredTier(taskType, requirement);
  const modelTier = model.taskTiers[taskType];
  return TIER_RANK[modelTier] >= TIER_RANK[minTier];
}

/**
 * Returns whether a model is eligible to act as the "easy-traffic" target in a
 * partial-routing strategy (one tier below strict replacement is allowed for easy turns
 * except when the user explicitly requires "must_stay_frontier").
 */
export function isModelEligibleForRoutingTarget(
  model: ModelCatalogEntry,
  taskType: TaskType,
  requirement: QualityRequirement,
  avgInputTokens: number,
  avgOutputTokens: number,
): boolean {
  if (model.availabilityStatus !== "ga" ||
      avgInputTokens > (model.maxInputTokens ?? model.contextWindow) ||
      avgInputTokens + avgOutputTokens > model.contextWindow) {
    return false;
  }
  if (avgOutputTokens > model.maxOutputTokens) {
    return false;
  }
  if (requirement === "must_stay_frontier") {
    // Must stay frontier means even easy requests cannot drop below frontier
    return model.taskTiers[taskType] === "frontier";
  }
  if (taskType === "agentic") {
    return TIER_RANK[model.taskTiers[taskType]] >= TIER_RANK["balanced"];
  }
  return true;
}
