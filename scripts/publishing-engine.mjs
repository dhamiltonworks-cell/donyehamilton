#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import matter from "gray-matter";

const root = process.cwd();
const contentRoot = join(root, "content");
const draftsDir = join(contentRoot, "articles", "drafts");
const publishedDir = join(contentRoot, "articles", "published");
const reportsDir = join(contentRoot, "publishing");
const knowledgeDir = join(contentRoot, "knowledge");
const editorialReportsDir = join(contentRoot, "reports");
const generatedAt = process.env.PUBLISHING_ENGINE_DATE || "2026-07-31";
const siteUrl = "https://donyehamilton.com";

function ensureDirs() {
  mkdirSync(draftsDir, { recursive: true });
  mkdirSync(publishedDir, { recursive: true });
  mkdirSync(reportsDir, { recursive: true });
}

function readJsonIfExists(path, fallback) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(fileName, data) {
  writeFileSync(join(reportsDir, fileName), `${JSON.stringify(data, null, 2)}\n`);
}

function articleFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((file) => file.endsWith(".md") || file.endsWith(".mdx")).sort().map((file) => join(dir, file));
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeLinks(value) {
  return toArray(value).map((item) => {
    if (typeof item === "string") return { label: item, url: item };
    return { label: String(item?.label ?? item?.title ?? item?.url ?? ""), url: String(item?.url ?? item?.href ?? "") };
  }).filter((item) => item.label && item.url);
}

