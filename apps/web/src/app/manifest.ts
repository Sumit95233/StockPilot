import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StockPilot — Easy Profit OS for Indian Businesses",
    short_name: "StockPilot",
    description:
      "Track real CM1/CM2/CM3 profit, RTO losses, fee overcharges, and recover cash from Amazon, Flipkart, Myntra, Shopify & Excel.",
    start_url: "/overview",
    display: "standalone",
    background_color: "#F6F7F9",
    theme_color: "#0F172A",
    lang: "en-IN",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
