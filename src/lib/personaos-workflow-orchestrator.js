import fs from "node:fs";
import path from "node:path";
import { getVaultSummary } from "./founder-intelligence-vault.js";
import { getFounderDNASummary } from "./founder-dna-profile.js";
import { getFounderMemorySummary } from "./founder-memory-engine.js";
import { getHermesFounderAssistantSummary } from "./hermes-founder-assistant.js";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { getNewsIntelligenceSummary } from "./news-intelligence-engine.js";
import { getWorkflowSummary } from "./founder-content-workflow-engine.js";
import { getWeeklyObjectiveSummary } from "./weekly-founder-objective-system.js";
import { getFounderInterviewSummary } from "./founder-interview-engine.js";
import { getDraftGenerationSummary } from "./draft-generation-engine.js";
import { getFounderReviewSummary } from "./founder-review-approval-system.js";
import { getPersonaOSGoogleIntelligence } from "./personaos-google-intelligence.js";

export const FOUNDER_WORKFLOW_STAGES = Object.freeze([
  "Planning",
  "Research",
  "Interview",
  "Draft Generation",
  "Founder Review",
  "Ready for Publishing",
  "Published",
  "Monitoring",
]);

export const WORKFLOW_ORCHESTRATOR_PRIORITY_ORDER = Object.freeze([
  "founder_approvals_waiting",
  "weekly_objective_incomplete",
  "draft_requires_information",
  "draft_ready_for_review",
  "research_package_requires_review",
  "news_opportunity_available",
  "founder_memory_follow_up",
  "monitoring_published_content",
]);

const SAFETY = Object.freeze({
  informationalOnly: true,
  privateByDefault: true,
  founderApprovalRequiredForProtectedActions: true,
  automaticPublishingPerformed: false,
  automaticDeploymentPerformed: false,
  automaticIndexingPerformed: false,
  automaticApprovalPerformed: false,
  automaticRejectionPerformed: false,
  automaticPostingPerformed: false,
  liveWebRetrievalPerformed: false,
  autonomousExecutionPerformed: false,
});

const PRIORITY_LABELS = Object.freeze({
  founder_approvals_waiting: "Founder approvals waiting",
  weekly_objective_incomplete: "Weekly objective incomplete",
  draft_requires_information: "Draft requires information",
  draft_ready_for_review: "Draft ready for review",
  research_package_requires_review: "Research package requires review",
  news_opportunity_available: "News opportunity available",
  founder_memory_follow_up: "Founder memory follow-up",
  monitoring_published_content: "Monitoring published content",
  none: "No active priority",
});

function clean(value) {
  return String(value ?? "").trim();
}

function reportPath(...parts) {
  return path.join(process.cwd(), ...parts);
}

function countPublishedArticles() {
  const publishedDir = reportPath("content", "articles", "published");
  try {
    return fs.readdirSync(publishedDir).filter((file) => /\.mdx?$/.test(file)).length;
  } catch {
    return 0;
  }
}

function nextStageFor(stage) {
  const index = FOUNDER_WORKFLOW_STAGES.indexOf(stage);
  if (index === -1) return "Planning";
  return FOUNDER_WORKFLOW_STAGES[index + 1] || "Monitoring";
}

function section(title, items) {
  return { title, items: items.map(clean).filter(Boolean) };
}

function firstPendingReview(reviews) {
  return reviews.pendingReviews?.[0] || reviews.recentReviews?.find((item) => item.currentStatus === "Pending") || null;
}

function reviewActionTitle(review) {
  const title = clean(review?.title) || "pending founder review package";
  return /^review\b/i.test(title) ? `${title}.` : `Review ${title}.`;
}

function draftNeedingInformation(drafts) {
  return drafts.recentDrafts?.find((item) => (item.missingRequirementCount || 0) > 0 || ["draft", "in_progress"].includes(item.draftStatus)) || null;
}

function draftReadyForReview(drafts) {
  return drafts.readyForReviewDrafts?.[0] || drafts.recentDrafts?.find((item) => item.draftStatus === "ready_for_review") || null;
}

function researchNeedingReview(research) {
  return research.recentPackages?.find((item) => item.verificationStatus !== "verified") || null;
}

function highPriorityNews(news) {
  return news.highPriorityOpportunities?.[0] || news.recentRecommendations?.find((item) => item.status === "new") || null;
}

function memoryFollowUp(memory) {
  return memory.recentConversations?.[0] || null;
}

