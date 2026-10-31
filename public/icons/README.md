# MilkKaatha Brand & Application Icons

This directory contains the production brand and PWA icons for MilkKaatha. Each icon is named directly after its explicit purpose, target platform, and pixel dimensions.

## Icon Manifest & Purpose Reference

| Filename | Resolution | Format | Purpose & Target Platform |
| :--- | :--- | :--- | :--- |
| **`browser-tab-favicon-32x32.png`** | 32×32 px | PNG | **Desktop Browser Tabs**: Crisp high-DPI favicon displayed beside the page title in Chrome, Edge, Firefox, Safari tabs and desktop bookmarks. |
| **`apple-touch-icon-180x180.png`** | 180×180 px | PNG | **Apple iOS Home Screen**: Explicitly required by iOS/iPadOS Safari when a user taps *"Add to Home Screen"*. Apple applies standard rounded squircles to this icon. |
| **`pwa-launcher-icon-192x192.png`** | 192×192 px | PNG | **Mobile PWA Launcher**: Standard application icon used by Android PWA installation, device home screens, and app drawer shortcuts. |
| **`pwa-splash-icon-512x512.png`** | 512×512 px | PNG | **PWA Splash Screen & Store**: High-resolution presentation asset shown during the PWA mobile splash boot-up screen and desktop installation banners. |
| **`icon.svg`** | 512×512 (Vector) | SVG | **Vector Master Source**: Scalable SVG source with brand emerald background (`#1C693C`), straight bottle neck, and milk fill contour. |

---

## Favicon ICO Files

In addition to the 4 PNG icons above, MilkKaatha maintains two multi-resolution `.ico` containers (packing 16×16, 32×32, and 48×48 px):

1. **`src/app/favicon.ico`** — Next.js App Router root favicon automatically injected into the HTML `<head>` by Next.js metadata handling.
2. **`public/favicon.ico`** — Static fallback directly accessible at `/favicon.ico` for legacy browsers, crawlers (Googlebot, Bing), and external RSS/bookmark fetchers.

---

## How to Regenerate Icons

All raster PNGs and multi-size `.ico` files are generated deterministically from the canonical SVG definition using `@resvg/resvg-js`.

To regenerate or adjust brand colors/artwork, run:

```bash
node scripts/generate-brand-icons.mjs
```

This script will render all sizes, update the `.ico` files, and clean up any obsolete files automatically.

