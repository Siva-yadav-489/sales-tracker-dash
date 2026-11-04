"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const SPLASH_SESSION_KEY = "milkkaatha_splash_seen_session";

export function SplashScreen() {
  const [visible, setVisible] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        if (sessionStorage.getItem(SPLASH_SESSION_KEY)) {
          return false;
        }
      } catch {
        // ignore
      }
    }
    return true;
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      if (sessionStorage.getItem(SPLASH_SESSION_KEY)) {
        setVisible(false);
        return;
      }
      sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
    } catch {
      // ignore
    }

    const timer = setTimeout(() => {
      setFading(true);
      const removeTimer = setTimeout(() => {
        setVisible(false);
      }, 300);
      return () => clearTimeout(removeTimer);
    }, 200);

    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-9999 flex flex-col items-center justify-center bg-[#1C693C] transition-opacity duration-300 ease-out ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      id="app-splash-screen"
    >
      <div className="flex flex-col items-center gap-4 text-white px-6 text-center animate-fade-in">
        <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-3xl bg-white/10 p-4 shadow-2xl backdrop-blur-md ring-1 ring-white/20">
          <Image
            alt="MilkKaatha Logo"
            className="h-full w-full object-contain drop-shadow-md"
            height={112}
            priority
            src="/icons/pwa-splash-icon-512x512.png"
            width={112}
          />
        </div>

        <div className="flex flex-col items-center gap-1">
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            MilkKaatha
          </h1>
          <p className="text-xs sm:text-sm font-medium text-emerald-100/90 tracking-wide">
            Daily Milk Delivery & Billing Tracker
          </p>
        </div>

        {/* Subtle animated loader bar */}
        <div className="mt-4 h-1 w-32 overflow-hidden rounded-full bg-white/20">
          <div className="h-full w-full origin-left animate-[shimmer_1.5s_infinite] bg-white rounded-full" />
        </div>
      </div>
    </div>
  );
}
