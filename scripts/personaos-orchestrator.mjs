#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import matter from "gray-matter";

const root = process.cwd();
const contentRoot = join(root, "content");
const personaDir = join(contentRoot, "personaos");
const draftsDir = join(contentRoot, "articles", "drafts");
const publishedDir = join(contentRoot, "articles", "published");
const generatedAt = process.env.PERSONAOS_ORCHESTRATOR_DATE || "2026-07-31";

const stageNames = ["Idea", "Research", "Knowledge Validation", "Article Draft", "Editorial Review", "SEO Review", "Media Package", "Publishing Readiness", "Founder Approval", "Deployment Ready"];
const allowedStates = ["idea", "research", "draft", "editorial", "knowledge", "ready", "approved", "scheduled", "published", "archived", "blocked"];
const productionActions = ["publish", "deploy", "push", "merge", "index", "post_to_social"];

function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}
function writeJson(fileName, data) {
  writeFileSync(join(personaDir, fileName), `${JSON.stringify(data, null, 2)}\n`);
}
function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((file) => file.endsWith(".md") || file.endsWith(".mdx")).sort().map((file) => join(dir, file));
}
function parseArticle(file, state) {
  const parsed = matter(readFileSync(file, "utf8"));
  return {
    file: file.replace(`${root}/`, ""),
    title: parsed.data.title ?? basename(file).replace(/\.mdx?$/, ""),
    slug: parsed.data.slug ?? basename(file).replace(/\.mdx?$/, ""),
    category: parsed.data.category ?? "Uncategorized",
    cluster: parsed.data.cluster ?? "Unclustered",
    state,
    draft: parsed.data.draft,
    internalLinks: parsed.data.internalLinks ?? [],
    externalCitations: parsed.data.externalCitations ?? [],
    keywords: parsed.data.keywords ?? [],
  };
}
function loadArticles() {
  return [
    ...files(draftsDir).map((file) => parseArticle(file, "draft")),
    ...files(publishedDir).map((file) => parseArticle(file, "published")),
  ].sort((a, b) => a.slug.localeCompare(b.slug));
}
function moduleStatus(path) {
  return existsSync(join(root, path)) ? "present" : "missing";
}
function phase3Status() {
  const slug = "how-ai-is-changing-personal-branding.mdx";
  return moduleStatus(join("content", "articles", "drafts", slug)) === "present" || moduleStatus(join("content", "articles", "published", slug)) === "present" ? "present" : "missing";
}
function stageForArticle(article, readinessBySlug) {
  if (article.state === "published") return "Deployment Ready";
  const readiness = readinessBySlug.get(article.slug);
  if (!readiness) return "Article Draft";
  if (readiness.blockers?.some((item) => item.id === "editorialApproval")) return "Founder Approval";
  if (readiness.readinessScore >= 80) return "Publishing Readiness";
  return "SEO Review";
}
function validationForStage(name, modules) {
  const map = {
    Idea: modules.editorial === "present",
    Research: modules.knowledge === "present",
    "Knowledge Validation": modules.knowledge === "present",
    "Article Draft": modules.content === "present",
    "Editorial Review": modules.editorial === "present",
    "SEO Review": modules.editorial === "present" && modules.content === "present",
    "Media Package": modules.publishing === "present",
    "Publishing Readiness": modules.publishing === "present",
    "Founder Approval": modules.publishing === "present",
    "Deployment Ready": modules.publishing === "present",
  };
  return { passed: Boolean(map[name]), source: "Phase 2-6 generated reports and verification scripts" };
}
function makeWorkflowStatus(articles, modules) {
  return {
    schemaVersion: 1,
    generatedAt,
    subsystem: "PersonaOS Orchestrator",
    productionActionsBlocked: true,
    stages: stageNames.map((name, index) => ({
      id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name,
      status: name === "Deployment Ready" ? "blocked_pending_founder_approval" : "available",
      progress: name === "Founder Approval" ? 0 : Math.round((index / (stageNames.length - 1)) * 100),
      dependencies: stageNames.slice(0, index),
      validation: validationForStage(name, modules),
      timestamp: generatedAt,
      errors: [],
    })),
    currentBottleneck: "Founder Approval",
    articlesTracked: articles.length,
  };
}
function makeArticleStatus(articles, readiness) {
  const readinessBySlug = new Map((readiness.articles ?? []).map((item) => [item.slug, item]));
  return {
    schemaVersion: 1,
    generatedAt,
    allowedStates,
    transitions: [
      ["idea", "research"], ["research", "knowledge"], ["knowledge", "draft"], ["draft", "editorial"], ["editorial", "ready"], ["ready", "approved"], ["approved", "scheduled"], ["scheduled", "published"], ["published", "archived"], ["draft", "blocked"], ["editorial", "blocked"], ["ready", "blocked"],
    ].map(([from, to]) => ({ from, to, deterministic: true, requiresValidation: true, productionAction: false })),
    articles: articles.map((article) => ({
      slug: article.slug,
      title: article.title,
      state: article.state,
      workflowStage: stageForArticle(article, readinessBySlug),
      progress: readinessBySlug.get(article.slug)?.readinessScore ?? 0,
      productionActionsBlocked: true,
      dependencies: ["content", "knowledge", "editorial", "publishing", "approval"],
      validation: readinessBySlug.get(article.slug)?.checks ?? [],
      errors: readinessBySlug.get(article.slug)?.blockers ?? [],
      updatedAt: generatedAt,
    })),
  };
}
function makeApprovalStatus(articles) {
  return {
    schemaVersion: 1,
    generatedAt,
    productionActionsBlocked: true,
    actions: {
      approve: { enabled: true, productionAction: false, effect: "records founder approval and unlocks future approved publish package only" },
      reject: { enabled: true, productionAction: false, effect: "marks article blocked with rejection reason" },
      requestChanges: { enabled: true, productionAction: false, effect: "returns article to revision queue" },
      addComment: { enabled: true, productionAction: false, effect: "appends founder/operator comments" },
    },
    tracking: { whoApproved: null, when: null, version: "v1", changeHistory: [] },
    articles: articles.map((article) => ({ slug: article.slug, approvalStatus: "not_requested", required: true, comments: [], version: "v1", history: [] })),
  };
}
function makeQueueStatus(articles) {
  const queuedJobs = articles.flatMap((article, articleIndex) => [
    { id: `${article.slug}:research`, article: article.slug, task: "research", priority: articleIndex === 0 ? "high" : "normal", retries: 0, maxRetries: 2, dependencies: [], status: "queued" },
    { id: `${article.slug}:knowledge`, article: article.slug, task: "knowledge validation", priority: "normal", retries: 0, maxRetries: 2, dependencies: [`${article.slug}:research`], status: "queued" },
    { id: `${article.slug}:publishing-readiness`, article: article.slug, task: "publishing readiness", priority: "normal", retries: 0, maxRetries: 2, dependencies: [`${article.slug}:knowledge`], status: "queued" },
  ]);
  return {
    schemaVersion: 1,
    generatedAt,
    priority: { levels: ["urgent", "high", "normal", "low"], default: "normal" },
    retries: { defaultMaxRetries: 2, backoff: "manual_or_next_orchestrator_run" },
    dependencyOrdering: "topological_by_article_and_stage",
    failureReporting: { enabled: true, report: "content/personaos/system-health.json" },
    manualIntervention: { enabled: true, reasons: ["missing knowledge", "missing citations", "approval required", "validation failure"] },
    queuedJobs,
  };
}
function makeAutomationRules() {
  const rules = [
    ["research-complete-start-draft", "research", "completed", "draft"],
    ["draft-complete-run-editorial", "draft", "completed", "editorial"],
    ["editorial-passes-run-seo", "editorial", "passed", "seo"],
    ["seo-passes-generate-media", "seo", "passed", "media"],
    ["media-complete-wait-founder-approval", "media", "completed", "founder approval"],
  ];
  return {
    schemaVersion: 1,
    generatedAt,
    configurable: true,
    productionActionsBlocked: true,
    rules: rules.map(([id, whenStage, whenStatus, thenStage]) => ({ id, when: { stage: whenStage, status: whenStatus }, then: { enqueueStage: thenStage }, enabled: true, publishAutomatically: false, requiresFounderApprovalForProduction: true })),
  };
}
function makeServiceRegistry() {
  const services = [
    ["knowledge", "Knowledge Engine", "active", "content/knowledge"],
    ["editorial", "Editorial Intelligence Engine", "active", "content/reports"],
    ["publishing", "Publishing Engine", "active", "content/publishing"],
    ["distribution", "Distribution Engine", "planned", "content/publishing/social-package.json"],
    ["approval", "Approval Engine", "active", "content/personaos/approval-status.json"],
    ["security", "Security & Identity Layer", "active_report_only", "content/security/security-status.json"],
    ["live-services", "Live Service Activation Layer", "active_read_only", "content/live-services/live-services.json"],
    ["analytics", "Future Analytics Engine", "planned", "future"],
    ["searchConsole", "Google Search Console", "planned_credentials_required", "content/publishing/indexing-plan.json"],
    ["linkedin", "LinkedIn API", "planned", "future"],
    ["x", "X API", "planned", "future"],
    ["facebook", "Facebook API", "planned", "future"],
    ["instagram", "Instagram API", "planned", "future"],
    ["youtube", "YouTube", "planned", "future"],
    ["newsletter", "Newsletter", "planned", "future"],
    ["email", "Email", "planned", "future"],
    ["crm", "CRM", "planned", "future"],
    ["personaosClients", "PersonaOS Clients", "planned", "future"],
  ];
  const baseServices = services.map(([id, name, status, source]) => ({ id, name, status, source, productionAction: false, registered: true }));
  const pluginRegistry = readJson(join(contentRoot, "integrations", "plugin-registry.json"), { plugins: [] });
  const pluginServices = (pluginRegistry.plugins ?? []).map((plugin) => ({
    id: plugin.id,
    pluginId: plugin.id,
    name: plugin.name,
    status: plugin.credentialStatus === "available" ? "registered_report_only" : "registered_credentials_pending",
    source: "content/integrations/plugin-registry.json",
    productionAction: false,
    registered: true,
    pluginVersion: plugin.version,
    category: plugin.category,
  }));
  const merged = new Map([...baseServices, ...pluginServices].map((service) => [service.id, service]));
  return { schemaVersion: 1, generatedAt, extensionPattern: "register_service_without_changing_orchestrator_core", services: [...merged.values()].sort((a, b) => a.id.localeCompare(b.id)) };
}
function makeHealth(articles, readiness, knowledge) {
  const readinessArticles = readiness.articles ?? [];
  const blocked = readinessArticles.filter((article) => article.canPublish === false).length;
  const missingCitations = articles.filter((article) => !article.externalCitations?.length).map((article) => article.slug);
  const missingKnowledge = readinessArticles.filter((article) => article.blockers?.some((blocker) => blocker.id === "knowledgeReferences")).map((article) => article.slug);
  return {
    schemaVersion: 1,
    generatedAt,
    status: "healthy_with_approval_bottleneck",
    productionActionsBlocked: true,
    metrics: {
      workflowFailures: 0,
      validationFailures: readinessArticles.reduce((sum, article) => sum + (article.blockers?.filter((blocker) => blocker.id !== "editorialApproval").length ?? 0), 0),
      blockedArticles: blocked,
      missingKnowledge,
      missingCitations,
      orphanDrafts: [],
      approvalBottlenecks: readinessArticles.filter((article) => article.blockers?.some((blocker) => blocker.id === "editorialApproval")).map((article) => article.slug),
    },
    dependencies: { knowledgeAvailable: Boolean(knowledge), publishingReadinessAvailable: readinessArticles.length > 0 },
  };
}
function makeOverview(articles) {
  return {
    schemaVersion: 1,
    generatedAt,
    project: "DonyeHamilton.com PersonaOS Content Orchestrator",
    architecture: ["Workflow Engine", "Knowledge Engine", "Editorial Engine", "Publishing Engine", "Distribution Engine", "Approval Engine", "Future Analytics Engine"],
    articleCount: articles.length,
    publishedArticles: articles.filter((article) => article.state === "published").length,
    productionActionsBlocked: true,
    mission: "Coordinate the complete content lifecycle from idea generation through founder approval without executing production actions.",
  };
}
function makePhaseSummary() {
  return {
    schemaVersion: 1,
    generatedAt,
    phases: [
      { phase: "Phase 2", name: "Content Engine", status: moduleStatus("scripts/content-engine.mjs") === "present" ? "present" : "missing", source: "scripts/content-engine.mjs" },
      { phase: "Phase 3", name: "SEO Content Engine", status: phase3Status(), source: "content/articles/drafts-or-published/how-ai-is-changing-personal-branding.mdx" },
      { phase: "Phase 4", name: "Editorial Intelligence", status: moduleStatus("scripts/editorial-intelligence.mjs") === "present" ? "present" : "missing", source: "scripts/editorial-intelligence.mjs" },
      { phase: "Phase 5", name: "Knowledge & Research Engine", status: moduleStatus("scripts/knowledge-engine.mjs") === "present" ? "present" : "missing", source: "scripts/knowledge-engine.mjs" },
      { phase: "Phase 6", name: "Publishing & Distribution Engine", status: moduleStatus("scripts/publishing-engine.mjs") === "present" ? "present" : "missing", source: "scripts/publishing-engine.mjs" },
      { phase: "Phase 7", name: "PersonaOS Orchestrator", status: "present", source: "scripts/personaos-orchestrator.mjs" },
    ],
  };
}
function main() {
  mkdirSync(personaDir, { recursive: true });
  const articles = loadArticles();
  const readiness = readJson(join(contentRoot, "publishing", "publish-readiness.json"), { articles: [] });
  const knowledge = readJson(join(contentRoot, "knowledge", "knowledge-summary.json"), null);
  const modules = {
    content: moduleStatus("scripts/content-engine.mjs"),
    editorial: moduleStatus("scripts/editorial-intelligence.mjs"),
    knowledge: moduleStatus("scripts/knowledge-engine.mjs"),
    publishing: moduleStatus("scripts/publishing-engine.mjs"),
  };
  writeJson("workflow-status.json", makeWorkflowStatus(articles, modules));
  writeJson("article-status.json", makeArticleStatus(articles, readiness));
  writeJson("approval-status.json", makeApprovalStatus(articles));
  writeJson("queue-status.json", makeQueueStatus(articles));
  writeJson("project-overview.json", makeOverview(articles));
  writeJson("phase-summary.json", makePhaseSummary());
  writeJson("system-health.json", makeHealth(articles, readiness, knowledge));
  writeJson("automation-rules.json", makeAutomationRules());
  writeJson("service-registry.json", makeServiceRegistry());
  writeJson("architecture-diagram.json", {
    schemaVersion: 1,
    generatedAt,
    diagram: ["Workflow Engine", "Knowledge Engine", "Editorial Engine", "Publishing Engine", "Distribution Engine", "Approval Engine", "Future Analytics Engine"].map((node, index, arr) => ({ node, next: arr[index + 1] ?? null })),
    productionActionsBlocked: true,
  });
  console.log("PersonaOS Orchestrator reports generated");
  console.log(`articles=${articles.length}`);
  console.log("production_actions_executed=false");
}
main();
