import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://stockpilot-seven-ebon.vercel.app";
  return [
    { url: `${base}/welcome`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/overview`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/help`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/simulator`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/login`, changeFrequency: "monthly", priority: 0.5 },
  ];
}
