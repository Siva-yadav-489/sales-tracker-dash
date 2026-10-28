import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import { AppShell } from "@/components/navigation/app-shell";
import { getSession } from "@/lib/require-session";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MilkKaatha — Daily Milk Delivery & Billing Tracker",
  description: "Dairy management, daily customer deliveries, supplier purchases, and billing app for milk vendors.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAFAF7] text-gray-900 font-sans selection:bg-emerald-100 selection:text-emerald-900">
        <AppShell initialUser={session?.user}>{children}</AppShell>
      </body>
    </html>
  );
}
