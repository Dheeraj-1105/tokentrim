"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUsd } from "@/lib/utils/format";
import type { AggregatedOptimizationReport } from "@/types";

interface CostChartsProps {
  report: AggregatedOptimizationReport;
}

export function CostCharts({ report }: CostChartsProps) {
  const comparisonData = [
    {
      name: "Current Spend",
      amount: Number(report.totalCurrentMonthlyCost.toFixed(2)),
      fill: "#0f172a",
    },
    {
      name: "Optimized",
      amount: Number(report.totalOptimizedMonthlyCost.toFixed(2)),
      fill: "#047857",
    },
    {
      name: "With Meterline (-20%)",
      amount: Number(report.totalMeterlineOptimizedMonthlyCost.toFixed(2)),
      fill: "#10b981",
    },
  ];

  const leverData = [
    {
      name: "Model Downgrade",
      savings: Number(
        report.totalLeverBreakdown.modelDowngradeSavings.toFixed(2),
      ),
      fill: "#065f46",
    },
    {
      name: "Partial Routing",
      savings: Number(report.totalLeverBreakdown.routingSavings.toFixed(2)),
      fill: "#047857",
    },
    {
      name: "Prompt Caching",
      savings: Number(
        report.totalLeverBreakdown.promptCachingSavings.toFixed(2),
      ),
      fill: "#059669",
    },
    {
      name: "Batch Pricing",
      savings: Number(
        report.totalLeverBreakdown.batchPricingSavings.toFixed(2),
      ),
      fill: "#34d399",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Current vs Optimized Monthly Comparison */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Current vs. Optimized Monthly Spend
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Includes separate Meterline 20% committed-capacity projection
            </p>
          </div>
        </div>

        <div className="mt-5 h-60 w-full" role="img" aria-label="Horizontal bar chart comparing current monthly spend, optimized spend, and Meterline discounted spend">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={comparisonData}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v: number) => `$${v}`}
                tick={{ fontSize: 11, fill: "#64748b" }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={126}
                tick={{ fontSize: 11, fill: "#334155" }}
              />
              <Tooltip
                formatter={(value) => [
                  formatUsd(Number(value ?? 0)),
                  "Monthly Spend",
                ]}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="amount" radius={[0, 6, 6, 0]} barSize={26}>
                {comparisonData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="sr-only">
          Current monthly spend: {formatUsd(report.totalCurrentMonthlyCost)}.
          Optimized monthly spend: {formatUsd(report.totalOptimizedMonthlyCost)}.
          With Meterline 20% committed capacity: {formatUsd(report.totalMeterlineOptimizedMonthlyCost)}.
        </div>
      </div>

      {/* Savings Contribution by Lever */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Monthly Savings by Optimization Lever
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Incremental non-overlapping contributions (sums to{" "}
            {formatUsd(report.totalMonthlySavings)}/mo)
          </p>
        </div>

        <div className="mt-5 h-60 w-full" role="img" aria-label="Bar chart showing monthly savings contribution from model downgrade, partial routing, prompt caching, and batch pricing">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={leverData}
              margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#334155" }}
                interval={0}
              />
              <YAxis
                tickFormatter={(v: number) => `$${v}`}
                tick={{ fontSize: 11, fill: "#64748b" }}
              />
              <Tooltip
                formatter={(value) => [
                  formatUsd(Number(value ?? 0)),
                  "Monthly Savings",
                ]}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="savings" radius={[6, 6, 0, 0]} barSize={36}>
                {leverData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="sr-only">
          Model downgrade savings: {formatUsd(report.totalLeverBreakdown.modelDowngradeSavings)}.
          Partial routing savings: {formatUsd(report.totalLeverBreakdown.routingSavings)}.
          Prompt caching savings: {formatUsd(report.totalLeverBreakdown.promptCachingSavings)}.
          Batch pricing savings: {formatUsd(report.totalLeverBreakdown.batchPricingSavings)}.
        </div>
      </div>
    </div>
  );
}
export default CostCharts;
