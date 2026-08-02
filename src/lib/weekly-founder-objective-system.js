import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getFounderMemorySummary } from "./founder-memory-engine.js";
import { getVaultSummary } from "./founder-intelligence-vault.js";
import { getFounderDNASummary } from "./founder-dna-profile.js";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { getNewsIntelligenceSummary } from "./news-intelligence-engine.js";
import { getWorkflowSummary } from "./founder-content-workflow-engine.js";

export const OBJECTIVE_STATUSES = Object.freeze([
  "Draft",
  "Active",
  "In Progress",
  "Ready for Interview",
  "Ready for Draft",
  "Completed",
  "Archived",
]);
export const PRIORITIES = Object.freeze(["low", "medium", "high"]);
const ACTIVE_STATUSES = new Set(["Active", "In Progress", "Ready for Interview", "Ready for Draft"]);

const DEFAULT_STORE = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS Weekly Founder Objective System MVP. Private-by-default weekly starting point for founder content workflows.",
  safety: {
    defaultVisibility: "private",
    founderApprovalRequired: true,
    automaticInterviewsEnabled: false,
    automaticArticleGenerationEnabled: false,
    automaticPublishingEnabled: false,
    automaticWorkflowExecutionEnabled: false,
    publicObjectiveExposureEnabled: false,
  },
  objectives: [],
});

function objectivePath() {
  return process.env.PERSONAOS_WEEKLY_OBJECTIVE_PATH || path.join(process.cwd(), "content", "weekly-founder-objectives", "objectives.json");
}

