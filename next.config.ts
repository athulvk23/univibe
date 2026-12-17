import type { NextConfig } from "next";

// Extra hosts testers may use: Cloudflare quick tunnels and devices on the local Wi-Fi.
const testHosts = ["*.trycloudflare.com", "192.168.*.*", ...(process.env.EXTRA_HOSTS?.split(",").filter(Boolean) ?? [])];

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  allowedDevOrigins: testHosts,
  devIndicators: false,
  serverExternalPackages: ["bcryptjs"],
  experimental: { serverActions: { bodySizeLimit: "5mb", allowedOrigins: testHosts.map((h) => (h.startsWith("192.") ? `${h}:3000` : h)) } },
};

export default nextConfig;
