import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getVaultSummary } from "./founder-intelligence-vault.js";
import { getFounderDNASummary } from "./founder-dna-profile.js";
import { getFounderMemorySummary } from "./founder-memory-engine.js";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";

export const WORKFLOW_TYPES = Object.freeze([
  "weekly_article",
  "breaking_news_article",
  "founder_story",
  "product_announcement",
  "seo_pillar_article",
  "executive_briefing",
  "research_project",
]);

export const WORKFLOW_STATUSES = Object.freeze([
  "active",
  "blocked",
  "completed",
  "cancelled",
]);

export const WORKFLOW_STAGES = Object.freeze([
  { id: "draft_objective", label: "Draft Objective", automationAllowed: false },
  { id: "research", label: "Research", automationAllowed: false },
  { id: "founder_interview", label: "Founder Interview", automationAllowed: false },
  { id: "draft_generation", label: "Draft Generation", automationAllowed: false },
  { id: "founder_review", label: "Founder Review", automationAllowed: false },
  { id: "approval", label: "Approval", automationAllowed: false },
  { id: "publishing", label: "Publishing", automationAllowed: false },
  { id: "performance_tracking", label: "Performance Tracking", automationAllowed: false },
]);

const DEFAULT_STORE = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS Founder Content Workflow Engine MVP. Private-by-default guided workflow coordination layer.",
  safety: {
    defaultVisibility: "private",
    founderApprovalRequiredBeforePublication: true,
    automaticArticleGenerationEnabled: false,
    autonomousResearchEnabled: false,
    automaticPublishingEnabled: false,
    newsIntelligenceEnabled: false,
    publicWorkflowExposureEnabled: false,
  },
  workflows: [],
});

function workflowPath() {
  return process.env.PERSONAOS_WORKFLOW_PATH || path.join(process.cwd(), "content", "founder-content-workflows", "workflows.json");
}

