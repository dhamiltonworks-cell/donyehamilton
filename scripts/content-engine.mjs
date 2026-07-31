#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import matter from "gray-matter";

const root = process.cwd();
const contentRoot = join(root, "content");
const draftsDir = join(contentRoot, "articles", "drafts");
const publishedDir = join(contentRoot, "articles", "published");
const imagesDir = join(contentRoot, "images");
const clustersDir = join(contentRoot, "clusters");
const templatesDir = join(contentRoot, "templates");
const reportsDir = join(contentRoot, "reports");
const knowledgeDir = join(contentRoot, "knowledge");
const knowledgeSummaryFile = join(knowledgeDir, "knowledge-summary.json");

const requiredFields = [
  "title",
  "slug",
  "description",
  "keywords",
  "author",
  "date",
  "updated",
  "category",
  "tags",
  "canonical",
  "featuredImage",
  "featuredImageAlt",
  "draft",
  "featured",
  "schema",
  "internalLinks",
  "externalCitations",
  "cluster",
  "pillar",
];

function ensureDirectories() {
  for (const directory of [draftsDir, publishedDir, imagesDir, clustersDir, templatesDir, reportsDir, knowledgeDir]) {
    mkdirSync(directory, { recursive: true });
  }
}

function loadKnowledgeEngineContext() {
  if (!existsSync(knowledgeSummaryFile)) {
    return {
      status: "unavailable",
      reason: "Knowledge Engine reports are missing. Run npm run knowledge:build before using founder knowledge in future drafts.",
    };
  }
  const summary = JSON.parse(readFileSync(knowledgeSummaryFile, "utf8"));
  return {
    status: "available",
    source: "content/knowledge/knowledge-summary.json",
    reusableFounderKnowledge: summary.contentIntegration?.reuseApprovedFounderKnowledge === true,
    reusableTerminology: summary.contentIntegration?.reuseApprovedTerminology === true,
    verifiedFacts: summary.verificationCounts?.Verified ?? 0,
    researchQueueCount: summary.researchQueueCount ?? 0,
  };
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function articleFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((filename) => filename.endsWith(".md") || filename.endsWith(".mdx"))
    .map((filename) => join(directory, filename));
}

