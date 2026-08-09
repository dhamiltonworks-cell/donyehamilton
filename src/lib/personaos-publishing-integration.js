import fs from "node:fs";
import path from "node:path";
import { getDraftGenerationSummary } from "./draft-generation-engine.js";
import { getFounderReviewSummary } from "./founder-review-approval-system.js";
import { getFounderWorkflowOrchestrator } from "./personaos-workflow-orchestrator.js";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { getFounderInterviewSummary } from "./founder-interview-engine.js";
import { getWeeklyObjectiveSummary } from "./weekly-founder-objective-system.js";

export const PERSONAOS_PUBLISHING_STATES = Object.freeze([
  "Planning",
  "Research Complete",
  "Interview Complete",
  "Draft Ready",
  "Founder Review",
  "Approved for Publishing",
  "Publishing Ready",
  "Published",
  "Archived",
]);

const SAFETY = Object.freeze({
  informationalOnly: true,
  privateByDefault: true,
  founderApprovalMandatory: true,
  automaticPublishingPerformed: false,
  automaticDeploymentPerformed: false,
  automaticIndexingPerformed: false,
  automaticNotificationPerformed: false,
  automaticPostingPerformed: false,
  autonomousExecutionPerformed: false,
});

function clean(value) {
  return String(value ?? "").trim();
}

function reportPath(...parts) {
  return path.join(process.cwd(), ...parts);
}

