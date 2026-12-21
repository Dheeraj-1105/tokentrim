import { describe, expect, it } from "vitest";
import {
  extractWorkloadsWithGroq,
  isIntakeModelSupported,
  parseAndValidateIntakeJson,
} from "@/lib/ai/groq-client";
import {
  calculateWorstCaseRequestCostUsd,
  MAX_INTAKE_INPUT_TOKENS_WORST_CASE,
  getConfiguredDailyBudgetUsd,
  reserveDailyLlmBudget,
  type BudgetStore,
} from "@/lib/security/llm-budget";
import { INTAKE_SYSTEM_PROMPT, buildIntakeUserPrompt } from "@/lib/ai/prompts";
import { sanitizeWorkloadsForPublicReport } from "@/lib/security/sanitize";
import type { WorkloadInput } from "@/types";

describe("AI Intake Parsing & Graceful Fallback", () => {
  it("parses and validates valid structured JSON from Groq", () => {
    const validJson = JSON.stringify({
      workloads: [
        {
          name: "Support Bot",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: 40_000,
          avgInputTokens: 2_000,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 55,
          batchEligiblePct: 0,
          fieldSources: {
            provider: "provided",
            modelId: "inferred",
            requestsPerMonth: "provided",
            avgInputTokens: "inferred",
            avgOutputTokens: "inferred",
            taskType: "provided",
            qualityRequirement: "inferred",
            repeatedPrefixPct: "inferred",
            batchEligiblePct: "uncertain",
          },
          notes: "Mapped GPT-4-class to gpt-4o.",
        },
      ],
    });

    const res = parseAndValidateIntakeJson(validJson);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.workloads).toHaveLength(1);
      expect(res.workloads[0]!.modelId).toBe("gpt-4o");
    }
  });

  it("rejects malformed JSON responses cleanly", () => {
    const res = parseAndValidateIntakeJson("{not valid json!!!");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("invalid_json");
    }
  });

  it("rejects AI JSON missing required fields or containing unknown model identifiers", () => {
    const missingFields = parseAndValidateIntakeJson(
      JSON.stringify({ workloads: [{ name: "Missing rest" }] }),
    );
    expect(missingFields.ok).toBe(false);
    if (!missingFields.ok) {
      expect(missingFields.code).toBe("schema_validation_failed");
    }

    const badModel = parseAndValidateIntakeJson(
      JSON.stringify({
        workloads: [
          {
            name: "Bot",
            provider: "openai",
            modelId: "invented-model-v99",
            requestsPerMonth: 1000,
            avgInputTokens: 500,
            avgOutputTokens: 100,
            taskType: "chat",
            qualityRequirement: "good_enough",
            repeatedPrefixPct: 0,
            batchEligiblePct: 0,
            fieldSources: {
              provider: "provided",
              modelId: "provided",
              requestsPerMonth: "provided",
              avgInputTokens: "inferred",
              avgOutputTokens: "inferred",
              taskType: "provided",
              qualityRequirement: "inferred",
              repeatedPrefixPct: "uncertain",
              batchEligiblePct: "uncertain",
            },
            notes: "",
          },
        ],
      }),
    );
    expect(badModel.ok).toBe(false);
    if (!badModel.ok) {
      expect(badModel.code).toBe("schema_validation_failed");
    }
  });

  it("falls back cleanly without throwing when Groq API key is missing", async () => {
    const original = process.env.GROQ_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      const res = await extractWorkloadsWithGroq(
        "We run a support chatbot on GPT-4o with 40k messages/mo.",
      );
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("not_configured");
      }
    } finally {
      if (original !== undefined) {
        process.env.GROQ_API_KEY = original;
      }
    }
  });
});

