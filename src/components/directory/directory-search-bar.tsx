"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FilterSort,
  type FilterGroup,
  type SortOption,
} from "@/components/ui/filter-sort";
import { Input } from "@/components/ui/input";
import { SubmitArrow } from "@/components/ui/submit-arrow";

export function DirectorySearchBar({
  defaultValue = "",
  status = "ACTIVE",
  shift = "ALL",
  milkType = "ALL",
  sort = "name",
  direction = "asc",
  placeholder = "Search by name, phone, or address…",
}: {
  defaultValue?: string;
  status?: string;
  shift?: string;
  milkType?: string;
  sort?: string;
  direction?: "asc" | "desc";
  placeholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(defaultValue);
  const [isPending, startTransition] = useTransition();

  function navigateWithUpdates(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());

    if (query.trim()) {
      params.set("q", query.trim());
    } else {
      params.delete("q");
    }

    if (shift && shift !== "ALL") {
      params.set("shift", shift.toLowerCase());
    }

    if (status && status !== "ALL") {
      params.set("status", status);
    }

    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }

    params.delete("page");

    const nextQuery = params.toString();
    const targetUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;

    startTransition(() => {
      router.push(targetUrl, { scroll: false });
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigateWithUpdates({});
  }

  function handleClear() {
    setQuery("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    params.delete("page");
    const nextQuery = params.toString();
    const targetUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
    startTransition(() => {
      router.push(targetUrl, { scroll: false });
    });
  }

  const currentSortValue = `${sort}:${direction}`;

  const currentStatusUpper = (status ?? "ACTIVE").toUpperCase();
  const currentMilkUpper = (milkType ?? "ALL").toUpperCase();

  const directoryFilterGroups: FilterGroup[] = [
    {
      id: "status",
      label: "Status",
      options: [
        { value: "ACTIVE", label: "Active" },
        { value: "INACTIVE", label: "Inactive" },
      ],
      selectedValues:
        currentStatusUpper === "ACTIVE"
          ? ["ACTIVE"]
          : currentStatusUpper === "INACTIVE"
            ? ["INACTIVE"]
            : [],
    },
    {
      id: "milkType",
      label: "Milk Type",
      options: [
        { value: "COW", label: "Cow Milk" },
        { value: "BUFFALO", label: "Buffalo Milk" },
      ],
      selectedValues:
        currentMilkUpper === "COW"
          ? ["COW"]
          : currentMilkUpper === "BUFFALO"
            ? ["BUFFALO"]
            : [],
    },
  ];

  const directorySortOptions: SortOption[] = [
    { value: "name:asc", label: "Name (A–Z)" },
    { value: "name:desc", label: "Name (Z–A)" },
    { value: "createdAt:desc", label: "Newest First" },
    { value: "createdAt:asc", label: "Oldest First" },
    { value: "timePreference:asc", label: "Shift (Morning)" },
    { value: "timePreference:desc", label: "Shift (Evening)" },
    { value: "status:asc", label: "Status (Active)" },
    { value: "status:desc", label: "Status (Inactive)" },
  ];

  return (
    <form
      className={`grid gap-2.5 sm:grid-cols-[1fr_auto] sm:items-center ${
        isPending ? "opacity-75" : ""
      }`}
      onSubmit={handleSubmit}
    >
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
          </span>
          <Input
            className="pl-9 pr-8 min-w-0 flex-1 rounded-xl border-gray-200 text-sm"
            name="q"
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            value={query}
          />
          {query && (
            <button
              aria-label="Clear search"
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
              onClick={handleClear}
              type="button"
            >
              <svg
                className="size-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="M6 18L18 6M6 6l12 12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </button>
          )}
        </div>
        <SubmitArrow label="Search" />
      </div>
      {/* 2 Dropdowns: Filter (with Checkboxes & Clear) & Sort (with Icon & Highlight) */}
      <FilterSort
        currentSort={currentSortValue}
        defaultSort="name:asc"
        filterGroups={directoryFilterGroups}
        isPending={isPending}
        onApplyFilters={(selectedMap) => {
          const nextStatus =
            selectedMap.status?.length === 1 ? selectedMap.status[0] : null;
          const nextMilk =
            selectedMap.milkType?.length === 1
              ? selectedMap.milkType[0].toLowerCase()
              : null;
          navigateWithUpdates({
            status: nextStatus,
            milkType: nextMilk,
          });
        }}
        onClearFilters={() => {
          navigateWithUpdates({
            status: "ALL",
            milkType: null,
          });
        }}
        onSelectSort={(sortVal) => {
          const [nextSort, nextDir] = sortVal.split(":");
          navigateWithUpdates({
            sort: nextSort || "name",
            direction: nextDir === "desc" ? "desc" : "asc",
          });
        }}
        sortOptions={directorySortOptions}
      />
    </form>
  );
}
