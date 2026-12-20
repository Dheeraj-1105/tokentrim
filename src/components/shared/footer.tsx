import Link from "next/link";
import { BrandMark } from "./brand-mark";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandMark size={24} />
              <span className="text-sm font-semibold text-slate-900">
                TokenTrim
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              Cut LLM costs without compromising quality. Deterministic API cost
              modeling powered by verified provider rate cards. Built as a
              lead-generation product for Meterline (fictional company created
              for this engineering assignment).
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Product
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/optimizer" className="hover:text-slate-900">
                  Cost Optimizer
                </Link>
              </li>
              <li>
                <Link href="/results" className="hover:text-slate-900">
                  Results Dashboard
                </Link>
              </li>
              <li>
                <Link href="/#example-report" className="hover:text-slate-900">
                  Example Report
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Transparency
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link href="/pricing-sources" className="hover:text-slate-900">
                  Pricing Sources
                </Link>
              </li>
              <li>
                <Link href="/methodology" className="hover:text-slate-900">
                  Calculation Methodology
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-slate-900">
                  Data &amp; Privacy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} TokenTrim / Meterline. Pricing
            verified against official provider documentation.
          </p>
          <p>No login required. Deterministic calculations only.</p>
        </div>
      </div>
    </footer>
  );
}
