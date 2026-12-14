import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import matter from "gray-matter";
import readingTime from "reading-time";
import { personJsonLd, siteConfig, siteUrl } from "@/lib/site";

export const LEGACY_ARTICLES_DIRECTORY = path.join(process.cwd(), "src/content/articles");
export const CONTENT_DIRECTORY = path.join(process.cwd(), "content");
export const ARTICLES_DIRECTORY = path.join(CONTENT_DIRECTORY, "articles/published");
export const DRAFT_ARTICLES_DIRECTORY = path.join(CONTENT_DIRECTORY, "articles/drafts");

export const ARTICLE_FRONTMATTER_FIELDS = [
  "title",
  "description",
  "slug",
  "date",
  "updated",
  "author",
  "category",
  "tags",
  "keywords",
  "featured",
  "draft",
  "readingTime",
  "coverImage",
  "featuredImage",
  "featuredImageAlt",
  "canonical",
  "canonicalUrl",
  "seoTitle",
  "seoDescription",
  "schema",
  "internalLinks",
  "externalCitations",
  "cluster",
  "pillar",
] as const;

export type ArticleFrontmatterField = (typeof ARTICLE_FRONTMATTER_FIELDS)[number];

export type ArticleFaqItem = {
  question: string;
  answer: string;
};

export type ArticleSchema = {
  faq: ArticleFaqItem[];
  articleType: "Article" | "BlogPosting" | "NewsArticle";
};

export type ArticleLink = {
  label: string;
  url: string;
};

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
  keywords: string[];
  featured: boolean;
  draft: boolean;
  readingTime: string;
  coverImage: string;
  featuredImage: string;
  featuredImageAlt: string;
  canonical: string;
  canonicalUrl: string;
  seoTitle: string;
  seoDescription: string;
  schema: ArticleSchema;
  internalLinks: ArticleLink[];
  externalCitations: ArticleLink[];
  cluster: string;
  pillar: boolean;
};

export type Article = ArticleFrontmatter & {
  content: string;
  excerpt: string;
  url: string;
  sourcePath: string;
  tableOfContents: TableOfContentsItem[];
};

export type ArticleSummary = Omit<Article, "content" | "sourcePath">;

function ensureContentDirectories() {
  for (const directory of [ARTICLES_DIRECTORY, DRAFT_ARTICLES_DIRECTORY, LEGACY_ARTICLES_DIRECTORY]) {
    if (!fs.existsSync(directory)) {
      fs.mkdirSync(directory, { recursive: true });
    }
  }
}

