"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export type InvoicePdfItem = {
  serviceDate: string;
  quantity: string;
  unitPrice: string;
  amount: string;
  isSkipped?: boolean;
};

export type InvoicePdfData = {
  kind: "customer" | "supplier";
  partyName: string;
  partyPhone: string;
  partyAddress?: string;
  brandName?: string;
  status: "DRAFT" | "ISSUED" | "PAID" | "OVERDUE" | "CANCELLED";
  billingPeriod: string;
  dueDate: string;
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
        if (item.isSkipped) return sum;
        const num = parseFloat(item.quantity.replace(/[^\d.]/g, ""));
        return sum + (isNaN(num) ? 0 : num);
      }, 0);
      const totalQuantityStr = `${totalLitres.toFixed(2)} L`;
      const totalAmountStr = cleanCurrency(data.total);

      // --- HEADER SECTION ---
      // Logo Mark (Green badge with milk bottle motif)
      doc.setFillColor(28, 105, 60);
      doc.roundedRect(14, 10, 7, 7, 1.5, 1.5, "F");
      doc.setFillColor(255, 255, 255);
      // Bottle cap
      doc.roundedRect(16.4, 11.0, 2.2, 0.45, 0.15, 0.15, "F");
      // Bottle neck
      doc.rect(16.7, 11.45, 1.6, 0.55, "F");
      // Bottle outer glass contour
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.35);
      doc.roundedRect(15.9, 12.0, 3.2, 3.9, 0.5, 0.5, "D");
      // Inner milk liquid fill
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(16.3, 13.3, 2.4, 2.4, 0.3, 0.3, "F");

      // Brand Title & Subtitle (Co-branded with vendor's brand name highlighted)
      if (data.brandName) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(107, 114, 128);
        const prefix = "MilkKaatha";
        doc.text(prefix, 24, 14.2);
        const prefixWidth = doc.getTextWidth(prefix);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(156, 163, 175);
        const sep = " × ";
        doc.text(sep, 24 + prefixWidth, 14.2);
        const sepWidth = doc.getTextWidth(sep);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(28, 105, 60);
        doc.text(data.brandName, 24 + prefixWidth + sepWidth, 14.2);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(107, 114, 128);
        doc.text("Milk Business Management", 24, 17.5);
      } else {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(28, 105, 60);
        doc.text("MilkKaatha", 24, 14.0);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(107, 114, 128);
        doc.text("Milk Business Management", 24, 17.5);
      }

      // Right Header: Report Title & Period
      const reportTitle =
        data.kind === "customer" ? "CUSTOMER INVOICE" : "SUPPLIER INVOICE";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(17, 24, 39);
      doc.text(reportTitle, 196, 14.3, { align: "right" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(75, 85, 99);
      doc.text(data.billingPeriod.replace(/–/g, "-"), 196, 17.5, {
        align: "right",
      });

      // Horizontal Accent Line
      doc.setDrawColor(28, 105, 60);
      doc.setLineWidth(0.4);
      doc.line(14, 20.5, 196, 20.5);

      // --- TOP SUMMARY BAR ---
      doc.setFillColor(243, 244, 246);
      doc.roundedRect(14, 22.5, 182, 8.5, 1.5, 1.5, "F");

      // 1. Milk Type
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Milk Type:", 17, 27.8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(data.milkType || "Cow Milk", 32, 27.8);

      // 2. Total Quantity
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Total Qty:", 68, 27.8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(totalQuantityStr, 83, 27.8);

      // 3. Total Amount
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text(
        data.kind === "customer" ? "Total Amount:" : "Total Payable:",
        110,
        27.8,
      );
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(28, 105, 60);
      doc.text(totalAmountStr, 132, 27.8);

      // 4. Billable Days
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Billable Days:", 163, 27.8);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(String(data.billableDays), 183, 27.8);

      // --- TWO INFO BOXES (Labels only, no headings, relaxed breathing room) ---
      // Left Box: Customer / Supplier Details (Name & Phone only)
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.25);
      doc.roundedRect(14, 33.5, 89, 15, 1.5, 1.5, "FD");

      const partyLabel =
        data.kind === "customer" ? "Customer Name:" : "Supplier Name:";
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text(partyLabel, 18, 39.5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(data.partyName, 42, 39.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Phone Number:", 18, 45);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(31, 41, 55);
      doc.text(data.partyPhone || "—", 42, 45);

      // Right Box: Billing Info (Due Date & Payment status)
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.25);
      doc.roundedRect(107, 33.5, 89, 15, 1.5, 1.5, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Due Date:", 111, 39.5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(data.dueDate, 128, 39.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Payment:", 111, 45);

      const isPaid = data.status === "PAID";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      if (isPaid) {
        doc.setTextColor(22, 101, 52); // green
      } else {
        doc.setTextColor(220, 38, 38); // red
      }

      const paymentMode = data.extraLines?.find((l) =>
        l.label.toLowerCase().includes("payment"),
      )?.value;
      const paymentDisplay =
        isPaid && paymentMode
          ? `${data.payment} (${paymentMode})`
          : data.payment;
      doc.text(paymentDisplay, 128, 45);

      // --- CALCULATE DYNAMIC ROW HEIGHT TO FILL PAGE EXACTLY BEFORE FOOTER ---
      // Start table at y = 52.5 mm
      // Target bottom of table: 277 mm (leaving 4mm before footer line at 281mm)
      // Total rows: items.length body rows + 1 header row + 1 footer row
      const startY = 52.5;
      const targetBottom = 277;
      const availableTableHeight = targetBottom - startY; // 224.5mm
      const totalRows = data.items.length + 2;
      const dynamicRowHeight = Math.min(
        7.6,
        Math.max(5.5, availableTableHeight / totalRows),
      );
      const verticalPadding = Math.max(1.3, (dynamicRowHeight - 3.2) / 2);

      // --- DATA TABLE ---
      autoTable(doc, {
        startY,
        pageBreak: "avoid",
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
          item.isSkipped ? "0 L" : item.quantity,
          item.isSkipped ? "—" : cleanCurrency(item.unitPrice),
          item.isSkipped ? "Rs. 0.00" : cleanCurrency(item.amount),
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
        showFoot: "lastPage",
        didParseCell: (hookData) => {
          if (hookData.section === "body") {
            const item = data.items[hookData.row.index];
            if (item?.isSkipped) {
              // Just text in red, no red background as requested
              hookData.cell.styles.textColor = [220, 38, 38];
              hookData.cell.styles.fontStyle = "bold";
            }
          }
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
          minCellHeight: dynamicRowHeight,
          cellPadding: {
            top: verticalPadding,
            bottom: verticalPadding,
            left: 3.5,
            right: 3.5,
          },
          textColor: [31, 41, 55],
          lineColor: [243, 244, 246],
          lineWidth: 0.15,
          valign: "middle",
        },
        headStyles: {
          fillColor: [24, 24, 27],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8,
          minCellHeight: dynamicRowHeight,
          cellPadding: {
            top: verticalPadding,
            bottom: verticalPadding,
            left: 3.5,
            right: 3.5,
          },
          valign: "middle",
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
          minCellHeight: dynamicRowHeight,
          cellPadding: {
            top: verticalPadding,
            bottom: verticalPadding,
            left: 3.5,
            right: 3.5,
          },
          valign: "middle",
        },
        margin: { left: 14, right: 14, bottom: 16 },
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

        // Left side footer text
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

        // Right side footer text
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

      const safeParty = data.partyName
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .toUpperCase();
      const safeKind = data.kind.toUpperCase().substring(0, 4);
      const fileName =
        monthWord && yearNum
          ? `INVOICE_${safeKind}_${safeParty}_${monthWord.toUpperCase().substring(0, 4)}_${yearNum}.pdf`
          : `INVOICE_${safeKind}_${safeParty}.pdf`;

      doc.save(fileName);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      className="gap-2 rounded-xl border border-gray-200 bg-white font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 hover:text-gray-900"
      disabled={busy}
      onClick={download}
      type="button"
      variant="outline"
    >
      <svg
        className="h-4 w-4 text-gray-500"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
      </svg>
      <span>{busy ? "Generating PDF…" : "Download PDF"}</span>
    </Button>
  );
}
