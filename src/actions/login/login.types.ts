import { z } from "zod";

import type { ActionResponse } from "@/actions/types";

export type { ActionResponse };

export const demoCredentialsSchema = z.object({
  email: z.string().email("Invalid demo email configuration."),
  password: z.string().min(1, "Demo password is required."),
});

export type LoginActionState = ActionResponse;
