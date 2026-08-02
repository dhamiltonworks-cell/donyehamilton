import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const reportsDir = join(root, "content", "publishing");
const requiredFiles = [
  "scripts/publishing-engine.mjs",
  "content/publishing/publishing-pipeline.json",
  "content/publishing/publish-readiness.json",
  "content/publishing/deployment-plan.json",
  "content/publishing/indexing-plan.json",
  "content/publishing/social-package.json",
  "content/publishing/media-package.json",
  "content/publishing/publish-history.json",
  "content/publishing/approval-report.json",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing Phase 6 file: ${file}`);
}

const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const script of ["publishing:prepare", "publishing:verify", "test:publishing-engine"]) {
  if (!packageJson.scripts?.[script]) throw new Error(`package.json missing script ${script}`);
}

function readJson(file) {
  return JSON.parse(readFileSync(join(reportsDir, file), "utf8"));
}

const pipeline = readJson("publishing-pipeline.json");
const readiness = readJson("publish-readiness.json");
const deployment = readJson("deployment-plan.json");
const indexing = readJson("indexing-plan.json");
const social = readJson("social-package.json");
const media = readJson("media-package.json");
const history = readJson("publish-history.json");
const approval = readJson("approval-report.json");

if (pipeline.schemaVersion !== 1) throw new Error("publishing-pipeline schemaVersion must be 1");
if (pipeline.productionActionsExecuted !== false) throw new Error("pipeline must record productionActionsExecuted=false");
if (pipeline.approvalGate?.founderApprovalRequired !== true) throw new Error("pipeline must require founder approval");
for (const check of ["frontmatter", "metadata", "structuredData", "internalLinks", "featuredImage", "canonicalUrls", "slugUniqueness", "categoryConsistency", "knowledgeReferences", "editorialApproval"]) {
  if (!pipeline.validationChecks?.some((item) => item.id === check)) throw new Error(`pipeline missing validation check ${check}`);
}

if (typeof readiness.publishReadinessScore !== "number") throw new Error("readiness score must be numeric");
if (readiness.publishReadinessScore < 0 || readiness.publishReadinessScore > 100) throw new Error("readiness score must be 0-100");
if (!Array.isArray(readiness.articles) || readiness.articles.length !== 10) throw new Error("readiness must include 10 draft articles");
for (const article of readiness.articles) {
  if (!article.slug || !article.title) throw new Error("readiness article missing slug/title");
  if (!article.founderApproval || article.founderApproval.status !== "required") throw new Error(`${article.slug} must require founder approval`);
  if (article.canPublish !== false) throw new Error(`${article.slug} must not be publishable during Phase 6`);
}

for (const section of ["executiveSummary", "seoChecklist", "metadataSummary", "internalLinkSummary", "externalCitationSummary", "structuredDataSummary", "knowledgeVerificationSummary", "publishReadinessReport"]) {
  if (!approval[section]) throw new Error(`approval report missing ${section}`);
}
if (approval.productionActionsBlocked !== true) throw new Error("approval report must block production actions");

for (const step of ["gitCommit", "gitPush", "pullRequest", "vercelDeployment", "deploymentVerification", "rollbackPlan"]) {
  if (!deployment.steps?.some((item) => item.id === step && item.execute === false)) throw new Error(`deployment plan missing non-executing step ${step}`);
}

for (const capability of ["requestIndexing", "checkIndexingStatus", "sitemapVerification", "indexingHistory", "indexingReports"]) {
  if (!indexing.capabilities?.[capability]) throw new Error(`indexing plan missing capability ${capability}`);
}
if (!indexing.credentials || !["available", "unavailable"].includes(indexing.credentials.status)) throw new Error("indexing credentials status missing");
if (indexing.productionActionsExecuted !== false) throw new Error("indexing must not execute production actions");

for (const platform of ["linkedin", "x", "facebook", "instagram", "threads"]) {
  if (!social.platforms?.[platform]) throw new Error(`social package missing ${platform}`);
  for (const field of ["longVersion", "shortVersion", "hashtags", "cta", "platformOptimization"]) {
    if (social.platforms[platform][field] === undefined) throw new Error(`${platform} missing ${field}`);
  }
}
if (social.automaticPosting === true) throw new Error("social package must not enable automatic posting");

for (const field of ["featuredImagePrompt", "openGraphImagePrompt", "socialPreviewPrompt", "altText", "thumbnailRecommendations", "imageMetadata"]) {
  if (!media[field]) throw new Error(`media package missing ${field}`);
}

if (!Array.isArray(history.events)) throw new Error("publish history must include events array");
if (typeof history.publishedArticlesCount !== "number" || history.publishedArticlesCount < 0) throw new Error("publish history published article count must be non-negative");

const generatedReports = readdirSync(reportsDir).filter((file) => file.endsWith(".json")).sort();
for (const file of ["approval-report.json", "deployment-plan.json", "indexing-plan.json", "media-package.json", "publish-history.json", "publish-readiness.json", "publishing-pipeline.json", "social-package.json"]) {
  if (!generatedReports.includes(file)) throw new Error(`missing generated report ${file}`);
}

console.log("publishing-engine verification passed");
