"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { BRAND_ICON_BASE64 } from "@/lib/brand-icon-base64";

export type InvoicePdfItem = {
  serviceDate: string;
  quantity: string;
  unitPrice: string;
  amount: string;
  isSkipped?: boolean;
  status?: string;
  milkType?: string | null;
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

function truncateText(
  doc: { getTextWidth: (text: string) => number },
  text: string,
  maxWidth: number,
): string {
  if (!text) return "";
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 0 && doc.getTextWidth(`${truncated}…`) > maxWidth) {
    truncated = truncated.slice(0, -1).trimEnd();
  }
  return `${truncated}…`;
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
      // Brand Logo Icon — uses the exact same icon as the application, aligned in height with the text beside it
      const iconSize = 8;
      const iconX = 14;
      const iconY = 10;
      doc.addImage(
        BRAND_ICON_BASE64,
        "PNG",
        iconX,
        iconY,
        iconSize,
        iconSize,
        undefined,
        "FAST",
      );

      // Brand Title & Subtitle (Co-branded with vendor's brand name highlighted)
      const textX = 24.5;
      if (data.brandName) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(107, 114, 128);
        const prefix = "MilkKaatha";
        doc.text(prefix, textX, 14.2);
        const prefixWidth = doc.getTextWidth(prefix);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(156, 163, 175);
        const sep = " × ";
        doc.text(sep, textX + prefixWidth, 14.2);
        const sepWidth = doc.getTextWidth(sep);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(28, 105, 60);
        doc.text(data.brandName, textX + prefixWidth + sepWidth, 14.2);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(107, 114, 128);
        doc.text("Milk Business Management", textX, 17.5);
      } else {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(28, 105, 60);
        doc.text("MilkKaatha", textX, 14.0);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(107, 114, 128);
        doc.text("Milk Business Management", textX, 17.5);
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

      // --- SINGLE UNIFIED CONTAINER WITH TWO SEPARATED ROWS ---
      const containerX = 14;
      const containerY = 22.5;
      const containerWidth = 182;
      const rowHeight = 8.5;
      const containerHeight = rowHeight * 2; // 17.0 mm

      // Outer container
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.25);
      doc.roundedRect(
        containerX,
        containerY,
        containerWidth,
        containerHeight,
        1.5,
        1.5,
        "FD",
      );

      // Interior horizontal divider providing clean visual separation between Row 1 and Row 2
      const dividerY = containerY + rowHeight; // 31.0 mm
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.2);
      doc.line(containerX, dividerY, containerX + containerWidth, dividerY);

      // --- ROW 1: CUSTOMER DETAILS & BILLING INFO ---
      const row1Baseline = containerY + 5.3; // 27.8 mm

      // 1. Customer / Supplier Name (with safe truncation for lengthy names)
      const partyLabel = data.kind === "customer" ? "Customer:" : "Supplier:";
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text(partyLabel, 17, row1Baseline);
      const partyLabelWidth = doc.getTextWidth(partyLabel);

      const nameStartX = 17 + partyLabelWidth + 1.5;
      const phoneColX = 98;
      const maxNameWidth = phoneColX - nameStartX - 4;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(
        truncateText(doc, data.partyName, maxNameWidth),
        nameStartX,
        row1Baseline,
      );

      // 2. Phone Number
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Phone:", phoneColX, row1Baseline);
      const phoneLabelWidth = doc.getTextWidth("Phone:");

      const phoneStartX = phoneColX + phoneLabelWidth + 1.5;
      const dueDateColX = 148;
      const maxPhoneWidth = dueDateColX - phoneStartX - 4;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(31, 41, 55);
      doc.text(
        truncateText(doc, data.partyPhone || "—", maxPhoneWidth),
        phoneStartX,
        row1Baseline,
      );

      // 3. Due Date
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Due Date:", dueDateColX, row1Baseline);
      const dueDateLabelWidth = doc.getTextWidth("Due Date:");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(
        data.dueDate,
        dueDateColX + dueDateLabelWidth + 1.5,
        row1Baseline,
      );

      // --- ROW 2: MILK TYPE, QUANTITY, AMOUNT & BILLABLE DAYS ---
      const row2Baseline = dividerY + 5.3; // 36.3 mm

      // 1. Milk Type
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Milk Type:", 17, row2Baseline);
      const milkTypeLabelWidth = doc.getTextWidth("Milk Type:");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(
        data.milkType || "Cow Milk",
        17 + milkTypeLabelWidth + 1.5,
        row2Baseline,
      );

      // 2. Total Quantity
      const qtyColX = 68;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Total Qty:", qtyColX, row2Baseline);
      const totalQtyLabelWidth = doc.getTextWidth("Total Qty:");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(
        totalQuantityStr,
        qtyColX + totalQtyLabelWidth + 1.5,
        row2Baseline,
      );

      // 3. Billable Days
      const daysColX = 160;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text("Billable Days:", daysColX, row2Baseline);
      const billableLabelWidth = doc.getTextWidth("Billable Days:");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 24, 39);
      doc.text(
        String(data.billableDays),
        daysColX + billableLabelWidth + 1.5,
        row2Baseline,
      );

      // 4. Total Amount
      const amountColX = 112;
      const amountLabel =
        data.kind === "customer" ? "Total Amount:" : "Total Payable:";
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(107, 114, 128);
      doc.text(amountLabel, amountColX, row2Baseline);
      const amountLabelWidth = doc.getTextWidth(amountLabel);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(28, 105, 60);
      doc.text(
        totalAmountStr,
        amountColX + amountLabelWidth + 1.5,
        row2Baseline,
      );

      // --- CALCULATE DYNAMIC ROW HEIGHT TO FILL PAGE EXACTLY BEFORE FOOTER ---
      // Start table at y = 43.5 mm (4mm breathing room under the summary container)
      // Target bottom of table: 277 mm (leaving 4mm before footer line at 281mm)
      // Total rows: items.length body rows + 1 header row + 1 footer row
      const startY = 43.5;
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
            "Status",
            "Litres",
            data.kind === "customer" ? "Price / L" : "Cost / L",
            "Amount",
          ],
        ],
        body: data.items.map((item) => {
          const statusText = item.status
            ? item.status === "DELIVERED"
              ? "Delivered"
              : item.status === "PURCHASED"
                ? "Purchased"
                : item.status === "CANCELLED"
                  ? "Cancelled"
                  : "Skipped"
            : item.isSkipped
              ? "Skipped"
              : data.kind === "customer"
                ? "Delivered"
                : "Purchased";

          const milkSuffix =
            item.milkType && data.milkType?.includes("&")
              ? ` (${item.milkType === "BUFFALO" ? "Buffalo" : "Cow"})`
              : "";

          return [
            item.serviceDate,
            `${statusText}${milkSuffix}`,
            item.isSkipped ? "0 L" : item.quantity,
            item.isSkipped ? "—" : cleanCurrency(item.unitPrice),
            item.isSkipped ? "Rs. 0.00" : cleanCurrency(item.amount),
          ];
        }),
        foot: [
          [
            {
              content: `Total · ${data.billableDays} billable days`,
              colSpan: 2,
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
            hookData.column.index >= 1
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
          0: { halign: "left", cellWidth: 38 },
          1: { halign: "left", cellWidth: 32 },
          2: { halign: "right", cellWidth: 32 },
          3: { halign: "right", cellWidth: 38 },
          4: { halign: "right" },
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

        // Left side footer text: Disclaimer
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(107, 114, 128);
        doc.text(
          "This is a computer-generated statement. No signature required.",
          14,
          287.5,
        );

        // Right side footer text: Powered by MilkKaatha (replacing page number text)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(31, 41, 55);
        doc.text("Powered by MilkKaatha", 196, 287.5, { align: "right" });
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
          ? `INVOICE_${safeKind}_${safeParty}_${monthWord.toUpperCase().substring(0, 3)}_${yearNum}.pdf`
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