describe("Daily LLM Budget Safety & Concurrency", () => {
  it("allowlists only priced Groq intake models and reserves the full prompt bound", () => {
    const original = process.env.GROQ_MODEL;
    try {
      process.env.GROQ_MODEL = "llama-3.3-70b-versatile";
      expect(isIntakeModelSupported()).toBe(false);
      process.env.GROQ_MODEL = "openai/gpt-oss-20b";
      expect(isIntakeModelSupported()).toBe(true);
      expect(Buffer.byteLength(INTAKE_SYSTEM_PROMPT, "utf8") + Buffer.byteLength(buildIntakeUserPrompt("界".repeat(2000)), "utf8") + 1024).toBeLessThanOrEqual(MAX_INTAKE_INPUT_TOKENS_WORST_CASE);
      expect(calculateWorstCaseRequestCostUsd()).toBeGreaterThanOrEqual(0.028672);
    } finally {
      if (original === undefined) delete process.env.GROQ_MODEL;
      else process.env.GROQ_MODEL = original;
    }
  });

  it("never permits configured daily budget above the $5.00 hard ceiling", () => {
    const orig = process.env.LLM_DAILY_BUDGET_USD;
    process.env.LLM_DAILY_BUDGET_USD = "99.00";
    try {
      expect(getConfiguredDailyBudgetUsd()).toBe(5.0);
    } finally {
      if (orig === undefined) delete process.env.LLM_DAILY_BUDGET_USD;
      else process.env.LLM_DAILY_BUDGET_USD = orig;
    }
  });

  it("fails closed when persistent budget store is unavailable", async () => {
    const unavailableStore: BudgetStore = {
      async reserve() {
        return null;
      },
      async reconcile() {},
    };

    const res = await reserveDailyLlmBudget(unavailableStore, "2026-12-19");
    expect(res.allowed).toBe(false);
    expect(res.reason).toBe("accounting_unavailable");
  });

  it("enforces atomic budget limit under concurrent reservation attempts", async () => {
    const orig = process.env.LLM_DAILY_BUDGET_USD;
    const perReq = calculateWorstCaseRequestCostUsd();
    // Set daily cap to exactly 3x per-request cost so only 3 of 10 concurrent calls succeed
    process.env.LLM_DAILY_BUDGET_USD = (perReq * 3 + 0.00001).toFixed(5);

    let reservedTotal = 0;
    const atomicInMemoryStore: BudgetStore = {
      async reserve(_date, estimatedCostUsd, dailyLimitUsd) {
        if (reservedTotal + estimatedCostUsd <= dailyLimitUsd) {
          reservedTotal += estimatedCostUsd;
          return { allowed: true, reservedTotalUsd: reservedTotal };
        }
        return { allowed: false, reservedTotalUsd: reservedTotal };
      },
      async reconcile() {},
    };

    try {
      const results = await Promise.all(
        Array.from({ length: 10 }, () =>
          reserveDailyLlmBudget(atomicInMemoryStore, "2026-12-19"),
        ),
      );
      const allowedCount = results.filter((r) => r.allowed).length;
      const rejectedCount = results.filter(
        (r) => !r.allowed && r.reason === "budget_exhausted",
      ).length;

      expect(allowedCount).toBe(3);
      expect(rejectedCount).toBe(7);
      expect(reservedTotal).toBeLessThanOrEqual(
        Number(process.env.LLM_DAILY_BUDGET_USD),
      );
    } finally {
      if (orig === undefined) delete process.env.LLM_DAILY_BUDGET_USD;
      else process.env.LLM_DAILY_BUDGET_USD = orig;
    }
  });
});

describe("Public Report Privacy Sanitization", () => {
  it("removes caller-supplied workload names and IDs before saving public reports", () => {
    const workloads: WorkloadInput[] = [
      {
        id: "w-1",
        name: "Support bot for alice@secretcorp.com https://internal.corp/admin",
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 10_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 200,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      },
    ];

    const sanitized = sanitizeWorkloadsForPublicReport(workloads);
    expect(sanitized[0]!.name).not.toContain("alice@secretcorp.com");
    expect(sanitized[0]!.name).not.toContain("https://internal.corp/admin");
    expect(sanitized[0]!.name).toBe("Customer / Assistant Chat 1");
    expect(sanitized[0]!.id).toBe("workload-1");
    expect(workloads[0]!.name).toContain("alice@secretcorp.com");
  });
});

