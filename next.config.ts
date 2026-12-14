import type { NextConfig } from "next";

// Allow images from the configured Supabase project (also covers a local dev stack).
const sb = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const sbPattern = sb
  ? [{ protocol: sb.protocol.replace(":", "") as "http" | "https", hostname: sb.hostname, port: sb.port, pathname: "/storage/v1/object/public/**" }]
  : [];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Uploads (proof of payment, images) go through server actions. Vercel caps request bodies
  // at ~4.5 MB, so files are limited to 4 MB and big photos are resized in the browser first.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }, ...sbPattern],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        // The service worker must always be re-checked, or fixes never reach phones.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Content-Type", value: "application/javascript; charset=utf-8" }],
      },
      {
        // Magic-link pages: never leak the token in the Referer header.
        // Listed last so it overrides the general Referrer-Policy above.
        source: "/(booking|consent)/:path*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};

export default nextConfig;
