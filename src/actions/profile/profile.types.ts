import { z } from "zod";

import type { ActionResponse } from "@/actions/types";

export type { ActionResponse };

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200),
  brandName: z.string().trim().min(1, "Brand name is required.").max(200),
  email: z.string().trim().email("Please enter a valid email address.").max(320),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export type ProfileResultData = {
  message: string;
};

export type ProfileFormState = ActionResponse<ProfileResultData>;