function validateArticle(file, expectedDraftState = null) {
  const parsed = matter(readFileSync(file, "utf8"));
  const errors = [];

  for (const field of requiredFields) {
    if (parsed.data[field] === undefined || parsed.data[field] === null || parsed.data[field] === "") {
      errors.push(`missing frontmatter field: ${field}`);
    }
  }

  if (!Array.isArray(parsed.data.keywords)) errors.push("keywords must be an array");
  if (!Array.isArray(parsed.data.tags)) errors.push("tags must be an array");
  if (!Array.isArray(parsed.data.internalLinks)) errors.push("internalLinks must be an array");
  if (!Array.isArray(parsed.data.externalCitations)) errors.push("externalCitations must be an array");
  if (!parsed.data.schema || typeof parsed.data.schema !== "object") errors.push("schema must be an object");
  if (parsed.data.schema && !Array.isArray(parsed.data.schema.faq)) errors.push("schema.faq must be an array");
  if (parsed.data.schema && !parsed.data.schema.articleType) errors.push("schema.articleType is required");
  if (typeof parsed.data.draft !== "boolean") errors.push("draft must be boolean");
  if (typeof parsed.data.featured !== "boolean") errors.push("featured must be boolean");
  if (typeof parsed.data.pillar !== "boolean") errors.push("pillar must be boolean");
  if (expectedDraftState !== null && parsed.data.draft !== expectedDraftState) {
    errors.push(`draft must be ${expectedDraftState} for ${expectedDraftState ? "draft" : "published"} workflow`);
  }
  if (!parsed.content.trim()) errors.push("article body is empty");
  if ((parsed.content.match(/^##\s+/gm) ?? []).length < 3) errors.push("article body should include at least 3 h2 sections");

  return { file, errors };
}

function validateAll() {
  ensureDirectories();
  const results = [
    ...articleFiles(draftsDir).map((file) => validateArticle(file, true)),
    ...articleFiles(publishedDir).map((file) => validateArticle(file, false)),
  ];
  const failures = results.filter((result) => result.errors.length);

  for (const result of results) {
    console.log(`${result.errors.length ? "FAIL" : "PASS"} ${result.file}`);
    for (const error of result.errors) console.log(`  - ${error}`);
  }

  console.log(`SUMMARY articles=${results.length} pass=${results.length - failures.length} fail=${failures.length}`);
  const knowledgeContext = loadKnowledgeEngineContext();
  console.log(`Knowledge Engine: ${knowledgeContext.status}`);
  if (failures.length) process.exit(1);
}

function createDraft(topic) {
  ensureDirectories();
  if (!topic) throw new Error("Usage: npm run content:draft -- \"Article topic\"");
  const slug = slugify(topic);
  const file = join(draftsDir, `${slug}.mdx`);
  if (existsSync(file)) throw new Error(`Draft already exists: ${file}`);
  const today = new Date().toISOString().slice(0, 10);
  writeFileSync(file, `---\ntitle: "${topic.replaceAll('"', '\\"')}"\nslug: "${slug}"\ndescription: "Draft description to be reviewed before publishing."\nkeywords: []\nauthor: "Donye Hamilton"\ndate: "${today}"\nupdated: "${today}"\ncategory: "Founder Journal"\ntags: []\ncanonical: "https://donyehamilton.com/articles/${slug}"\nfeaturedImage: "/social-preview.svg"\nfeaturedImageAlt: "${topic.replaceAll('"', '\\"')}"\ndraft: true\nfeatured: false\nschema:\n  faq: []\n  articleType: "Article"\ninternalLinks: []\nexternalCitations: []\ncluster: "Founder Journey"\npillar: false\n---\n\n## Working thesis\n\nDraft the core idea here.\n\n## Key points\n\n- Point one\n- Point two\n- Point three\n\n## Review notes\n\nThis file is a draft only. Do not publish until founder approval.\n`);
  console.log(`Created draft: ${file}`);
}

function publishDraft(slug, approved) {
  ensureDirectories();
  if (!slug) throw new Error("Usage: npm run content:publish -- <slug> --approved");
  if (!approved) {
    throw new Error("Publishing is approval-gated. Re-run with --approved only after founder approval.");
  }

  const draftFile = join(draftsDir, `${slug}.mdx`);
  const publishedFile = join(publishedDir, `${slug}.mdx`);
  if (!existsSync(draftFile)) throw new Error(`Draft not found: ${draftFile}`);
  if (existsSync(publishedFile)) throw new Error(`Published file already exists: ${publishedFile}`);

  const parsed = matter(readFileSync(draftFile, "utf8"));
  parsed.data.draft = false;
  parsed.data.updated = new Date().toISOString().slice(0, 10);
  const output = matter.stringify(parsed.content, parsed.data);
  writeFileSync(draftFile, output);
  const validation = validateArticle(draftFile, false);
  if (validation.errors.length) {
    for (const error of validation.errors) console.error(error);
    process.exit(1);
  }
  renameSync(draftFile, publishedFile);

  const commands = [
    ["npm", ["run", "content:validate"]],
    ["npm", ["run", "test:content-engine"]],
    ["npm", ["run", "build"]],
  ];

  for (const [command, args] of commands) {
    const result = spawnSync(command, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }

  console.log(`Published locally: ${publishedFile}`);
  console.log("Next manual steps after approval: create branch, commit, push to GitHub, wait for Vercel, verify live URL and sitemap.");
}

const [, , command, ...args] = process.argv;
ensureDirectories();

if (command === "validate") validateAll();
else if (command === "draft") createDraft(args.join(" ").trim());
else if (command === "publish") publishDraft(args[0], args.includes("--approved"));
else {
  console.log("Usage:");
  console.log("  node scripts/content-engine.mjs validate");
  console.log("  node scripts/content-engine.mjs draft \"Article topic\"");
  console.log("  node scripts/content-engine.mjs publish <slug> --approved");
}
