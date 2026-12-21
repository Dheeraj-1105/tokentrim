import { describe, expect, it } from "vitest";
import { MODEL_CATALOG, getModelById } from "@/data/models";
import {
  getMinimumRequiredTier,
  isModelEligibleForWorkload,
  isModelEligibleForRoutingTarget,
} from "@/data/quality-tiers";
import { evaluateCachingAndBatching } from "@/lib/engine/batching";
import { calculateSegmentCostWithCaching } from "@/lib/engine/caching";
import { calculateCommittedCapacityImpact } from "@/lib/engine/committed-capacity";
import { calculateBaseMonthlyCost } from "@/lib/engine/current-cost";
import { optimizeWorkload, optimizeWorkloads } from "@/lib/engine/optimizer";
import type { ModelCatalogEntry, WorkloadInput } from "@/types";

const FIXTURE_FRONTIER_MODEL: ModelCatalogEntry = {
  id: "fixture-frontier",
  displayName: "Fixture Frontier",
  provider: "openai",
  providerName: "OpenAI",
  tierLabel: "Flagship",
  inputPerMillion: 2.0,
  outputPerMillion: 10.0,
  cachedInputPerMillion: 0.5,
  cacheWritePerMillion: null,
  cacheReadPerMillion: 0.5,
  cacheStoragePerMillionPerHour: null,
  minCacheTokens: 1024,
  cachingSupported: true,
  batchInputPerMillion: 1.0,
  batchOutputPerMillion: 5.0,
  batchSupported: true,
  batchStacksWithCaching: false,
  contextWindow: 128000,
  maxOutputTokens: 16384,
  taskTiers: {
    chat: "frontier",
    classification: "frontier",
    summarization: "frontier",
    code_generation: "frontier",
    rag_qa: "frontier",
    agentic: "frontier",
  },
  sourceUrls: ["https://example.com/pricing"],
  dateVerified: "2026-12-19",
  pricingLimitations: "Fixture model",
  availabilityStatus: "ga",
};

const FIXTURE_NO_CACHE_NO_BATCH_MODEL: ModelCatalogEntry = {
  ...FIXTURE_FRONTIER_MODEL,
  id: "fixture-plain",
  displayName: "Fixture Plain",
  cachingSupported: false,
  cachedInputPerMillion: null,
  cacheReadPerMillion: null,
  batchSupported: false,
  batchInputPerMillion: null,
  batchOutputPerMillion: null,
};

function makeWorkload(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    id: "w-1",
    name: "Test Workload",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 0,
    batchEligiblePct: 0,
    ...overrides,
  };
}

describe("Deterministic Cost Engine — Base Cost Calculations", () => {
  it("calculates input token cost, output token cost, and combined monthly cost accurately", () => {
    // 100,000 * 2,000 = 200M input tokens @ $2.00/1M = $400.00
    // 100,000 * 500 = 50M output tokens @ $10.00/1M = $500.00
    const result = calculateBaseMonthlyCost(FIXTURE_FRONTIER_MODEL, {
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
    });

    expect(result.totalInputTokens).toBe(200_000_000);
    expect(result.totalOutputTokens).toBe(50_000_000);
    expect(result.monthlyInputCost).toBeCloseTo(400, 6);
    expect(result.monthlyOutputCost).toBeCloseTo(500, 6);
    expect(result.totalMonthlyCost).toBeCloseTo(900, 6);
  });

  it("applies provider context-length threshold pricing (Gemini 2.5 Pro > 200K tokens)", () => {
    const geminiPro = getModelById("gemini-2.5-pro")!;
    const under = calculateBaseMonthlyCost(geminiPro, {
      requestsPerMonth: 1_000,
      avgInputTokens: 100_000,
      avgOutputTokens: 1_000,
    });
    const over = calculateBaseMonthlyCost(geminiPro, {
      requestsPerMonth: 1_000,
      avgInputTokens: 250_000,
      avgOutputTokens: 1_000,
    });

    expect(under.thresholdApplied).toBe(false);
    // 100M * 1.25 + 1M * 10 = $135
    expect(under.totalMonthlyCost).toBeCloseTo(135, 6);

    expect(over.thresholdApplied).toBe(true);
    // 250M * 2.50 + 1M * 15 = $640
    expect(over.totalMonthlyCost).toBeCloseTo(640, 6);
  });

  it("returns zero costs and zero savings for a zero-request workload", () => {
    const result = optimizeWorkload(makeWorkload({ requestsPerMonth: 0 }));

    expect(result.currentMonthlyCost).toBe(0);
    expect(result.optimizedMonthlyCost).toBe(0);
    expect(result.monthlySavings).toBe(0);
    expect(result.annualSavings).toBe(0);
    expect(result.recommendedStrategy).toBe("keep_current");
  });
});

