import { requireSession } from "@/lib/require-session";
import { redirect } from "next/navigation";

export default async function Home() {
  await requireSession();
  redirect("/daily-tracker");
}
