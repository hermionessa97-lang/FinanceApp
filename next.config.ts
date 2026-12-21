import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "yahoo-finance2"],
  turbopack: { root: process.cwd() },
  // Backup restore posts the whole database; the 10 MB default would cut it off.
  experimental: { proxyClientMaxBodySize: "100mb" },
};

export default nextConfig;
