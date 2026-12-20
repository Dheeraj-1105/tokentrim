import type { Metadata } from "next";
import { ResultsClientView } from "@/components/results/results-client-view";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";

export const metadata: Metadata = {
  title: "Optimization Results",
  description:
    "Interactive breakdown of current vs. optimized LLM API spend, lever contributions, and top model alternatives.",
};

export const dynamic = "force-dynamic";

export default function ResultsPage() {
  const bookingUrl =
    process.env.METERLINE_BOOKING_URL ||
    "https://cal.com/meterline/llm-capacity-review";

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <ResultsClientView meterlineBookingUrl={bookingUrl} />
      </main>
      <Footer />
    </div>
  );
}
