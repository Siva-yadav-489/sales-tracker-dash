import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MilkKaatha — Daily Milk Delivery & Billing Tracker",
    short_name: "MilkKaatha",
    description: "Daily milk delivery, purchase tracking, and customer billing for dairy vendors.",
    start_url: "/daily-tracker",
    id: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    background_color: "#FAFAF7",
    theme_color: "#1C693C",
    orientation: "portrait",
    categories: ["business", "finance", "productivity"],
    icons: [
      {
        src: "/icons/pwa-launcher-icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/pwa-splash-icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/pwa-launcher-icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/pwa-splash-icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Daily Tracker",
        short_name: "Tracker",
        url: "/daily-tracker",
        icons: [{ src: "/icons/pwa-launcher-icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Customers",
        short_name: "Customers",
        url: "/customers",
        icons: [{ src: "/icons/pwa-launcher-icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Billing",
        short_name: "Billing",
        url: "/billing",
        icons: [{ src: "/icons/pwa-launcher-icon-192x192.png", sizes: "192x192" }],
      },
    ],
  };
}

