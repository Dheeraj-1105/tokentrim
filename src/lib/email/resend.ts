import { Resend } from "resend";
import { formatPercent, formatUsd } from "@/lib/utils/format";
import type { AggregatedOptimizationReport } from "@/types";

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildReportEmailContent(params: {
  reportUrl: string;
  report: AggregatedOptimizationReport;
}): { subject: string; html: string; text: string } {
  const { reportUrl, report } = params;
  const currentMonthly = formatUsd(report.totalCurrentMonthlyCost);
  const optimizedMonthly = formatUsd(report.totalOptimizedMonthlyCost);
  const monthlySavings = formatUsd(report.totalMonthlySavings);
  const annualSavings = formatUsd(report.totalAnnualSavings);
  const savingsPct = formatPercent(report.totalSavingsPct, 1);

  const subject = `Your TokenTrim LLM Savings Report: ${annualSavings}/yr potential savings`;

  const workloadRowsHtml = report.workloads
    .map(
      (w) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">
          <strong>${escapeHtml(w.workloadName)}</strong><br/>
          <span style="color:#64748b;font-size:12px;">${escapeHtml(w.oneSentenceReason)}</span>
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#065f46;text-align:right;white-space:nowrap;">
          <strong>-${formatUsd(w.monthlySavings)}/mo</strong>
        </td>
      </tr>`,
    )
    .join("");

  const workloadRowsText = report.workloads
    .map(
      (w) =>
        `- ${w.workloadName}: save ${formatUsd(w.monthlySavings)}/mo (${w.oneSentenceReason})`,
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#fafaf9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#065f46;padding:24px 28px;color:#ffffff;">
              <div style="font-size:18px;font-weight:700;letter-spacing:-0.01em;">TokenTrim <span style="font-weight:400;opacity:0.85;font-size:13px;">by Meterline</span></div>
              <div style="margin-top:6px;font-size:13px;color:#d1fae5;">Deterministic LLM Cost Optimization Report</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
                Here is your saved LLM cost breakdown based on verified provider pricing (catalog ${escapeHtml(report.catalogVersion)}).
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fafaf9;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:20px;">
                <tr>
                  <td style="padding:16px;border-right:1px solid #e2e8f0;width:33%;">
                    <div style="font-size:11px;color:#64748b;text-transform:uppercase;">Current / mo</div>
                    <div style="margin-top:4px;font-size:18px;font-weight:700;color:#0f172a;">${currentMonthly}</div>
                  </td>
                  <td style="padding:16px;border-right:1px solid #e2e8f0;width:33%;">
                    <div style="font-size:11px;color:#64748b;text-transform:uppercase;">Monthly Savings</div>
                    <div style="margin-top:4px;font-size:18px;font-weight:700;color:#065f46;">${monthlySavings} (${savingsPct})</div>
                  </td>
                  <td style="padding:16px;width:34%;">
                    <div style="font-size:11px;color:#64748b;text-transform:uppercase;">Annual Savings</div>
                    <div style="margin-top:4px;font-size:18px;font-weight:700;color:#065f46;">${annualSavings}</div>
                  </td>
                </tr>
              </table>

              <div style="font-size:12px;font-weight:600;text-transform:uppercase;color:#64748b;margin-bottom:8px;">
                Optimization Summary (Optimized Spend: ${optimizedMonthly}/mo)
              </div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #e2e8f0;margin-bottom:24px;">
                ${workloadRowsHtml}
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="border-radius:8px;background:#065f46;">
                    <a href="${escapeHtml(reportUrl)}" target="_blank" rel="noreferrer" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">
                      View Full Shareable Report
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:22px 0 0;font-size:12px;line-height:1.5;color:#64748b;">
                Public link: <a href="${escapeHtml(reportUrl)}" style="color:#065f46;">${escapeHtml(reportUrl)}</a><br/>
                Note: Your email address and company name are never included on the public report URL.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `TokenTrim by Meterline — LLM Cost Optimization Report

Current monthly expenditure: ${currentMonthly}
Optimized monthly expenditure: ${optimizedMonthly}
Estimated monthly savings: ${monthlySavings} (${savingsPct})
Estimated annual savings: ${annualSavings}

Optimization summary:
${workloadRowsText}

View your shareable report: ${reportUrl}

Note: Your email and company name are excluded from the public report URL.`;

  return { subject, html, text };
}

export async function sendReportEmail(params: {
  to: string;
  reportUrl: string;
  report: AggregatedOptimizationReport;
}): Promise<{ sent: boolean; error?: string }> {
  if (!isResendConfigured()) {
    return {
      sent: false,
      error: "Transactional email service is not configured (missing RESEND_API_KEY or RESEND_FROM_EMAIL).",
    };
  }

  const resend = new Resend(process.env.RESEND_API_KEY!);
  const from = process.env.RESEND_FROM_EMAIL!;
  const content = buildReportEmailContent({
    reportUrl: params.reportUrl,
    report: params.report,
  });

  try {
    const { error } = await resend.emails.send({
      from,
      to: params.to,
      subject: content.subject,
      html: content.html,
      text: content.text,
    });

    if (error) {
      return { sent: false, error: error.message };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error:
        err instanceof Error ? err.message : "Failed to send transactional email.",
    };
  }
}
