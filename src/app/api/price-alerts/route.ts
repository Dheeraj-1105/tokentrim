import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/database/supabase";
import { checkPersistentRateLimit } from "@/lib/security/rate-limit";
import { PriceAlertSchema } from "@/schemas/lead";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = PriceAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid price alert signup." },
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
    namespace: "price_alerts",
    headers: request.headers,
    windowSeconds: 60,
    maxRequests: 3,
    failClosedWhenUnavailable: false,
  });

  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a minute before trying again." },
      { status: 429 },
    );
  }

  const { error } = await supabase.from("price_alerts").insert({
    email: parsed.data.email.toLowerCase(),
    report_id: parsed.data.reportId ?? null,
    watched_models: parsed.data.watchedModels,
    consent: parsed.data.consent,
  });

  if (error) {
    return NextResponse.json(
      { error: "Failed to save price-drop notification preference." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      saved: true,
      message: `Price-drop alerts enabled for ${parsed.data.watchedModels.length} model(s).`,
    },
    { status: 201 },
  );
}
