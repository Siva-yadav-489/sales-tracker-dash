"use server";

import { requireSession } from "@/lib/require-session";
import {
  getCombinedStatisticsPage,
  getCustomerStatisticsPage,
  getSupplierStatisticsPage,
} from "./statistics.model";
import type {
  ActionResponse,
  BreakdownPageOptions,
  CombinedBreakdownSort,
  StatisticsBreakdownSort,
  StatisticsFilters,
} from "./statistics.types";

export async function getCustomerStatisticsAction(
  filters: StatisticsFilters,
  dailyOpts: BreakdownPageOptions<StatisticsBreakdownSort>,
  monthlyOpts: BreakdownPageOptions<StatisticsBreakdownSort>,
): Promise<ActionResponse<Awaited<ReturnType<typeof getCustomerStatisticsPage>>>> {
  const session = await requireSession();
  try {
    const data = await getCustomerStatisticsPage(
      filters,
      dailyOpts,
      monthlyOpts,
      session.user.id,
    );
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Customer statistics could not be loaded.",
    };
  }
}

export async function getSupplierStatisticsAction(
  filters: StatisticsFilters,
  dailyOpts: BreakdownPageOptions<StatisticsBreakdownSort>,
  monthlyOpts: BreakdownPageOptions<StatisticsBreakdownSort>,
): Promise<ActionResponse<Awaited<ReturnType<typeof getSupplierStatisticsPage>>>> {
  const session = await requireSession();
  try {
    const data = await getSupplierStatisticsPage(
      filters,
      dailyOpts,
      monthlyOpts,
      session.user.id,
    );
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Supplier statistics could not be loaded.",
    };
  }
}

export async function getCombinedStatisticsAction(
  filters: StatisticsFilters,
  dailyOpts: BreakdownPageOptions<CombinedBreakdownSort>,
  monthlyOpts: BreakdownPageOptions<CombinedBreakdownSort>,
): Promise<ActionResponse<Awaited<ReturnType<typeof getCombinedStatisticsPage>>>> {
  const session = await requireSession();
  try {
    const data = await getCombinedStatisticsPage(
      filters,
      dailyOpts,
      monthlyOpts,
      session.user.id,
    );
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Combined statistics could not be loaded.",
    };
  }
}
