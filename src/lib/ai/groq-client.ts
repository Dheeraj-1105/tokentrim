import Groq from "groq-sdk";
import { ExtractedIntakeResponseSchema } from "@/schemas/intake";
import { MAX_INTAKE_OUTPUT_TOKENS, MAX_INTAKE_INPUT_TOKENS_WORST_CASE } from "@/lib/security/llm-budget";
import type { ExtractedWorkloadDraft } from "@/types";
import { INTAKE_SYSTEM_PROMPT, buildIntakeUserPrompt } from "./prompts";

const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const INTAKE_TIMEOUT_MS = 10_000;
const ALLOWED_INTAKE_MODELS = new Set(["openai/gpt-oss-20b", "openai/gpt-oss-120b"]);

export function isIntakeModelSupported(): boolean {
  return ALLOWED_INTAKE_MODELS.has(process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL);
}

export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

export interface GroqExtractionSuccess {
  ok: true;
  workloads: ExtractedWorkloadDraft[];
  promptTokens?: number;
  completionTokens?: number;
}

export interface GroqExtractionFailure {
  ok: false;
  code:
  | "not_configured"
  | "timeout"
  | "invalid_json"
  | "schema_validation_failed"
  | "api_error";
  message: string;
  promptTokens?: number;
  completionTokens?: number;
}

export type GroqExtractionResult =
  | GroqExtractionSuccess
  | GroqExtractionFailure;

/**
 * Parses and validates raw JSON text returned by an LLM against the strict Zod
 * intake schema. Exported separately so unit tests can test malformed JSON,
 * missing fields, and invalid model IDs deterministically.
 */
export function parseAndValidateIntakeJson(rawContent: string):
  | { ok: true; workloads: ExtractedWorkloadDraft[] }
  | {
    ok: false;
    code: "invalid_json" | "schema_validation_failed";
    message: string;
  } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    return {
      ok: false,
      code: "invalid_json",
      message:
        "The AI parser returned malformed JSON. Please enter your workload manually below.",
    };
  }

  const validated = ExtractedIntakeResponseSchema.safeParse(parsed);
  if (!validated.success) {
    return {
      ok: false,
      code: "schema_validation_failed",
      message:
        "The AI output did not match our verified model catalog or schema constraints. Please use the manual form below.",
    };
  }

  return { ok: true, workloads: validated.data.workloads };
}

export async function extractWorkloadsWithGroq(
  description: string,
): Promise<GroqExtractionResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      code: "not_configured",
      message:
        "AI plain-English intake is disabled because GROQ_API_KEY is not configured. Enter your workloads manually below.",
    };
  }

  const model = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
  if (!isIntakeModelSupported()) {
    return { ok: false, code: "not_configured", message: "AI intake model is not approved for the cost guard. Please use the manual form." };
  }
  const userPrompt = buildIntakeUserPrompt(description);
  // UTF-8 bytes give a conservative text token bound, plus message framing overhead.
  if (Buffer.byteLength(INTAKE_SYSTEM_PROMPT, "utf8") + Buffer.byteLength(userPrompt, "utf8") + 1024 > MAX_INTAKE_INPUT_TOKENS_WORST_CASE) {
    return { ok: false, code: "api_error", message: "Description is too large for safe AI extraction; please use manual entry." };
  }
  const groq = new Groq({ apiKey, maxRetries: 0 });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

  try {
    const completion = await groq.chat.completions.create(
      {
        model,
        temperature: 0.1,
        reasoning_effort: "low",
        max_completion_tokens: MAX_INTAKE_OUTPUT_TOKENS,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      },
      { signal: controller.signal },
    );

    const content = completion.choices[0]?.message?.content ?? "";
    const promptTokens = completion.usage?.prompt_tokens;
    const completionTokens = completion.usage?.completion_tokens;

    const validated = parseAndValidateIntakeJson(content);
    if (!validated.ok) {
      return {
        ...validated,
        promptTokens,
        completionTokens,
      };
    }

    return {
      ok: true,
      workloads: validated.workloads,
      promptTokens,
      completionTokens,
    };
  } catch (err) {
    const error = err as {
      message?: string;
      status?: number;
      error?: {
        error?: {
          message?: string;
          code?: string;
        };
      };
    };

    console.error("GROQ ERROR:", {
      status: error.status,
      code: error.error?.error?.code,
      message: error.error?.error?.message ?? error.message,
    });
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        code: "timeout",
        message:
          "AI extraction timed out after 10 seconds. Your manual workload form remains ready to use.",
      };
    }

    return {
      ok: false,
      code: "api_error",
      message:
        "The AI extraction service returned an error. Please use the manual workload form below.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
