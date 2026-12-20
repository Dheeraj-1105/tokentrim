import type { WorkloadInput } from "@/types";

export const SAMPLE_WORKLOADS: WorkloadInput[] = [
  {
    id: "sample-support-chat",
    name: "Customer Support Chatbot",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 180_000,
    avgInputTokens: 2_800,
    avgOutputTokens: 450,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 60,
    batchEligiblePct: 0,
  },
  {
    id: "sample-ticket-triage",
    name: "Nightly Ticket Classification",
    provider: "anthropic",
    modelId: "claude-sonnet-5-5",
    requestsPerMonth: 250_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 120,
    taskType: "classification",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 35,
    batchEligiblePct: 100,
  },
  {
    id: "sample-code-review",
    name: "PR Code Review Assistant",
    provider: "anthropic",
    modelId: "claude-opus-5-5",
    requestsPerMonth: 22_000,
    avgInputTokens: 6_500,
    avgOutputTokens: 900,
    taskType: "code_generation",
    qualityRequirement: "must_stay_frontier",
    repeatedPrefixPct: 45,
    batchEligiblePct: 0,
  },
];

export const SAMPLE_PLAIN_ENGLISH_DESCRIPTION =
  "We run a support chatbot using GPT-4o with 180,000 conversations per month (~2,800 input tokens with a 60% repeated system prompt and ~450 output tokens), plus a nightly ticket classification job processing 250,000 tickets on Claude Sonnet 5.5 that can wait up to 24 hours.";
