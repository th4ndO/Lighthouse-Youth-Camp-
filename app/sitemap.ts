import type { MetadataRoute } from "next";
import { getEvents, getPosts, getSpeakers } from "@/lib/data/public";
import { site } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, posts, speakers] = await Promise.all([getEvents(), getPosts(), getSpeakers()]);
  const pages = ["", "/events", "/news", "/speakers", "/podcast", "/gallery", "/testimonies", "/prayer", "/about", "/what-to-expect", "/what-to-bring", "/parents", "/code-of-conduct", "/faq", "/contact", "/privacy"];
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}` })),
    ...events.map((e) => ({ url: `${site.url}/events/${e.slug}` })),
    ...posts.map((p) => ({ url: `${site.url}/news/${p.slug}`, lastModified: p.published_at })),
    ...speakers.map((s) => ({ url: `${site.url}/speakers/${s.slug}` })),
  ];
}
