"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export type InvoicePdfItem = {
  serviceDate: string;
  quantity: string;
  unitPrice: string;
  amount: string;
};

export type InvoicePdfData = {
  kind: "customer" | "supplier";
  partyName: string;
  partyPhone: string;
  partyAddress: string;
  status: string;
  billingPeriod: string;
  servicePeriod: string;
  payment: string;
  items: InvoicePdfItem[];
  billableDays: number;
  total: string;
  extraLines?: { label: string; value: string }[];
};

export function InvoicePdfButton({ data }: { data: InvoicePdfData }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");
      const doc = new jsPDF({ format: "a4", orientation: "portrait", unit: "mm" });
      const title = data.kind === "customer" ? "Customer invoice" : "Supplier invoice";
      doc.setFontSize(14);
      doc.text("Milk Ledger", 14, 14);
      doc.setFontSize(11);
      doc.text(title, 14, 21);
      doc.setFontSize(9);
      let nextY = 30;
      for (const line of [data.partyName, `${data.partyPhone}  ·  ${data.partyAddress}`, `Status: ${data.status}`, `Billing period: ${data.billingPeriod}`, `Service period: ${data.servicePeriod}`, `Payment: ${data.payment}`]) {
        const wrapped = doc.splitTextToSize(line, 182);
        doc.text(wrapped, 14, nextY);
        nextY += wrapped.length * 5;
      }
      for (const line of data.extraLines ?? []) {
        doc.text(`${line.label}: ${line.value}`, 14, nextY);
        nextY += 5;
      }
      autoTable(doc, {
        startY: nextY + 2,
        head: [["Date", "Litres", data.kind === "customer" ? "Price/L" : "Cost/L", "Amount"]],
        body: data.items.map((item) => [item.serviceDate, item.quantity, item.unitPrice, item.amount]),
        foot: [[`Total · ${data.billableDays} billable days`, "", "", data.total]],
        theme: "grid",
        styles: { fontSize: 8, cellPadding: 1.1, overflow: "linebreak" },
        headStyles: { fillColor: [47, 93, 138], textColor: 255 },
        footStyles: { fillColor: [225, 238, 251], textColor: 20, fontStyle: "bold" },
        margin: { left: 14, right: 14, bottom: 12 },
        tableWidth: "auto",
      });
      const slug = data.partyName.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
      doc.save(`${slug || "invoice"}-${data.billingPeriod.slice(0, 7)}.pdf`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button disabled={busy} onClick={download} variant="outline">
      {busy ? "Preparing…" : "Download PDF"}
    </Button>
  );
}
