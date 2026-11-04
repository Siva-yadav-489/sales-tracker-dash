"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

export function NetworkStatusBanner() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [showReconnected, setShowReconnected] = useState(false);
  const isOffline = !isOnline;

  useEffect(() => {
    if (isOnline) {
      const handleOnlineNotice = () => {
        setShowReconnected(true);
        const timer = setTimeout(() => setShowReconnected(false), 3500);
        return () => clearTimeout(timer);
      };

      window.addEventListener("online", handleOnlineNotice);
      return () => window.removeEventListener("online", handleOnlineNotice);
    }
  }, [isOnline]);

  if (!isOffline && !showReconnected) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg transition-all duration-300 ease-out"
    >
      {isOffline ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 shadow-lg text-amber-900">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-200/80 text-amber-800 font-bold text-sm">
            ⚡
          </div>
          <div className="flex-1 text-xs">
            <p className="font-bold text-amber-950">You are currently offline</p>
            <p className="text-amber-800 mt-0.5 leading-relaxed">
              Cached records and deliveries remain available to view. Live data will sync once your internet connection is restored.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 shadow-lg text-emerald-900 animate-in fade-in slide-in-from-bottom-2">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-200 text-emerald-800 text-xs font-bold">
            ✓
          </span>
          <span className="text-xs font-semibold text-emerald-950">
            Internet connection restored. Live data synchronized.
          </span>
        </div>
      )}
    </div>
  );
}