function words(content) {
  return content.replace(/```[\s\S]*?```/g, " ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[#>*_`~\-|]/g, " ").match(/\b[A-Za-z0-9][A-Za-z0-9']*\b/g) ?? [];
}

function readArticle(file, status) {
  const parsed = matter(readFileSync(file, "utf8"));
  return {
    file: file.replace(`${root}/`, ""),
    status,
    title: parsed.data.title ?? "",
    slug: parsed.data.slug ?? basename(file).replace(/\.mdx?$/, ""),
    description: parsed.data.description ?? "",
    seoTitle: parsed.data.seoTitle ?? parsed.data.title ?? "",
    seoDescription: parsed.data.seoDescription ?? parsed.data.description ?? "",
    keywords: toArray(parsed.data.keywords),
    author: parsed.data.author ?? "",
    date: parsed.data.date ?? "",
    updated: parsed.data.updated ?? "",
    category: parsed.data.category ?? "",
    tags: toArray(parsed.data.tags),
    canonical: parsed.data.canonical ?? parsed.data.canonicalUrl ?? "",
    featuredImage: parsed.data.featuredImage ?? parsed.data.coverImage ?? "",
    featuredImageAlt: parsed.data.featuredImageAlt ?? "",
    featuredImagePrompt: parsed.data.featuredImagePrompt ?? "",
    draft: parsed.data.draft,
    featured: parsed.data.featured,
    schema: parsed.data.schema ?? {},
    internalLinks: normalizeLinks(parsed.data.internalLinks),
    externalCitations: normalizeLinks(parsed.data.externalCitations),
    cluster: parsed.data.cluster ?? "",
    pillar: parsed.data.pillar,
    wordCount: words(parsed.content).length,
    body: parsed.content,
  };
}

function loadArticles() {
  return [
    ...articleFiles(draftsDir).map((file) => readArticle(file, "draft")),
    ...articleFiles(publishedDir).map((file) => readArticle(file, "published")),
  ].sort((a, b) => a.slug.localeCompare(b.slug));
}

function categoriesFromEditorialReports() {
  const inventory = readJsonIfExists(join(editorialReportsDir, "content-inventory.json"), { articles: [] });
  return new Set((inventory.articles ?? []).map((article) => article.category).filter(Boolean));
}

function knowledgeContext() {
  const summary = readJsonIfExists(join(knowledgeDir, "knowledge-summary.json"), null);
  const base = readJsonIfExists(join(knowledgeDir, "knowledge-base.json"), { entries: [] });
  const verification = readJsonIfExists(join(knowledgeDir, "verification-report.json"), { claims: [], summary: {} });
  return {
    available: Boolean(summary),
    summary,
    entries: base.entries ?? [],
    verification,
    categories: new Set((base.entries ?? []).map((entry) => entry.category).filter(Boolean)),
  };
}

function checkArticle(article, allSlugs, editorialCategories, knowledge) {
  const expectedCanonical = `${siteUrl}/articles/${article.slug}`;
  const checks = [
    { id: "frontmatter", label: "Draft frontmatter", passed: Boolean(article.title && article.slug && article.description && article.author && article.date && article.updated && article.category && Array.isArray(article.keywords) && article.keywords.length > 0), detail: "Required article metadata fields are present." },
    { id: "metadata", label: "Metadata", passed: Boolean(article.seoTitle && article.seoDescription && article.seoTitle.length <= 70 && article.seoDescription.length <= 170), detail: "SEO title and description are present and length-aware." },
    { id: "structuredData", label: "Structured data", passed: Boolean(article.schema?.articleType && Array.isArray(article.schema?.faq) && article.schema.faq.length > 0), detail: "Article schema and FAQ schema are present." },
    { id: "internalLinks", label: "Required internal links", passed: article.internalLinks.length >= 3 && article.internalLinks.every((link) => link.url.startsWith("/articles/")), detail: "Internal article links are present and use site article paths." },
    { id: "featuredImage", label: "Featured image references", passed: Boolean(article.featuredImage && article.featuredImageAlt && (article.featuredImage.startsWith("/") || article.featuredImage.startsWith("https://"))), detail: "Featured image and alt text are present." },
    { id: "canonicalUrls", label: "Canonical URL", passed: article.canonical === expectedCanonical, detail: `Expected canonical ${expectedCanonical}.` },
    { id: "slugUniqueness", label: "Slug uniqueness", passed: allSlugs.filter((slug) => slug === article.slug).length === 1, detail: "Slug is unique across draft and published articles." },
    { id: "categoryConsistency", label: "Category consistency", passed: editorialCategories.size === 0 || editorialCategories.has(article.category), detail: "Category appears in Editorial Intelligence inventory." },
    { id: "knowledgeReferences", label: "Knowledge references", passed: knowledge.available && (knowledge.categories.has(article.category) || article.tags.some((tag) => knowledge.categories.has(tag)) || article.keywords.some((keyword) => knowledge.entries.some((entry) => entry.tags?.some((tag) => keyword.toLowerCase().includes(String(tag).toLowerCase()))))), detail: "Article category, tags, or keywords connect to Knowledge Engine entries." },
    { id: "editorialApproval", label: "Founder/editorial approval", passed: false, detail: "Founder approval has not been granted in Phase 6. Publishing remains blocked." },
  ];
  const passedCount = checks.filter((check) => check.passed).length;
  const readinessScore = Math.round((passedCount / checks.length) * 100);
  return {
    slug: article.slug,
    title: article.title,
    status: article.status,
    wordCount: article.wordCount,
    readinessScore,
    canPublish: false,
    founderApproval: {
      status: "required",
      requiredBefore: ["move draft to published", "commit publish change", "push branch", "create pull request", "deploy", "request Search Console indexing", "post to social media"],
    },
    checks,
    blockers: checks.filter((check) => !check.passed).map((check) => ({ id: check.id, label: check.label, detail: check.detail })),
  };
}

function summarizeChecks(articleReports) {
  const ids = ["frontmatter", "metadata", "structuredData", "internalLinks", "featuredImage", "canonicalUrls", "slugUniqueness", "categoryConsistency", "knowledgeReferences", "editorialApproval"];
  return ids.map((id) => {
    const checks = articleReports.map((article) => article.checks.find((check) => check.id === id)).filter(Boolean);
    return {
      id,
      passed: checks.filter((check) => check.passed).length,
      failed: checks.filter((check) => !check.passed).length,
      status: checks.every((check) => check.passed) ? "pass" : "blocked_or_needs_review",
    };
  });
}

function primaryArticle(articles) {
  return articles.find((article) => article.slug === "how-ai-is-changing-personal-branding") ?? articles[0];
}

function buildSocialPackage(article) {
  const url = `${siteUrl}/articles/${article.slug}`;
  const baseLong = `${article.title}\n\n${article.description}\n\nThe full article is prepared for founder approval first. Once approved, it can become part of the DonyeHamilton.com source-of-record content system.\n\nRead it here after approval: ${url}`;
  const baseShort = `${article.title}: ${article.description} ${url}`;
  const hashtags = ["#PersonalBranding", "#AI", "#Founders", "#SEO", "#ContentStrategy"];
  return {
    article: { slug: article.slug, title: article.title, canonical: url },
    automaticPosting: false,
    approvalRequiredBeforePosting: true,
    platforms: {
      linkedin: { longVersion: baseLong, shortVersion: baseShort, hashtags, cta: "Read the full founder note after approval.", platformOptimization: "Founder-led, educational, paragraph-based, with a clear lesson and no clickbait." },
      x: { longVersion: `${article.title}\n\nAI makes content easier. Trust still has to be earned.\n\nDraft is ready for founder approval before publication.\n${url}`, shortVersion: `${article.title}\n\nDraft ready for founder approval. ${url}`, hashtags: ["#AI", "#PersonalBranding", "#Founders"], cta: "Read after approval.", platformOptimization: "Short lines, strong hook, compressed insight, no auto-posting." },
      facebook: { longVersion: baseLong, shortVersion: baseShort, hashtags, cta: "Read the article once it is approved and live.", platformOptimization: "Warm explanatory copy with a founder perspective and clear context." },
      instagram: { longVersion: `${article.title}\n\n${article.description}\n\nThis can be turned into a carousel after founder approval.`, shortVersion: `${article.title}\n\nCarousel-ready after approval.`, hashtags, cta: "Link in bio after approval.", platformOptimization: "Carousel-friendly hook, concise caption, visual-first CTA." },
      threads: { longVersion: `${article.title}\n\n${article.description}\n\nPrepared locally. Founder approval required before publishing or posting.`, shortVersion: `${article.title}. Founder-approved publishing only.`, hashtags: ["#AI", "#Founders", "#Brand"], cta: "Follow for the full article after approval.", platformOptimization: "Conversational and concise, built for replies and discussion." },
    },
  };
}

function buildMediaPackage(article) {
  const featuredPrompt = article.featuredImagePrompt || `Premium editorial image for ${article.title}, founder-led AI/content strategy, clean dark interface, subtle network lines, no text, no logos.`;
  return {
    article: { slug: article.slug, title: article.title },
    featuredImagePrompt: featuredPrompt,
    openGraphImagePrompt: `${featuredPrompt} Compose for Open Graph 1200x630, strong subject on left, negative space for title overlay, no actual text rendered.`,
    socialPreviewPrompt: `${featuredPrompt} Adapt into a high-contrast social preview suitable for LinkedIn, X, Facebook, Instagram, and Threads.`,
    altText: article.featuredImageAlt || `${article.title} editorial image for DonyeHamilton.com`,
    thumbnailRecommendations: ["16:9 hero image for article header", "1200x630 Open Graph crop", "1:1 social thumbnail crop", "9:16 vertical story/reel crop"],
    imageMetadata: { recommendedFormats: ["webp", "png"], minimumWidth: 1200, minimumHeight: 630, safeArea: "Keep important subject centered with no required text baked into image.", approvalRequired: true },
  };
}

function buildDeploymentPlan(article) {
  return {
    schemaVersion: 1,
    generatedAt,
    article: { slug: article.slug, title: article.title },
    productionActionsExecuted: false,
    approvalRequired: true,
    steps: [
      { id: "gitCommit", name: "Create local publish commit", execute: false, commandTemplate: `git add content src scripts package.json && git commit -m "content: publish ${article.slug}"`, approvalRequired: true },
      { id: "gitPush", name: "Push feature branch", execute: false, commandTemplate: "git push -u origin HEAD", approvalRequired: true },
      { id: "pullRequest", name: "Create GitHub Pull Request", execute: false, commandTemplate: `gh pr create --title "content: publish ${article.slug}" --body "Founder-approved publish package."`, approvalRequired: true },
      { id: "vercelDeployment", name: "Allow Vercel deployment after merge", execute: false, commandTemplate: "Vercel deploys from GitHub after approved merge", approvalRequired: true },
      { id: "deploymentVerification", name: "Verify live URL, sitemap, metadata, canonical, structured data", execute: false, commandTemplate: `curl -I ${siteUrl}/articles/${article.slug} && curl -s ${siteUrl}/sitemap.xml`, approvalRequired: true },
      { id: "rollbackPlan", name: "Rollback if deployment fails", execute: false, commandTemplate: "revert publish commit or restore article to draft, redeploy previous known-good commit, re-check live URL and sitemap", approvalRequired: true },
    ],
    rollbackPlan: ["Stop distribution", "Revert publish commit or move article back to drafts", "Open corrective PR", "Verify prior live route and sitemap", "Record incident in publish history"],
  };
}

function buildIndexingPlan(article) {
  const googleTokenKnownPaths = ["/root/.hermes/google_token.json", "content/search-console/search-console-data.json", "content/reports/search-console-data.json"];
  return {
    schemaVersion: 1,
    generatedAt,
    article: { slug: article.slug, title: article.title, canonical: `${siteUrl}/articles/${article.slug}` },
    productionActionsExecuted: false,
    credentials: { status: "unavailable", reason: "No Search Console credential/report is stored in this repository. Future indexing requests should fail gracefully until credentials are configured.", expectedCredentialOrReportPaths: googleTokenKnownPaths },
    capabilities: {
      requestIndexing: { supported: true, executeNow: false, requires: ["founder approval", "published live URL", "Search Console credentials"] },
      checkIndexingStatus: { supported: true, executeNow: false, requires: ["published live URL", "Search Console credentials or report"] },
      sitemapVerification: { supported: true, executeNow: false, sitemapUrl: `${siteUrl}/sitemap.xml` },
      indexingHistory: { supported: true, executeNow: false, historyFile: "content/publishing/publish-history.json" },
      indexingReports: { supported: true, executeNow: false, reportFile: "content/publishing/indexing-plan.json" },
    },
    futureWorkflow: ["Confirm article is founder-approved and live", "Verify sitemap contains canonical URL", "Request indexing through Search Console", "Record indexing request timestamp", "Track status in publish history"],
  };
}

function buildApprovalReport(article, articleReports, knowledge) {
  const target = articleReports.find((item) => item.slug === article.slug) ?? articleReports[0];
  return {
    schemaVersion: 1,
    generatedAt,
    article: { slug: article.slug, title: article.title, status: article.status },
    productionActionsBlocked: true,
    founderApprovalRequired: true,
    executiveSummary: `${article.title} is prepared as a draft-only publish candidate. It has a readiness score of ${target.readinessScore}/100 and cannot advance until founder approval is granted.`,
    seoChecklist: target.checks.filter((check) => ["metadata", "canonicalUrls", "slugUniqueness", "categoryConsistency"].includes(check.id)),
    metadataSummary: { title: article.title, seoTitle: article.seoTitle, description: article.description, seoDescription: article.seoDescription, canonical: article.canonical, keywords: article.keywords },
    internalLinkSummary: { count: article.internalLinks.length, links: article.internalLinks },
    externalCitationSummary: { count: article.externalCitations.length, citations: article.externalCitations, note: "Citations remain suggestions unless live-verified before publishing." },
    structuredDataSummary: { articleType: article.schema?.articleType ?? null, faqCount: article.schema?.faq?.length ?? 0, hasFaqSchema: Array.isArray(article.schema?.faq) && article.schema.faq.length > 0 },
    knowledgeVerificationSummary: { knowledgeAvailable: knowledge.available, verificationCounts: knowledge.verification?.summary ?? {}, relatedKnowledgeCategories: [...knowledge.categories].filter((category) => category === article.category || article.tags.includes(category)) },
    publishReadinessReport: target,
    requiredApprovalStatement: "Founder approval must be explicit before moving any draft to published, committing a publish package, pushing, creating a PR, deploying, requesting indexing, or posting social content.",
  };
}

function buildPublishHistory(articles) {
  const published = articles.filter((article) => article.status === "published");
  return {
    schemaVersion: 1,
    generatedAt,
    publishedArticlesCount: published.length,
    events: [],
    note: "No publish events have occurred in Phase 6. Future approved publishes should append publish, deployment, indexing, and rollback events here.",
  };
}

function main() {
  ensureDirs();
  const articles = loadArticles();
  const allSlugs = articles.map((article) => article.slug);
  const editorialCategories = categoriesFromEditorialReports();
  const knowledge = knowledgeContext();
  const articleReports = articles.map((article) => checkArticle(article, allSlugs, editorialCategories, knowledge));
  const averageScore = Math.round(articleReports.reduce((sum, article) => sum + article.readinessScore, 0) / Math.max(articleReports.length, 1));
  const selectedArticle = primaryArticle(articles);

  const pipeline = {
    schemaVersion: 1,
    generatedAt,
    phase: "Phase 6 - Publishing & Distribution Engine",
    productionActionsExecuted: false,
    publishActionsEnabled: false,
    approvalGate: { founderApprovalRequired: true, status: "required", noPublishWithoutApproval: true },
    validationChecks: summarizeChecks(articleReports),
    workflow: ["draft validation", "founder approval report", "publish readiness report", "deployment plan", "indexing plan", "social package", "media package", "publish history"],
    reportDirectory: "content/publishing",
  };
  const readiness = { schemaVersion: 1, generatedAt, publishReadinessScore: averageScore, productionActionsExecuted: false, articles: articleReports };
  const deployment = buildDeploymentPlan(selectedArticle);
  const indexing = buildIndexingPlan(selectedArticle);
  const social = buildSocialPackage(selectedArticle);
  const media = buildMediaPackage(selectedArticle);
  const history = buildPublishHistory(articles);
  const approval = buildApprovalReport(selectedArticle, articleReports, knowledge);

  writeJson("publishing-pipeline.json", pipeline);
  writeJson("publish-readiness.json", readiness);
  writeJson("deployment-plan.json", deployment);
  writeJson("indexing-plan.json", indexing);
  writeJson("social-package.json", social);
  writeJson("media-package.json", media);
  writeJson("publish-history.json", history);
  writeJson("approval-report.json", approval);

  console.log("Publishing & Distribution reports generated");
  console.log(`articles=${articles.length}`);
  console.log(`readiness_score=${averageScore}`);
  console.log("production_actions_executed=false");
}

main();
