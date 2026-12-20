import { z } from "zod";
import { WorkloadsFormSchema } from "./workload";

export const SpendBandSchema = z.enum([
  "under_100",
  "100_to_1000",
  "1000_to_5000",
  "5000_to_25000",
  "over_25000",
]);

export const CreateReportSchema = WorkloadsFormSchema;

export const LeadCaptureSchema = z.object({
  reportId: z.string().uuid("Invalid report identifier"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(254),
  companyName: z.string().trim().max(100).optional().or(z.literal("")),
  role: z.string().trim().max(80).optional().or(z.literal("")),
  monthlySpendBand: SpendBandSchema.optional(),
  marketingConsent: z.boolean().default(false),
});

export const PriceAlertSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(254),
  reportId: z.string().uuid().optional(),
  watchedModels: z
    .array(z.string().min(1).max(64))
    .min(1, "Select at least one model to watch")
    .max(20),
  consent: z.literal(true, {
    error: "Please confirm you want to receive price-drop alerts",
  }),
});
