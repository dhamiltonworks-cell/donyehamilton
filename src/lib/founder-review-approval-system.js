import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { retrieveDraftPackage, updateDraftPackage, getDraftGenerationSummary } from "./draft-generation-engine.js";
import { retrieveWorkflow, getWorkflowSummary } from "./founder-content-workflow-engine.js";
import { getFounderMemorySummary } from "./founder-memory-engine.js";
import { getVaultSummary } from "./founder-intelligence-vault.js";
import { getFounderDNASummary } from "./founder-dna-profile.js";
import { getWeeklyObjectiveSummary } from "./weekly-founder-objective-system.js";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { getNewsIntelligenceSummary } from "./news-intelligence-engine.js";

export const REVIEW_TYPES = Object.freeze([
  "Draft Review",
  "Article Approval",
  "Research Approval",
  "Weekly Objective Approval",
  "Founder Memory Promotion",
  "Vault Promotion",
  "Future Social Post Approval",
  "Future Newsletter Approval",
]);
export const REVIEW_STATUSES = Object.freeze(["Pending", "In Review", "Approved", "Rejected", "Needs Changes", "Archived"]);
export const REVIEW_ACTIONS = Object.freeze(["Approve", "Reject", "Request Changes", "Archive"]);
export const REVIEW_PACKAGE_FIELDS = Object.freeze([
  "reviewId",
  "reviewType",
  "relatedWorkflowId",
  "relatedDraftId",
  "relatedArticleId",
  "title",
  "summary",
  "requestedAction",
  "currentStatus",
  "reviewer",
  "approvalTimestamp",
  "rejectionReason",
  "createdAt",
  "updatedAt",
]);

const DEFAULT_STORE = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS Founder Review & Approval System MVP. Central private approval layer for future public actions.",
  safety: {
    defaultVisibility: "private",
    founderApprovalRequired: true,
    automaticApprovalsEnabled: false,
    automaticPublishingEnabled: false,
    automaticDeploymentEnabled: false,
    automaticIndexingEnabled: false,
    publicReviewExposureEnabled: false,
  },
  reviews: [],
});

