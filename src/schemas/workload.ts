import { z } from "zod";
import { getModelById } from "@/data/models";

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "gemini",
  "mistral",
  "deepseek",
  "groq",
]);

export const TaskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic",
]);

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const WorkloadInputSchema = z
  .object({
    id: z.string().min(1).max(64),
    name: z
      .string()
      .trim()
      .min(1, "Workload name is required")
      .max(80, "Workload name must be 80 characters or fewer"),
    provider: ProviderIdSchema,
    modelId: z.string().min(1, "Select a model"),
    requestsPerMonth: z
      .number()
      .finite("Requests per month must be a valid number")
      .int("Requests per month must be a whole number")
      .min(0, "Requests per month cannot be negative")
      .max(1_000_000_000, "Requests per month exceeds supported ceiling (1B)"),
    avgInputTokens: z
      .number()
      .finite("Average input tokens must be a valid number")
      .int("Average input tokens must be a whole number")
      .min(1, "Average input tokens must be at least 1")
      .max(1_000_000, "Average input tokens cannot exceed 1,000,000"),
    avgOutputTokens: z
      .number()
      .finite("Average output tokens must be a valid number")
      .int("Average output tokens must be a whole number")
      .min(1, "Average output tokens must be at least 1")
      .max(384_000, "Average output tokens cannot exceed 384,000"),
    taskType: TaskTypeSchema,
    qualityRequirement: QualityRequirementSchema,
    repeatedPrefixPct: z
      .number()
      .finite("Repeated prefix percentage must be finite")
      .min(0, "Percentage must be between 0 and 100")
      .max(100, "Percentage must be between 0 and 100"),
    batchEligiblePct: z
      .number()
      .finite("Batch percentage must be finite")
      .min(0, "Percentage must be between 0 and 100")
      .max(100, "Percentage must be between 0 and 100"),
  })
  .superRefine((data, ctx) => {
    const model = getModelById(data.modelId);
    if (!model) {
      ctx.addIssue({
        code: "custom",
        path: ["modelId"],
        message: "Selected model is not in the verified catalog",
      });
      return;
    }
    if (data.avgInputTokens > (model.maxInputTokens ?? model.contextWindow) || data.avgInputTokens + data.avgOutputTokens > model.contextWindow) {
      ctx.addIssue({ code: "custom", path: ["avgInputTokens"], message: "Input and output exceed the selected model context limit" });
    }
    if (data.avgOutputTokens > model.maxOutputTokens) {
      ctx.addIssue({ code: "custom", path: ["avgOutputTokens"], message: "Output exceeds the selected model output limit" });
    }
    if (model.provider !== data.provider) {
      ctx.addIssue({
        code: "custom",
        path: ["modelId"],
        message: `Model ${model.displayName} does not belong to provider ${data.provider}`,
      });
    }
  });

export const WorkloadsFormSchema = z.object({
  workloads: z
    .array(WorkloadInputSchema)
    .min(1, "Add at least one workload to analyze")
    .max(20, "Maximum 20 workloads per analysis"),
});

export type WorkloadsFormValues = z.infer<typeof WorkloadsFormSchema>;