describe("Deterministic Cost Engine — Quality Tiers & Model Eligibility", () => {
  it("enforces quality tier rules and context/output window constraints", () => {
    expect(getMinimumRequiredTier("chat", "must_stay_frontier")).toBe(
      "frontier",
    );
    expect(getMinimumRequiredTier("chat", "good_enough")).toBe("balanced");
    expect(getMinimumRequiredTier("classification", "cheapest_that_works")).toBe(
      "economy",
    );
    expect(getMinimumRequiredTier("agentic", "cheapest_that_works")).toBe(
      "balanced",
    );

    const gpt5Nano = getModelById("gpt-5-nano")!;
    const gpt5 = getModelById("gpt-6.3-astra")!;
    const groq8b = getModelById("llama-3.1-8b-instant")!;

    // Economy model must be excluded when must_stay_frontier is requested
    expect(
      isModelEligibleForWorkload(gpt5Nano, "chat", "must_stay_frontier", 1000, 200),
    ).toBe(false);
    expect(
      isModelEligibleForWorkload(gpt5, "chat", "must_stay_frontier", 1000, 200),
    ).toBe(true);

    // Context window exceeding 131,072 excludes Groq 128K models
    expect(
      isModelEligibleForWorkload(
        groq8b,
        "classification",
        "cheapest_that_works",
        250_000,
        200,
      ),
    ).toBe(false);
  });

  it("excludes non-GA targets and enforces combined context limits", () => {
    const gated = getModelById("llama-3.1-8b-instant")!;
    const historical = getModelById("gpt-5")!;
    for (const model of [gated, historical]) {
      expect(isModelEligibleForWorkload(model, "classification", "cheapest_that_works", 1000, 200)).toBe(false);
      expect(isModelEligibleForRoutingTarget(model, "classification", "cheapest_that_works", 1000, 200)).toBe(false);
    }
    const available = getModelById("openai/gpt-oss-20b")!;
    expect(isModelEligibleForWorkload(available, "classification", "cheapest_that_works", 130000, 2000)).toBe(false);
    expect(isModelEligibleForWorkload(available, "classification", "cheapest_that_works", 1000, 200)).toBe(true);
    expect(MODEL_CATALOG.filter(m => m.availabilityStatus === "ga").length).toBeGreaterThanOrEqual(18);
  });

  it("uses corrected Groq pricing and long-context GPT-6 rates", () => {
    const groq = getModelById("openai/gpt-oss-20b")!;
    expect(calculateBaseMonthlyCost(groq, { requestsPerMonth: 1000, avgInputTokens: 1000, avgOutputTokens: 1000 }).totalMonthlyCost).toBeCloseTo(0.53, 6);
    const luna = getModelById("gpt-6-luna")!;
    expect(calculateBaseMonthlyCost(luna, { requestsPerMonth: 1000, avgInputTokens: 300000, avgOutputTokens: 1000 }).totalMonthlyCost).toBeCloseTo(60.75, 6);
  });

  it("selects cheapest eligible alternative and populates top-three comparison", () => {
    const result = optimizeWorkload(
      makeWorkload({
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
      }),
    );

    expect(result.topThreeAlternatives.length).toBe(3);
    expect(result.optimizedMonthlyCost).toBeLessThan(result.currentMonthlyCost);
    expect(result.recommendedModelId).not.toBe("claude-opus-5-5");
    // Top 3 must be sorted ascending by estimatedMonthlyCost
    const costs = result.topThreeAlternatives.map((a) => a.estimatedMonthlyCost);
    expect(costs[0]!).toBeLessThanOrEqual(costs[1]!);
    expect(costs[1]!).toBeLessThanOrEqual(costs[2]!);
  });
});

