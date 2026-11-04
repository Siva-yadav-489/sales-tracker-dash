import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 text-2xl font-bold shadow-xs mb-4">
        🔍
      </div>

      <h1 className="font-heading text-2xl font-extrabold text-gray-900 tracking-tight sm:text-3xl">
        Page or Record Not Found
      </h1>

      <p className="mt-2 text-sm text-gray-600 leading-relaxed max-w-md">
        The customer, supplier, invoice, or page you requested cannot be found. It may have been deactivated, deleted, or belongs to a different dairy vendor account.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/daily-tracker">
          <Button className="bg-brand-primary hover:bg-brand-primary-hover text-white rounded-xl shadow-xs font-semibold px-5">
            Daily Tracker
          </Button>
        </Link>
        <Link href="/customers">
          <Button
            className="rounded-xl border-gray-200 shadow-xs font-semibold px-5"
            variant="outline"
          >
            Customers Directory
          </Button>
        </Link>
        <Link href="/suppliers">
          <Button
            className="rounded-xl border-gray-200 shadow-xs font-semibold px-5"
            variant="outline"
          >
            Suppliers Directory
          </Button>
        </Link>
      </div>
    </main>
  );
}

