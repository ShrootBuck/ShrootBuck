import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    "/calculator",
    "/location",
    "/photos",
    "/presentations",
    "/projects",
    "/projects/tiger-mountain",
    "/research",
  ].map((path) => ({ url: `https://zaydkrunz.com${path}` }));
}
