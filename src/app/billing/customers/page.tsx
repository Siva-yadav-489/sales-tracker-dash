import { redirect } from "next/navigation";

export default async function CustomerBillingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = new URLSearchParams();
  search.set("tab", "customers");
  if (typeof params.year === "string") search.set("year", params.year);
  if (typeof params.month === "string") search.set("month", params.month);
  redirect(`/billing?${search.toString()}`);
}
