import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://stockpilot-seven-ebon.vercel.app";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/welcome", "/overview", "/help", "/simulator", "/login"],
      disallow: ["/api/", "/settings", "/uploads"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
