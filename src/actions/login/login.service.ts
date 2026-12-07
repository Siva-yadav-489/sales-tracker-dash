"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { signInDemoUserInAuth } from "./login.model";
import {
  demoCredentialsSchema,
  type LoginActionState,
} from "./login.types";

export async function loginDemoAction(): Promise<LoginActionState> {
  const parsed = demoCredentialsSchema.safeParse({
    email: process.env.DEMO_USER_EMAIL,
    password: process.env.DEMO_USER_PASSWORD,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: "Demo credentials are not configured in environment variables.",
    };
  }

  try {
    await signInDemoUserInAuth(
      parsed.data.email,
      parsed.data.password,
      await headers(),
    );
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes("NEXT_REDIRECT") ||
        (err as { digest?: string }).digest?.startsWith("NEXT_REDIRECT"))
    ) {
      throw err;
    }
    console.error("Demo login action error:", err);
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to sign in as demo user.",
    };
  }

  redirect("/daily-tracker");
}
