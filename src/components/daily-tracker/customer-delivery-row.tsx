"use client";

import { useActionState } from "react";

import { upsertCustomerDeliveryAction, type DeliveryFormState } from "@/app/daily-tracker/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDecimal } from "@/lib/format";

const initialState: DeliveryFormState = {};

type CustomerDeliveryRowProps = {
  customerId: string;
  customerName: string;
  date: string;
  defaultQuantity: string;
  deliveryQuantity: string | null;
  deliveryStatus: "DELIVERED" | "SKIPPED" | "CANCELLED" | null;
};

export function CustomerDeliveryRow({ customerId, customerName, date, defaultQuantity, deliveryQuantity, deliveryStatus }: CustomerDeliveryRowProps) {
  const [state, formAction, isPending] = useActionState(upsertCustomerDeliveryAction, initialState);
  const currentQuantity = deliveryStatus === "DELIVERED" ? deliveryQuantity : defaultQuantity;

  return (
    <form action={formAction} className="grid gap-2 border-t border-[#d7e4f3] px-3 py-3 sm:px-4 sm:py-4 md:grid-cols-[minmax(8rem,1fr)_minmax(6rem,8rem)_auto] md:items-center">
      <input name="customerId" type="hidden" value={customerId} />
      <input name="deliveryDate" type="hidden" value={date} />
      <div className="min-w-0">
        <p className="font-medium break-words">{customerName}</p>
        {state.error ? <p className="text-xs text-red-600">{state.error}</p> : null}
      </div>
      <Input aria-label={`${customerName} quantity`} defaultValue={formatDecimal(currentQuantity ?? defaultQuantity)} disabled={deliveryStatus !== null || isPending} inputMode="decimal" name="quantity" />
      <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
        {deliveryStatus === "DELIVERED" ? <Button className="col-span-2 bg-emerald-200 text-emerald-950 hover:bg-emerald-200" disabled>Delivered</Button> : null}
        {deliveryStatus === "SKIPPED" ? <Button className="col-span-2 bg-rose-200 text-rose-950 hover:bg-rose-200" disabled>Skipped</Button> : null}
        {deliveryStatus === null ? (
          <>
            <Button disabled={isPending} name="status" type="submit" value="DELIVERED">{isPending ? "Saving…" : "Delivered"}</Button>
            <Button disabled={isPending} name="status" type="submit" value="SKIPPED" variant="outline">Skip</Button>
          </>
        ) : null}
      </div>
    </form>
  );
}
