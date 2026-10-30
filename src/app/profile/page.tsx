import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";

import { ExportDataButton } from "@/components/profile/export-data-button";
import { ProfileForm } from "@/components/profile/profile-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { db } from "@/db";
import { users } from "@/db/schema/auth";
import { formatDate } from "@/lib/format";
import { requireSession } from "@/lib/require-session";

export default async function ProfilePage() {
  const session = await requireSession();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  if (!user) notFound();

  const initials =
    (user.brandName || user.name)
      .split(" ")
      .map((w) => w[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "MK";

  const effectiveBrand = user.brandName || user.name;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 md:py-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-xs transition-colors hover:bg-gray-50 hover:text-gray-900"
          href="/dashboard"
          title="Back to Dashboard"
        >
          ←
        </Link>
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Account Profile
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
            Manage your MilkKaatha vendor account details, dairy brand name, and settings.
          </p>
        </div>
      </div>

      {/* User Overview Summary Card */}
      <Card className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-primary text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-sm border border-emerald-600">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-gray-900 truncate">{effectiveBrand}</h2>
                <Badge className="bg-brand-primary-soft text-brand-primary border-emerald-200 font-semibold px-2 py-0.5 text-xs">
                  {user.role}
                </Badge>
              </div>
              <p className="text-xs text-gray-600 font-medium truncate mt-0.5">
                Owner: <span className="text-gray-900 font-semibold">{user.name}</span>
              </p>
              <p className="text-xs text-gray-500 font-medium truncate mt-0.5">{user.email}</p>
              {user.phone ? (
                <p className="text-xs text-gray-400 truncate mt-0.5">{user.phone}</p>
              ) : null}
            </div>
          </div>
          <div className="text-xs text-gray-400 sm:text-right">
            <p>Member since</p>
            <p className="font-semibold text-gray-700 mt-0.5">
              {formatDate(user.createdAt.toISOString().split("T")[0]!)}
            </p>
          </div>
        </div>
      </Card>

      {/* Profile Form (Edit Name, Brand Name, Email, Contact Number + Sign Out) */}
      <ProfileForm
        initialValues={{
          name: user.name,
          brandName: user.brandName || user.name,
          email: user.email,
          phone: user.phone,
        }}
      />

      {/* Data Export */}
      <ExportDataButton />
    </main>
  );
}
