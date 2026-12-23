import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trade India — Trade with Conviction",
    short_name: "Trade India",
    description:
      "Zero brokerage, up to 500X margin, and multi-platform access across 18,000+ markets.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0d0d",
    theme_color: "#d3a82f",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/brand/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
