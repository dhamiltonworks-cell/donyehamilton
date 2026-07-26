import type { MetadataRoute } from "next";
import { getAllArticles } from "@/lib/articles";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getAllArticles();

  return [
    {
      url: `${siteUrl}/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/articles`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...articles.map((article) => ({
      url: article.canonicalUrl,
      lastModified: new Date(article.updated),
      changeFrequency: "monthly" as const,
      priority: article.featured ? 0.75 : 0.65,
    })),
  ];
}
