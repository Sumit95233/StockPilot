import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return [
    { url: `${base}/welcome`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/overview`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/simulator`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/help`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/login`, changeFrequency: "monthly", priority: 0.5 },
  ];
}