function ensureStore() {
  const filePath = objectivePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_STORE, null, 2)}\n`);
}

export function readWeeklyObjectiveStore() {
  ensureStore();
  const parsed = JSON.parse(fs.readFileSync(objectivePath(), "utf8"));
  return {
    ...DEFAULT_STORE,
    ...parsed,
    safety: { ...DEFAULT_STORE.safety, ...(parsed.safety || {}) },
    objectives: Array.isArray(parsed.objectives) ? parsed.objectives : [],
  };
}

function writeWeeklyObjectiveStore(store) {
  fs.writeFileSync(objectivePath(), `${JSON.stringify(store, null, 2)}\n`);
}

function nowIso() { return new Date().toISOString(); }
function normalizeString(value) { return String(value ?? "").trim(); }
function normalizeArray(value) { return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : []; }
function validStatus(status) { return OBJECTIVE_STATUSES.includes(status) ? status : "Draft"; }
function validPriority(priority) { return PRIORITIES.includes(priority) ? priority : "medium"; }
function makeId(title, weekStartDate) {
  const raw = `${weekStartDate}_${title}`.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 58) || "weekly_objective";
  return `wfo_${raw}_${crypto.randomBytes(4).toString("hex")}`;
}
function parseDate(date) {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
function addDays(date, days) {
  const out = new Date(date);
  out.setUTCDate(out.getUTCDate() + days);
  return out;
}
function dateOnly(date = new Date()) { return date.toISOString().slice(0, 10); }

function integrationMetadata(input = {}) {
  return {
    founderMemory: { available: true, linkedEntries: normalizeArray(input.linkedFounderMemoryEntryIds), automaticConversationStarted: false },
    founderVault: { available: true, linkedEntries: normalizeArray(input.linkedVaultEntryIds), automaticPublicUseEnabled: false },
    founderDNA: { available: true, usedForContextOnly: true, publicUseRequiresFounderApproval: true },
    researchIntelligence: { available: true, linkedPackages: normalizeArray(input.linkedResearchPackageIds), automaticResearchEnabled: false },
    newsIntelligence: { available: true, linkedOpportunities: normalizeArray(input.linkedNewsOpportunityIds), autonomousMonitoringEnabled: false },
    contentWorkflow: { available: true, linkedWorkflowId: normalizeString(input.linkedWorkflowId), automaticWorkflowExecutionEnabled: false },
  };
}

function buildObjective(input = {}, existing = {}) {
  const weekStartDate = normalizeString(input.weekStartDate ?? existing.weekStartDate);
  const title = normalizeString(input.title ?? existing.title);
  const objective = normalizeString(input.objective ?? existing.objective);
  const reasoning = normalizeString(input.reasoning ?? existing.reasoning);
  if (!weekStartDate || !parseDate(weekStartDate)) throw new Error("Valid weekStartDate is required");
  if (!title) throw new Error("Weekly objective title is required");
  if (!objective) throw new Error("Weekly objective body is required");
  const linkedWorkflowId = normalizeString(input.linkedWorkflowId ?? existing.linkedWorkflowId);
  const linkedResearchPackageIds = normalizeArray(input.linkedResearchPackageIds ?? existing.linkedResearchPackageIds);
  const linkedFounderMemoryEntryIds = normalizeArray(input.linkedFounderMemoryEntryIds ?? existing.linkedFounderMemoryEntryIds);
  const linkedVaultEntryIds = normalizeArray(input.linkedVaultEntryIds ?? existing.linkedVaultEntryIds);
  const linkedNewsOpportunityIds = normalizeArray(input.linkedNewsOpportunityIds ?? existing.linkedNewsOpportunityIds);
  const linkedArticles = normalizeArray(input.linkedArticles ?? existing.linkedArticles);
  return {
    objectiveId: existing.objectiveId || input.objectiveId || makeId(title, weekStartDate),
    weekStartDate,
    title,
    objective,
    reasoning,
    priority: validPriority(input.priority ?? existing.priority),
    status: validStatus(input.status ?? existing.status),
    linkedWorkflowId,
    linkedResearchPackageIds,
    linkedFounderMemoryEntryIds,
    linkedVaultEntryIds,
    linkedNewsOpportunityIds,
    linkedArticles,
    createdAt: existing.createdAt || nowIso(),
    updatedAt: nowIso(),
    visibility: "private",
    founderApprovalRequired: true,
    integrations: integrationMetadata({ linkedWorkflowId, linkedResearchPackageIds, linkedFounderMemoryEntryIds, linkedVaultEntryIds, linkedNewsOpportunityIds }),
    automation: {
      interviewsEnabled: false,
      articleGenerationEnabled: false,
      publishingEnabled: false,
      workflowExecutionEnabled: false,
      autonomousResearchEnabled: false,
      autonomousNewsMonitoringEnabled: false,
    },
    safety: {
      privateByDefault: true,
      founderApprovalRequired: true,
      noAutomaticInterviews: true,
      noAutomaticArticleGeneration: true,
      noAutomaticPublishing: true,
      noAutomaticWorkflowExecution: true,
    },
  };
}

export function createWeeklyObjective(input = {}) {
  const store = readWeeklyObjectiveStore();
  const objective = buildObjective(input);
  store.objectives.push(objective);
  writeWeeklyObjectiveStore(store);
  return objective;
}

export function retrieveWeeklyObjective(objectiveId) {
  return readWeeklyObjectiveStore().objectives.find((item) => item.objectiveId === objectiveId) || null;
}

export function updateWeeklyObjective(objectiveId, updates = {}) {
  const store = readWeeklyObjectiveStore();
  const index = store.objectives.findIndex((item) => item.objectiveId === objectiveId);
  if (index === -1) throw new Error(`Weekly objective not found: ${objectiveId}`);
  const updated = buildObjective({ ...store.objectives[index], ...updates }, store.objectives[index]);
  store.objectives[index] = updated;
  writeWeeklyObjectiveStore(store);
  return updated;
}

export function deleteWeeklyObjective(objectiveId) {
  const store = readWeeklyObjectiveStore();
  const index = store.objectives.findIndex((item) => item.objectiveId === objectiveId);
  if (index === -1) throw new Error(`Weekly objective not found: ${objectiveId}`);
  const [deleted] = store.objectives.splice(index, 1);
  writeWeeklyObjectiveStore(store);
  return deleted;
}

export function activateWeeklyObjective(objectiveId) { return updateWeeklyObjective(objectiveId, { status: "Active" }); }
export function archiveWeeklyObjective(objectiveId) { return updateWeeklyObjective(objectiveId, { status: "Archived" }); }
export function completeWeeklyObjective(objectiveId) { return updateWeeklyObjective(objectiveId, { status: "Completed" }); }

export function searchWeeklyObjectives(query = {}) {
  const keyword = normalizeString(query.keyword).toLowerCase();
  const status = normalizeString(query.status);
  const priority = normalizeString(query.priority);
  const linkedWorkflowId = normalizeString(query.linkedWorkflowId);
  const linkedResearchPackageId = normalizeString(query.linkedResearchPackageId);
  const linkedNewsOpportunityId = normalizeString(query.linkedNewsOpportunityId);
  const linkedFounderMemoryEntryId = normalizeString(query.linkedFounderMemoryEntryId);
  const linkedVaultEntryId = normalizeString(query.linkedVaultEntryId);
  const weekStartDate = normalizeString(query.weekStartDate);
  return readWeeklyObjectiveStore().objectives.filter((item) => {
    const searchable = [item.title, item.objective, item.reasoning, item.weekStartDate, item.status, item.priority].join(" ").toLowerCase();
    if (keyword && !searchable.includes(keyword)) return false;
    if (status && item.status !== status) return false;
    if (priority && item.priority !== priority) return false;
    if (weekStartDate && item.weekStartDate !== weekStartDate) return false;
    if (linkedWorkflowId && item.linkedWorkflowId !== linkedWorkflowId) return false;
    if (linkedResearchPackageId && !item.linkedResearchPackageIds.includes(linkedResearchPackageId)) return false;
    if (linkedNewsOpportunityId && !item.linkedNewsOpportunityIds.includes(linkedNewsOpportunityId)) return false;
    if (linkedFounderMemoryEntryId && !item.linkedFounderMemoryEntryIds.includes(linkedFounderMemoryEntryId)) return false;
    if (linkedVaultEntryId && !item.linkedVaultEntryIds.includes(linkedVaultEntryId)) return false;
    return true;
  }).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

function isCurrentWeek(item, todayInput) {
  const start = parseDate(item.weekStartDate);
  const today = parseDate(todayInput || dateOnly());
  if (!start || !today) return false;
  const end = addDays(start, 6);
  return today >= start && today <= end && !["Completed", "Archived"].includes(item.status);
}

function isOverdue(item, todayInput) {
  const start = parseDate(item.weekStartDate);
  const today = parseDate(todayInput || dateOnly());
  if (!start || !today) return false;
  const end = addDays(start, 6);
  return today > end && !["Completed", "Archived"].includes(item.status);
}

function priorityRank(priority) { return { high: 3, medium: 2, low: 1 }[priority] || 0; }

export function getCurrentWeeklyObjective(date = dateOnly()) {
  const current = readWeeklyObjectiveStore().objectives
    .filter((item) => isCurrentWeek(item, date))
    .sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
  return current || null;
}

export function getSuggestedNextObjective() {
  const draft = readWeeklyObjectiveStore().objectives
    .filter((item) => item.status === "Draft")
    .sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || String(a.weekStartDate).localeCompare(String(b.weekStartDate)))[0];
  return draft || null;
}

function preview(item) {
  if (!item) return null;
  return {
    objectiveId: item.objectiveId,
    weekStartDate: item.weekStartDate,
    title: item.title,
    objective: item.objective,
    priority: item.priority,
    status: item.status,
    linkedWorkflowId: item.linkedWorkflowId,
    linkedResearchPackageCount: item.linkedResearchPackageIds.length,
    linkedFounderMemoryEntryCount: item.linkedFounderMemoryEntryIds.length,
    linkedVaultEntryCount: item.linkedVaultEntryIds.length,
    linkedNewsOpportunityCount: item.linkedNewsOpportunityIds.length,
    linkedArticleCount: item.linkedArticles.length,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    visibility: item.visibility,
  };
}

export function getWeeklyObjectiveSummary(date = dateOnly(), limit = 5) {
  const store = readWeeklyObjectiveStore();
  const items = store.objectives;
  const active = items.filter((item) => ACTIVE_STATUSES.has(item.status)).map(preview);
  const overdue = items.filter((item) => isOverdue(item, date)).map(preview).slice(0, limit);
  const linkedWorkflows = items.filter((item) => item.linkedWorkflowId).map((item) => ({ objectiveId: item.objectiveId, workflowId: item.linkedWorkflowId, weekStartDate: item.weekStartDate, status: item.status })).slice(0, limit);
  return {
    totalObjectives: items.length,
    currentWeeklyObjective: preview(getCurrentWeeklyObjective(date)),
    completedObjectives: items.filter((item) => item.status === "Completed").length,
    activeObjectives: active.length,
    overdueObjectives: overdue,
    suggestedNextObjective: preview(getSuggestedNextObjective()),
    linkedWorkflows,
    recentObjectives: [...items].map(preview).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, limit),
    privateByDefault: store.safety.defaultVisibility === "private",
    founderApprovalRequired: store.safety.founderApprovalRequired === true,
    automaticInterviewsEnabled: store.safety.automaticInterviewsEnabled === true,
    automaticArticleGenerationEnabled: store.safety.automaticArticleGenerationEnabled === true,
    automaticPublishingEnabled: store.safety.automaticPublishingEnabled === true,
    automaticWorkflowExecutionEnabled: store.safety.automaticWorkflowExecutionEnabled === true,
    publicObjectiveExposureEnabled: store.safety.publicObjectiveExposureEnabled === true,
    hermesPreparation: {
      canAnswerWeeklyFocusLater: true,
      canStartWeeklyArticleLater: true,
      canListOpenObjectivesLater: true,
      canRecommendNextArticleLater: true,
      automaticConversationEnabled: false,
    },
    systemIntegrations: {
      founderMemoryOperational: getFounderMemorySummary().privateByDefault === true,
      vaultOperational: getVaultSummary().privateByDefault === true,
      founderDNAOperational: getFounderDNASummary().privateByDefault === true,
      researchIntelligenceOperational: getResearchIntelligenceSummary().privateByDefault === true,
      newsIntelligenceOperational: getNewsIntelligenceSummary().privateByDefault === true,
      contentWorkflowOperational: getWorkflowSummary().privateByDefault === true,
    },
  };
}

export function getWeeklyObjectiveHermesBrief(input = {}) {
  const question = normalizeString(input.question).toLowerCase();
  const date = normalizeString(input.date) || dateOnly();
  const openObjectives = searchWeeklyObjectives({}).filter((item) => !["Completed", "Archived"].includes(item.status)).map(preview);
  const currentWeeklyObjective = preview(getCurrentWeeklyObjective(date));
  const suggestedNextObjective = preview(getSuggestedNextObjective());
  let recommendedResponseType = "weekly_focus";
  if (question.includes("start") || question.includes("article")) recommendedResponseType = "next_article_objective";
  if (question.includes("open")) recommendedResponseType = "open_objectives";
  return {
    question: input.question || "Weekly founder objective brief",
    recommendedResponseType,
    currentWeeklyObjective,
    openObjectives: openObjectives.slice(0, 10),
    suggestedNextObjective,
    linkedWorkflows: getWeeklyObjectiveSummary(date).linkedWorkflows,
    automaticConversationStarted: false,
    automaticInterviewStarted: false,
    automaticArticleGenerated: false,
    automaticWorkflowExecuted: false,
    automaticPublishingPerformed: false,
    founderApprovalRequired: true,
  };
}
