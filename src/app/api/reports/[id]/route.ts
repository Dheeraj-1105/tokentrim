import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/database/supabase";

const UuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid report identifier." },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 },
    );
  }

  // Strictly query public `reports` table only — never joins or returns `leads`
  const { data, error } = await supabase
    .from("reports")
    .select(
      "id, pricing_catalog_version, sanitized_workloads, calculated_results, created_at",
    )
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  return NextResponse.json({
    id: data.id,
    createdAt: data.created_at,
    pricingCatalogVersion: data.pricing_catalog_version,
    workloads: data.sanitized_workloads,
    result: data.calculated_results,
  });
}
