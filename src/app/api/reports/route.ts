import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/database/supabase";
import { optimizeWorkloads } from "@/lib/engine/optimizer";
import { checkPersistentRateLimit } from "@/lib/security/rate-limit";
import { sanitizeWorkloadsForPublicReport } from "@/lib/security/sanitize";
import { CreateReportSchema } from "@/schemas/lead";

const MAX_BODY_BYTES = 32_768;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Payload exceeds maximum allowed size." },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Payload exceeds maximum allowed size." }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = CreateReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Submitted workloads failed validation.",
      },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Database is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY). Your client-side results remain available.",
      },
      { status: 503 },
    );
  }

  const rateCheck = await checkPersistentRateLimit({
    namespace: "reports",
    headers: request.headers,
    windowSeconds: 60,
    maxRequests: 15,
    failClosedWhenUnavailable: true,
  });
  if (rateCheck.unavailable) {
    return NextResponse.json({ error: "Persistent rate limiting is unavailable. Please try again later." }, { status: 503 });
  }

  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many report creation requests. Please wait a minute." },
      { status: 429 },
    );
  }

  // Sanitize labels & recalculate deterministically on the server (never trust client totals)
  const sanitizedWorkloads = sanitizeWorkloadsForPublicReport(
    parsed.data.workloads,
  );
  const calculated = optimizeWorkloads(sanitizedWorkloads);

  const { data, error } = await supabase
    .from("reports")
    .insert({
      pricing_catalog_version: calculated.catalogVersion,
      sanitized_workloads: sanitizedWorkloads,
      calculated_results: calculated,
      assumptions: calculated.globalAssumptions,
    })
    .select("id, created_at")
    .single();

  if (error || !data) {
    console.error("REPORT SAVE ERROR:", {
      code: error?.code,
      message: error?.message,
      hint: error?.hint,
    });
    return NextResponse.json(
      { error: "Failed to persist report in database." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      id: data.id,
      createdAt: data.created_at,
    },
    { status: 201 },
  );
}
