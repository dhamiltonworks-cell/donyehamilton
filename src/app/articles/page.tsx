import type { Metadata } from "next";
import { ArticlesIndex } from "@/components/ArticlesIndex";
import {
  articlesCollectionJsonLd,
  getAllArticles,
  getArticleCategories,
  getFeaturedArticles,
  toArticleSummary,
} from "@/lib/articles";
import { siteConfig, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    absolute: `Articles by ${siteConfig.name}`,
  },
  description:
    "Articles by Donye Hamilton on AI, founder systems, 4SCRN, personal branding, entrepreneurship, and building practical technology with trust.",
  alternates: {
    canonical: `${siteUrl}/articles`,
  },
  openGraph: {
    title: `Articles by ${siteConfig.name}`,
    description:
      "Articles by Donye Hamilton on AI, founder systems, 4SCRN, personal branding, entrepreneurship, and building practical technology with trust.",
    url: `${siteUrl}/articles`,
    type: "website",
    images: [
      {
        url: `${siteUrl}${siteConfig.socialPreviewImage}`,
        width: 1200,
        height: 630,
        alt: `Articles by ${siteConfig.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Articles by ${siteConfig.name}`,
    description:
      "Articles by Donye Hamilton on AI, founder systems, 4SCRN, personal branding, entrepreneurship, and building practical technology with trust.",
    images: [`${siteUrl}${siteConfig.socialPreviewImage}`],
  },
};

export default function ArticlesPage() {
  const articles = getAllArticles();
  const summaries = articles.map(toArticleSummary);
  const featuredArticles = getFeaturedArticles(1);
  const categories = getArticleCategories();
  const collectionSchema = articlesCollectionJsonLd(summaries);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionSchema).replace(/</g, "\\u003c"),
        }}
      />
      <ArticlesIndex articles={summaries} featuredArticles={featuredArticles} categories={categories} />
    </>
  );
}
