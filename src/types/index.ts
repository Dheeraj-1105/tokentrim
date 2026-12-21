export type ProviderId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "mistral"
  | "deepseek"
  | "groq";

export type TaskType =
  | "chat"
  | "classification"
  | "summarization"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export type ModelQualityTier = "frontier" | "balanced" | "economy";

export type ModelAvailabilityStatus =
  | "ga"
  | "enterprise_gated"
  | "legacy_supported";

export interface PricingThresholdTier {
  /** Threshold applies when total prompt input tokens exceed this value */
  aboveInputTokens: number;
  inputPerMillion: number;
  outputPerMillion: number;
  cachedInputPerMillion?: number;
  cacheWritePerMillion?: number;
  cacheReadPerMillion?: number;
  batchInputPerMillion?: number;
  batchOutputPerMillion?: number;
}

export interface ModelCatalogEntry {
  id: string;
  displayName: string;
  provider: ProviderId;
  providerName: string;
  tierLabel: "Flagship" | "Mid-tier" | "Smallest" | "Legacy Baseline";
  inputPerMillion: number;
  outputPerMillion: number;
  /** Automatic or implicit cache read price per 1M tokens (if supported without separate write fee) */
  cachedInputPerMillion: number | null;
  /** Explicit cache write price per 1M tokens (e.g., Anthropic 5-min TTL) */
  cacheWritePerMillion: number | null;
  /** Explicit cache read price per 1M tokens */
  cacheReadPerMillion: number | null;
  /** Hourly context cache storage fee per 1M tokens (e.g., Gemini explicit caching) */
  cacheStoragePerMillionPerHour: number | null;
  /** Minimum prefix length in tokens before provider applies caching */
  minCacheTokens: number | null;
  /** Whether prompt caching is verified & supported for cost estimation */
  cachingSupported: boolean;
  /** Batch API input price per 1M tokens (null if unsupported) */
  batchInputPerMillion: number | null;
  /** Batch API output price per 1M tokens (null if unsupported) */
  batchOutputPerMillion: number | null;
  /** Whether batch API is verified & supported */
  batchSupported: boolean;
  /** Whether batch discount stacks on top of prompt caching discounts */
  batchStacksWithCaching: boolean;
  /** Optional long-context threshold pricing override */
  longContextThreshold?: PricingThresholdTier;
  contextWindow: number;
  maxInputTokens?: number;
  maxOutputTokens: number;
  taskTiers: Record<TaskType, ModelQualityTier>;
  sourceUrls: string[];
  dateVerified: string;
  pricingLimitations: string;
  availabilityStatus: ModelAvailabilityStatus;
}

export interface WorkloadInput {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Percentage 0-100 of average input tokens that form a repeated prefix */
  repeatedPrefixPct: number;
  /** Percentage 0-100 of requests tolerant of up to 24h async batch latency */
  batchEligiblePct: number;
}

export interface LeverBreakdown {
  modelDowngradeSavings: number;
  routingSavings: number;
  promptCachingSavings: number;
  batchPricingSavings: number;
}

export interface AlternativeModelOption {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  providerName: string;
  qualityTierForTask: ModelQualityTier;
  estimatedMonthlyCost: number;
  monthlySavings: number;
  savingsPct: number;
  inputPerMillion: number;
  outputPerMillion: number;
  tradeOff: string;
}

export type OptimizationStrategyType =
  | "keep_current"
  | "pricing_levers_only"
  | "full_replacement"
  | "partial_routing";

export interface WorkloadOptimizationResult {
  workloadId: string;
  workloadName: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  currentModelId: string;
  currentModelName: string;
  currentProvider: ProviderId;
  currentMonthlyCost: number;
  recommendedStrategy: OptimizationStrategyType;
  recommendedModelId: string;
  recommendedModelName: string;
  recommendedProvider: ProviderId;
  recommendedQualityTier: ModelQualityTier;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPct: number;
  leverBreakdown: LeverBreakdown;
  routingSplitPct: number | null;
  routingTargetModelId: string | null;
  routingTargetModelName: string | null;
  /** Incremental additional savings if Meterline's assumed 20% committed-capacity discount applies */
  meterlineAdditionalMonthlySavings: number;
  meterlineOptimizedMonthlyCost: number;
  oneSentenceReason: string;
  assumptionsApplied: string[];
  topThreeAlternatives: AlternativeModelOption[];
}

export interface AggregatedOptimizationReport {
  catalogVersion: string;
  generatedAt: string;
  totalCurrentMonthlyCost: number;
  totalOptimizedMonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalSavingsPct: number;
  totalLeverBreakdown: LeverBreakdown;
  totalMeterlineAdditionalMonthlySavings: number;
  totalMeterlineOptimizedMonthlyCost: number;
  totalMeterlineAnnualSavings: number;
  workloads: WorkloadOptimizationResult[];
  globalAssumptions: string[];
  ctaTier: "high_savings" | "low_savings" | "standard";
}

export type IntakeConfidence = "provided" | "inferred" | "uncertain";

export interface ExtractedWorkloadDraft {
  name: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number;
  batchEligiblePct: number;
  fieldSources: {
    provider: IntakeConfidence;
    modelId: IntakeConfidence;
    requestsPerMonth: IntakeConfidence;
    avgInputTokens: IntakeConfidence;
    avgOutputTokens: IntakeConfidence;
    taskType: IntakeConfidence;
    qualityRequirement: IntakeConfidence;
    repeatedPrefixPct: IntakeConfidence;
    batchEligiblePct: IntakeConfidence;
  };
  notes: string;
}

export interface PublicReportRecord {
  id: string;
  createdAt: string;
  pricingCatalogVersion: string;
  workloads: WorkloadInput[];
  result: AggregatedOptimizationReport;
}