function articleSourceDirectories() {
  ensureContentDirectories();
  return [ARTICLES_DIRECTORY, LEGACY_ARTICLES_DIRECTORY];
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildExcerpt(content: string, fallback: string) {
  const plain = content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[`*_>#-]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return plain ? `${plain.slice(0, 154)}${plain.length > 154 ? "..." : ""}` : fallback;
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String).filter(Boolean) : [];
}

function toArticleLinks(value: unknown): ArticleLink[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (typeof item === "string") return { label: item, url: item };
      if (item && typeof item === "object") {
        const candidate = item as Record<string, unknown>;
        return {
          label: String(candidate.label ?? candidate.title ?? candidate.url ?? ""),
          url: String(candidate.url ?? candidate.href ?? ""),
        };
      }
      return { label: "", url: "" };
    })
    .filter((item) => item.label && item.url);
}

function normalizeFaq(value: unknown): ArticleFaqItem[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object") return { question: "", answer: "" };
      const candidate = item as Record<string, unknown>;
      return {
        question: String(candidate.question ?? ""),
        answer: String(candidate.answer ?? ""),
      };
    })
    .filter((item) => item.question && item.answer);
}

function normalizeSchema(value: unknown): ArticleSchema {
  const schema = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const articleType = String(schema.articleType ?? "Article");

  return {
    faq: normalizeFaq(schema.faq),
    articleType: articleType === "BlogPosting" || articleType === "NewsArticle" ? articleType : "Article",
  };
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
  const tags = toStringArray(data.tags);
  const keywords = toStringArray(data.keywords).length ? toStringArray(data.keywords) : tags;
  const featured = Boolean(data.featured ?? false);
  const draft = Boolean(data.draft ?? false);
  const readingTimeLabel = readingTime(content).text.replace(" read", "");
  const readingTimeValue = readingTimeLabel.endsWith("min") ? `${readingTimeLabel} read` : readingTime(content).text;
  const readingTimeText = String(data.readingTime ?? readingTimeValue);
  const featuredImage = String(data.featuredImage ?? data.coverImage ?? siteConfig.socialPreviewImage);
  const coverImage = String(data.coverImage ?? featuredImage);
  const featuredImageAlt = String(data.featuredImageAlt ?? title);
  const canonical = String(data.canonical ?? data.canonicalUrl ?? `${siteUrl}/articles/${slug}`);
  const canonicalUrl = String(data.canonicalUrl ?? canonical);
  const seoTitle = String(data.seoTitle ?? `${title} | ${siteConfig.name}`);
  const seoDescription = String(data.seoDescription ?? description);
  const schema = normalizeSchema(data.schema);
  const internalLinks = toArticleLinks(data.internalLinks);
  const externalCitations = toArticleLinks(data.externalCitations);
  const cluster = String(data.cluster ?? category);
  const pillar = Boolean(data.pillar ?? false);

  return {
    title,
    description,
    slug,
    date,
    updated,
    author,
    category,
    tags,
    keywords,
    featured,
    draft,
    readingTime: readingTimeText,
    coverImage,
    featuredImage,
    featuredImageAlt,
    canonical,
    canonicalUrl,
    seoTitle,
    seoDescription,
    schema,
    internalLinks,
    externalCitations,
    cluster,
    pillar,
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

function readArticleFile(directory: string, filename: string): Article {
  const sourcePath = path.join(directory, filename);
  const source = fs.readFileSync(sourcePath, "utf8");
  const parsed = matter(source);
  const frontmatter = normalizeFrontmatter(parsed.data, parsed.content, filename);
  const url = `/articles/${frontmatter.slug}`;

  return {
    ...frontmatter,
    content: parsed.content,
    excerpt: buildExcerpt(parsed.content, frontmatter.description),
    url,
    sourcePath,
    tableOfContents: getArticleTableOfContents(parsed.content),
  };
}

export function getAllArticles(): Article[] {
  const seen = new Set<string>();
  const articles: Article[] = [];

  for (const directory of articleSourceDirectories()) {
    for (const filename of fs.readdirSync(directory).filter((item) => item.endsWith(".mdx") || item.endsWith(".md"))) {
      const article = readArticleFile(directory, filename);
      if (article.draft || seen.has(article.slug)) continue;
      seen.add(article.slug);
      articles.push(article);
    }
  }

  return articles.sort((left, right) => Date.parse(right.date) - Date.parse(left.date));
}

export function getDraftArticles(): Article[] {
  ensureContentDirectories();

  return fs
    .readdirSync(DRAFT_ARTICLES_DIRECTORY)
    .filter((filename) => filename.endsWith(".mdx") || filename.endsWith(".md"))
    .map((filename) => readArticleFile(DRAFT_ARTICLES_DIRECTORY, filename))
    .sort((left, right) => Date.parse(right.updated) - Date.parse(left.updated));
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
        candidate.tags.filter((tag) => article.tags.includes(tag)).length +
        candidate.keywords.filter((keyword) => article.keywords.includes(keyword)).length,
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
  const { content, sourcePath, ...summary } = article;
  void content;
  void sourcePath;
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
    title: {
      absolute: article.seoTitle,
    },
    description: article.seoDescription,
    keywords: article.keywords,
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
          alt: article.featuredImageAlt,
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
    "@type": article.schema.articleType,
    headline: article.title,
    description: article.description,
    image,
    datePublished: article.date,
    dateModified: article.updated,
    author: {
      "@type": "Person",
      ...(article.author === "Donye Hamilton" || article.author === siteConfig.name
        ? { "@id": personJsonLd["@id"], name: siteConfig.name, url: siteUrl }
        : { name: article.author }),
    },
    publisher: {
      "@type": "Person",
      "@id": personJsonLd["@id"],
      name: siteConfig.name,
      url: siteUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": article.canonicalUrl,
    },
    keywords: article.keywords.join(", "),
    articleSection: article.category,
  };
}

export function faqJsonLd(article: Article) {
  if (!article.schema.faq.length) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: article.schema.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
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
    description: "Articles by Donye Hamilton on AI, founder systems, 4SCRN, personal branding, entrepreneurship, and building practical technology with trust.",
    url: `${siteUrl}/articles`,
    mainEntity: articles.map((article) => ({
      "@type": article.schema.articleType,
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
