import type { MetadataRoute } from "next";

// Offline caching (service worker) arrives in Phase 4; this makes the app installable now.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lighthouse Youth Camp",
    short_name: "LYC Camp",
    description: "Camps, the live programme and news from Lighthouse Youth Camp.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F6F1E7",
    theme_color: "#F6F1E7",
    lang: "en-ZA",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
