import { ImageResponse } from "next/og";
import { getPublicReportById } from "@/lib/database/reports";
import { formatPercent, formatUsd } from "@/lib/utils/format";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  const annualSavings = record
    ? formatUsd(record.result.totalAnnualSavings)
    : "$0";
  const savingsPct = record
    ? formatPercent(record.result.totalSavingsPct, 0)
    : "0%";
  const currentMonthly = record
    ? formatUsd(record.result.totalCurrentMonthlyCost)
    : "$0";
  const optimizedMonthly = record
    ? formatUsd(record.result.totalOptimizedMonthlyCost)
    : "$0";
  const workloadCount = record ? record.workloads.length : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#fafaf9",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          borderTop: "14px solid #065f46",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                backgroundColor: "#065f46",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ecfdf5",
                fontSize: "26px",
                fontWeight: 700,
              }}
            >
              T
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{ fontSize: "28px", fontWeight: 700, color: "#0f172a" }}
              >
                TokenTrim
              </span>
              <span style={{ fontSize: "16px", color: "#475569" }}>
                by Meterline &bull; Verified LLM Cost Optimizer
              </span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: "#d1fae5",
              color: "#065f46",
              padding: "10px 22px",
              borderRadius: "999px",
              fontSize: "22px",
              fontWeight: 700,
            }}
          >
            {record ? `-${savingsPct} Spend Reduction` : "Savings Report"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <span
            style={{
              fontSize: "22px",
              fontWeight: 600,
              color: "#065f46",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            Estimated Annual LLM Savings
          </span>
          <span
            style={{
              fontSize: "88px",
              fontWeight: 800,
              color: "#0f172a",
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
            }}
          >
            {record ? `${annualSavings}/yr` : "TokenTrim Report"}
          </span>
          <span style={{ fontSize: "24px", color: "#475569" }}>
            {record
              ? `From ${currentMonthly}/mo down to ${optimizedMonthly}/mo across ${workloadCount} workload(s)`
              : "Cut LLM API costs without compromising quality."}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #e2e8f0",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#64748b",
          }}
        >
          <span>Deterministic math &bull; Zero double-counting</span>
          <span>No PII included</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
