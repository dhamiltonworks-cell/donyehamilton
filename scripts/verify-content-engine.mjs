import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";

const root = process.cwd();
const requiredFiles = [
  "src/content/articles/.gitkeep",
  "content/articles/drafts/.gitkeep",
  "content/articles/published/.gitkeep",
  "content/templates/article.mdx",
  "content/README.md",
  "src/lib/articles.ts",
  "src/app/articles/page.tsx",
  "src/app/articles/[slug]/page.tsx",
  "src/components/ArticlesIndex.tsx",
  "scripts/content-engine.mjs",
];

const requiredArticleExports = [
  "ARTICLE_FRONTMATTER_FIELDS",
  "ARTICLES_DIRECTORY",
  "DRAFT_ARTICLES_DIRECTORY",
  "getAllArticles",
  "getDraftArticles",
  "getArticleBySlug",
  "getFeaturedArticles",
  "getRelatedArticles",
  "getAdjacentArticles",
  "getArticleTableOfContents",
  "articleToJsonLd",
  "faqJsonLd",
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
for (const script of ["content:validate", "content:draft", "content:publish", "test:content-engine"]) {
  if (!packageJson.scripts?.[script]) {
    throw new Error(`package.json must include script ${script}`);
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
]) {
  if (!articleLib.includes(`"${field}"`)) {
    throw new Error(`ARTICLE_FRONTMATTER_FIELDS must include ${field}`);
  }
}

const draftsDir = join(root, "content/articles/drafts");
const publishedDir = join(root, "content/articles/published");
const draftFiles = readdirSync(draftsDir).filter((file) => file.endsWith(".mdx") || file.endsWith(".md"));
const publishedFiles = readdirSync(publishedDir).filter((file) => file.endsWith(".mdx") || file.endsWith(".md"));
const totalArticleFiles = draftFiles.length + publishedFiles.length;
if (totalArticleFiles !== 10) {
  throw new Error(`Expected exactly 10 article files across review drafts and published articles, found ${totalArticleFiles}`);
}
if (publishedFiles.length < 1) {
  throw new Error("Expected the approved existing article to remain published");
}

for (const file of draftFiles) {
  const parsed = matter(readFileSync(join(draftsDir, file), "utf8"));
  if (parsed.data.draft !== true) throw new Error(`${file} must remain draft: true`);
  for (const field of ["title", "slug", "description", "keywords", "canonical", "featuredImage", "schema", "internalLinks", "externalCitations", "cluster"]) {
    if (parsed.data[field] === undefined) throw new Error(`${file} missing ${field}`);
  }
}

const indexPage = [
  readFileSync(join(root, "src/app/articles/page.tsx"), "utf8"),
  readFileSync(join(root, "src/components/ArticlesIndex.tsx"), "utf8"),
].join("\n");
for (const expected of ["Search", "Featured", "Newest", "Category", "readingTime", "tags", "keywords"]) {
  if (!indexPage.includes(expected)) {
    throw new Error(`Article index missing expected UI marker: ${expected}`);
  }
}

const detailPage = readFileSync(join(root, "src/app/articles/[slug]/page.tsx"), "utf8");
if (!detailPage.includes("next-mdx-remote/rsc") || !detailPage.includes("MDXRemote")) {
  throw new Error("Article detail page must render article bodies through MDXRemote, not a custom markdown renderer");
}
for (const expected of ["Table of contents", "Share", "Related", "Previous", "Next", "Back to Articles", "application/ld+json", "faqJsonLd"]) {
  if (!detailPage.includes(expected)) {
    throw new Error(`Article detail page missing expected UI marker: ${expected}`);
  }
}

const sitemap = readFileSync(join(root, "src/app/sitemap.ts"), "utf8");
if (!sitemap.includes("getAllArticles")) {
  throw new Error("Sitemap must include published article URLs from getAllArticles");
}

const workflow = readFileSync(join(root, "content/README.md"), "utf8");
for (const expected of ["approval-gated", "GitHub", "Vercel", "sitemap", "founder approval"]) {
  if (!workflow.includes(expected)) throw new Error(`Publishing workflow missing ${expected}`);
}

console.log("content-engine verification passed");
