"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function DemoCredentialsCard() {
  const router = useRouter();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleQuickSignIn() {
    setIsSigningIn(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(
          data.error || "Failed to sign in with demo credentials.",
        );
        setIsSigningIn(false);
        return;
      }

      router.replace("/daily-tracker");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
      setIsSigningIn(false);
    }
  }

  return (
    <div className="mt-4 w-full rounded-2xl border border-emerald-200/90 bg-linear-to-b from-emerald-50/80 to-emerald-50/40 p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Guest / Demo Access
          </span>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-xs text-gray-600 leading-relaxed">
          Explore the full app with preloaded data.
        </p>

        {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}

        <Button
          type="button"
          onClick={handleQuickSignIn}
          disabled={isSigningIn}
          className="mt-3 w-full h-10 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm"
        >
          {isSigningIn ? (
            <span className="flex items-center justify-center gap-2">
              <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Signing in as Demo User…</span>
            </span>
          ) : (
            <span>1-Click Demo Sign-In →</span>
          )}
        </Button>
      </div>
    </div>
  );
}
