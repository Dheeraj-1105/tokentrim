import type { Metadata } from "next";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";

export const metadata: Metadata = {
  title: "Data & Privacy",
  description:
    "How TokenTrim handles workload inputs, plain-English descriptions, public shareable reports, and email capture.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
          Data Handling
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Privacy &amp; Data Protection
        </h1>
        <p className="mt-3 text-base text-slate-600">
          TokenTrim is designed so you can analyze your LLM spend without sharing
          API keys, customer prompts, or personal contact details.
        </p>

        <div className="mt-8 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              1. Local Browser Persistence
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              While configuring workloads on <code className="font-mono">/optimizer</code>,
              your structured inputs are stored only in your browser&apos;s{" "}
              <code className="font-mono">localStorage</code> so reloads do not
              lose your work.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              2. Plain-English AI Intake
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              When you click &ldquo;Extract Workloads&rdquo;, your text description
              (capped at 2,000 characters) is sent to our server-side route and
              forwarded to Groq solely to parse structured workload parameters. We
              do not persist raw plain-English descriptions in our database or
              include them in logs.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              3. Public Shareable Reports vs. Lead Data
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Saved reports receive a random UUID URL. Public report endpoints
              never expose your email address, company name, role, or raw prompt
              text—only sanitized workload metrics, models, and calculated savings.
              Contact details submitted via &ldquo;Save report by email&rdquo; or
              &ldquo;Price-drop alerts&rdquo; are stored in separate, server-only
              tables protected by Row Level Security.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              4. Abuse Protection &amp; IP Hashing
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              To enforce rate limits and keep the AI intake daily spend strictly
              under \$5.00/day, client IP addresses are transformed with a
              server-side HMAC-SHA256 salt before being checked against rate-limit
              windows. Raw IP addresses are not stored in application tables.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
