import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import { AppShell } from "@/components/navigation/app-shell";
import { NetworkStatusBanner } from "@/components/pwa/network-status-banner";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { SplashScreen } from "@/components/pwa/splash-screen";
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

export const viewport: Viewport = {
  themeColor: "#1C693C",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "MilkKaatha — Daily Milk Delivery & Billing Tracker",
  description: "Dairy management, daily customer deliveries, supplier purchases, and billing app for milk vendors.",
  applicationName: "MilkKaatha",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MilkKaatha",
    startupImage: [
      {
        url: "/icons/pwa-splash-icon-512x512.png",
      },
    ],
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/browser-tab-favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/pwa-launcher-icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/pwa-splash-icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon-180x180.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground font-sans selection:bg-brand-primary-soft selection:text-brand-primary">
        <SplashScreen />
        <AppShell initialUser={session?.user}>{children}</AppShell>
        <NetworkStatusBanner />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