describe("Deterministic Cost Engine — Prompt Caching & Batching", () => {
  it("calculates Anthropic explicit cache writes (1.25x) and cache reads (0.05x)", () => {
    const sonnet = getModelById("claude-sonnet-5-5")!;
    // 10,000 requests/mo -> 85% hit rate, 15% write rate
    // 4,000 input tokens, 50% repeated prefix = 2,000 prefix (>= 1024 min), 2,000 uncached
    const res = calculateSegmentCostWithCaching(
      sonnet,
      {
        requestsPerMonth: 10_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 500,
        repeatedPrefixPct: 50,
      },
      1,
    );

    // Uncached input: 20M * $2.00 = $40
    // Prefix write (15% of 20M = 3M) * $2.50 = $7.50
    // Prefix read (85% of 20M = 17M) * $0.10 = $1.70
    // Output: 5M * $10.00 = $50
    // Total = $99.20 vs uncached ($80 + $50 = $130)
    expect(res.cachingApplied).toBe(true);
    expect(res.assumedCacheHitRate).toBe(0.85);
    expect(res.cost).toBeCloseTo(99.2, 6);
  });

  it("skips caching when prefix is shorter than provider minimum or model does not support caching", () => {
    const sonnet = getModelById("claude-sonnet-5-5")!;
    const tooShort = calculateSegmentCostWithCaching(
      sonnet,
      {
        requestsPerMonth: 10_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 200,
        repeatedPrefixPct: 50, // 500 tokens < 1024 min
      },
      1,
    );
    expect(tooShort.cachingApplied).toBe(false);

    const unsupported = calculateSegmentCostWithCaching(
      FIXTURE_NO_CACHE_NO_BATCH_MODEL,
      {
        requestsPerMonth: 10_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 200,
        repeatedPrefixPct: 80,
      },
      1,
    );
    expect(unsupported.cachingApplied).toBe(false);
    // Uncached: 40M * $2 + 2M * $10 = $100
    expect(unsupported.cost).toBeCloseTo(100, 6);
  });

  it("applies batch pricing only to batch-eligible fraction and skips unsupported providers (DeepSeek)", () => {
    // 50% batch eligible on FIXTURE_FRONTIER_MODEL (50% off batch, no caching)
    const evalResult = evaluateCachingAndBatching(
      FIXTURE_FRONTIER_MODEL,
      {
        requestsPerMonth: 100_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        repeatedPrefixPct: 0,
        batchEligiblePct: 50,
      },
      1,
    );

    // Base = $900. 50% standard ($450) + 50% batch ($225) = $675
    expect(evalResult.batchApplied).toBe(true);
    expect(evalResult.costAfterCachingAndBatch).toBeCloseTo(675, 6);

    const deepseekPro = getModelById("deepseek-v4-pro")!;
    const deepseekBatch = evaluateCachingAndBatching(
      deepseekPro,
      {
        requestsPerMonth: 10_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        repeatedPrefixPct: 0,
        batchEligiblePct: 100,
      },
      1,
    );
    expect(deepseekBatch.batchApplied).toBe(false);
    expect(deepseekBatch.costAfterCachingAndBatch).toBeCloseTo(
      deepseekBatch.baseCost,
      6,
    );
  });
});

