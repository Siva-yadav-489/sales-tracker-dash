import { StatisticsView } from "@/components/statistics/statistics-view";
import { getStatistics } from "@/lib/statistics";
import { statisticsRange } from "@/lib/statistics-utils";
import { requireSession } from "@/lib/require-session";

function tabFrom(value: string | string[] | undefined) {
  return value === "suppliers" || value === "combined" ? value : "customers";
}

export default async function StatisticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const range = statisticsRange(
    typeof params.start === "string" ? params.start : undefined,
    typeof params.end === "string" ? params.end : undefined,
  );
  const tab = tabFrom(params.tab);
  const stats = await getStatistics(range, session.user.id);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:gap-6 sm:p-6 md:p-8">
      <StatisticsView initialTab={tab} range={range} stats={stats} />
    </main>
  );
}
