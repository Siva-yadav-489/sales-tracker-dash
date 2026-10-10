"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/daily-tracker", label: "Daily tracker" },
  { href: "/customers", label: "Customers" },
  { href: "/suppliers", label: "Suppliers" },
  { href: "/billing/customers", label: "Customer billing" },
  { href: "/billing/suppliers", label: "Supplier billing" },
  { href: "/statistics", label: "Statistics" },
];

export function AppNavbar() {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/signup") return null;

  return (
    <header className="border-b border-[#cbdcf0] bg-[#fbfdff]">
      <nav aria-label="Primary navigation" className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 md:px-8">
        <Link className="shrink-0 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#24211d]" href="/daily-tracker">
          Milk Ledger
        </Link>
        <div className="flex min-w-0 gap-1 overflow-x-auto text-sm">
          {links.map((link) => {
            const active = pathname === link.href || (link.href !== "/daily-tracker" && pathname.startsWith(`${link.href}/`));
            return (
              <Link
                className={cn(
                  "whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium transition-colors",
                  active ? "bg-[#2f5d8a] text-white" : "text-[#4d6176] hover:bg-[#e1eefb] hover:text-[#24211d]",
                )}
                href={link.href}
                key={link.href}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
