import type { NextConfig } from "next";

// Extra hosts testers may use: Cloudflare quick tunnels and devices on the local Wi-Fi.
const testHosts = ["*.trycloudflare.com", "192.168.*.*", ...(process.env.EXTRA_HOSTS?.split(",").filter(Boolean) ?? [])];

// Tester hosts are trusted for Server Actions only in development; production trusts its own domain only (CSRF).
const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  // The E2E test server runs beside the normal dev server, so it needs its own build folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  allowedDevOrigins: testHosts,
  devIndicators: false,
  serverExternalPackages: ["bcryptjs"],
  experimental: { serverActions: { bodySizeLimit: "5mb", allowedOrigins: isProd ? [] : testHosts.map((h) => (h.startsWith("192.") ? `${h}:3000` : h)) } },
  // The app was renamed from UniVibe to Uni-Verse: the old address forwards to the new one, keeping the path.
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "univibe-sand.vercel.app" }], destination: "https://uni-verse-srm.vercel.app/:path*", permanent: false }];
  },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
      ],
    }];
  },
};

export default nextConfig;
