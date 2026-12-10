import type { MetadataRoute } from "next";
import { getClubsDirectory, getCompetitions } from "@/lib/data";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://wushupath.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/competitions",
    "/athletes",
    "/clubs",
    "/stats",
    "/guide",
    "/how-scoring-works",
    "/calendar",
    "/privacy",
  ].map((path) => ({
    url: `${BASE_URL}${path}`,
    changeFrequency: path === "" || path === "/competitions" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.8,
  }));

  const [competitions, clubs] = await Promise.all([
    getCompetitions(),
    getClubsDirectory(),
  ]);

  const compRoutes: MetadataRoute.Sitemap = competitions.map((c) => ({
    url: `${BASE_URL}/competitions/${c.slug}`,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const clubRoutes: MetadataRoute.Sitemap = clubs.map((c) => ({
    url: `${BASE_URL}/clubs/${c.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...compRoutes, ...clubRoutes];
}
