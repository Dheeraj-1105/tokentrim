import { getSupabaseAdmin } from "@/lib/database/supabase";

/**
 * Absolute assignment safety ceiling: visitors must never be able to run up
 * more than $5.00/day on the LLM API key. Default operational cap is $4.50/day.
 */
export const HARD_DAILY_CEILING_USD = 5.0;
export const DEFAULT_DAILY_BUDGET_USD = 4.5;
export const MAX_INTAKE_OUTPUT_TOKENS = 4096;
export const MAX_INTAKE_INPUT_TOKENS_WORST_CASE = 32768;

/**
 * Conservative worst-case pricing for Groq JSON-capable intake models.
 * Rates intentionally exceed both approved GPT-OSS Groq model rates.
 * The intake client explicitly rejects unapproved models and disables retries.
 */
const CONSERVATIVE_GROQ_INPUT_PER_MILLION = 0.75;
const CONSERVATIVE_GROQ_OUTPUT_PER_MILLION = 1.0;

export function getConfiguredDailyBudgetUsd(): number {
  const raw = Number(process.env.LLM_DAILY_BUDGET_USD);
  if (!Number.isFinite(raw) || raw <= 0) {
    return DEFAULT_DAILY_BUDGET_USD;
  }
  return Math.min(raw, HARD_DAILY_CEILING_USD);
}

export function calculateWorstCaseRequestCostUsd(): number {
  const inputCost =
    (MAX_INTAKE_INPUT_TOKENS_WORST_CASE * CONSERVATIVE_GROQ_INPUT_PER_MILLION) /
    1_000_000;
  const outputCost =
    (MAX_INTAKE_OUTPUT_TOKENS * CONSERVATIVE_GROQ_OUTPUT_PER_MILLION) /
    1_000_000;
  // Round upward so reservations never undercount the conservative estimate.
  return Math.ceil((inputCost + outputCost) * 1_000_000) / 1_000_000;
}

export function calculateActualRequestCostUsd(
  promptTokens: number,
  completionTokens: number,
): number {
  const inputCost =
    (Math.max(0, promptTokens) * CONSERVATIVE_GROQ_INPUT_PER_MILLION) /
    1_000_000;
  const outputCost =
    (Math.max(0, completionTokens) * CONSERVATIVE_GROQ_OUTPUT_PER_MILLION) /
    1_000_000;
  return Math.ceil((inputCost + outputCost) * 1_000_000) / 1_000_000;
}

export function getUtcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export interface BudgetReservationResult {
  allowed: boolean;
  reservedCostUsd: number;
  dailyLimitUsd: number;
  reason?: "budget_exhausted" | "accounting_unavailable";
}

export interface BudgetStore {
  reserve: (
    usageDate: string,
    estimatedCostUsd: number,
    dailyLimitUsd: number,
  ) => Promise<{ allowed: boolean; reservedTotalUsd: number } | null>;
  reconcile: (
    usageDate: string,
    reservedCostUsd: number,
    actualCostUsd: number,
  ) => Promise<void>;
}

const supabaseBudgetStore: BudgetStore = {
  async reserve(usageDate, estimatedCostUsd, dailyLimitUsd) {
    const supabase = getSupabaseAdmin();
    if (!supabase) return null;

    const { data, error } = await supabase.rpc("reserve_llm_budget", {
      p_usage_date: usageDate,
      p_estimated_cost_usd: estimatedCostUsd,
      p_daily_limit_usd: dailyLimitUsd,
    });

    if (error || !Array.isArray(data) || data.length === 0) {
      return null;
    }
    const row = data[0] as { allowed: boolean; reserved_total_usd: number };
    return {
      allowed: Boolean(row.allowed),
      reservedTotalUsd: Number(row.reserved_total_usd),
    };
  },
  async reconcile(usageDate, reservedCostUsd, actualCostUsd) {
    const supabase = getSupabaseAdmin();
    if (!supabase) return;
    await supabase.rpc("reconcile_llm_budget", {
      p_usage_date: usageDate,
      p_reserved_cost_usd: reservedCostUsd,
      p_actual_cost_usd: actualCostUsd,
    });
  },
};

/**
 * Atomically reserves worst-case LLM cost before calling Groq.
 * Fails closed if the database budget tracker is unavailable.
 */
export async function reserveDailyLlmBudget(
  store: BudgetStore = supabaseBudgetStore,
  usageDate = getUtcDateString(),
): Promise<BudgetReservationResult> {
  const dailyLimitUsd = getConfiguredDailyBudgetUsd();
  const estimatedCostUsd = calculateWorstCaseRequestCostUsd();

  const reservation = await store.reserve(
    usageDate,
    estimatedCostUsd,
    dailyLimitUsd,
  );

  if (!reservation) {
    return {
      allowed: false,
      reservedCostUsd: 0,
      dailyLimitUsd,
      reason: "accounting_unavailable",
    };
  }

  if (!reservation.allowed) {
    return {
      allowed: false,
      reservedCostUsd: 0,
      dailyLimitUsd,
      reason: "budget_exhausted",
    };
  }

  return {
    allowed: true,
    reservedCostUsd: estimatedCostUsd,
    dailyLimitUsd,
  };
}

export async function reconcileDailyLlmBudget(
  reservedCostUsd: number,
  actualCostUsd: number,
  store: BudgetStore = supabaseBudgetStore,
  usageDate = getUtcDateString(),
): Promise<void> {
  await store.reconcile(usageDate, reservedCostUsd, actualCostUsd);
}
