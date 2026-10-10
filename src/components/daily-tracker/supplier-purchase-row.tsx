"use client";

import { useActionState } from "react";

import { upsertSupplierPurchaseAction, type PurchaseFormState } from "@/app/daily-tracker/supplier-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDecimal } from "@/lib/format";

const initialState: PurchaseFormState = {};
type Props = { supplierId: string; supplierName: string; date: string; milkType: "COW" | "BUFFALO"; defaultQuantity: string; purchaseQuantity: string | null; purchaseStatus: "PURCHASED" | "SKIPPED" | "CANCELLED" | null };

export function SupplierPurchaseRow({ supplierId, supplierName, date, milkType, defaultQuantity, purchaseQuantity, purchaseStatus }: Props) {
  const [state, formAction, isPending] = useActionState(upsertSupplierPurchaseAction, initialState);
  const quantity = purchaseStatus === "PURCHASED" ? purchaseQuantity : defaultQuantity;
  return <form action={formAction} className="grid gap-3 border-t border-[#d7e4f3] px-4 py-4 md:grid-cols-[minmax(12rem,1fr)_minmax(8rem,10rem)_auto] md:items-center"><input name="supplierId" type="hidden" value={supplierId} /><input name="purchaseDate" type="hidden" value={date} /><input name="milkType" type="hidden" value={milkType} /><div><p className="font-medium">{supplierName} <span className="text-xs font-normal text-zinc-500">{milkType === "COW" ? "Cow" : "Buffalo"}</span></p>{state.error ? <p className="text-xs text-red-600">{state.error}</p> : null}</div><Input aria-label={`${supplierName} ${milkType} quantity`} defaultValue={formatDecimal(quantity ?? defaultQuantity)} disabled={purchaseStatus !== null || isPending} inputMode="decimal" name="quantity" /><div className="flex flex-wrap gap-2">{purchaseStatus === "PURCHASED" ? <Button className="bg-emerald-200 text-emerald-950 hover:bg-emerald-200" disabled>Purchased</Button> : null}{purchaseStatus === "SKIPPED" ? <Button className="bg-rose-200 text-rose-950 hover:bg-rose-200" disabled>Skipped</Button> : null}{purchaseStatus === null ? <><Button disabled={isPending} name="status" type="submit" value="PURCHASED">{isPending ? "Saving…" : "Mark purchased"}</Button><Button disabled={isPending} name="status" type="submit" value="SKIPPED" variant="outline">Skip</Button></> : null}</div></form>;
}
