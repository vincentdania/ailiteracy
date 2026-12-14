import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

const PUBLIC_PATHS = ["/", "/signup", "/login"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: siteUrl(path === "/" ? "" : path), changeFrequency: "weekly", priority: path === "/" ? 1 : 0.5 }));
}
