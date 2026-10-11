"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function CredentialsForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);
    setError(undefined);

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "").trim();

    try {
      const result = mode === "login"
        ? await authClient.signIn.email({ email, password, callbackURL: "/daily-tracker" })
        : await authClient.signUp.email({ name, email, password, callbackURL: "/daily-tracker" });

      if (result.error) {
        setError(result.error.message ?? "Unable to continue.");
        setIsPending(false);
        return;
      }

      router.replace("/daily-tracker");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setIsPending(false);
    }
  }

  const isSignup = mode === "signup";

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      {isSignup ? (
        <div className="grid gap-2">
          <Label htmlFor="name">Name</Label>
          <Input disabled={isPending} id="name" name="name" required />
        </div>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input disabled={isPending} id="email" name="email" required type="email" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          disabled={isPending}
          id="password"
          minLength={8}
          name="password"
          required
          type="password"
        />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button
        className="flex w-full items-center justify-center gap-2"
        disabled={isPending}
        type="submit"
      >
        {isPending && (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent"
          />
        )}
        <span>
          {isPending
            ? isSignup
              ? "Creating account…"
              : "Signing in…"
            : isSignup
              ? "Create owner account"
              : "Sign in"}
        </span>
      </Button>
      <p className="text-center text-sm text-zinc-600">
        {isSignup ? "Already have an account?" : "Setting up this database for the first time?"}{" "}
        <Link
          className="font-medium text-zinc-900 underline"
          href={isSignup ? "/login" : "/signup"}
        >
          {isSignup ? "Sign in" : "Create the owner account"}
        </Link>
      </p>
    </form>
  );
}
