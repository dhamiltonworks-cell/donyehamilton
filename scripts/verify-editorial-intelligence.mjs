import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "scripts/editorial-intelligence.mjs",
  "content/reports/content-inventory.json",
  "content/reports/topic-map.json",
  "content/reports/editorial-plan.json",
  "content/reports/refresh-report.json",
  "content/reports/quality-report.json",
  "content/reports/publishing-calendar.json",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing Editorial Intelligence artifact: ${file}`);
  }
}

const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const script of ["editorial:analyze", "test:editorial-intelligence"]) {
  if (!packageJson.scripts?.[script]) {
    throw new Error(`package.json must include ${script}`);
  }
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(join(root, relativePath), "utf8"));
}

const inventory = readJson("content/reports/content-inventory.json");
const topicMap = readJson("content/reports/topic-map.json");
const editorialPlan = readJson("content/reports/editorial-plan.json");
const refreshReport = readJson("content/reports/refresh-report.json");
const qualityReport = readJson("content/reports/quality-report.json");
const calendar = readJson("content/reports/publishing-calendar.json");

if (inventory.schemaVersion !== 1) throw new Error("content-inventory must include schemaVersion 1");
if (!Array.isArray(inventory.articles) || inventory.articles.length < 10) throw new Error("content-inventory must catalog all draft/published articles");
for (const article of inventory.articles) {
  for (const field of ["title", "slug", "status", "publishDate", "lastUpdated", "category", "cluster", "contentRole", "keywords", "internalLinks", "externalCitations", "schema", "featured", "wordCount", "readability", "metadataCompleteness"]) {
    if (!(field in article)) throw new Error(`inventory article ${article.slug ?? "unknown"} missing ${field}`);
  }
}
const statuses = new Set(inventory.articles.map((article) => article.status));
if (!statuses.has("draft")) throw new Error("inventory must include draft articles");
if (inventory.articles.some((article) => article.status === "published")) throw new Error("Phase 4 should not create published articles");

if (!topicMap.graph || !Array.isArray(topicMap.graph.nodes) || !Array.isArray(topicMap.graph.edges)) throw new Error("topic-map must include visualizable graph nodes/edges");
for (const field of ["orphanContent", "weakClusters", "duplicateTopics", "overlappingArticles", "missingSupportingArticles"]) {
  if (!Array.isArray(topicMap[field])) throw new Error(`topic-map missing ${field}`);
}

if (!Array.isArray(editorialPlan.recommendations) || editorialPlan.recommendations.length < 5) throw new Error("editorial-plan must include recommendations");
for (const recommendation of editorialPlan.recommendations) {
  for (const field of ["type", "priority", "reason", "expectedSeoImpact", "supportingCluster", "suggestedKeywords", "estimatedEffort"]) {
    if (!(field in recommendation)) throw new Error(`recommendation missing ${field}`);
  }
}
if (!editorialPlan.searchConsole || !["available", "unavailable"].includes(editorialPlan.searchConsole.status)) throw new Error("editorial-plan must record Search Console status/fallback");
if (!editorialPlan.searchConsoleIntelligence) throw new Error("editorial-plan must include Search Console intelligence fallback");
for (const field of ["pagesToImprove", "keywordsToTarget", "articlesToExpand", "pagesNeedingBetterTitles", "pagesNeedingBetterMetaDescriptions"]) {
  if (!Array.isArray(editorialPlan.searchConsoleIntelligence[field])) throw new Error(`Search Console intelligence missing ${field}`);
}

if (!Array.isArray(refreshReport.items)) throw new Error("refresh-report must include items array");
for (const item of refreshReport.items) {
  for (const field of ["slug", "status", "priority", "reasons", "recommendedActions"]) {
    if (!(field in item)) throw new Error(`refresh item missing ${field}`);
  }
}

if (!Array.isArray(qualityReport.articles)) throw new Error("quality-report must include articles array");
for (const article of qualityReport.articles) {
  for (const metric of ["metadataCompleteness", "schemaCompleteness", "internalLinkingQuality", "readability", "topicalCoverage", "keywordCoverage", "contentStructure", "mediaCompleteness", "freshness", "editorialCompleteness"]) {
    if (!article.metrics?.[metric]) throw new Error(`quality metrics for ${article.slug} missing ${metric}`);
    if ("score" in article.metrics[metric]) throw new Error(`quality metric ${metric} must not use arbitrary score fields`);
  }
}

for (const field of ["weekly", "monthly", "quarterlyRoadmap", "filters"]) {
  if (!(field in calendar)) throw new Error(`publishing-calendar missing ${field}`);
}
if (!Array.isArray(calendar.weekly) || !Array.isArray(calendar.monthly) || !Array.isArray(calendar.quarterlyRoadmap)) {
  throw new Error("publishing-calendar schedules must be arrays");
}

const pillar = inventory.articles.find((article) => article.slug === "how-ai-is-changing-personal-branding");
if (!pillar) throw new Error("flagship pillar draft must be in inventory");
if (pillar.contentRole !== "pillar") throw new Error("flagship article must be identified as pillar content");
if (!pillar.founderReview) throw new Error("Founder Review must be generated for each article");
for (const field of ["executiveSummary", "targetAudience", "searchIntent", "primaryKeyword", "secondaryKeywords", "whyThisArticleMatters", "suggestedImprovements", "personalStoriesToAdd", "founderExperienceOpportunities", "factualClaimsToVerify"]) {
  if (!(field in pillar.founderReview)) throw new Error(`Founder Review missing ${field}`);
}

console.log("editorial-intelligence verification passed");
