"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";

const navItems: {
  href: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
}[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    shortLabel: "Dash",
    icon: (
      <svg
        className="w-5 h-5 shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
        />
      </svg>
    ),
  },
  {
    href: "/daily-tracker",
    label: "Daily Entry",
    shortLabel: "Daily",
    icon: (
      <svg
        className="w-5 h-5 shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
        />
      </svg>
    ),
  },
  {
    href: "/customers",
    label: "Customers",
    icon: (
      <svg
        className="w-5 h-5 shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
  },
  {
    href: "/suppliers",
    label: "Suppliers",
    icon: (
      <svg
        className="w-5 h-5 shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
        />
      </svg>
    ),
  },
  {
    href: "/billing",
    label: "Billing",
    icon: (
      <svg
        className="w-5 h-5 shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z"
        />
      </svg>
    ),
  },
  {
    href: "/statistics",
    label: "Reports",
    icon: (
      <svg
        className="w-5 h-5 shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [showSignoutConfirm, setShowSignoutConfirm] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const { data: session } = authClient.useSession();

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  if (isAuthPage) {
    return <>{children}</>;
  }

  // User details with fallback
  const user = session?.user;
  const userName = user?.name?.trim() || "Milk Vendor";
  const userEmail = user?.email || "";
  const userInitials =
    userName
      .split(" ")
      .map((w) => w[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "MK";

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/login");
          },
        },
      });
    } catch {
      // Fallback form post to sign out endpoint
      const form = document.createElement("form");
      form.method = "POST";
      form.action = "/api/auth/sign-out";
      document.body.appendChild(form);
      form.submit();
    } finally {
      setIsSigningOut(false);
      setShowSignoutConfirm(false);
    }
  }

  return (
    <>
      {/* DESKTOP SIDEBAR */}
      <aside
        className={cn(
          "hidden md:flex flex-col fixed top-0 bottom-0 left-0 z-40 bg-white border-r border-[#e5e7eb] transition-all duration-200 select-none",
          collapsed ? "w-20" : "w-64",
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            "h-16 flex items-center border-b border-[#e5e7eb] transition-all duration-200",
            collapsed
              ? "px-2.5 justify-between gap-1.5"
              : "px-4 justify-between",
          )}
        >
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 min-w-0 shrink-0"
          >
            {/* MilkKaatha Squircle Logo */}
            <div
              className={cn(
                "rounded-xl bg-[#1C693C] flex items-center justify-center shrink-0 shadow-sm shadow-[#1C693C]/20 transition-all",
                collapsed ? "w-8 h-8" : "w-9 h-9",
              )}
            >
              <svg
                width={collapsed ? "18" : "20"}
                height={collapsed ? "18" : "20"}
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M12 2C12 2 5.5 10.5 5.5 15.5C5.5 19.09 8.41 22 12 22C15.59 22 18.5 19.09 18.5 15.5C18.5 10.5 12 2 12 2Z"
                  fill="white"
                />
              </svg>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <h1 className="font-heading font-extrabold text-base tracking-tight text-gray-900 leading-tight truncate">
                  MilkKaatha
                </h1>
                <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                  Milk Management
                </p>
              </div>
            )}
          </Link>

          {/* Sidebar Toggle Button: clearly visible beside logo, pointing right when collapsed */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={cn(
              "rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 flex items-center justify-center transition-colors shrink-0 border border-gray-200/80 bg-gray-50/60 shadow-2xs",
              collapsed ? "w-6 h-6 ml-0.5" : "w-7 h-7",
            )}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            type="button"
          >
            <svg
              className={cn(
                "w-3.5 h-3.5 transition-transform duration-200",
                collapsed && "rotate-180",
              )}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(`${item.href}/`)) ||
              (item.href === "/billing" && pathname.startsWith("/billing"));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-150",
                  active
                    ? "bg-[#1E293B] text-white shadow-sm"
                    : "text-gray-600 hover:bg-gray-100/80 hover:text-gray-900",
                  collapsed && "justify-center px-0",
                )}
                title={collapsed ? item.label : undefined}
              >
                <span className={cn(active ? "text-white" : "text-gray-500")}>
                  {item.icon}
                </span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User Profile / Status in Sidebar Bottom Tab with Actual Details */}
        <div className="p-2 border-t border-[#e5e7eb] bg-gray-50/50">
          <div className="flex items-center justify-between gap-1">
            <Link
              className={cn(
                "flex items-center gap-2.5 min-w-0 flex-1 p-1.5 rounded-xl transition-all group",
                pathname === "/profile"
                  ? "bg-emerald-50 text-[#1C693C]"
                  : "hover:bg-gray-100 text-gray-900",
              )}
              href="/profile"
              title="View account profile"
            >
              <div
                className="w-8 h-8 rounded-full bg-[#1C693C] text-white font-bold text-xs flex items-center justify-center shrink-0 border border-emerald-600 shadow-2xs group-hover:scale-105 transition-transform"
                title={userName}
              >
                {userInitials}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-xs font-bold text-gray-900 group-hover:text-[#1C693C] transition-colors truncate">
                    {userName}
                  </p>
                  <p className="text-[10px] text-gray-500 font-medium truncate">
                    {userEmail || "Vendor Account"}
                  </p>
                </div>
              )}
            </Link>
            {!collapsed && (
              <button
                type="button"
                onClick={() => setShowSignoutConfirm(true)}
                title="Sign out"
                className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors shrink-0"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white/95 backdrop-blur-md border-b border-[#e5e7eb] flex items-center justify-between px-4 z-40">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#1C693C] flex items-center justify-center shadow-sm">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2C12 2 5.5 10.5 5.5 15.5C5.5 19.09 8.41 22 12 22C15.59 22 18.5 19.09 18.5 15.5C18.5 10.5 12 2 12 2Z"
                fill="white"
              />
            </svg>
          </div>
          <span className="font-heading font-extrabold text-base tracking-tight text-gray-900">
            MilkKaatha
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            className={cn(
              "w-8 h-8 rounded-full bg-[#1C693C] text-white font-bold text-xs flex items-center justify-center shadow-2xs transition-transform active:scale-95",
              pathname === "/profile" &&
                "ring-2 ring-emerald-600 ring-offset-2",
            )}
            href="/profile"
            title="View account profile"
          >
            {userInitials}
          </Link>
        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-md border-t border-[#e5e7eb] grid grid-cols-6 items-center gap-1 px-1.5 py-1.5 z-40 pb-safe">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" &&
              pathname.startsWith(`${item.href}/`)) ||
            (item.href === "/billing" && pathname.startsWith("/billing"));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center w-full min-w-0 h-full py-1 px-0.5 rounded-xl text-[10px] font-medium transition-all duration-200 text-center",
                active
                  ? "bg-[#1C693C] text-white font-semibold shadow-xs"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-100/60",
              )}
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate w-full px-0.5 leading-tight mt-0.5 block text-center">
                {item.shortLabel ?? item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* DYNAMIC CONTENT WRAPPER WITH EQUAL PADDING */}
      <div
        className={cn(
          "pt-14 md:pt-0 pb-20 md:pb-6 transition-all duration-200 min-h-screen",
          collapsed ? "md:pl-20" : "md:pl-64",
        )}
      >
        <div className="w-full">{children}</div>
      </div>

      {/* SIGN OUT CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={showSignoutConfirm}
        title="Sign Out"
        description="Are you sure you want to sign out of your MilkKaatha account?"
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        variant="destructive"
        isPending={isSigningOut}
        onConfirm={handleSignOut}
        onClose={() => setShowSignoutConfirm(false)}
      />
    </>
  );
}
