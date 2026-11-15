import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { CredentialsForm } from "@/components/auth/credentials-form";
import { DemoCredentialsCard } from "@/components/auth/demo-credentials-card";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/ui/logo";
import { auth } from "@/lib/auth";

export default async function LoginPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/daily-tracker");

  const isDemoConfigured = Boolean(
    process.env.DEMO_USER_EMAIL && process.env.DEMO_USER_PASSWORD,
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center p-4">
      <Card className="w-full p-6 sm:p-8 rounded-2xl shadow-md border-gray-200/80">
        <div className="flex flex-col items-start mb-6">
          <Logo
            size="lg"
            showText
            subtitle="Milk Management"
            className="mb-4"
          />
          <h1 className="font-heading text-2xl font-extrabold text-gray-900 tracking-tight">
            Sign in
          </h1>
          <p className="mt-1 text-sm text-gray-500 font-medium">
            To access MilkKaatha
          </p>
        </div>
        <CredentialsForm mode="login" />
      </Card>
      {isDemoConfigured ? <DemoCredentialsCard /> : null}
    </main>
  );
}
