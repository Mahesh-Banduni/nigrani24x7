import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-config";

const DISALLOWED_PATHS = [
  "/api/",
  "/dashboard",
  "/admin",
  "/monitors",
  "/incidents",
  "/notifications",
  "/analytics",
  "/team",
  "/billing",
  "/settings",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
        ],
        allow: "/",
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
