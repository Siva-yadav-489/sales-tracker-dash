import Link from "next/link";
import { requireSession } from "@/lib/require-session";
import { indiaBusinessDate } from "@/lib/billing-utils";
import { listCustomerTracker, getCustomerDirectorySummary } from "@/lib/customers";
import { listSupplierTracker, getSupplierDirectorySummary } from "@/lib/suppliers";
import { formatCurrency } from "@/lib/format";

export default async function DashboardPage() {
  const session = await requireSession();
  const userName = session.user?.name?.trim() || "Vendor";
  const date = indiaBusinessDate();

  const [customerRows, supplierRows, customerSummary, supplierSummary] = await Promise.all([
    listCustomerTracker(date),
    listSupplierTracker(date),
    getCustomerDirectorySummary(date),
    getSupplierDirectorySummary(date),
  ]);

  const deliveredList = customerRows.filter((row) => row.deliveryStatus === "DELIVERED");
  const purchasedList = supplierRows.filter((row) => row.purchaseStatus === "PURCHASED");

  const milkOutLitres = deliveredList.reduce(
    (acc, row) => acc + Number(row.deliveryQuantity || row.defaultQuantity || 0),
    0
  );
  const milkInLitres = purchasedList.reduce(
    (acc, row) => acc + Number(row.purchaseQuantity || row.defaultQuantity || 0),
    0
  );

  // Today's revenue & cost
  const milkOutRevenue = deliveredList.reduce(
    (acc, row) => acc + Number(row.deliveryQuantity || row.defaultQuantity || 0) * Number(row.unitPrice || 60),
    0
  );
  const milkInCost = purchasedList.reduce(
    (acc, row) => acc + Number(row.purchaseQuantity || row.defaultQuantity || 0) * Number(row.unitPrice || 45),
    0
  );

  const todaysProfit = milkOutRevenue - milkInCost;
  const totalCustomers = customerRows.length;
  const deliveredCount = deliveredList.length;
  const progressPercent = totalCustomers > 0 ? Math.round((deliveredCount / totalCustomers) * 100) : 0;

  // Format date display
  const displayDate = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  // Greeting by hour
  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? "Good Morning" : currentHour < 17 ? "Good Afternoon" : "Good Evening";

  return (
    <main className="min-h-screen bg-[#FAFAF7] pb-12">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#0B160E] text-white px-4 pt-6 pb-10 sm:px-8 sm:pt-8 sm:pb-12 border-b border-emerald-950">
        {/* Ambient background decoration */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-emerald-700/15 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-64 h-64 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-600/10 via-transparent to-transparent pointer-events-none"
        />

        <div className="relative mx-auto max-w-5xl">
          {/* Greeting & Date */}
          <div className="pt-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {greeting}, <span className="font-semibold text-emerald-300">{userName}!</span>
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1 font-medium">{displayDate}</p>
          </div>

          {/* Frosted Glass 3-Stat Bar */}
          <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-4 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15 p-2 sm:p-4">
            {/* MILK IN */}
            <Link
              href="/daily-tracker?tab=suppliers"
              prefetch={false}
              className="flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl hover:bg-white/5 transition-all text-center group"
            >
              <div className="relative mb-2">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                  +
                </span>
              </div>
              <span className="font-heading font-extrabold text-base sm:text-lg text-white tabular-nums">
                {milkInLitres}L
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-gray-400 uppercase tracking-wider mt-0.5">
                Milk IN
              </span>
            </Link>

            {/* MILK OUT */}
            <Link
              href="/daily-tracker?tab=customers"
              prefetch={false}
              className="flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl hover:bg-white/5 transition-all text-center group"
            >
              <div className="relative mb-2">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                  </svg>
                </div>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-cyan-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                  +
                </span>
              </div>
              <span className="font-heading font-extrabold text-base sm:text-lg text-white tabular-nums">
                {milkOutLitres}L
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-gray-400 uppercase tracking-wider mt-0.5">
                Milk OUT
              </span>
            </Link>

            {/* CASH */}
            <Link
              href="/billing"
              prefetch={false}
              className="flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl hover:bg-white/5 transition-all text-center group"
            >
              <div className="relative mb-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
              </div>
              <span className="font-heading font-extrabold text-base sm:text-lg text-white tabular-nums">
                {formatCurrency(milkOutRevenue)}
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-gray-400 uppercase tracking-wider mt-0.5">
                Sales
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* DASHBOARD BODY CONTENT */}
      <div className="mx-auto max-w-5xl px-4 sm:px-8 py-6 space-y-8">
        {/* PRIMARY CTA BANNER */}
        <Link
          href="/daily-tracker"
          prefetch={false}
          className="group flex items-center justify-between bg-[#1C693C] hover:bg-[#155A32] text-white p-3.5 sm:p-5 rounded-2xl shadow-sm transition-all duration-200 active:scale-[0.99] gap-2.5"
        >
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-heading font-bold text-base sm:text-lg text-white truncate">Daily Milk Entry</h2>
                <span className="text-[9px] sm:text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-white/25 text-white uppercase tracking-wider shrink-0">
                  TODAY
                </span>
              </div>
              <p className="text-[11px] sm:text-sm text-emerald-100 font-medium mt-0.5 truncate">
                Customer deliveries &amp; supplier milk
              </p>
            </div>
          </div>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition-colors shrink-0">
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </Link>

        {/* PEOPLE SECTION */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">People</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {/* Customers Card */}
            <Link
              href="/customers"
              prefetch={false}
              className="bg-white border border-gray-200/80 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-gray-300 transition-all group"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">CUSTOMERS</p>
              <p className="font-heading font-extrabold text-2xl text-gray-900 mt-1 tabular-nums">
                {customerSummary.activeCount}
              </p>
            </Link>

            {/* Suppliers Card */}
            <Link
              href="/suppliers"
              prefetch={false}
              className="bg-white border border-gray-200/80 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-gray-300 transition-all group"
            >
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">SUPPLIERS</p>
              <p className="font-heading font-extrabold text-2xl text-gray-900 mt-1 tabular-nums">
                {supplierSummary.activeCount}
              </p>
            </Link>
          </div>
        </div>

        {/* QUICK ACTIONS SECTION */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">Quick Actions</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3">
            {/* Add Customer */}
            <Link
              href="/customers/new"
              prefetch={false}
              className="bg-white border border-gray-200/80 rounded-2xl p-3 sm:p-4 shadow-sm hover:shadow-md hover:border-blue-200 transition-all flex flex-col items-center justify-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <span className="text-xs font-semibold text-gray-800 leading-tight">Add Customer</span>
            </Link>

            {/* Add Supplier */}
            <Link
              href="/suppliers/new"
              prefetch={false}
              className="bg-white border border-gray-200/80 rounded-2xl p-3 sm:p-4 shadow-sm hover:shadow-md hover:border-rose-200 transition-all flex flex-col items-center justify-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <span className="text-xs font-semibold text-gray-800 leading-tight">Add Supplier</span>
            </Link>

            {/* Deliveries */}
            <Link
              href="/daily-tracker?tab=customers"
              prefetch={false}
              className="bg-white border border-gray-200/80 rounded-2xl p-3 sm:p-4 shadow-sm hover:shadow-md hover:border-cyan-200 transition-all flex flex-col items-center justify-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                </svg>
              </div>
              <span className="text-xs font-semibold text-gray-800 leading-tight">Deliveries</span>
            </Link>

            {/* Purchases */}
            <Link
              href="/daily-tracker?tab=suppliers"
              prefetch={false}
              className="bg-white border border-gray-200/80 rounded-2xl p-3 sm:p-4 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all flex flex-col items-center justify-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="text-xs font-semibold text-gray-800 leading-tight">Purchases</span>
            </Link>

            {/* Customer Invoices */}
            <Link
              href="/billing?tab=customers"
              prefetch={false}
              className="bg-white border border-gray-200/80 rounded-2xl p-3 sm:p-4 shadow-sm hover:shadow-md hover:border-green-200 transition-all flex flex-col items-center justify-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
                </svg>
              </div>
              <span className="text-xs font-semibold text-gray-800 leading-tight">Cust. Bills</span>
            </Link>

            {/* Supplier Invoices */}
            <Link
              href="/billing?tab=suppliers"
              prefetch={false}
              className="bg-white border border-gray-200/80 rounded-2xl p-3 sm:p-4 shadow-sm hover:shadow-md hover:border-rose-200 transition-all flex flex-col items-center justify-center text-center gap-2 group"
            >
              <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="text-xs font-semibold text-gray-800 leading-tight">Supp. Bills</span>
            </Link>
          </div>
        </div>

        {/* FINANCIAL SUMMARY & DELIVERIES STATUS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Financial Card */}
          <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm text-gray-900">Financial Overview</h3>
              <Link href="/billing" prefetch={false} className="text-xs font-semibold text-[#1C693C] hover:underline">
                View Invoices &rarr;
              </Link>
            </div>
            <div className="divide-y divide-gray-100 text-sm">
              <Link
                href="/customers"
                prefetch={false}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-gray-600 font-medium">Customer Receivables</span>
                </div>
                <div className="flex items-center gap-1.5 font-bold text-emerald-700 tabular-nums">
                  <span>{formatCurrency(milkOutRevenue)}</span>
                  <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>

              <Link
                href="/suppliers"
                prefetch={false}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="text-gray-600 font-medium">Supplier Payables</span>
                </div>
                <div className="flex items-center gap-1.5 font-bold text-rose-600 tabular-nums">
                  <span>{formatCurrency(milkInCost)}</span>
                  <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>

              <div className="flex items-center justify-between px-4 py-3 bg-emerald-50/50">
                <span className="font-bold text-gray-900">Net Position</span>
                <span className="font-extrabold text-emerald-800 tabular-nums">
                  +{formatCurrency(todaysProfit)}
                </span>
              </div>
            </div>
          </div>

          {/* Today's Deliveries Card */}
          <div className="bg-white border border-gray-200/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-heading font-bold text-sm text-gray-900">Today&apos;s Deliveries</h3>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {deliveredCount} / {totalCustomers} Delivered
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden my-3">
                <div
                  className="bg-[#1C693C] h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(progressPercent, 4)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs font-semibold text-gray-500 mt-2">
                <span>{milkOutLitres}L Delivered</span>
                <span>{formatCurrency(milkOutRevenue)} Revenue</span>
              </div>
            </div>

            <Link
              href="/daily-tracker"
              prefetch={false}
              className="mt-4 inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl border border-gray-200 font-semibold text-xs text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Update Deliveries &rarr;
            </Link>
          </div>
        </div>

        {/* WATERMARK BRAND FOOTER */}
        <div className="pt-8 pb-4 text-center select-none">
          <p className="font-heading text-4xl sm:text-5xl font-black text-gray-900 opacity-10 tracking-tight">
            MilkKaatha
          </p>
          <p className="text-xs text-gray-400 font-medium mt-1">
            Crafted for your dairy business
          </p>
        </div>
      </div>
    </main>
  );
}
