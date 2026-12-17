import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Hide the floating Next.js "N" dev badge (dev-only, never shown in production).
  devIndicators: false,
  // Pin the project root so a stray lockfile in a parent folder isn't picked as the workspace root.
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
