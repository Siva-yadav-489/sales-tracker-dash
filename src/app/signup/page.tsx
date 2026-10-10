import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { CredentialsForm } from "@/components/auth/credentials-form";
import { Card } from "@/components/ui/card";
import { auth } from "@/lib/auth";

export default async function SignupPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/daily-tracker");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center p-4">
      <Card className="w-full p-6">
        <h1 className="text-2xl font-semibold">Create owner account</h1>
        <p className="mt-1 mb-6 text-sm text-zinc-600">Registration is available only for the initial owner account.</p>
        <CredentialsForm mode="signup" />
      </Card>
    </main>
  );
}