function readJsonIfExists(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function countPublishedArticles() {
  const publishedDir = reportPath("content", "articles", "published");
  try {
    return fs.readdirSync(publishedDir).filter((file) => /\.mdx?$/.test(file)).length;
  } catch {
    return 0;
  }
}

function publishingReports() {
  const dir = reportPath("content", "publishing");
  return {
    pipeline: readJsonIfExists(path.join(dir, "publishing-pipeline.json"), {}),
    readiness: readJsonIfExists(path.join(dir, "publish-readiness.json"), { articles: [], publishReadinessScore: 0 }),
    deployment: readJsonIfExists(path.join(dir, "deployment-plan.json"), {}),
    indexing: readJsonIfExists(path.join(dir, "indexing-plan.json"), {}),
    social: readJsonIfExists(path.join(dir, "social-package.json"), {}),
    history: readJsonIfExists(path.join(dir, "publish-history.json"), { publishedArticlesCount: countPublishedArticles(), events: [] }),
    approval: readJsonIfExists(path.join(dir, "approval-report.json"), {}),
    engineAvailable: fs.existsSync(reportPath("scripts", "publishing-engine.mjs")),
  };
}

function firstPendingReview(reviews) {
  return reviews.pendingReviews?.[0] || reviews.recentReviews?.find((item) => item.currentStatus === "Pending") || null;
}

function firstApprovedReview(reviews) {
  return reviews.recentReviews?.find((item) => item.currentStatus === "Approved") || null;
}

function bestDraft(drafts) {
  return drafts.recentDrafts?.slice().sort((a, b) => (b.draftReadinessScore || 0) - (a.draftReadinessScore || 0))[0] || null;
}

function safeQueueItem(item, source) {
  return {
    source,
    id: item.reviewId || item.draftId || item.slug || "",
    title: item.title || item.slug || "Untitled",
    status: item.currentStatus || item.draftStatus || item.status || "Unknown",
    readinessScore: item.draftReadinessScore ?? item.readinessScore ?? null,
  };
}

function buildQueue(drafts, reviews, reports) {
  const queue = [];
  for (const item of reviews.pendingReviews || []) queue.push(safeQueueItem(item, "founder_review"));
  for (const item of drafts.readyForReviewDrafts || []) queue.push(safeQueueItem(item, "draft_generation"));
  for (const item of reports.readiness?.articles || []) {
    if (item.canPublish === false && item.founderApproval?.status === "required") queue.push(safeQueueItem(item, "publishing_engine"));
  }
  const seen = new Set();
  return queue.filter((item) => {
    const key = `${item.source}:${item.id || item.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);
}

function determineState({ drafts, reviews, research, interviews, objectives, reports, publishedArticles }) {
  const pending = firstPendingReview(reviews);
  if (pending) return "Founder Review";
  const approved = firstApprovedReview(reviews);
  const publishingReportReady = reports.pipeline?.productionActionsExecuted === false && Boolean(reports.readiness?.articles?.length || reports.approval?.founderApprovalRequired);
  if (approved && publishingReportReady) return "Publishing Ready";
  if (approved) return "Approved for Publishing";
  if (drafts.readyForReviewDrafts?.length || drafts.dashboard.draftsReadyForReview > 0) return "Draft Ready";
  if (interviews.completedInterviews > 0 || interviews.interviewCompletion === 100) return "Interview Complete";
  if (research.verifiedPackages > 0) return "Research Complete";
  if (publishedArticles > 0 && !objectives.currentWeeklyObjective && drafts.totalDrafts === 0 && reviews.totalReviews === 0) return "Published";
  return "Planning";
}

function approvalStatus(reviews) {
  if (reviews.dashboard.pendingReviews > 0) return "Awaiting Founder Review";
  if (reviews.dashboard.approvedReviews > 0) return "Founder approved";
  if (reviews.dashboard.reviewsNeedingChanges > 0) return "Needs changes";
  return "No founder review requested";
}

function readinessLine(draft) {
  if (!draft) return "No draft package found.";
  return `${draft.title}: ${draft.draftReadinessScore}% ready (${draft.draftStatus})`;
}

function sectionsFor(summary) {
  return [
    { title: "Current Publishing State", items: [summary.currentPublishingState] },
    { title: "Draft Readiness", items: [summary.draftReadiness.label] },
    { title: "Founder Approval", items: [summary.founderApprovalStatus] },
    { title: "Ready for Publishing", items: [summary.readyForPublishing ? "Yes, state only. No publishing executed." : "No"] },
    { title: "Publishing Queue", items: summary.queue.length ? summary.queue.map((item) => `${item.title} (${item.status})`) : ["No queued articles."] },
    { title: "Published Articles", items: [String(summary.publishedArticles)] },
  ];
}

export function getPersonaOSPublishingIntegration(input = {}) {
  const date = clean(input.date) || new Date().toISOString().slice(0, 10);
  const drafts = getDraftGenerationSummary(8);
  const reviews = getFounderReviewSummary(8);
  const workflowOrchestrator = getFounderWorkflowOrchestrator({ date });
  const research = getResearchIntelligenceSummary(5);
  const interviews = getFounderInterviewSummary(5);
  const objectives = getWeeklyObjectiveSummary(date, 5);
  const reports = publishingReports();
  const publishedArticles = reports.history?.publishedArticlesCount ?? countPublishedArticles();
  const selectedDraft = bestDraft(drafts);
  const queue = buildQueue(drafts, reviews, reports);
  const state = determineState({ drafts, reviews, research, interviews, objectives, reports, publishedArticles });
  const approved = reviews.dashboard.approvedReviews > 0;
  const publishingReportsReady = reports.pipeline?.productionActionsExecuted === false && reports.readiness?.productionActionsExecuted === false;
  const readyForPublishing = approved && publishingReportsReady;

  const summary = {
    kind: "personaos_publishing_integration",
    date,
    currentPublishingState: state,
    draftReadiness: {
      score: selectedDraft?.draftReadinessScore || 0,
      status: selectedDraft?.draftStatus || "none",
      label: readinessLine(selectedDraft),
    },
    founderApprovalStatus: approvalStatus(reviews),
    readyForPublishing,
    publishedArticles,
    awaitingFounderReview: reviews.dashboard.pendingReviews,
    awaitingPublishingApproval: Math.max(reviews.dashboard.pendingReviews, reports.readiness?.articles?.filter((item) => item.founderApproval?.status === "required")?.length || 0),
    queue,
    workflowOrchestrator: {
      currentStage: workflowOrchestrator.currentStage,
      currentPriority: workflowOrchestrator.currentPriority,
      recommendedAction: workflowOrchestrator.recommendedAction?.text || "",
    },
    existingPublishingEngine: {
      available: reports.engineAvailable,
      reportDirectory: "content/publishing",
      publishReadinessScore: reports.readiness?.publishReadinessScore || 0,
      productionActionsExecuted: reports.pipeline?.productionActionsExecuted === true || reports.readiness?.productionActionsExecuted === true,
      automaticPublishingEnabled: false,
      automaticDeploymentEnabled: false,
      automaticIndexingEnabled: false,
      automaticPostingEnabled: false,
    },
    sections: [],
    safety: { ...SAFETY },
  };
  summary.sections = sectionsFor(summary);
  return summary;
}

export function formatPersonaOSPublishingIntegrationForIMessage(summary) {
  const lines = ["PersonaOS Publishing"];
  for (const section of summary.sections || []) {
    lines.push("", section.title);
    for (const item of section.items || []) lines.push(`• ${item}`);
  }
  return lines.join("\n").slice(0, 1600);
}
