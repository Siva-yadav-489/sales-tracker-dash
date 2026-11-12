"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FilterOption = {
  value: string;
  label: string;
};

export type FilterGroup = {
  id: string;
  label: string;
  options: FilterOption[];
  selectedValues: string[];
};

export type SortOption = {
  value: string;
  label: string;
};

export interface FilterSortProps {
  filterGroups: FilterGroup[];
  sortOptions: SortOption[];
  currentSort: string;
  defaultSort?: string;
  onApplyFilters: (selectedValues: Record<string, string[]>) => void;
  onClearFilters: () => void;
  onSelectSort: (sortValue: string) => void;
  isPending?: boolean;
  className?: string;
}

export function FilterSort({
  filterGroups,
  sortOptions,
  currentSort,
  defaultSort = sortOptions[0]?.value ?? "",
  onApplyFilters,
  onClearFilters,
  onSelectSort,
  isPending = false,
  className,
}: FilterSortProps) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);

  // Local draft state for multi-select checkboxes while sheet is open
  const [draftFilters, setDraftFilters] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const group of filterGroups) {
      initial[group.id] = [...group.selectedValues];
    }
    return initial;
  });

  // Count total active filters applied across all groups
  const totalActiveFilters = filterGroups.reduce(
    (count, group) => count + group.selectedValues.length,
    0,
  );

  // Count total draft filters selected inside modal
  const totalDraftCount = Object.values(draftFilters).reduce(
    (count, arr) => count + (arr?.length || 0),
    0,
  );

  const isSortActive = Boolean(currentSort && defaultSort && currentSort !== defaultSort);

  // Lock background scroll when modal is open
  useEffect(() => {
    if (isFilterOpen || isSortOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isFilterOpen, isSortOpen]);

  // Sync draft whenever filter sheet opens
  function handleOpenFilter() {
    const initial: Record<string, string[]> = {};
    for (const group of filterGroups) {
      initial[group.id] = [...group.selectedValues];
    }
    setDraftFilters(initial);
    setIsFilterOpen(true);
  }

  function toggleCheckbox(groupId: string, val: string) {
    setDraftFilters((prev) => {
      const current = prev[groupId] || [];
      const isChecked = current.includes(val);
      const next = isChecked
        ? current.filter((item) => item !== val)
        : [...current, val];
      return { ...prev, [groupId]: next };
    });
  }

  function handleClearGroup(groupId: string) {
    setDraftFilters((prev) => ({ ...prev, [groupId]: [] }));
  }

  function handleResetAll() {
    const empty: Record<string, string[]> = {};
    for (const group of filterGroups) {
      empty[group.id] = [];
    }
    setDraftFilters(empty);
    onClearFilters();
    setIsFilterOpen(false);
  }

  function handleApply() {
    onApplyFilters(draftFilters);
    setIsFilterOpen(false);
  }

  const currentSortLabel =
    sortOptions.find((opt) => opt.value === currentSort)?.label ?? "Sort";

  return (
    <div className={cn("grid grid-cols-2 sm:flex sm:items-center gap-2", className)}>
      {/* 1. Filter Trigger Button */}
      <button
        aria-label="Open filter options"
        className={cn(
          "flex items-center justify-between gap-1.5 h-10 px-3 sm:px-3.5 sm:min-w-[110px] rounded-xl border text-xs font-semibold transition-all cursor-pointer",
          totalActiveFilters > 0
            ? "border-emerald-500 bg-emerald-50/90 text-emerald-950 font-bold shadow-2xs"
            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50",
          isPending && "opacity-75",
        )}
        disabled={isPending}
        onClick={handleOpenFilter}
        type="button"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Funnel / Sliders Icon */}
          <svg
            className={cn(
              "size-4 shrink-0",
              totalActiveFilters > 0 ? "text-emerald-700" : "text-gray-500",
            )}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
            />
          </svg>
          <span className="truncate">Filters</span>
          {totalActiveFilters > 0 && (
            <span className="size-4.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
              {totalActiveFilters}
            </span>
          )}
        </div>
        <svg
          className="size-3.5 text-gray-400 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* 2. Sort Trigger Button */}
      <button
        aria-label="Open sort options"
        className={cn(
          "flex items-center justify-between gap-1.5 h-10 px-3 sm:px-3.5 sm:min-w-[130px] rounded-xl border text-xs font-semibold transition-all cursor-pointer",
          isSortActive
            ? "border-emerald-500 bg-emerald-50/90 text-emerald-950 font-bold shadow-2xs"
            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50",
          isPending && "opacity-75",
        )}
        disabled={isPending}
        onClick={() => setIsSortOpen(true)}
        type="button"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Sort Arrows Icon */}
          <svg
            className={cn(
              "size-4 shrink-0",
              isSortActive ? "text-emerald-700" : "text-gray-500",
            )}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
            />
          </svg>
          <span className="truncate">
            {isSortActive ? currentSortLabel : "Sort"}
          </span>
          {isSortActive && (
            <span className="size-1.5 rounded-full bg-emerald-600 shrink-0" />
          )}
        </div>
        <svg
          className="size-3.5 text-gray-400 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* 3. Filter Modal / Bottom Sheet with Checkboxes and Clear Button */}
      {isFilterOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => setIsFilterOpen(false)}
          role="dialog"
        >
          <div
            className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-2xl max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with Title, Active Count Badge, Clear All, and Close */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-gray-900">Filters</h3>
                {totalDraftCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                    {totalDraftCount} selected
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {totalDraftCount > 0 && (
                  <button
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                    onClick={() => {
                      const empty: Record<string, string[]> = {};
                      for (const group of filterGroups) empty[group.id] = [];
                      setDraftFilters(empty);
                    }}
                    type="button"
                  >
                    Clear All
                  </button>
                )}
                <button
                  aria-label="Close filters"
                  className="size-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center cursor-pointer transition-colors"
                  onClick={() => setIsFilterOpen(false)}
                  type="button"
                >
                  <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Body: Multi-Select Checkbox Groups */}
            <div className="flex-1 overflow-y-auto py-4 space-y-6">
              {filterGroups.map((group) => {
                const currentDraft = draftFilters[group.id] || [];
                return (
                  <div key={group.id}>
                    <div className="flex items-center justify-between mb-2.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                        {group.label}
                      </p>
                      {currentDraft.length > 0 && (
                        <button
                          className="text-[11px] font-medium text-gray-400 hover:text-gray-600 cursor-pointer"
                          onClick={() => handleClearGroup(group.id)}
                          type="button"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.options.map((opt) => {
                        const isChecked = currentDraft.includes(opt.value);
                        return (
                          <label
                            className={cn(
                              "flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer select-none",
                              isChecked
                                ? "bg-emerald-50/80 border-emerald-400 text-emerald-950 font-semibold shadow-2xs"
                                : "bg-white hover:bg-gray-50/80 border-gray-200 text-gray-700",
                            )}
                            key={opt.value}
                          >
                            <input
                              checked={isChecked}
                              className="sr-only"
                              onChange={() => toggleCheckbox(group.id, opt.value)}
                              type="checkbox"
                            />
                            {/* Custom styled checkbox */}
                            <div
                              className={cn(
                                "size-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                                isChecked
                                  ? "bg-emerald-600 border-emerald-600 text-white"
                                  : "border-gray-300 bg-white",
                              )}
                            >
                              {isChecked && (
                                <svg
                                  className="size-3 text-white"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="3"
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              )}
                            </div>
                            <span className="text-xs sm:text-sm truncate">
                              {opt.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer with Clear & Apply Buttons */}
            <div className="pt-3 border-t border-gray-100 flex items-center gap-2">
              <Button
                className="rounded-xl border-gray-200 text-xs font-semibold px-4"
                onClick={handleResetAll}
                type="button"
                variant="outline"
              >
                Clear
              </Button>
              <Button
                className="flex-1 rounded-xl bg-brand-primary text-white text-xs font-bold shadow-xs hover:bg-brand-primary-hover py-2.5"
                onClick={handleApply}
                type="button"
              >
                Apply Filters {totalDraftCount > 0 ? `(${totalDraftCount})` : ""}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Sort Modal / Bottom Sheet with 1-Tap Option Selection */}
      {isSortOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => setIsSortOpen(false)}
          role="dialog"
        >
          <div
            className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-2xl max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">Sort By</h3>
              <button
                aria-label="Close sort"
                className="size-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center cursor-pointer transition-colors"
                onClick={() => setIsSortOpen(false)}
                type="button"
              >
                <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Sheet Body: Sort Options */}
            <div className="flex-1 overflow-y-auto py-2 divide-y divide-gray-100">
              {sortOptions.map((opt) => {
                const isSelected = currentSort === opt.value;
                return (
                  <button
                    className={cn(
                      "flex items-center justify-between w-full px-3.5 py-3 rounded-xl text-left text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                      isSelected
                        ? "bg-emerald-50 text-emerald-950 font-bold"
                        : "text-gray-700 hover:bg-gray-50",
                    )}
                    key={opt.value}
                    onClick={() => {
                      onSelectSort(opt.value);
                      setIsSortOpen(false);
                    }}
                    type="button"
                  >
                    <span>{opt.label}</span>
                    {isSelected && (
                      <svg
                        className="size-4 text-emerald-600 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.5"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
