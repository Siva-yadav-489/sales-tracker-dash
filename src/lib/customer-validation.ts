import { z } from "zod";

const isoDate = z
  .string()
  .trim()
  .min(1, "Start date is required.")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Use a valid date.");

function decimal(scale: number, message: string, requiredMessage?: string) {
  // Cap integer part to 10 digits to stay safely within PostgreSQL numeric limits
  const expression = new RegExp(`^\\d{1,10}(?:\\.\\d{1,${scale}})?$`);

  return z
    .string()
    .trim()
    .min(1, requiredMessage ?? message)
    .regex(expression, message)
    .refine((value) => /[1-9]/.test(value), message);
}

export const customerFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email.").max(320)]),
  phone: z.union([z.literal(""), z.string().trim().max(30)]).optional(),
  address: z.string().trim().max(500, "Address cannot exceed 500 characters.").optional(),
  milkType: z.enum(["COW", "BUFFALO"], { message: "Select a valid milk type." }),
  timePreference: z.enum(["MORNING", "EVENING"]).default("EVENING"),
});

export const supplierFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email.").max(320)]),
  phone: z.union([z.literal(""), z.string().trim().max(30)]).optional(),
  address: z.string().trim().max(500, "Address cannot exceed 500 characters.").optional(),
  timePreference: z.enum(["MORNING", "EVENING"]).default("MORNING"),
});

export const subscriptionFormSchema = z.object({
  startDate: isoDate,
  costPerLitre: decimal(2, "Enter a positive price with up to two decimals.", "Price per litre is required."),
  defaultQuantity: decimal(3, "Enter a positive quantity with up to three decimals.", "Default quantity is required."),
});

export const supplierSubscriptionFormSchema = subscriptionFormSchema.extend({
  milkType: z.enum(["COW", "BUFFALO"], { message: "Select a valid milk type." }),
});

export const deliveryFormSchema = z.object({
  customerId: z.string().uuid(),
  deliveryDate: isoDate,
  status: z.enum(["DELIVERED", "SKIPPED"]),
  quantity: decimal(3, "Enter a positive quantity with up to three decimals.").optional(),
});

export const purchaseFormSchema = z.object({
  supplierId: z.string().uuid(),
  purchaseDate: isoDate,
  status: z.enum(["PURCHASED", "SKIPPED"]),
  quantity: decimal(3, "Enter a positive quantity with up to three decimals.").optional(),
});

export type CustomerFormInput = z.infer<typeof customerFormSchema>;
export type SupplierFormInput = z.infer<typeof supplierFormSchema>;
export type SubscriptionFormInput = z.infer<typeof subscriptionFormSchema>;
export type SupplierSubscriptionFormInput = z.infer<typeof supplierSubscriptionFormSchema>;

export function validationMessage(error: z.ZodError) {
  return error.issues[0]?.message ?? "Invalid input.";
}

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in fieldErrors)) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}

export function trimTrailingZeros(value: string) {
  return value.includes(".")
    ? value.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "")
    : value;
}

export function previousBusinessDate(date: string) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() - 1);
  return value.toISOString().slice(0, 10);
}
