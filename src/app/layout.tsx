import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
});

const jetbrainsMono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-mono",
  display: "swap",
  weight: "100 800",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "TokenTrim — Cut LLM costs without compromising quality",
    template: "%s | TokenTrim",
  },
  description:
    "Analyze LLM API workloads, uncover verified cheaper models, prompt caching, batch pricing, and routing savings with deterministic math. Built by Meterline.",
  openGraph: {
    type: "website",
    siteName: "TokenTrim by Meterline",
    title: "TokenTrim — Cut LLM costs without compromising quality",
    description:
      "Deterministic LLM API cost breakdown across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq. No login required.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTrim — AI-Powered LLM Cost Optimizer",
    description:
      "Calculate your exact LLM API savings from model downgrades, prompt caching, batch pricing, and routing.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#fafaf9] text-slate-900">
        {children}
      </body>
    </html>
  );
}