function collectSnapshots(date) {
  return {
    assistant: getHermesFounderAssistantSummary(5),
    vault: getVaultSummary(5),
    dna: getFounderDNASummary(),
    memory: getFounderMemorySummary(5),
    research: getResearchIntelligenceSummary(5),
    news: getNewsIntelligenceSummary(5),
    workflow: getWorkflowSummary(5),
    objectives: getWeeklyObjectiveSummary(date, 5),
    interviews: getFounderInterviewSummary(5),
    drafts: getDraftGenerationSummary(5),
    reviews: getFounderReviewSummary(5),
    google: getPersonaOSGoogleIntelligence({ date }),
    publishedArticleCount: countPublishedArticles(),
  };
}

function determineDecision(s) {
  const pending = firstPendingReview(s.reviews);
  if (pending) {
    return {
      priority: "founder_approvals_waiting",
      stage: "Founder Review",
      nextStage: "Ready for Publishing",
      action: reviewActionTitle(pending),
      blockers: [`Founder approval waiting: ${pending.title}.`],
    };
  }

  if (s.objectives.currentWeeklyObjective) {
    return {
      priority: "weekly_objective_incomplete",
      stage: "Planning",
      nextStage: "Research",
      action: s.objectives.currentWeeklyObjective.title,
      blockers: [],
    };
  }

  const missingDraft = draftNeedingInformation(s.drafts);
  if (missingDraft) {
    return {
      priority: "draft_requires_information",
      stage: "Draft Generation",
      nextStage: "Founder Review",
      action: `Answer missing information for ${missingDraft.title}.`,
      blockers: [`Draft requires information: ${missingDraft.title}.`],
    };
  }

  const readyDraft = draftReadyForReview(s.drafts);
  if (readyDraft) {
    return {
      priority: "draft_ready_for_review",
      stage: "Founder Review",
      nextStage: "Ready for Publishing",
      action: `Review ${readyDraft.title}.`,
      blockers: [`Draft ready for Founder review: ${readyDraft.title}.`],
    };
  }

  const research = researchNeedingReview(s.research);
  if (research) {
    return {
      priority: "research_package_requires_review",
      stage: "Research",
      nextStage: "Interview",
      action: `Review research package: ${research.topic}.`,
      blockers: [`Research package requires review: ${research.topic}.`],
    };
  }

  const news = highPriorityNews(s.news);
  if (news) {
    return {
      priority: "news_opportunity_available",
      stage: "Research",
      nextStage: "Interview",
      action: `Review stored news opportunity: ${news.title}.`,
      blockers: [],
    };
  }

  const memory = memoryFollowUp(s.memory);
  if (memory) {
    return {
      priority: "founder_memory_follow_up",
      stage: "Planning",
      nextStage: "Research",
      action: `Review recent memory: ${memory.title}.`,
      blockers: [],
    };
  }

  if (s.publishedArticleCount > 0) {
    const googleSignal = s.google.workflowSignals?.[0];
    return {
      priority: "monitoring_published_content",
      stage: "Monitoring",
      nextStage: "Monitoring",
      action: googleSignal || "Monitor published content and wait for live integration data.",
      blockers: [],
    };
  }

  return {
    priority: "none",
    stage: "Planning",
    nextStage: "Research",
    action: "Set this week's objective.",
    blockers: [],
  };
}

function completedStages(s) {
  const stages = [];
  if (s.objectives.totalObjectives > 0 || s.workflow.totalWorkflows > 0) stages.push("Planning");
  if (s.research.verifiedPackages > 0 || s.research.totalResearchPackages > 0) stages.push("Research");
  if (s.interviews.completedInterviews > 0 || s.interviews.draftReadyInterviews?.length > 0 || s.interviews.interviewCompletion === 100) stages.push("Interview");
  if (s.drafts.totalDrafts > 0) stages.push("Draft Generation");
  if (s.reviews.dashboard.approvedReviews > 0 || s.reviews.dashboard.completedReviews > 0) stages.push("Founder Review");
  if (s.drafts.dashboard.draftsApproved > 0 || s.reviews.dashboard.approvedReviews > 0) stages.push("Ready for Publishing");
  if (s.publishedArticleCount > 0) stages.push("Published");
  if (s.publishedArticleCount > 0 && s.news.totalOpportunities > 0) stages.push("Monitoring");
  return FOUNDER_WORKFLOW_STAGES.filter((stage) => stages.includes(stage));
}

