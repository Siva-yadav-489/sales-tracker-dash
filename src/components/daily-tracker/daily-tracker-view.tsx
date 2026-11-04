"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CustomerDeliveryRow } from "@/components/daily-tracker/customer-delivery-row";
import { DailyTrackerSkeleton } from "@/components/daily-tracker/daily-tracker-skeleton";
import { DatePickerBar } from "@/components/daily-tracker/date-picker-bar";
import { SupplierPurchaseRow } from "@/components/daily-tracker/supplier-purchase-row";
import {
  ShiftToggle,
  type ShiftFilter,
} from "@/components/navigation/shift-toggle";
import { SubTabs } from "@/components/navigation/sub-tabs";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import type { CustomerTrackerRow } from "@/lib/customers";
import type { SupplierTrackerRow } from "@/lib/suppliers";

interface DailyTrackerViewProps {
  date: string;
  initialTab: "customers" | "suppliers";
  initialShift: ShiftFilter;
  customerRows: CustomerTrackerRow[];
  supplierRows: SupplierTrackerRow[];
}

export function DailyTrackerView({
  date,
  initialTab,
  initialShift,
  customerRows,
  supplierRows,
}: DailyTrackerViewProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"customers" | "suppliers">(initialTab);
  const [shift, setShift] = useState<ShiftFilter>(initialShift);
  const [isDatePending, startDateTransition] = useTransition();
  const [navigatingDate, setNavigatingDate] = useState<string | null>(null);

  function handleDateNavigate(url: string, newDate: string) {
    setNavigatingDate(newDate);
    startDateTransition(() => {
      router.push(url);
    });
  }

  function handleTabChange(newTab: string) {
    const nextTab = newTab === "suppliers" ? "suppliers" : "customers";
    setTab(nextTab);
    const qs = new URLSearchParams();
    qs.set("date", date);
    qs.set("tab", nextTab);
    if (shift !== "ALL") qs.set("shift", shift.toLowerCase());
    window.history.replaceState(null, "", `/daily-tracker?${qs.toString()}`);
  }

  function handleShiftChange(newShift: ShiftFilter) {
    setShift(newShift);
    const qs = new URLSearchParams();
    qs.set("date", date);
    qs.set("tab", tab);
    if (newShift !== "ALL") qs.set("shift", newShift.toLowerCase());
    window.history.replaceState(null, "", `/daily-tracker?${qs.toString()}`);
  }

  const filteredCustomerRows =
    shift === "ALL"
      ? customerRows
      : customerRows.filter((row) => row.timePreference === shift);

  const filteredSupplierRows =
    shift === "ALL"
      ? supplierRows
      : supplierRows.filter((row) => row.timePreference === shift);

  const delivered = filteredCustomerRows.filter(
    (row) => row.deliveryStatus === "DELIVERED",
  ).length;

  const purchased = filteredSupplierRows.filter(
    (row) => row.purchaseStatus === "PURCHASED",
  ).length;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Daily Delivery
          </h1>
        </div>

        {/* Shift Filter Toggle (All / Morning / Evening) - instant 0ms */}
        <ShiftToggle
          current={shift}
          showAll={true}
          onChange={handleShiftChange}
        />
      </div>

      {/* Segmented Control: Customers (Milk OUT) vs Suppliers (Milk IN) - instant 0ms */}
      <SubTabs
        current={tab}
        onChange={handleTabChange}
        items={[
          {
            id: "customers",
            label: `Customers (Milk OUT) · ${filteredCustomerRows.length}`,
          },
          {
            id: "suppliers",
            label: `Suppliers (Milk IN) · ${filteredSupplierRows.length}`,
          },
        ]}
      />

      {/* Date Picker Bar Card */}
      <Card className="p-4 sm:p-5">
        <DatePickerBar
          currentDate={date}
          currentShift={shift !== "ALL" ? shift.toLowerCase() : undefined}
          currentTab={tab}
          isPending={isDatePending}
          onNavigate={handleDateNavigate}
        />
      </Card>

      {/* Description line above table */}
      <div className="flex items-center justify-between px-1 text-xs sm:text-sm text-gray-500 font-medium min-h-6">
        {isDatePending ? (
          <span className="flex items-center gap-2 text-emerald-700 font-semibold animate-pulse">
            <svg
              className="size-4 animate-spin text-emerald-600"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                fill="currentColor"
              />
            </svg>
            Loading {tab === "customers" ? "deliveries" : "purchases"} for{" "}
            {formatDate(navigatingDate || date)}…
          </span>
        ) : (
          <span>
            {formatDate(date)} ·{" "}
            <span className="font-semibold text-emerald-700">
              {tab === "customers"
                ? `${delivered}/${filteredCustomerRows.length} delivered`
                : `${purchased}/${filteredSupplierRows.length} purchased`}
            </span>
          </span>
        )}
      </div>

      {/* Entries List Card or Loading Skeleton */}
      {isDatePending ? (
        <DailyTrackerSkeleton
          count={Math.max(
            4,
            Math.min(
              (tab === "customers"
                ? filteredCustomerRows.length
                : filteredSupplierRows.length) || 6,
              8,
            ),
          )}
        />
      ) : tab === "customers" ? (
        <Card className="overflow-visible">
          <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 rounded-t-2xl md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
            <span>Customer</span>
            <span className="text-center">Quantity (L)</span>
            <span className="text-left">Actions</span>
          </div>
          {filteredCustomerRows.map((row, index) => (
            <CustomerDeliveryRow
              customerId={row.customerId}
              customerName={row.customerName}
              date={date}
              defaultQuantity={row.defaultQuantity}
              deliveryQuantity={row.deliveryQuantity}
              deliveryStatus={row.deliveryStatus}
              milkType={row.milkType}
              isLastRow={index >= filteredCustomerRows.length - 2}
              key={`${row.customerId}-${date}`}
            />
          ))}
          {!filteredCustomerRows.length ? (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              <p className="font-semibold text-gray-700">
                No customers scheduled for this date and shift
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Make sure active customers have valid subscriptions and matching
                delivery time.
              </p>
            </div>
          ) : null}
        </Card>
      ) : (
        <Card className="overflow-visible">
          <div className="hidden bg-gray-50/80 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 rounded-t-2xl md:grid md:grid-cols-[1fr_130px_280px] md:gap-4 md:items-center">
            <span>Supplier</span>
            <span className="text-center">Quantity (L)</span>
            <span className="text-left">Actions</span>
          </div>
          {filteredSupplierRows.map((row, index) => (
            <SupplierPurchaseRow
              date={date}
              defaultQuantity={row.defaultQuantity}
              key={`${row.supplierId}-${row.milkType}-${date}`}
              milkType={row.milkType}
              purchaseQuantity={row.purchaseQuantity}
              purchaseStatus={row.purchaseStatus}
              supplierId={row.supplierId}
              supplierName={row.supplierName}
              isLastRow={index >= filteredSupplierRows.length - 2}
            />
          ))}
          {!filteredSupplierRows.length ? (
            <div className="px-4 py-12 text-center text-sm text-gray-500">
              <p className="font-semibold text-gray-700">
                No suppliers scheduled for this date and shift
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Make sure active suppliers have valid subscriptions and matching
                collection time.
              </p>
            </div>
          ) : null}
        </Card>
      )}
    </div>
  );
}
