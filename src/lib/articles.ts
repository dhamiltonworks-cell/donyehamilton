import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { siteConfig, siteUrl } from "@/lib/site";

export const ARTICLES_DIRECTORY = path.join(process.cwd(), "src/content/articles");

export const ARTICLE_FRONTMATTER_FIELDS = [
  "title",
  "description",
  "slug",
  "date",
  "updated",
  "author",
  "category",
  "tags",
  "featured",
  "readingTime",
  "coverImage",
  "canonicalUrl",
  "seoTitle",
  "seoDescription",
] as const;

export type ArticleFrontmatterField = (typeof ARTICLE_FRONTMATTER_FIELDS)[number];

export type TableOfContentsItem = {
  id: string;
  title: string;
  level: number;
};

export type ArticleFrontmatter = {
  title: string;
  description: string;
  slug: string;
  date: string;
  updated: string;
  author: string;
  category: string;
  tags: string[];
  featured: boolean;
  readingTime: string;
  coverImage: string;
  canonicalUrl: string;
  seoTitle: string;
  seoDescription: string;
};

export type Article = ArticleFrontmatter & {
  content: string;
  excerpt: string;
  url: string;
  tableOfContents: TableOfContentsItem[];
};

export type ArticleSummary = Omit<Article, "content">;

const frontmatterPattern = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
const wordsPerMinute = 220;

