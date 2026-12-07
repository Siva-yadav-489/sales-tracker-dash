import { notFound } from "next/navigation";

import { InvoiceView } from "@/components/billing/invoice-view";
import { getInvoice } from "@/actions/billing/billing.model";
import { formatCurrency } from "@/lib/format";
import { requireSession } from "@/lib/require-session";
import { safeRelativePath } from "@/lib/utils";

export default async function SupplierInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ invoiceId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession();
  const [{ invoiceId }, search] = await Promise.all([params, searchParams]);
  const result = await getInvoice("supplier", invoiceId, session.user.id);
  if (!result) notFound();

  const returnTo = safeRelativePath(typeof search.returnTo === "string" ? search.returnTo : undefined);
  const returnLabel = typeof search.returnLabel === "string" ? search.returnLabel.slice(0, 100) : undefined;

  const returnTab = typeof search.returnTab === "string" ? search.returnTab : "suppliers";
  const returnYear = typeof search.returnYear === "string" ? search.returnYear : "";
  const returnMonth = typeof search.returnMonth === "string" ? search.returnMonth : "";
  const query = new URLSearchParams();
  query.set("tab", returnTab);
  if (returnYear) query.set("year", returnYear);
  if (returnMonth) query.set("month", returnMonth);
  if (typeof search.returnQuery === "string" && search.returnQuery) query.set("q", search.returnQuery);
  if (typeof search.returnStatus === "string" && search.returnStatus) query.set("status", search.returnStatus);
  if (typeof search.returnPaymentType === "string" && search.returnPaymentType) query.set("paymentType", search.returnPaymentType);
  if (typeof search.returnSort === "string" && search.returnSort) query.set("sort", search.returnSort);
  if (typeof search.returnDirection === "string" && search.returnDirection) query.set("direction", search.returnDirection);
  if (typeof search.returnPage === "string" && search.returnPage) query.set("page", search.returnPage);
  const backHref = returnTo || `/billing?${query.toString()}`;
  const backLabel = returnLabel || "Billing";

  // Only show breakdown for Cow Milk & Buffalo Milk if the supplier actually supplied both
  const hasMultipleMilkTypes =
    Number(result.invoice.cowAmount) > 0 &&
    Number(result.invoice.buffaloAmount) > 0;

  const extraLines = hasMultipleMilkTypes
    ? [
        { label: "Cow Milk", value: formatCurrency(result.invoice.cowAmount) },
        { label: "Buffalo Milk", value: formatCurrency(result.invoice.buffaloAmount) },
      ]
    : [];

  const userWithBrand = session.user as typeof session.user & { brandName?: string | null };

  return (
    <InvoiceView
      activeEndDate={result.activeEndDate}
      activeStartDate={result.activeStartDate}
      backHref={backHref}
      backLabel={backLabel}
      brandName={userWithBrand.brandName || session.user.name}
      extraLines={extraLines}
      invoice={result.invoice}
      items={result.items}
      kind="supplier"
      milkType={result.milkType}
      partyAddress={result.partyAddress}
      partyName={result.partyName}
      partyPhone={result.partyPhone}
    />
  );
}