function currentWorkflowSummary(s) {
  const workflow = s.workflow.recentWorkflows?.[0];
  if (!workflow) return "No active content workflow found.";
  return `${workflow.title} (${workflow.status})`;
}

function summaryMetrics(s) {
  return {
    totalWorkflows: s.workflow.totalWorkflows,
    activeWorkflows: s.workflow.activeWorkflows,
    currentObjective: s.objectives.currentWeeklyObjective ? {
      title: s.objectives.currentWeeklyObjective.title,
      status: s.objectives.currentWeeklyObjective.status,
      priority: s.objectives.currentWeeklyObjective.priority,
    } : null,
    drafts: {
      total: s.drafts.totalDrafts,
      readyForReview: s.drafts.dashboard.draftsReadyForReview,
      averageReadinessScore: s.drafts.dashboard.averageReadinessScore,
    },
    reviews: {
      pending: s.reviews.dashboard.pendingReviews,
      approved: s.reviews.dashboard.approvedReviews,
      needsChanges: s.reviews.dashboard.reviewsNeedingChanges,
    },
    research: {
      total: s.research.totalResearchPackages,
      verified: s.research.verifiedPackages,
      requiresReview: s.research.packagesRequiringReview,
    },
    news: {
      total: s.news.totalOpportunities,
      highPriority: s.news.highPriorityOpportunities?.length || 0,
      new: s.news.newOpportunities,
    },
    founderMemory: {
      totalConversations: s.memory.totalConversations,
      recentCount: s.memory.recentConversations?.length || 0,
    },
    google: {
      searchConsoleStatus: s.google.searchConsole.propertyStatus,
      analyticsStatus: s.google.analytics.status,
      topPerformingPage: s.google.topPerformingPage.page,
      workflowSignals: s.google.workflowSignals,
    },
    publishedArticleCount: s.publishedArticleCount,
  };
}

export function getFounderWorkflowOrchestrator(input = {}) {
  const date = clean(input.date) || new Date().toISOString().slice(0, 10);
  const snapshots = collectSnapshots(date);
  const decision = determineDecision(snapshots);
  const completed = completedStages(snapshots).filter((stage) => FOUNDER_WORKFLOW_STAGES.indexOf(stage) < FOUNDER_WORKFLOW_STAGES.indexOf(decision.stage) || stage === "Published" || stage === "Monitoring");
  const blockingItems = decision.blockers.length ? decision.blockers : [];
  const recommendedAction = {
    priority: decision.priority,
    text: decision.action,
    automationAllowed: false,
    protectedActionRequiresFounderApproval: true,
  };
  const summarySections = [
    section("Current Stage", [decision.stage]),
    section("Current Priority", [PRIORITY_LABELS[decision.priority] || decision.priority]),
    section("Blocking Items", blockingItems.length ? blockingItems : ["None currently blocking progress."]),
    section("Completed Stages", completed.length ? completed : ["None completed yet."]),
    section("Next Stage", [decision.nextStage || nextStageFor(decision.stage)]),
    section("Recommended Action", [recommendedAction.text]),
    ...(snapshots.google.workflowSignals?.length ? [section("Google Signals", snapshots.google.workflowSignals.slice(0, 2))] : []),
  ];

  return {
    kind: "founder_workflow_orchestrator",
    date,
    workflow: currentWorkflowSummary(snapshots),
    currentStage: decision.stage,
    currentPriority: decision.priority,
    currentPriorityLabel: PRIORITY_LABELS[decision.priority] || decision.priority,
    blockingItems,
    completedStages: completed,
    nextStage: decision.nextStage || nextStageFor(decision.stage),
    recommendedAction,
    actions: [recommendedAction],
    sections: summarySections,
    priorityOrder: [...WORKFLOW_ORCHESTRATOR_PRIORITY_ORDER],
    stageOrder: [...FOUNDER_WORKFLOW_STAGES],
    data: { metrics: summaryMetrics(snapshots) },
    safety: { ...SAFETY },
  };
}

export function formatFounderWorkflowOrchestratorForIMessage(summary) {
  const lines = ["PersonaOS Workflow"];
  for (const sectionItem of summary.sections || []) {
    lines.push("", sectionItem.title);
    for (const item of sectionItem.items || []) lines.push(`• ${item}`);
  }
  return lines.join("\n").slice(0, 1600);
}
