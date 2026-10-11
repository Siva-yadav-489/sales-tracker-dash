"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/daily-tracker", label: "Daily" },
  { href: "/customers", label: "Customers" },
  { href: "/suppliers", label: "Suppliers" },
  { href: "/billing", label: "Billing" },
  { href: "/statistics", label: "Statistics" },
];

export function AppNavbar() {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/signup") return null;

  return (
    <header className="border-b fixed top-0 z-20 w-full border-[#cbdcf0] bg-[#fbfdff]">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2 sm:px-4 max-sm:pt-4 md:flex-row md:items-center md:gap-4 md:px-8 md:py-3"
      >
        <div className="flex min-w-0 flex-wrap justify-between gap-1 text-xs sm:text-sm">
          {links.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== "/daily-tracker" &&
                pathname.startsWith(`${link.href}/`));
            return (
              <Link
                className={cn(
                  "rounded-md px-2 max-sm:px-1.5 py-1.5 max-sm:py-1 font-medium transition-colors",
                  active
                    ? "bg-[#2f5d8a] text-white"
                    : "text-[#4d6176] hover:bg-[#e1eefb] hover:text-[#24211d]",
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
