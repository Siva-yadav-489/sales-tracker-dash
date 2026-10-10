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

  return (
    <form action={formAction} className="grid gap-2 border-t border-[#d7e4f3] px-3 py-3 sm:px-4 sm:py-4 md:grid-cols-[minmax(8rem,1fr)_minmax(6rem,8rem)_auto] md:items-center">
      <input name="supplierId" type="hidden" value={supplierId} />
      <input name="purchaseDate" type="hidden" value={date} />
      <input name="milkType" type="hidden" value={milkType} />
      <div className="min-w-0">
        <p className="font-medium break-words">{supplierName} <span className="text-xs font-normal text-zinc-500">{milkType === "COW" ? "Cow" : "Buffalo"}</span></p>
        {state.error ? <p className="text-xs text-red-600">{state.error}</p> : null}
      </div>
      <Input aria-label={`${supplierName} ${milkType} quantity`} defaultValue={formatDecimal(quantity ?? defaultQuantity)} disabled={purchaseStatus !== null || isPending} inputMode="decimal" name="quantity" />
      <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
        {purchaseStatus === "PURCHASED" ? <Button className="col-span-2 bg-emerald-200 text-emerald-950 hover:bg-emerald-200" disabled>Purchased</Button> : null}
        {purchaseStatus === "SKIPPED" ? <Button className="col-span-2 bg-rose-200 text-rose-950 hover:bg-rose-200" disabled>Skipped</Button> : null}
        {purchaseStatus === null ? (
          <>
            <Button disabled={isPending} name="status" type="submit" value="PURCHASED">{isPending ? "Saving…" : "Purchased"}</Button>
            <Button disabled={isPending} name="status" type="submit" value="SKIPPED" variant="outline">Skip</Button>
          </>
        ) : null}
      </div>
    </form>
  );
}