function ensureStore() {
  const filePath = workflowPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_STORE, null, 2)}\n`);
}

export function readWorkflowStore() {
  ensureStore();
  const parsed = JSON.parse(fs.readFileSync(workflowPath(), "utf8"));
  return {
    ...DEFAULT_STORE,
    ...parsed,
    safety: { ...DEFAULT_STORE.safety, ...(parsed.safety || {}) },
    workflows: Array.isArray(parsed.workflows) ? parsed.workflows : [],
  };
}

function writeWorkflowStore(store) {
  fs.writeFileSync(workflowPath(), `${JSON.stringify(store, null, 2)}\n`);
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeString(value) {
  return String(value ?? "").trim();
}

function normalizeArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function makeId(title) {
  const slug = normalizeString(title).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48) || "workflow";
  return `workflow_${slug}_${crypto.randomBytes(4).toString("hex")}`;
}

function validType(type) {
  return WORKFLOW_TYPES.includes(type) ? type : "weekly_article";
}

function validStatus(status) {
  return WORKFLOW_STATUSES.includes(status) ? status : "active";
}

function validStage(stage) {
  return WORKFLOW_STAGES.some((item) => item.id === stage) ? stage : "draft_objective";
}

function stageIndex(stage) {
  return WORKFLOW_STAGES.findIndex((item) => item.id === stage);
}

function stageLabel(stage) {
  return WORKFLOW_STAGES.find((item) => item.id === stage)?.label || stage;
}

function getPublishingPipelineAvailable() {
  return fs.existsSync(path.join(process.cwd(), "content", "publishing")) || fs.existsSync(path.join(process.cwd(), "scripts", "publishing-engine.mjs"));
}

function buildIntegrations(input = {}) {
  return {
    founderVault: {
      available: true,
      linkedEntries: normalizeArray(input.linkedVaultEntryIds),
      summaryAvailable: Boolean(getVaultSummary),
    },
    founderDNA: {
      available: true,
      summaryAvailable: Boolean(getFounderDNASummary),
    },
    founderMemory: {
      available: true,
      linkedEntries: normalizeArray(input.linkedFounderMemoryEntryIds),
      summaryAvailable: Boolean(getFounderMemorySummary),
    },
    researchIntelligence: {
      available: true,
      linkedPackages: normalizeArray(input.linkedResearchPackageIds),
      summaryAvailable: Boolean(getResearchIntelligenceSummary),
    },
    publishingPipeline: {
      available: getPublishingPipelineAvailable(),
      linkedArticles: normalizeArray(input.linkedArticles),
      automaticPublishingEnabled: false,
      founderApprovalRequiredBeforePublication: true,
    },
  };
}

function buildWorkflow(input = {}, existing = {}) {
  const title = normalizeString(input.title ?? existing.title);
  if (!title) throw new Error("Workflow title is required");
  const objective = normalizeString(input.objective ?? existing.objective);
  if (!objective) throw new Error("Workflow objective is required");
  const timestamp = existing.createdAt || nowIso();
  const workflowType = validType(input.workflowType ?? input.type ?? existing.workflowType);
  const currentStage = validStage(input.currentStage ?? existing.currentStage);
  const status = validStatus(input.status ?? existing.status ?? "active");
  const linkedFounderMemoryEntryIds = normalizeArray(input.linkedFounderMemoryEntryIds ?? existing.linkedFounderMemoryEntryIds);
  const linkedVaultEntryIds = normalizeArray(input.linkedVaultEntryIds ?? existing.linkedVaultEntryIds);
  const linkedResearchPackageIds = normalizeArray(input.linkedResearchPackageIds ?? existing.linkedResearchPackageIds);
  const linkedArticles = normalizeArray(input.linkedArticles ?? existing.linkedArticles);
  const providedStageHistory = Array.isArray(input.stageHistory) ? input.stageHistory : null;
  const stageHistory = providedStageHistory && providedStageHistory.length
    ? providedStageHistory
    : Array.isArray(existing.stageHistory) && existing.stageHistory.length
      ? existing.stageHistory
      : [{ stage: currentStage, label: stageLabel(currentStage), timestamp, event: "created" }];
  return {
    workflowId: existing.workflowId || input.workflowId || makeId(title),
    workflowType,
    title,
    objective,
    status,
    createdAt: timestamp,
    updatedAt: nowIso(),
    priority: normalizeString(input.priority ?? existing.priority) || "medium",
    owner: normalizeString(input.owner ?? existing.owner) || "Founder",
    currentStage,
    stageHistory,
    linkedFounderMemoryEntryIds,
    linkedVaultEntryIds,
    linkedResearchPackageIds,
    linkedArticles,
    approvalState: normalizeString(input.approvalState ?? existing.approvalState) || "not_requested",
    visibility: "private",
    cancelReason: normalizeString(input.cancelReason ?? existing.cancelReason),
    integrations: buildIntegrations({ linkedFounderMemoryEntryIds, linkedVaultEntryIds, linkedResearchPackageIds, linkedArticles }),
    automation: {
      articleGenerationEnabled: false,
      researchEnabled: false,
      publishingEnabled: false,
      newsIntelligenceEnabled: false,
      workflowExecutionEnabled: false,
    },
    hermesPreparation: {
      canStartWorkflowLater: true,
      canContinueWorkflowLater: true,
      canResumeUnfinishedWorkflowLater: true,
      canRecommendNextActionsLater: true,
      automaticExecutionEnabled: false,
    },
    safety: {
      privateByDefault: true,
      founderApprovalRequiredBeforePublication: true,
      automaticArticleGenerationEnabled: false,
      autonomousResearchEnabled: false,
      automaticPublishingEnabled: false,
      newsIntelligenceEnabled: false,
    },
  };
}

export function createWorkflow(input = {}) {
  const store = readWorkflowStore();
  const workflow = buildWorkflow(input);
  store.workflows.push(workflow);
  writeWorkflowStore(store);
  return workflow;
}

export function retrieveWorkflow(workflowId) {
  return readWorkflowStore().workflows.find((workflow) => workflow.workflowId === workflowId) || null;
}

export function updateWorkflow(workflowId, updates = {}) {
  const store = readWorkflowStore();
  const index = store.workflows.findIndex((workflow) => workflow.workflowId === workflowId);
  if (index === -1) throw new Error(`Workflow not found: ${workflowId}`);
  const updated = buildWorkflow({ ...store.workflows[index], ...updates }, store.workflows[index]);
  store.workflows[index] = updated;
  writeWorkflowStore(store);
  return updated;
}

export function deleteWorkflow(workflowId) {
  const store = readWorkflowStore();
  const index = store.workflows.findIndex((workflow) => workflow.workflowId === workflowId);
  if (index === -1) throw new Error(`Workflow not found: ${workflowId}`);
  const [deleted] = store.workflows.splice(index, 1);
  writeWorkflowStore(store);
  return deleted;
}

export function searchWorkflows(query = {}) {
  const keyword = normalizeString(query.keyword).toLowerCase();
  const workflowType = normalizeString(query.workflowType || query.type);
  const status = normalizeString(query.status);
  const stage = normalizeString(query.stage || query.currentStage);
  const owner = normalizeString(query.owner).toLowerCase();
  const linkedResearchPackageId = normalizeString(query.linkedResearchPackageId);
  const linkedVaultEntryId = normalizeString(query.linkedVaultEntryId);
  const linkedFounderMemoryEntryId = normalizeString(query.linkedFounderMemoryEntryId);
  const linkedArticle = normalizeString(query.linkedArticle).toLowerCase();
  return readWorkflowStore().workflows.filter((workflow) => {
    const searchable = [workflow.title, workflow.objective, workflow.owner, workflow.workflowType, workflow.currentStage, workflow.priority].join(" ").toLowerCase();
    if (keyword && !searchable.includes(keyword)) return false;
    if (workflowType && workflow.workflowType !== workflowType) return false;
    if (status && workflow.status !== status) return false;
    if (stage && workflow.currentStage !== stage) return false;
    if (owner && workflow.owner.toLowerCase() !== owner) return false;
    if (linkedResearchPackageId && !workflow.linkedResearchPackageIds.includes(linkedResearchPackageId)) return false;
    if (linkedVaultEntryId && !workflow.linkedVaultEntryIds.includes(linkedVaultEntryId)) return false;
    if (linkedFounderMemoryEntryId && !workflow.linkedFounderMemoryEntryIds.includes(linkedFounderMemoryEntryId)) return false;
    if (linkedArticle && !workflow.linkedArticles.some((item) => item.toLowerCase() === linkedArticle)) return false;
    return true;
  }).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

export function advanceWorkflowStage(workflowId, requestedStage = null) {
  const workflow = retrieveWorkflow(workflowId);
  if (!workflow) throw new Error(`Workflow not found: ${workflowId}`);
  if (["cancelled", "completed"].includes(workflow.status)) return workflow;
  const currentIndex = stageIndex(workflow.currentStage);
  const nextStage = requestedStage || WORKFLOW_STAGES[currentIndex + 1]?.id;
  if (!nextStage) return updateWorkflow(workflowId, { status: "completed" });
  const nextIndex = stageIndex(nextStage);
  if (nextIndex !== currentIndex + 1) throw new Error(`Workflow can only advance to the next stage: ${WORKFLOW_STAGES[currentIndex + 1]?.id}`);
  const isFinal = nextStage === WORKFLOW_STAGES[WORKFLOW_STAGES.length - 1].id;
  const stageHistory = [...workflow.stageHistory, { stage: nextStage, label: stageLabel(nextStage), timestamp: nowIso(), event: "advanced" }];
  return updateWorkflow(workflowId, { currentStage: nextStage, status: isFinal ? "completed" : "active", stageHistory });
}

export function cancelWorkflow(workflowId, reason = "Workflow cancelled by Founder") {
  return updateWorkflow(workflowId, {
    status: "cancelled",
    cancelReason: normalizeString(reason) || "Workflow cancelled by Founder",
  });
}

function incrementMap(map, key) {
  map.set(key, (map.get(key) || 0) + 1);
}

function toWorkflowPreview(workflow) {
  return {
    workflowId: workflow.workflowId,
    workflowType: workflow.workflowType,
    title: workflow.title,
    status: workflow.status,
    currentStage: workflow.currentStage,
    priority: workflow.priority,
    owner: workflow.owner,
    approvalState: workflow.approvalState,
    createdAt: workflow.createdAt,
    updatedAt: workflow.updatedAt,
  };
}

export function getWorkflowSummary(limit = 5) {
  const store = readWorkflowStore();
  const byType = new Map();
  const byStage = new Map();
  for (const workflow of store.workflows) {
    incrementMap(byType, workflow.workflowType);
    incrementMap(byStage, workflow.currentStage);
  }
  const completed = store.workflows.filter((workflow) => workflow.status === "completed");
  return {
    totalWorkflows: store.workflows.length,
    workflowsByType: [...byType.entries()].map(([workflowType, count]) => ({ workflowType, count })).sort((a, b) => b.count - a.count),
    workflowsByStage: [...byStage.entries()].map(([stage, count]) => ({ stage, label: stageLabel(stage), count })).sort((a, b) => stageIndex(a.stage) - stageIndex(b.stage)),
    activeWorkflows: store.workflows.filter((workflow) => workflow.status === "active").length,
    completedWorkflows: completed.length,
    blockedWorkflows: store.workflows.filter((workflow) => workflow.status === "blocked").length,
    cancelledWorkflows: store.workflows.filter((workflow) => workflow.status === "cancelled").length,
    recentlyCompletedWorkflows: completed.map(toWorkflowPreview).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, limit),
    recentWorkflows: store.workflows.map(toWorkflowPreview).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, limit),
    privateByDefault: store.safety.defaultVisibility === "private",
    founderApprovalRequiredBeforePublication: store.safety.founderApprovalRequiredBeforePublication === true,
    automaticArticleGenerationEnabled: store.safety.automaticArticleGenerationEnabled === true,
    autonomousResearchEnabled: store.safety.autonomousResearchEnabled === true,
    automaticPublishingEnabled: store.safety.automaticPublishingEnabled === true,
    newsIntelligenceEnabled: store.safety.newsIntelligenceEnabled === true,
    publicWorkflowExposureEnabled: store.safety.publicWorkflowExposureEnabled === true,
    hermesPreparation: {
      canStartWorkflowLater: true,
      canContinueWorkflowLater: true,
      canResumeUnfinishedWorkflowLater: true,
      canRecommendNextActionsLater: true,
      automaticExecutionEnabled: false,
    },
    systemIntegrations: {
      founderVaultOperational: getVaultSummary().privateByDefault === true,
      founderDNAOperational: getFounderDNASummary().privateByDefault === true,
      founderMemoryOperational: getFounderMemorySummary().privateByDefault === true,
      researchIntelligenceOperational: getResearchIntelligenceSummary().privateByDefault === true,
      publishingPipelineOperational: getPublishingPipelineAvailable(),
    },
  };
}

export function getWorkflowNextAction(workflowId) {
  const workflow = retrieveWorkflow(workflowId);
  if (!workflow) throw new Error(`Workflow not found: ${workflowId}`);
  if (workflow.status === "completed") {
    return { workflowId, status: "completed", recommendedAction: "Workflow is complete. Review performance manually before creating a new workflow.", automationAllowed: false };
  }
  if (workflow.status === "cancelled") {
    return { workflowId, status: "cancelled", recommendedAction: "Workflow is cancelled. Founder must create or reactivate a workflow manually.", automationAllowed: false };
  }
  return {
    workflowId,
    status: workflow.status,
    currentStage: workflow.currentStage,
    recommendedAction: `Continue ${stageLabel(workflow.currentStage)} manually. Founder approval and review gates remain required before publication.`,
    nextStage: WORKFLOW_STAGES[stageIndex(workflow.currentStage) + 1]?.id || null,
    automationAllowed: false,
  };
}
