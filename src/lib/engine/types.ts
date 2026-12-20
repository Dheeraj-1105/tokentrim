import type { ModelCatalogEntry, WorkloadInput } from "@/types";

export interface EffectiveRates {
  inputPerMillion: number;
  outputPerMillion: number;
  cacheReadPerMillion: number | null;
  cacheWritePerMillion: number | null;
  batchInputPerMillion: number | null;
  batchOutputPerMillion: number | null;
  thresholdApplied: boolean;
}

export interface SegmentCostResult {
  cost: number;
  cachingApplied: boolean;
  assumedCacheHitRate: number;
  storageCost: number;
}

export interface StrategyCandidate {
  strategy:
    | "keep_current"
    | "pricing_levers_only"
    | "full_replacement"
    | "partial_routing";
  recommendedModel: ModelCatalogEntry;
  routingTargetModel: ModelCatalogEntry | null;
  routingSplitPct: number | null;
  baseCost: number;
  costAfterCache: number;
  finalCost: number;
  modelDowngradeSavings: number;
  routingSavings: number;
  promptCachingSavings: number;
  batchPricingSavings: number;
  assumptionsApplied: string[];
}

export interface EngineWorkloadContext {
  workload: WorkloadInput;
  currentModel: ModelCatalogEntry;
}
