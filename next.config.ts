import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    staleTimes: {
      dynamic: 30, // Keep dynamic pages cached in browser memory for 30 seconds
    },
  },
};

export default nextConfig;
