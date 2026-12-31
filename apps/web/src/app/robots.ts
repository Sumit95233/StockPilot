import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/welcome", "/login"],
      disallow: ["/api/", "/settings", "/uploads"],
    },
  };
}
