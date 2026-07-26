import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/content/articles/.gitkeep",
  "src/lib/articles.ts",
  "src/app/articles/page.tsx",
  "src/app/articles/[slug]/page.tsx",
  "src/components/ArticlesIndex.tsx",
];

const requiredArticleExports = [
  "ARTICLE_FRONTMATTER_FIELDS",
  "getAllArticles",
  "getArticleBySlug",
  "getFeaturedArticles",
  "getRelatedArticles",
  "getAdjacentArticles",
  "getArticleTableOfContents",
  "articleToJsonLd",
  "breadcrumbJsonLd",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing required content engine file: ${file}`);
  }
}

const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const dependency of ["gray-matter", "next-mdx-remote", "reading-time"]) {
  if (!packageJson.dependencies?.[dependency]) {
    throw new Error(`package.json must include ${dependency}`);
  }
}

const articleLib = readFileSync(join(root, "src/lib/articles.ts"), "utf8");
for (const dependency of ["gray-matter", "reading-time"]) {
  if (!articleLib.includes(dependency)) {
    throw new Error(`src/lib/articles.ts must use ${dependency} for scalable MDX frontmatter support`);
  }
}

for (const symbol of requiredArticleExports) {
  if (!articleLib.includes("export") || !articleLib.includes(symbol)) {
    throw new Error(`src/lib/articles.ts must export ${symbol}`);
  }
}

for (const field of [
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
]) {
  if (!articleLib.includes(`"${field}"`)) {
    throw new Error(`ARTICLE_FRONTMATTER_FIELDS must include ${field}`);
  }
}

const indexPage = [
  readFileSync(join(root, "src/app/articles/page.tsx"), "utf8"),
  readFileSync(join(root, "src/components/ArticlesIndex.tsx"), "utf8"),
].join("\n");
for (const expected of ["Search", "Featured", "Newest", "Category", "readingTime", "tags"]) {
  if (!indexPage.includes(expected)) {
    throw new Error(`Article index missing expected UI marker: ${expected}`);
  }
}

const detailPage = readFileSync(join(root, "src/app/articles/[slug]/page.tsx"), "utf8");
if (!detailPage.includes("next-mdx-remote/rsc") || !detailPage.includes("MDXRemote")) {
  throw new Error("Article detail page must render article bodies through MDXRemote, not a custom markdown renderer");
}
for (const expected of ["Table of contents", "Share", "Related", "Previous", "Next", "Back to Articles", "application/ld+json"]) {
  if (!detailPage.includes(expected)) {
    throw new Error(`Article detail page missing expected UI marker: ${expected}`);
  }
}

const sitemap = readFileSync(join(root, "src/app/sitemap.ts"), "utf8");
if (!sitemap.includes("getAllArticles")) {
  throw new Error("Sitemap must include article URLs from getAllArticles");
}

console.log("content-engine verification passed");
