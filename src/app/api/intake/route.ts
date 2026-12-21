import { NextResponse } from "next/server";
import { extractWorkloadsWithGroq, isGroqConfigured, isIntakeModelSupported } from "@/lib/ai/groq-client";
import {
  calculateActualRequestCostUsd,
  getUtcDateString,
  reconcileDailyLlmBudget,
  reserveDailyLlmBudget,
} from "@/lib/security/llm-budget";
import { checkPersistentRateLimit } from "@/lib/security/rate-limit";
import { IntakeRequestSchema } from "@/schemas/intake";

const MAX_BODY_BYTES = 8_192;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      {
        code: "payload_too_large",
        error: "Request body exceeds maximum allowed size.",
      },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        {
          code: "payload_too_large",
          error: "Request body exceeds maximum allowed size.",
        },
        { status: 413 },
      );
    }
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { code: "invalid_request", error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = IntakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "validation_error",
        error: parsed.error.issues[0]?.message || "Invalid workload description.",
      },
      { status: 400 },
    );
  }

  if (!isGroqConfigured() || !isIntakeModelSupported()) {
    return NextResponse.json(
      {
        code: "not_configured",
        error:
          "AI plain-English intake is disabled (missing GROQ_API_KEY or unsupported GROQ_MODEL). Use the manual workload form below.",
      },
      { status: 503 },
    );
  }

  // Enforce per-IP rate limit (5 requests/minute) and fail closed if DB unavailable
  const rateCheck = await checkPersistentRateLimit({
    namespace: "intake",
    headers: request.headers,
    windowSeconds: 60,
    maxRequests: 5,
    failClosedWhenUnavailable: true,
  });

  if (rateCheck.unavailable) {
    return NextResponse.json(
      {
        code: "budget_guard_unavailable",
        error:
          "AI intake is temporarily disabled because persistent rate-limit and daily budget tracking is unavailable. Use the manual form below.",
      },
      { status: 503 },
    );
  }

  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        code: "rate_limited",
        error:
          "Rate limit exceeded (max 5 AI extractions per minute). Please wait a minute or use the manual form below.",
      },
      { status: 429 },
    );
  }

  // Atomically reserve worst-case request cost before calling Groq
  const usageDate = getUtcDateString();
  const budget = await reserveDailyLlmBudget(undefined, usageDate);
  if (!budget.allowed) {
    const message =
      budget.reason === "budget_exhausted"
        ? `Daily AI intake budget ($${budget.dailyLimitUsd.toFixed(2)}/day safety cap) has been reached. Enter your workloads manually below.`
        : "AI intake is disabled because persistent budget accounting is unavailable. Use the manual form below.";
    return NextResponse.json(
      {
        code: budget.reason || "budget_exhausted",
        error: message,
      },
      { status: 503 },
    );
  }

  const extraction = await extractWorkloadsWithGroq(parsed.data.description);

  // Reconcile actual cost when provider returned usage metadata;
  // if uncertain/timeout, keep the conservative worst-case reservation.
  if (
    extraction.promptTokens !== undefined &&
    extraction.completionTokens !== undefined &&
    Number.isSafeInteger(extraction.promptTokens) &&
    Number.isSafeInteger(extraction.completionTokens) &&
    extraction.promptTokens > 0 && extraction.completionTokens >= 0
  ) {
    const actualUsd = calculateActualRequestCostUsd(
      extraction.promptTokens,
      extraction.completionTokens,
    );
    await reconcileDailyLlmBudget(budget.reservedCostUsd, actualUsd, undefined, usageDate);
  }

  if (!extraction.ok) {
    const status = extraction.code === "timeout" ? 504 : 502;
    return NextResponse.json(
      {
        code: extraction.code,
        error: extraction.message,
      },
      { status },
    );
  }

  return NextResponse.json({
    workloads: extraction.workloads,
  });
}
