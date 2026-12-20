import { describe, expect, it } from "vitest";
import { ExtractedIntakeResponseSchema, IntakeRequestSchema } from "@/schemas/intake";
import { LeadCaptureSchema } from "@/schemas/lead";
import { WorkloadsFormSchema } from "@/schemas/workload";

describe("Input & AI Intake Validation Schemas", () => {
  it("accepts valid structured AI intake JSON matching the catalog", () => {
    const payload = {
      workloads: [
        {
          name: "Customer Support Chatbot",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: 40_000,
          avgInputTokens: 2_500,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 60,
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
          notes: "Mapped 'GPT-4-class' to gpt-4o; assumed 60% repeated system prompt.",
        },
      ],
    };

    const parsed = ExtractedIntakeResponseSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });

  it("rejects AI output with invalid model identifiers or mismatched provider-model pairs", () => {
    const unknownModel = ExtractedIntakeResponseSchema.safeParse({
      workloads: [
        {
          name: "Bot",
          provider: "openai",
          modelId: "gpt-99-magic",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 200,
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
    });
    expect(unknownModel.success).toBe(false);

    const mismatchedProvider = ExtractedIntakeResponseSchema.safeParse({
      workloads: [
        {
          name: "Bot",
          provider: "anthropic",
          modelId: "gpt-4o",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 200,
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
    });
    expect(mismatchedProvider.success).toBe(false);
  });

  it("rejects missing required fields in AI output and overly long descriptions", () => {
    const missingFields = ExtractedIntakeResponseSchema.safeParse({
      workloads: [{ name: "Incomplete" }],
    });
    expect(missingFields.success).toBe(false);

    const overLimitDescription = IntakeRequestSchema.safeParse({
      description: "a".repeat(2001),
    });
    expect(overLimitDescription.success).toBe(false);
  });

  it("rejects negative, NaN, and out-of-range percentages in manual workload input", () => {
    const invalidPercentages = WorkloadsFormSchema.safeParse({
      workloads: [
        {
          id: "w-bad",
          name: "Bad Workload",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: -10,
          avgInputTokens: 100,
          avgOutputTokens: 50,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 120,
          batchEligiblePct: Number.NaN,
        },
      ],
    });
    expect(invalidPercentages.success).toBe(false);
  });

  it("validates lead capture email and UUID report references", () => {
    const badLead = LeadCaptureSchema.safeParse({
      reportId: "not-a-uuid",
      email: "invalid-email",
    });
    expect(badLead.success).toBe(false);
  });
});