function ensureArticlesDirectory() {
  if (!fs.existsSync(ARTICLES_DIRECTORY)) {
    fs.mkdirSync(ARTICLES_DIRECTORY, { recursive: true });
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseScalar(value: string) {
  const trimmed = value.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((item) => item.trim().replace(/^['\"]|['\"]$/g, ""))
      .filter(Boolean);
  }
  return trimmed.replace(/^['\"]|['\"]$/g, "");
}

function parseFrontmatter(source: string) {
  const match = source.match(frontmatterPattern);
  if (!match) {
    return { data: {} as Record<string, unknown>, content: source.trim() };
  }

  const data: Record<string, unknown> = {};
  const lines = match[1].split("\n");
  let activeArrayKey: string | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line.trim()) continue;

    if (activeArrayKey && line.trim().startsWith("- ")) {
      const current = Array.isArray(data[activeArrayKey]) ? (data[activeArrayKey] as string[]) : [];
      current.push(line.trim().slice(2).replace(/^['\"]|['\"]$/g, ""));
      data[activeArrayKey] = current;
      continue;
    }

    activeArrayKey = null;
    const separator = line.indexOf(":");
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    if (!value) {
      data[key] = [];
      activeArrayKey = key;
      continue;
    }

    data[key] = parseScalar(value);
  }

  return { data, content: match[2].trim() };
}

function countReadingTime(content: string) {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / wordsPerMinute));
  return `${minutes} min read`;
}

function buildExcerpt(content: string, fallback: string) {
  const plain = content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[`*_>#-]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return plain ? `${plain.slice(0, 154)}${plain.length > 154 ? "..." : ""}` : fallback;
}

function normalizeFrontmatter(data: Record<string, unknown>, content: string, filename: string): ArticleFrontmatter {
  const fallbackSlug = filename.replace(/\.mdx?$/, "");
  const title = String(data.title ?? fallbackSlug.replace(/-/g, " "));
  const slug = slugify(String(data.slug ?? fallbackSlug));
  const description = String(data.description ?? buildExcerpt(content, title));
  const date = String(data.date ?? new Date().toISOString().slice(0, 10));
  const updated = String(data.updated ?? date);
  const author = String(data.author ?? siteConfig.name);
  const category = String(data.category ?? "Insights");
  const tags = Array.isArray(data.tags) ? data.tags.map(String) : [];
  const featured = Boolean(data.featured ?? false);
  const readingTime = String(data.readingTime ?? countReadingTime(content));
  const coverImage = String(data.coverImage ?? siteConfig.socialPreviewImage);
  const canonicalUrl = String(data.canonicalUrl ?? `${siteUrl}/articles/${slug}`);
  const seoTitle = String(data.seoTitle ?? `${title} | ${siteConfig.name}`);
  const seoDescription = String(data.seoDescription ?? description);

  return {
    title,
    description,
    slug,
    date,
    updated,
    author,
    category,
    tags,
    featured,
    readingTime,
    coverImage,
    canonicalUrl,
    seoTitle,
    seoDescription,
  };
}

export function getArticleTableOfContents(content: string): TableOfContentsItem[] {
  return content
    .split("\n")
    .map((line) => line.match(/^(#{2,3})\s+(.+)$/))
    .filter((match): match is RegExpMatchArray => Boolean(match))
    .map((match) => ({
      id: slugify(match[2]),
      title: match[2].trim(),
      level: match[1].length,
    }));
}

function readArticleFile(filename: string): Article {
  const source = fs.readFileSync(path.join(ARTICLES_DIRECTORY, filename), "utf8");
  const parsed = parseFrontmatter(source);
  const frontmatter = normalizeFrontmatter(parsed.data, parsed.content, filename);
  const url = `/articles/${frontmatter.slug}`;

  return {
    ...frontmatter,
    content: parsed.content,
    excerpt: buildExcerpt(parsed.content, frontmatter.description),
    url,
    tableOfContents: getArticleTableOfContents(parsed.content),
  };
}

export function getAllArticles(): Article[] {
  ensureArticlesDirectory();

  return fs
    .readdirSync(ARTICLES_DIRECTORY)
    .filter((filename) => filename.endsWith(".mdx") || filename.endsWith(".md"))
    .map(readArticleFile)
    .sort((left, right) => Date.parse(right.date) - Date.parse(left.date));
}

export function getArticleBySlug(slug: string): Article | undefined {
  return getAllArticles().find((article) => article.slug === slug);
}

export function getFeaturedArticles(limit = 1): ArticleSummary[] {
  return getAllArticles()
    .filter((article) => article.featured)
    .slice(0, limit)
    .map(toArticleSummary);
}

export function getRelatedArticles(article: Article, limit = 3): ArticleSummary[] {
  return getAllArticles()
    .filter((candidate) => candidate.slug !== article.slug)
    .map((candidate) => ({
      article: candidate,
      score:
        (candidate.category === article.category ? 4 : 0) +
        candidate.tags.filter((tag) => article.tags.includes(tag)).length,
    }))
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) => right.score - left.score || Date.parse(right.article.date) - Date.parse(left.article.date))
    .slice(0, limit)
    .map(({ article: related }) => toArticleSummary(related));
}

export function getAdjacentArticles(slug: string) {
  const articles = getAllArticles();
  const index = articles.findIndex((article) => article.slug === slug);

  return {
    previous: index > 0 ? toArticleSummary(articles[index - 1]) : null,
    next: index >= 0 && index < articles.length - 1 ? toArticleSummary(articles[index + 1]) : null,
  };
}

export function getArticleCategories() {
  return Array.from(new Set(getAllArticles().map((article) => article.category))).sort();
}

export function toArticleSummary(article: Article): ArticleSummary {
  const { content, ...summary } = article;
  void content;
  return summary;
}

export function formatArticleDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

export function articleMetadata(article: Article): Metadata {
  const image = article.coverImage.startsWith("http") ? article.coverImage : `${siteUrl}${article.coverImage}`;

  return {
    title: article.seoTitle,
    description: article.seoDescription,
    alternates: {
      canonical: article.canonicalUrl,
    },
    authors: [{ name: article.author, url: siteUrl }],
    openGraph: {
      title: article.seoTitle,
      description: article.seoDescription,
      url: article.canonicalUrl,
      type: "article",
      publishedTime: article.date,
      modifiedTime: article.updated,
      authors: [article.author],
      tags: article.tags,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.seoTitle,
      description: article.seoDescription,
      images: [image],
    },
  };
}

export function articleToJsonLd(article: Article) {
  const image = article.coverImage.startsWith("http") ? article.coverImage : `${siteUrl}${article.coverImage}`;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    image,
    datePublished: article.date,
    dateModified: article.updated,
    author: {
      "@type": "Person",
      name: article.author,
      url: siteUrl,
    },
    publisher: {
      "@type": "Person",
      name: siteConfig.name,
      url: siteUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": article.canonicalUrl,
    },
    keywords: article.tags.join(", "),
    articleSection: article.category,
  };
}

export function breadcrumbJsonLd(article: Article) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Articles",
        item: `${siteUrl}/articles`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: article.canonicalUrl,
      },
    ],
  };
}

export function articlesCollectionJsonLd(articles: ArticleSummary[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Articles",
    description: "Original articles from Donye Hamilton on technology, AI, entrepreneurship, leadership, business, marketing, productivity, and personal development.",
    url: `${siteUrl}/articles`,
    mainEntity: articles.map((article) => ({
      "@type": "Article",
      headline: article.title,
      url: article.canonicalUrl,
      datePublished: article.date,
      author: {
        "@type": "Person",
        name: article.author,
      },
    })),
  };
}
