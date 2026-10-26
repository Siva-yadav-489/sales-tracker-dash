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
  status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  billingPeriod: string;
  servicePeriod: string;
  payment: string;
  milkType?: string;
  items: InvoicePdfItem[];
  billableDays: number;
  total: string;
  extraLines?: { label: string; value: string }[];
};

function cleanCurrency(val: string): string {
  if (!val) return "";
  return val.replace(/₹/g, "Rs. ").replace(/¹/g, "Rs. ").trim();
}

export function InvoicePdfButton({ data }: { data: InvoicePdfData }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");
      const doc = new jsPDF({
        format: "a4",
        orientation: "portrait",
        unit: "mm",
      });

      // Calculate total quantity
      const totalLitres = data.items.reduce((sum, item) => {
        const num = parseFloat(item.quantity.replace(/[^\d.]/g, ""));
        return sum + (isNaN(num) ? 0 : num);
      }, 0);
      const totalQuantityStr = `${totalLitres.toFixed(2)} L`;
      const totalAmountStr = cleanCurrency(data.total);

      // --- HEADER SECTION ---
      // Logo Mark (Green badge with milk drop motif)
      doc.setFillColor(28, 105, 60);
      doc.roundedRect(14, 11, 7.5, 7.5, 2, 2, "F");
      doc.setFillColor(255, 255, 255);
      doc.circle(17.75, 15.6, 1.6, "F");
      doc.triangle(16.5, 15.1, 19.0, 15.1, 17.75, 13.2, "F");

      // Brand Title & Subtitle
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(28, 105, 60);
      doc.text("MilkKaatha", 24, 15.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Milk Business Management", 24, 19);

      // Right Header: Report Title & Period
      const reportTitle =
        data.kind === "customer" ? "CUSTOMER INVOICE" : "SUPPLIER INVOICE";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(17, 24, 39);
      doc.text(reportTitle, 196, 15.5, { align: "right" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(75, 85, 99);
      doc.text(data.billingPeriod.replace(/–/g, "-"), 196, 19, {
        align: "right",
      });

      // Horizontal Accent Line
      doc.setDrawColor(28, 105, 60);
      doc.setLineWidth(0.6);
      doc.line(14, 22.5, 196, 22.5);

      // --- TOP SUMMARY BAR ---
      // 1st item: Type of milk (e.g. Buffalo Milk / Cow Milk)
      doc.setFillColor(243, 244, 246);
      doc.roundedRect(14, 25.5, 182, 10, 2, 2, "F");

      // 1. Milk Type (1st in the row)
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text("Milk Type:", 17, 31.8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(17, 24, 39);
      doc.text(data.milkType || "Cow Milk", 32, 31.8);

      // 2. Total Quantity
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text("Total Qty:", 68, 31.8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(17, 24, 39);
      doc.text(totalQuantityStr, 83, 31.8);

      // 3. Total Amount
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(
        data.kind === "customer" ? "Total Amount:" : "Total Payable:",
        110,
        31.8,
      );
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(28, 105, 60);
      doc.text(totalAmountStr, 131, 31.8);

      // 4. Billable Days
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text("Billable Days:", 163, 31.8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(17, 24, 39);
      doc.text(String(data.billableDays || data.items.length), 184, 31.8);

      // --- TWO INFO CARDS (PARTY & BILLING) ---
      // Left Card: Customer / Supplier Details (status removed as requested)
      doc.setFillColor(236, 253, 245);
      doc.setDrawColor(209, 250, 229);
      doc.setLineWidth(0.3);
      doc.roundedRect(14, 38.5, 89, 23, 2, 2, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(22, 101, 52);
      doc.text(
        data.kind === "customer" ? "CUSTOMER DETAILS" : "SUPPLIER DETAILS",
        18,
        44.5,
      );

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(17, 24, 39);
      doc.text(data.partyName, 18, 50.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(75, 85, 99);
      const contactDetails = [data.partyPhone, data.partyAddress]
        .filter(Boolean)
        .join("  •  ");
      const wrappedContact = doc.splitTextToSize(contactDetails, 81);
      doc.text(wrappedContact[0] || "", 18, 56.5);

      // Right Card: Billing & Payment Details
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.3);
      doc.roundedRect(107, 38.5, 89, 23, 2, 2, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(75, 85, 99);
      doc.text("BILLING & PAYMENT", 111, 44.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(75, 85, 99);
      doc.text(
        `Service Period: ${data.servicePeriod.replace(/–/g, "-")}`,
        111,
        50.5,
      );

      const isPaid = data.status === "PAID";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      if (isPaid) {
        doc.setTextColor(22, 101, 52);
      } else {
        doc.setTextColor(185, 28, 28);
      }
      doc.text(`Payment: ${data.payment}`, 111, 56);
      // Only show payment type if paid
      if (isPaid) {
        const paymentMode =
          data.extraLines?.find((l) =>
            l.label.toLowerCase().includes("payment"),
          )?.value || "Cash";
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(75, 85, 99);
        doc.text(`Payment Type: ${paymentMode}`, 155, 56);
      }

      // --- DATA TABLE ---
      autoTable(doc, {
        startY: 64.5,
        head: [
          [
            "Date",
            "Litres",
            data.kind === "customer" ? "Price / L" : "Cost / L",
            "Amount",
          ],
        ],
        body: data.items.map((item) => [
          item.serviceDate,
          item.quantity,
          cleanCurrency(item.unitPrice),
          cleanCurrency(item.amount),
        ]),
        foot: [
          [
            {
              content: `Total · ${data.billableDays} billable days`,
              styles: { halign: "left" },
            },
            {
              content: totalQuantityStr,
              styles: { halign: "right" },
            },
            {
              content: "",
              styles: { halign: "right" },
            },
            {
              content: totalAmountStr,
              styles: { halign: "right" },
            },
          ],
        ],
        showFoot: "lastPage", // Don't add total row twice, keep it only in the end
        didParseCell: (hookData) => {
          if (
            hookData.section === "foot" &&
            (hookData.column.index === 1 || hookData.column.index === 3)
          ) {
            hookData.cell.styles.halign = "right";
          }
        },
        theme: "plain",
        styles: {
          font: "helvetica",
          fontSize: 8,
          cellPadding: { top: 2.2, bottom: 2.2, left: 3, right: 3 },
          textColor: [31, 41, 55],
          lineColor: [243, 244, 246],
          lineWidth: 0.2,
        },
        headStyles: {
          fillColor: [24, 24, 27], // Dark charcoal header matching DudhHisaab
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8,
          cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
        },
        columnStyles: {
          0: { halign: "left", cellWidth: 42 },
          1: { halign: "right", cellWidth: 38 },
          2: { halign: "right", cellWidth: 46 },
          3: { halign: "right" },
        },
        alternateRowStyles: {
          fillColor: [250, 250, 251],
        },
        footStyles: {
          fillColor: [243, 244, 246],
          textColor: [17, 24, 39],
          fontStyle: "bold",
          fontSize: 8.5,
          cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
        },
        margin: { left: 14, right: 14, bottom: 22 },
        tableWidth: "auto",
      });

      // --- FOOTER ACROSS ALL PAGES ---
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);

        // Footer divider line
        doc.setDrawColor(229, 231, 235);
        doc.setLineWidth(0.3);
        doc.line(14, 281, 196, 281);

        // Left side footer text (removed "Simplify your dairy business...")
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(107, 114, 128);
        doc.text(
          "This is a computer-generated statement. No signature required.",
          14,
          286.5,
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(31, 41, 55);
        doc.text("Powered by MilkKaatha", 14, 290.5);

        // Right side footer text: just page number line
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(107, 114, 128);
        doc.text(`Page ${i} of ${pageCount}`, 196, 288.5, { align: "right" });
      }

      const MONTH_NAMES = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ];

      let monthWord = "";
      let yearNum = "";

      const ddmmyyyyMatch = data.billingPeriod.match(/(\d{2})-(\d{2})-(\d{4})/);
      if (ddmmyyyyMatch) {
        const mIndex = parseInt(ddmmyyyyMatch[2], 10) - 1;
        if (mIndex >= 0 && mIndex < 12) {
          monthWord = MONTH_NAMES[mIndex];
        }
        yearNum = ddmmyyyyMatch[3];
      } else {
        const yyyymmddMatch = data.billingPeriod.match(
          /(\d{4})-(\d{2})-(\d{2})/,
        );
        if (yyyymmddMatch) {
          yearNum = yyyymmddMatch[1];
          const mIndex = parseInt(yyyymmddMatch[2], 10) - 1;
          if (mIndex >= 0 && mIndex < 12) {
            monthWord = MONTH_NAMES[mIndex];
          }
        }
      }

      if (!monthWord && data.items[0]?.serviceDate) {
        const itemMatch =
          data.items[0].serviceDate.match(/(\d{2})-(\d{2})-(\d{4})/);
        if (itemMatch) {
          const mIndex = parseInt(itemMatch[2], 10) - 1;
          if (mIndex >= 0 && mIndex < 12) monthWord = MONTH_NAMES[mIndex];
          yearNum = itemMatch[3];
        }
      }

      const cleanName = data.partyName
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");

      const cleanAddress = (
        data.partyAddress
          .trim()
          .replace(/[^\w\s-]/g, "")
          .split(/\s+/)[0] || ""
      ).trim();

      const fileName =
        [cleanName, cleanAddress, monthWord, yearNum]
          .filter(Boolean)
          .join("-") + ".pdf";

      doc.save(fileName);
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
