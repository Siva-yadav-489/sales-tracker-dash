import { notFound } from "next/navigation";

import { InvoiceView } from "@/components/billing/invoice-view";
import { getInvoice } from "@/lib/billing";
import { formatCurrency } from "@/lib/format";
import { requireSession } from "@/lib/require-session";

export default async function SupplierInvoicePage({ params }: { params: Promise<{ invoiceId: string }> }) {
  await requireSession();
  const { invoiceId } = await params;
  const result = await getInvoice("supplier", invoiceId);
  if (!result) notFound();

  return (
    <InvoiceView
      backHref="/billing/suppliers"
      backLabel="Supplier billing"
      extraLines={[
        { label: "Cow milk", value: formatCurrency(result.invoice.cowAmount) },
        { label: "Buffalo milk", value: formatCurrency(result.invoice.buffaloAmount) },
      ]}
      invoice={result.invoice}
      items={result.items}
      kind="supplier"
      partyAddress={result.partyAddress}
      partyName={result.partyName}
      partyPhone={result.partyPhone}
    />
  );
}
