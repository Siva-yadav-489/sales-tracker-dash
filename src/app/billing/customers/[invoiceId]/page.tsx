import { notFound } from "next/navigation";

import { InvoiceView } from "@/components/billing/invoice-view";
import { getInvoice } from "@/lib/billing";
import { requireSession } from "@/lib/require-session";

export default async function CustomerInvoicePage({ params }: { params: Promise<{ invoiceId: string }> }) {
  await requireSession();
  const { invoiceId } = await params;
  const result = await getInvoice("customer", invoiceId);
  if (!result) notFound();

  return (
    <InvoiceView
      backHref="/billing/customers"
      backLabel="Customer billing"
      invoice={result.invoice}
      items={result.items}
      kind="customer"
      partyAddress={result.partyAddress}
      partyName={result.partyName}
      partyPhone={result.partyPhone}
    />
  );
}
