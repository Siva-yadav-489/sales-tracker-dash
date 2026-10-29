import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    staleTimes: {
      dynamic: 60, // Keep dynamic pages cached in browser memory for 60 seconds
      static: 180, // Keep prefetched pages cached for 3 minutes
    },
  },
};

export default nextConfig;
