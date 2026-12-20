import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/database/supabase";
import type {
  AggregatedOptimizationReport,
  PublicReportRecord,
  WorkloadInput,
} from "@/types";

const UuidSchema = z.string().uuid();

export async function getPublicReportById(
  id: string,
): Promise<PublicReportRecord | null> {
  if (!UuidSchema.safeParse(id).success) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("reports")
    .select(
      "id, created_at, pricing_catalog_version, sanitized_workloads, calculated_results",
    )
    .eq("id", id)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    createdAt: data.created_at,
    pricingCatalogVersion: data.pricing_catalog_version,
    workloads: data.sanitized_workloads as WorkloadInput[],
    result: data.calculated_results as AggregatedOptimizationReport,
  };
}
