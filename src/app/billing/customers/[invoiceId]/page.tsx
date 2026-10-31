import { notFound } from "next/navigation";

import { InvoiceView } from "@/components/billing/invoice-view";
import { getInvoice } from "@/lib/billing";
import { requireSession } from "@/lib/require-session";

export default async function CustomerInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ invoiceId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession();
  const [{ invoiceId }, search] = await Promise.all([params, searchParams]);
  const result = await getInvoice("customer", invoiceId, session.user.id);
  if (!result) notFound();

  const returnTab = typeof search.returnTab === "string" ? search.returnTab : "customers";
  const returnYear = typeof search.returnYear === "string" ? search.returnYear : "";
  const returnMonth = typeof search.returnMonth === "string" ? search.returnMonth : "";
  const query = new URLSearchParams();
  query.set("tab", returnTab);
  if (returnYear) query.set("year", returnYear);
  if (returnMonth) query.set("month", returnMonth);
  const backHref = `/billing?${query.toString()}`;

  const userWithBrand = session.user as typeof session.user & { brandName?: string | null };

  return (
    <InvoiceView
      activeEndDate={result.activeEndDate}
      activeStartDate={result.activeStartDate}
      backHref={backHref}
      backLabel="Billing"
      brandName={userWithBrand.brandName || session.user.name}
      invoice={result.invoice}
      items={result.items}
      kind="customer"
      milkType={result.milkType}
      partyAddress={result.partyAddress}
      partyName={result.partyName}
      partyPhone={result.partyPhone}
    />
  );
}
