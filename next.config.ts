import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */ images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn-live.bareeze.com",
      },
    ],
  },
  logging: {
    browserToTerminal: "error",
  },
};

export default nextConfig;