function reviewPath() {
  return process.env.PERSONAOS_REVIEW_PATH || path.join(process.cwd(), "content", "founder-reviews", "reviews.json");
}
function ensureStore() {
  const filePath = reviewPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_STORE, null, 2)}\n`);
}
export function readFounderReviewStore() {
  ensureStore();
  const parsed = JSON.parse(fs.readFileSync(reviewPath(), "utf8"));
  return {
    ...DEFAULT_STORE,
    ...parsed,
    safety: { ...DEFAULT_STORE.safety, ...(parsed.safety || {}) },
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
  };
}
function writeFounderReviewStore(store) { fs.writeFileSync(reviewPath(), `${JSON.stringify(store, null, 2)}\n`); }
function nowIso() { return new Date().toISOString(); }
function normalizeString(value) { return String(value ?? "").trim(); }
function slugify(value) { return normalizeString(value).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48) || "review"; }
function makeId(title) { return `review_${slugify(title)}_${crypto.randomBytes(4).toString("hex")}`; }
function validType(type) { return REVIEW_TYPES.includes(type) ? type : "Draft Review"; }
function validStatus(status) { return REVIEW_STATUSES.includes(status) ? status : "Pending"; }
function getPublishingPipelineAvailable() {
  return fs.existsSync(path.join(process.cwd(), "scripts", "publishing-engine.mjs")) && fs.existsSync(path.join(process.cwd(), "content", "articles"));
}
function resolveRelated(input = {}) {
  const draft = input.relatedDraftId ? retrieveDraftPackage(input.relatedDraftId) : null;
  const workflowId = normalizeString(input.relatedWorkflowId || draft?.workflowId);
  return { draft, workflow: workflowId ? retrieveWorkflow(workflowId) : null, workflowId };
}
function buildIntegrations(input = {}) {
  const { draft, workflow, workflowId } = resolveRelated(input);
  return {
    draftGeneration: { available: Boolean(draft || getDraftGenerationSummary), draftId: normalizeString(input.relatedDraftId), status: draft?.draftStatus || "" },
    contentWorkflow: { available: Boolean(workflow || getWorkflowSummary), workflowId, status: workflow?.status || "" },
    founderMemory: { available: getFounderMemorySummary().privateByDefault === true, publicUseRequiresFounderApproval: true },
    founderIntelligenceVault: { available: getVaultSummary().privateByDefault === true, publicUseRequiresFounderApproval: true },
    founderDNA: { available: getFounderDNASummary().privateByDefault === true, publicUseRequiresFounderApproval: true },
    weeklyObjective: { available: getWeeklyObjectiveSummary().privateByDefault === true, publicUseRequiresFounderApproval: true },
    researchIntelligence: { available: getResearchIntelligenceSummary().privateByDefault === true, publicUseRequiresFounderApproval: true },
    newsIntelligence: { available: getNewsIntelligenceSummary().privateByDefault === true, publicUseRequiresFounderApproval: true },
    publishingPipeline: { available: getPublishingPipelineAvailable(), automaticPublishingEnabled: false },
  };
}
function buildReviewPackage(input = {}, existing = {}) {
  const title = normalizeString(input.title ?? existing.title);
  const summary = normalizeString(input.summary ?? existing.summary);
  const requestedAction = normalizeString(input.requestedAction ?? existing.requestedAction);
  if (!title) throw new Error("Review title is required");
  if (!summary) throw new Error("Review summary is required");
  if (!requestedAction) throw new Error("Requested action is required");
  const createdAt = existing.createdAt || nowIso();
  const reviewType = validType(input.reviewType ?? existing.reviewType);
  const relatedWorkflowId = normalizeString(input.relatedWorkflowId ?? existing.relatedWorkflowId);
  const relatedDraftId = normalizeString(input.relatedDraftId ?? existing.relatedDraftId);
  const relatedArticleId = normalizeString(input.relatedArticleId ?? existing.relatedArticleId);
  const currentStatus = validStatus(input.currentStatus ?? existing.currentStatus);
  return {
    reviewId: existing.reviewId || input.reviewId || makeId(title),
    reviewType,
    relatedWorkflowId,
    relatedDraftId,
    relatedArticleId,
    title,
    summary,
    requestedAction,
    currentStatus,
    reviewer: normalizeString(input.reviewer ?? existing.reviewer) || "Founder",
    approvalTimestamp: input.approvalTimestamp ?? existing.approvalTimestamp ?? null,
    rejectionReason: normalizeString(input.rejectionReason ?? existing.rejectionReason),
    createdAt,
    updatedAt: nowIso(),
    visibility: "private",
    founderApprovalRequired: true,
    publicActionExecuted: false,
    published: false,
    deployed: false,
    indexed: false,
    integrations: buildIntegrations({ relatedWorkflowId, relatedDraftId, relatedArticleId }),
    automation: {
      approvalsEnabled: false,
      publishingEnabled: false,
      deploymentEnabled: false,
      indexingEnabled: false,
      workflowExecutionEnabled: false,
    },
    safety: {
      privateByDefault: true,
      founderApprovalRequired: true,
      noAutomaticApproval: true,
      noPublishing: true,
      noDeployment: true,
      noIndexing: true,
      noPublicExposure: true,
    },
  };
}
export function createReviewPackage(input = {}) {
  const store = readFounderReviewStore();
  const review = buildReviewPackage(input);
  store.reviews.push(review);
  writeFounderReviewStore(store);
  return review;
}
export function retrieveReviewPackage(reviewId) { return readFounderReviewStore().reviews.find((item) => item.reviewId === reviewId) || null; }
export function updateReviewPackage(reviewId, updates = {}) {
  const store = readFounderReviewStore();
  const index = store.reviews.findIndex((item) => item.reviewId === reviewId);
  if (index === -1) throw new Error(`Review package not found: ${reviewId}`);
  const updated = buildReviewPackage({ ...store.reviews[index], ...updates }, store.reviews[index]);
  store.reviews[index] = updated;
  writeFounderReviewStore(store);
  return updated;
}
export function deleteReviewPackage(reviewId) {
  const store = readFounderReviewStore();
  const index = store.reviews.findIndex((item) => item.reviewId === reviewId);
  if (index === -1) throw new Error(`Review package not found: ${reviewId}`);
  const [deleted] = store.reviews.splice(index, 1);
  writeFounderReviewStore(store);
  return deleted;
}
export function searchReviewPackages(query = {}) {
  const keyword = normalizeString(query.keyword).toLowerCase();
  const status = normalizeString(query.status || query.currentStatus);
  const reviewType = normalizeString(query.reviewType);
  const relatedDraftId = normalizeString(query.relatedDraftId);
  const relatedWorkflowId = normalizeString(query.relatedWorkflowId);
  const relatedArticleId = normalizeString(query.relatedArticleId);
  return readFounderReviewStore().reviews.filter((item) => {
    const searchable = [item.title, item.summary, item.requestedAction, item.reviewType, item.currentStatus].join(" ").toLowerCase();
    if (keyword && !searchable.includes(keyword)) return false;
    if (status && item.currentStatus !== status) return false;
    if (reviewType && item.reviewType !== reviewType) return false;
    if (relatedDraftId && item.relatedDraftId !== relatedDraftId) return false;
    if (relatedWorkflowId && item.relatedWorkflowId !== relatedWorkflowId) return false;
    if (relatedArticleId && item.relatedArticleId !== relatedArticleId) return false;
    return true;
  }).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
function transition(reviewId, status, updates = {}) {
  return updateReviewPackage(reviewId, { ...updates, currentStatus: status });
}
export function approveReview(reviewId, options = {}) {
  const current = retrieveReviewPackage(reviewId);
  if (!current) throw new Error(`Review package not found: ${reviewId}`);
  if (current.reviewType === "Draft Review" && current.relatedDraftId) {
    const draft = retrieveDraftPackage(current.relatedDraftId);
    if (draft) updateDraftPackage(current.relatedDraftId, { draftStatus: "approved" });
  }
  return transition(reviewId, "Approved", { reviewer: options.reviewer || current.reviewer, approvalTimestamp: nowIso(), rejectionReason: "" });
}
export function rejectReview(reviewId, rejectionReason = "", options = {}) {
  const current = retrieveReviewPackage(reviewId);
  if (!current) throw new Error(`Review package not found: ${reviewId}`);
  return transition(reviewId, "Rejected", { reviewer: options.reviewer || current.reviewer, rejectionReason, approvalTimestamp: null });
}
export function requestReviewChanges(reviewId, reason = "", options = {}) {
  const current = retrieveReviewPackage(reviewId);
  if (!current) throw new Error(`Review package not found: ${reviewId}`);
  return transition(reviewId, "Needs Changes", { reviewer: options.reviewer || current.reviewer, rejectionReason: reason, approvalTimestamp: null });
}
export function archiveReview(reviewId, options = {}) {
  const current = retrieveReviewPackage(reviewId);
  if (!current) throw new Error(`Review package not found: ${reviewId}`);
  return transition(reviewId, "Archived", { reviewer: options.reviewer || current.reviewer });
}
function preview(item) {
  return {
    reviewId: item.reviewId,
    reviewType: item.reviewType,
    relatedWorkflowId: item.relatedWorkflowId,
    relatedDraftId: item.relatedDraftId,
    relatedArticleId: item.relatedArticleId,
    title: item.title,
    requestedAction: item.requestedAction,
    currentStatus: item.currentStatus,
    reviewer: item.reviewer,
    approvalTimestamp: item.approvalTimestamp,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    visibility: item.visibility,
  };
}
function approvalHours(item) {
  if (!item.approvalTimestamp) return null;
  const created = new Date(item.createdAt).getTime();
  const approved = new Date(item.approvalTimestamp).getTime();
  if (Number.isNaN(created) || Number.isNaN(approved)) return null;
  return Math.max(0, (approved - created) / 36e5);
}
export function getFounderReviewDashboardSummary() {
  const reviews = readFounderReviewStore().reviews;
  const approvalTimes = reviews.map(approvalHours).filter((value) => typeof value === "number");
  return {
    pendingReviews: reviews.filter((item) => item.currentStatus === "Pending").length,
    approvedReviews: reviews.filter((item) => item.currentStatus === "Approved").length,
    rejectedReviews: reviews.filter((item) => item.currentStatus === "Rejected").length,
    reviewsNeedingChanges: reviews.filter((item) => item.currentStatus === "Needs Changes").length,
    completedReviews: reviews.filter((item) => ["Approved", "Rejected", "Archived"].includes(item.currentStatus)).length,
    averageApprovalTimeHours: approvalTimes.length ? Number((approvalTimes.reduce((sum, value) => sum + value, 0) / approvalTimes.length).toFixed(2)) : 0,
  };
}
export function getFounderReviewSummary(limit = 5) {
  const store = readFounderReviewStore();
  const reviews = store.reviews;
  const recentReviews = reviews.map(preview).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, limit);
  return {
    totalReviews: reviews.length,
    dashboard: getFounderReviewDashboardSummary(),
    recentReviews,
    pendingReviews: recentReviews.filter((item) => item.currentStatus === "Pending"),
    privateByDefault: store.safety.defaultVisibility === "private",
    founderApprovalRequired: store.safety.founderApprovalRequired === true,
    automaticApprovalsEnabled: store.safety.automaticApprovalsEnabled === true,
    publishingEnabled: store.safety.automaticPublishingEnabled === true,
    deploymentEnabled: store.safety.automaticDeploymentEnabled === true,
    indexingEnabled: store.safety.automaticIndexingEnabled === true,
    publicReviewExposureEnabled: store.safety.publicReviewExposureEnabled === true,
    hermesPreparation: {
      canShowPendingApprovalsLater: true,
      canShowNeedsReviewLater: true,
      canPrepareApproveDraftLater: true,
      canPrepareRejectProposalLater: true,
      conversationalAIImplemented: false,
      automaticApprovalsEnabled: false,
    },
    systemIntegrations: {
      draftGenerationOperational: getDraftGenerationSummary().privateByDefault === true,
      contentWorkflowOperational: getWorkflowSummary().privateByDefault === true,
      founderMemoryOperational: getFounderMemorySummary().privateByDefault === true,
      vaultOperational: getVaultSummary().privateByDefault === true,
      founderDNAOperational: getFounderDNASummary().privateByDefault === true,
      weeklyObjectiveOperational: getWeeklyObjectiveSummary().privateByDefault === true,
      researchIntelligenceOperational: getResearchIntelligenceSummary().privateByDefault === true,
      newsIntelligenceOperational: getNewsIntelligenceSummary().privateByDefault === true,
      publishingPipelineOperational: getPublishingPipelineAvailable(),
    },
  };
}
export function getFounderReviewHermesBrief(input = {}) {
  const question = normalizeString(input.question).toLowerCase();
  const selected = input.reviewId ? retrieveReviewPackage(input.reviewId) : null;
  const pending = searchReviewPackages({ status: "Pending" }).map(preview);
  const needsReview = searchReviewPackages({}).filter((item) => ["Pending", "In Review", "Needs Changes"].includes(item.currentStatus)).map(preview);
  let recommendedAction = "Review";
  if (question.includes("approve")) recommendedAction = "Approve";
  if (question.includes("reject")) recommendedAction = "Reject";
  if (question.includes("changes")) recommendedAction = "Request Changes";
  if (question.includes("archive")) recommendedAction = "Archive";
  return {
    question: input.question || "Founder review brief",
    recommendedAction,
    review: selected ? preview(selected) : null,
    pendingApprovals: pending.slice(0, 10),
    itemsNeedingReview: needsReview.slice(0, 10),
    automaticApprovalExecuted: false,
    automaticRejectionExecuted: false,
    conversationalAIImplemented: false,
    published: false,
    deployed: false,
    indexed: false,
    founderApprovalRequired: true,
  };
}
