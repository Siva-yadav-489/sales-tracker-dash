"use client";

import { useActionState } from "react";

import type { BillingActionState } from "@/app/billing/actions";
import { Button } from "@/components/ui/button";

const initialState: BillingActionState = {};

export function GenerateInvoicesForm({ action, month, year }: { action: (state: BillingActionState, formData: FormData) => Promise<BillingActionState>; month: number; year: number }) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  return <form action={formAction} className="flex flex-wrap items-center gap-2"><input name="month" type="hidden" value={month} /><input name="year" type="hidden" value={year} /><Button disabled={isPending} type="submit">{isPending ? "Generating…" : "Generate invoices"}</Button>{state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}{state.message ? <p className="text-sm text-emerald-700">{state.message}</p> : null}</form>;
}
