import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/database/supabase";
import { sendReportEmail } from "@/lib/email/resend";
import { checkPersistentRateLimit } from "@/lib/security/rate-limit";
import { LeadCaptureSchema } from "@/schemas/lead";
import type { AggregatedOptimizationReport } from "@/types";

const MAX_BODY_BYTES = 8_192;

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

  const parsed = LeadCaptureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lead submission." },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Database is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).",
      },
      { status: 503 },
    );
  }

  const rateCheck = await checkPersistentRateLimit({
    namespace: "leads",
    headers: request.headers,
    windowSeconds: 60,
    maxRequests: 3,
    failClosedWhenUnavailable: true,
  });

  if (rateCheck.unavailable) {
    return NextResponse.json({ error: "Persistent rate limiting is unavailable. Please try again later." }, { status: 503 });
  }

  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error:
          "Rate limit exceeded (max 3 report email requests per minute). Please wait a moment.",
      },
      { status: 429 },
    );
  }

  const { reportId, email, companyName, role, monthlySpendBand, marketingConsent } =
    parsed.data;

  // Verify the referenced report exists and fetch server-computed results
  const { data: reportRow, error: reportError } = await supabase
    .from("reports")
    .select("id, calculated_results")
    .eq("id", reportId)
    .single();

  if (reportError || !reportRow) {
    return NextResponse.json(
      { error: "Referenced report could not be found." },
      { status: 404 },
    );
  }

  const { error: upsertError } = await supabase.from("leads").upsert(
    {
      report_id: reportId,
      email: email.toLowerCase(),
      company_name: companyName || null,
      role: role || null,
      monthly_spend_band: monthlySpendBand || null,
      marketing_consent: marketingConsent,
    },
    { onConflict: "report_id,email" },
  );

  if (upsertError) {
    return NextResponse.json(
      { error: "Could not save contact details in database." },
      { status: 500 },
    );
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const reportUrl = `${baseUrl}/report/${reportId}`;

  const emailResult = await sendReportEmail({
    to: email,
    reportUrl,
    report: reportRow.calculated_results as AggregatedOptimizationReport,
  });

  await supabase
    .from("leads")
    .update({
      email_sent: emailResult.sent,
      email_error: emailResult.error ?? null,
    })
    .eq("report_id", reportId)
    .eq("email", email.toLowerCase());

  return NextResponse.json({
    saved: true,
    emailSent: emailResult.sent,
    reportUrl,
    message: emailResult.sent
      ? `Report saved and emailed to ${email}.`
      : "Report saved, but email delivery is currently unavailable.",
  });
}
