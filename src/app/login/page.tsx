import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { CredentialsForm } from "@/components/auth/credentials-form";
import { Card } from "@/components/ui/card";
import { auth } from "@/lib/auth";

export default async function LoginPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/daily-tracker");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center p-4">
      <Card className="w-full p-6">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <p className="mt-1 mb-6 text-sm text-zinc-600">Access the milk sales tracker.</p>
        <CredentialsForm mode="login" />
      </Card>
    </main>
  );
}
