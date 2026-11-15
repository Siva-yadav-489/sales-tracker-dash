"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function loginDemoAction(): Promise<{ error?: string }> {
  const email = process.env.DEMO_USER_EMAIL;
  const password = process.env.DEMO_USER_PASSWORD;

  if (!email || !password) {
    return { error: "Demo credentials are not configured in environment variables." };
  }

  try {
    await auth.api.signInEmail({
      body: {
        email,
        password,
      },
      headers: await headers(),
    });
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
      error: err instanceof Error ? err.message : "Failed to sign in as demo user.",
    };
  }

  redirect("/daily-tracker");
}
