import { updateInvoiceStatusAction } from "@/app/billing/actions";
import { Button } from "@/components/ui/button";

export function InvoiceStatusControls({ kind, invoiceId, status }: { kind: "customer" | "supplier"; invoiceId: string; status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED" }) {
  const issue = updateInvoiceStatusAction.bind(null, kind, invoiceId, "ISSUED");
  const paid = updateInvoiceStatusAction.bind(null, kind, invoiceId, "PAID");
  const cancel = updateInvoiceStatusAction.bind(null, kind, invoiceId, "CANCELLED");
  return <div className="flex flex-wrap gap-2">{status === "DRAFT" ? <form action={issue}><Button type="submit">Issue invoice</Button></form> : null}{status !== "PAID" && status !== "CANCELLED" ? <form action={paid}><Button type="submit" variant="secondary">Mark paid</Button></form> : null}{status !== "PAID" && status !== "CANCELLED" ? <form action={cancel}><Button type="submit" variant="destructive">Cancel</Button></form> : null}</div>;
}
