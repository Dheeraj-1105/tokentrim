export const METERLINE_COMMITTED_DISCOUNT_RATE = 0.2;

export const METERLINE_DISCOUNT_ASSUMPTION =
  "Meterline committed-capacity savings assume a fictional flat 20% discount off list/optimized API rates for assignment modeling and do not stack with unsupported provider enterprise agreements.";

/**
 * Calculates the incremental monthly savings from Meterline's assumed flat 20%
 * committed-use discount applied after deterministic workload optimizations.
 */
export function calculateCommittedCapacityImpact(optimizedMonthlyCost: number): {
  meterlineAdditionalMonthlySavings: number;
  meterlineOptimizedMonthlyCost: number;
} {
  if (optimizedMonthlyCost <= 0) {
    return {
      meterlineAdditionalMonthlySavings: 0,
      meterlineOptimizedMonthlyCost: 0,
    };
  }

  const meterlineAdditionalMonthlySavings =
    optimizedMonthlyCost * METERLINE_COMMITTED_DISCOUNT_RATE;
  const meterlineOptimizedMonthlyCost =
    optimizedMonthlyCost - meterlineAdditionalMonthlySavings;

  return {
    meterlineAdditionalMonthlySavings,
    meterlineOptimizedMonthlyCost,
  };
}
