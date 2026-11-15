import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function POST() {
  const email = process.env.DEMO_USER_EMAIL;
  const password = process.env.DEMO_USER_PASSWORD;

  if (!email || !password) {
    return NextResponse.json(
      { error: "Demo account credentials are not configured in environment variables." },
      { status: 400 },
    );
  }

  try {
    const res = await auth.api.signInEmail({
      body: { email, password },
      headers: await headers(),
      asResponse: true,
    });
    return res;
  } catch (err) {
    console.error("Demo login API error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to sign in as demo user." },
      { status: 500 },
    );
  }
}
