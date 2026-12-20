import { z } from "zod";
import { MODEL_CATALOG, getModelById } from "@/data/models";
import {
  ProviderIdSchema,
  QualityRequirementSchema,
  TaskTypeSchema,
} from "./workload";

export const VALID_MODEL_IDS = MODEL_CATALOG.map((m) => m.id);

export const IntakeConfidenceSchema = z.enum([
  "provided",
  "inferred",
  "uncertain",
]);

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters describing your LLM workload")
    .max(2000, "Description cannot exceed 2,000 characters"),
});

export const ExtractedWorkloadSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    provider: ProviderIdSchema,
    modelId: z
      .string()
      .refine((id) => getModelById(id) !== undefined, {
        message: "modelId must match a verified catalog model",
      }),
    requestsPerMonth: z.number().finite().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().finite().int().min(1).max(1_000_000),
    avgOutputTokens: z.number().finite().int().min(1).max(384_000),
    taskType: TaskTypeSchema,
    qualityRequirement: QualityRequirementSchema,
    repeatedPrefixPct: z.number().finite().min(0).max(100),
    batchEligiblePct: z.number().finite().min(0).max(100),
    fieldSources: z.object({
      provider: IntakeConfidenceSchema,
      modelId: IntakeConfidenceSchema,
      requestsPerMonth: IntakeConfidenceSchema,
      avgInputTokens: IntakeConfidenceSchema,
      avgOutputTokens: IntakeConfidenceSchema,
      taskType: IntakeConfidenceSchema,
      qualityRequirement: IntakeConfidenceSchema,
      repeatedPrefixPct: IntakeConfidenceSchema,
      batchEligiblePct: IntakeConfidenceSchema,
    }),
    notes: z.string().max(240),
  })
  .superRefine((data, ctx) => {
    const model = getModelById(data.modelId);
    if (model && model.provider !== data.provider) {
      ctx.addIssue({
        code: "custom",
        path: ["provider"],
        message: `Provider "${data.provider}" does not match model "${data.modelId}" (${model.provider})`,
      });
    }
  });

export const ExtractedIntakeResponseSchema = z.object({
  workloads: z.array(ExtractedWorkloadSchema).min(1).max(10),
});

export type ExtractedIntakeResponse = z.infer<
  typeof ExtractedIntakeResponseSchema
>;