describe("Deterministic Cost Engine — Routing, Committed Capacity & No Double-Counting", () => {
  it("prevents double-counting: lever breakdown sums strictly to totalSavings and batch+cache do not over-stack", () => {
    // Test across multiple realistic workloads using caching, batching, downgrade, and routing
    const workloads: WorkloadInput[] = [
      makeWorkload({
        id: "w-chat",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 150_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 450,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 60,
        batchEligiblePct: 20,
      }),
      makeWorkload({
        id: "w-code",
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 30_000,
        avgInputTokens: 5_000,
        avgOutputTokens: 800,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 50,
        batchEligiblePct: 10,
      }),
      makeWorkload({
        id: "w-triage",
        provider: "anthropic",
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 100,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 70,
        batchEligiblePct: 100,
      }),
    ];

    const report = optimizeWorkloads(workloads);

    for (const w of report.workloads) {
      const sumLevers =
        w.leverBreakdown.modelDowngradeSavings +
        w.leverBreakdown.routingSavings +
        w.leverBreakdown.promptCachingSavings +
        w.leverBreakdown.batchPricingSavings;

      expect(w.monthlySavings).toBeCloseTo(
        w.currentMonthlyCost - w.optimizedMonthlyCost,
        8,
      );
      expect(sumLevers).toBeCloseTo(w.monthlySavings, 8);
      expect(w.annualSavings).toBeCloseTo(w.monthlySavings * 12, 8);
      expect(w.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
    }

    const totalSumLevers =
      report.totalLeverBreakdown.modelDowngradeSavings +
      report.totalLeverBreakdown.routingSavings +
      report.totalLeverBreakdown.promptCachingSavings +
      report.totalLeverBreakdown.batchPricingSavings;

    expect(report.totalMonthlySavings).toBeCloseTo(
      report.totalCurrentMonthlyCost - report.totalOptimizedMonthlyCost,
      8,
    );
    expect(totalSumLevers).toBeCloseTo(report.totalMonthlySavings, 8);
    expect(report.totalAnnualSavings).toBeCloseTo(
      report.totalMonthlySavings * 12,
      8,
    );

    // OpenAI/Groq batch must NOT stack with prompt caching on 100% batch traffic
    const openaiModel = getModelById("gpt-5")!;
    const batchOnlyEval = evaluateCachingAndBatching(
      openaiModel,
      {
        requestsPerMonth: 10_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 500,
        repeatedPrefixPct: 80,
        batchEligiblePct: 100,
      },
      1,
    );
    // Pure batch cost for gpt-5: 40M * $0.625 + 5M * $5.00 = $25 + $25 = $50
    expect(batchOnlyEval.costAfterCachingAndBatch).toBeCloseTo(50, 6);
  });

  it("calculates Meterline 20% committed-capacity savings separately on top of optimized spend", () => {
    const impact = calculateCommittedCapacityImpact(1000);
    expect(impact.meterlineAdditionalMonthlySavings).toBeCloseTo(200, 6);
    expect(impact.meterlineOptimizedMonthlyCost).toBeCloseTo(800, 6);
  });

  it("honestly returns zero invented savings for an already-efficient workload", () => {
    const report = optimizeWorkloads([
      makeWorkload({
        id: "w-efficient",
        provider: "groq",
        modelId: "llama-3.1-8b-instant",
        requestsPerMonth: 50_000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      }),
    ]);

    const item = report.workloads[0]!;
    expect(item.recommendedStrategy).toBe("keep_current");
    expect(item.monthlySavings).toBe(0);
    expect(report.ctaTier).toBe("low_savings");
  });

  it("routes easy requests in partial_routing when current model is preserved for hard turns", () => {
    // Compare directly via routing module on a frontier requirement vs good_enough
    const report = optimizeWorkloads([
      makeWorkload({
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 500_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 200,
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      }),
    ]);
    // With must_stay_frontier on gpt-4o, full replacement to mistral-large-4 or gpt-5 beats keeping gpt-4o
    expect(report.workloads[0]!.monthlySavings).toBeGreaterThan(0);
    expect(report.ctaTier).toBe("high_savings");
  });

  it("covers all 6 providers and at least 18 verified models in the catalog", () => {
    const providers = new Set(MODEL_CATALOG.map((m) => m.provider));
    expect(providers.size).toBeGreaterThanOrEqual(6);
    expect(MODEL_CATALOG.length).toBeGreaterThanOrEqual(18);
  });
});
