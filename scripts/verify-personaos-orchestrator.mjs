import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const dir = join(root, "content", "personaos");
const requiredFiles = [
  "scripts/personaos-orchestrator.mjs",
  "content/personaos/workflow-status.json",
  "content/personaos/article-status.json",
  "content/personaos/approval-status.json",
  "content/personaos/queue-status.json",
  "content/personaos/project-overview.json",
  "content/personaos/phase-summary.json",
  "content/personaos/system-health.json",
  "content/personaos/automation-rules.json",
  "content/personaos/service-registry.json",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing PersonaOS Orchestrator file: ${file}`);
}
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const script of ["personaos:orchestrate", "personaos:verify", "test:personaos-orchestrator"]) {
  if (!packageJson.scripts?.[script]) throw new Error(`package.json missing script ${script}`);
}
const readJson = (file) => JSON.parse(readFileSync(join(dir, file), "utf8"));
const workflow = readJson("workflow-status.json");
const articleStatus = readJson("article-status.json");
const approvalStatus = readJson("approval-status.json");
const queueStatus = readJson("queue-status.json");
const overview = readJson("project-overview.json");
const phaseSummary = readJson("phase-summary.json");
const health = readJson("system-health.json");
const automationRules = readJson("automation-rules.json");
const registry = readJson("service-registry.json");

const stages = ["Idea", "Research", "Knowledge Validation", "Article Draft", "Editorial Review", "SEO Review", "Media Package", "Publishing Readiness", "Founder Approval", "Deployment Ready"];
for (const stage of stages) {
  const item = workflow.stages?.find((candidate) => candidate.name === stage);
  if (!item) throw new Error(`workflow missing stage ${stage}`);
  for (const field of ["status", "progress", "dependencies", "validation", "timestamp", "errors"]) {
    if (item[field] === undefined) throw new Error(`workflow stage ${stage} missing ${field}`);
  }
}
for (const state of ["idea", "research", "draft", "editorial", "knowledge", "ready", "approved", "scheduled", "published", "archived", "blocked"]) {
  if (!articleStatus.allowedStates?.includes(state)) throw new Error(`article status missing state ${state}`);
}
if (!articleStatus.transitions?.every((transition) => transition.deterministic === true)) throw new Error("all article transitions must be deterministic");
if (!Array.isArray(articleStatus.articles) || articleStatus.articles.length !== 10) throw new Error("article-status must track 10 draft articles");
for (const article of articleStatus.articles) {
  if (!article.slug || !article.state || !article.workflowStage) throw new Error("article missing slug/state/workflowStage");
  if (article.productionActionsBlocked !== true) throw new Error(`${article.slug} must block production actions`);
}
for (const field of ["priority", "retries", "dependencyOrdering", "failureReporting", "manualIntervention", "queuedJobs"]) {
  if (queueStatus[field] === undefined) throw new Error(`queue status missing ${field}`);
}
for (const action of ["approve", "reject", "requestChanges", "addComment"]) {
  if (!approvalStatus.actions?.[action]) throw new Error(`approval action missing ${action}`);
}
for (const field of ["whoApproved", "when", "version", "changeHistory"]) {
  if (approvalStatus.tracking?.[field] === undefined) throw new Error(`approval tracking missing ${field}`);
}
if (approvalStatus.productionActionsBlocked !== true) throw new Error("approval status must block production actions");
for (const rule of ["research-complete-start-draft", "draft-complete-run-editorial", "editorial-passes-run-seo", "seo-passes-generate-media", "media-complete-wait-founder-approval"]) {
  if (!automationRules.rules?.some((item) => item.id === rule && item.publishAutomatically === false)) throw new Error(`automation rule missing or unsafe: ${rule}`);
}
for (const service of ["knowledge", "editorial", "publishing", "distribution", "approval", "analytics", "searchConsole", "linkedin", "x", "facebook", "instagram", "youtube", "newsletter", "email", "crm", "personaosClients"]) {
  if (!registry.services?.some((item) => item.id === service)) throw new Error(`service registry missing ${service}`);
}
for (const metric of ["workflowFailures", "validationFailures", "blockedArticles", "missingKnowledge", "missingCitations", "orphanDrafts", "approvalBottlenecks"]) {
  if (health.metrics?.[metric] === undefined) throw new Error(`health missing ${metric}`);
}
if (!overview.architecture?.includes("Workflow Engine") || !overview.architecture?.includes("Future Analytics Engine")) throw new Error("overview missing architecture chain");
for (const phase of ["Phase 2", "Phase 3", "Phase 4", "Phase 5", "Phase 6", "Phase 7"]) {
  if (!phaseSummary.phases?.some((item) => item.phase === phase && item.status === "present")) throw new Error(`phase summary missing ${phase}`);
}
const reports = readdirSync(dir).filter((file) => file.endsWith(".json"));
for (const file of ["workflow-status.json", "article-status.json", "approval-status.json", "queue-status.json", "project-overview.json", "phase-summary.json", "system-health.json"]) {
  if (!reports.includes(file)) throw new Error(`missing dashboard report ${file}`);
}
console.log("personaos-orchestrator verification passed");
