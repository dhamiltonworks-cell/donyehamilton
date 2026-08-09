import fs from "node:fs";
import path from "node:path";
import { getHermesFounderAssistantSummary, executeFounderAssistantAction, prepareManualSave, showRecentIdeas, searchFounderVault } from "./hermes-founder-assistant.js";
import { getFounderDNASummary } from "./founder-dna-profile.js";
import { getFounderMemorySummary } from "./founder-memory-engine.js";
import { getVaultSummary } from "./founder-intelligence-vault.js";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { getNewsIntelligenceSummary, getNewsHermesBrief } from "./news-intelligence-engine.js";
import { getWorkflowSummary } from "./founder-content-workflow-engine.js";
import { getWeeklyObjectiveSummary, getWeeklyObjectiveHermesBrief, getCurrentWeeklyObjective } from "./weekly-founder-objective-system.js";
import { getFounderInterviewSummary } from "./founder-interview-engine.js";
import { createDraftPackage, getDraftGenerationSummary, getDraftGenerationHermesBrief } from "./draft-generation-engine.js";
import { approveReview, rejectReview, searchReviewPackages, getFounderReviewSummary, getFounderReviewHermesBrief } from "./founder-review-approval-system.js";
import { getFounderMorningRoutine, formatFounderMorningRoutineForIMessage } from "./personaos-morning-routine.js";
import { getFounderWorkflowOrchestrator, formatFounderWorkflowOrchestratorForIMessage } from "./personaos-workflow-orchestrator.js";
import { getPersonaOSPublishingIntegration, formatPersonaOSPublishingIntegrationForIMessage } from "./personaos-publishing-integration.js";

export const PERSONAOS_IMESSAGE_SAFETY = Object.freeze({
  privateByDefault: true,
  founderApprovalRequired: true,
  automaticApprovalPerformed: false,
  automaticArticlePublished: false,
  automaticPublishingPerformed: false,
  automaticDeploymentPerformed: false,
  automaticIndexingPerformed: false,
  automaticConversationCapturePerformed: false,
  voiceMemoIngestionPerformed: false,
  liveApiIntegrationPerformed: false,
  published: false,
  deployed: false,
  indexed: false,
});

export const IMESSAGE_COMMAND_CATALOG = Object.freeze([
  { id: "good_morning", category: "Daily", phrases: ["good morning"] },
  { id: "daily_summary", category: "Daily", phrases: ["daily summary"] },
  { id: "todays_work", category: "Daily", phrases: ["what should i work on today", "work on today"] },
  { id: "overnight_changes", category: "Daily", phrases: ["what changed overnight", "changed overnight"] },
  { id: "create_weekly_article", category: "Articles", phrases: ["create this week's article", "create this weeks article"] },
  { id: "article_readiness", category: "Articles", phrases: ["show article readiness", "article readiness"] },
  { id: "missing_information", category: "Articles", phrases: ["what information is missing", "missing information"] },
  { id: "pending_article_reviews", category: "Articles", phrases: ["show pending article reviews", "pending article reviews"] },
  { id: "approve_article", category: "Articles", phrases: ["approve article"] },
  { id: "reject_article", category: "Articles", phrases: ["reject article"] },
  { id: "remember_this", category: "Founder", phrases: ["remember this"] },
  { id: "save_this_idea", category: "Founder", phrases: ["save this idea"] },
  { id: "recent_ideas", category: "Founder", phrases: ["show recent ideas", "recent ideas"] },
  { id: "weekly_objective", category: "Founder", phrases: ["show weekly objective", "weekly objective"] },
  { id: "goals", category: "Founder", phrases: ["show my goals", "my goals"] },
  { id: "system_health", category: "Business", phrases: ["system health"] },
  { id: "publishing_status", category: "Publishing", phrases: ["publishing status"] },
  { id: "review_queue", category: "Business", phrases: ["review queue"] },
  { id: "research_summary", category: "Business", phrases: ["research summary"] },
  { id: "news_summary", category: "Business", phrases: ["news summary"] },
  { id: "executive_briefing", category: "Executive", phrases: ["executive briefing"] },
  { id: "weekly_report", category: "Executive", phrases: ["weekly report"] },
  { id: "monthly_report", category: "Executive", phrases: ["monthly report"] },
  { id: "seo_summary", category: "Executive", phrases: ["seo summary"] },
  { id: "brand_growth_summary", category: "Executive", phrases: ["brand growth summary"] },
  { id: "workflow_next_action", category: "Workflow", phrases: ["what should i do next", "show next step"] },
  { id: "workflow_stage", category: "Workflow", phrases: ["where am i in my workflow", "show current workflow"] },
  { id: "workflow_blockers", category: "Workflow", phrases: ["what's blocking me", "whats blocking me"] },
  { id: "article_publish_readiness", category: "Publishing", phrases: ["is this article ready to publish"] },
  { id: "articles_waiting", category: "Publishing", phrases: ["what articles are waiting", "show publishing queue"] },
  { id: "ready_for_founder_approval", category: "Publishing", phrases: ["what is ready for founder approval"] },
]);

const PROTECTED_ACTION_COMMAND_IDS = new Set([
  "create_weekly_article",
  "approve_article",
  "reject_article",
]);

const STANDARD_PROTECTED_ACTION_FOOTER = "No publishing, deployment, indexing, posting, or approval actions will occur without Founder approval.";

function normalizeText(value) {
  return String(value ?? "").trim();
}

function comparable(value) {
  return normalizeText(value).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']+/g, " ").replace(/\s+/g, " ").trim();
}

function stripCommandPrefix(message, commandId) {
  const command = IMESSAGE_COMMAND_CATALOG.find((item) => item.id === commandId);
  let content = normalizeText(message);
  for (const phrase of command?.phrases || []) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/this week\\'s|this weeks/gi, "this week(?:'s|s)");
    content = content.replace(new RegExp(`^${escaped}\s*:?\s*`, "i"), "").trim();
  }
  return content;
}

function extractReviewId(message, commandId) {
  const rest = stripCommandPrefix(message, commandId);
  const match = rest.match(/(review_[a-z0-9_]+)/i);
  return { reviewId: match?.[1] || "", rest };
}

function line(label, value) {
  return `${label}: ${value}`;
}

function makeSection(title, lines = []) {
  return { title, lines: lines.map((item) => normalizeText(item)).filter(Boolean) };
}

function commandMeta(commandId) {
  const command = IMESSAGE_COMMAND_CATALOG.find((item) => item.id === commandId);
  if (!command) throw new Error(`Unsupported PersonaOS iMessage command: ${commandId}`);
  return command;
}

function response(commandId, status, sections, data = {}, extraSafety = {}) {
  const command = commandMeta(commandId);
  return {
    commandId,
    category: command.category,
    status,
    sections: sections.filter((section) => section.lines.length > 0),
    data,
    safety: { ...PERSONAOS_IMESSAGE_SAFETY, ...extraSafety },
    displaySafetyFooter: PROTECTED_ACTION_COMMAND_IDS.has(commandId),
  };
}

function reportPath(...parts) {
  return path.join(process.cwd(), ...parts);
}

function readJsonIfExists(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function getPublishedArticleCount() {
  const publishedPath = reportPath("content", "articles", "published");
  try {
    return fs.readdirSync(publishedPath).filter((file) => /\.mdx?$/.test(file)).length;
  } catch {
    return 0;
  }
}

function systemSnapshots(limit = 5) {
  return {
    assistant: getHermesFounderAssistantSummary(limit),
    memory: getFounderMemorySummary(limit),
    vault: getVaultSummary(limit),
    dna: getFounderDNASummary(),
    research: getResearchIntelligenceSummary(limit),
    news: getNewsIntelligenceSummary(limit),
    workflow: getWorkflowSummary(limit),
    objectives: getWeeklyObjectiveSummary(undefined, limit),
    interviews: getFounderInterviewSummary(limit),
    drafts: getDraftGenerationSummary(limit),
    reviews: getFounderReviewSummary(limit),
  };
}

function currentObjectiveLine(summary) {
  const current = summary.currentWeeklyObjective;
  if (!current) return "No active weekly objective found.";
  return `${current.title} (${current.status}) — ${current.objective}`;
}

function getPublishingStatus() {
  const publishReadiness = readJsonIfExists(reportPath("content", "publishing", "publish-readiness.json"));
  const pipeline = readJsonIfExists(reportPath("content", "publishing", "publishing-pipeline.json"));
  const publishHistory = readJsonIfExists(reportPath("content", "publishing", "publish-history.json"));
  return {
    publishedArticleCount: getPublishedArticleCount(),
    publishReadinessAvailable: Boolean(publishReadiness),
    pipelineAvailable: Boolean(pipeline),
    publishHistoryAvailable: Boolean(publishHistory),
    canPublish: publishReadiness?.canPublish === true,
    founderApprovalRequired: true,
    automaticPublishingEnabled: false,
  };
}

function formatItems(items, formatter, empty = "None found.") {
  if (!items?.length) return [empty];
  return items.slice(0, 5).map(formatter);
}

export function normalizePersonaOSCommand(message) {
  const normalized = comparable(message);
  for (const command of IMESSAGE_COMMAND_CATALOG) {
    if (command.phrases.some((phrase) => normalized.startsWith(comparable(phrase)))) {
      return { commandId: command.id, category: command.category, message: normalizeText(message) };
    }
  }
  return { commandId: "", category: "", message: normalizeText(message) };
}

export function listPersonaOSCommands() {
  return IMESSAGE_COMMAND_CATALOG.map((item) => ({ id: item.id, category: item.category, phrases: [...item.phrases] }));
}

function dailyResponse(commandId, input) {
  if (commandId === "good_morning") {
    const morningRoutine = getFounderMorningRoutine(input);
    return response(commandId, "completed", morningRoutine.sections.map((item) => makeSection(item.title, item.items)), { morningRoutine });
  }
  const snapshots = systemSnapshots();
  const newsBrief = getNewsHermesBrief({ question: "What changed overnight?" });
  return response(commandId, "completed", [
    makeSection("Today", [currentObjectiveLine(snapshots.objectives)]),
    makeSection("Article", [line("Drafts ready", snapshots.drafts.dashboard.draftsReadyForReview), line("Pending reviews", snapshots.reviews.dashboard.pendingReviews)]),
    makeSection("Changes", [line("New news opportunities", snapshots.news.newOpportunities), line("Research needing review", snapshots.research.packagesRequiringReview)]),
  ], { ...snapshots, newsBrief, date: input.date });
}

function todaysWork(input) {
  const brief = getWeeklyObjectiveHermesBrief({ question: "What should I work on today?", date: input.date });
  const draftBrief = getDraftGenerationHermesBrief({ question: "What information is missing?" });
  return response("todays_work", "completed", [
    makeSection("Weekly Objective", [brief.currentWeeklyObjective ? `${brief.currentWeeklyObjective.title}: ${brief.currentWeeklyObjective.objective}` : "No current weekly objective found."]),
    makeSection("Next Article Move", [draftBrief.closestDraft ? `${draftBrief.closestDraft.title}: ${draftBrief.closestDraft.draftReadinessScore}% ready` : "No draft package found yet."]),
    makeSection("Missing", draftBrief.missingRequirements?.length ? draftBrief.missingRequirements : ["No missing requirements reported by Draft Generation Engine."]),
  ], { brief, draftBrief });
}

function overnightChanges() {
  const snapshots = systemSnapshots();
  const newsBrief = getNewsHermesBrief({ question: "What changed overnight?" });
  return response("overnight_changes", "completed", [
    makeSection("Overnight Changes", [line("Stored news opportunities", snapshots.news.totalOpportunities), line("High priority opportunities", snapshots.news.highPriorityOpportunities.length), line("Recent workflows", snapshots.workflow.recentWorkflows?.length || 0)]),
    makeSection("News", formatItems(newsBrief.items, (item) => `${item.title} (${item.topic}, ${item.priority})`, "No stored news opportunities. No live retrieval performed.")),
  ], { snapshots, newsBrief });
}

function createWeeklyArticle(input) {
  const current = getCurrentWeeklyObjective(input.date) || getWeeklyObjectiveSummary(input.date).suggestedNextObjective;
  if (!current) {
    return response("create_weekly_article", "blocked_missing_objective", [
      makeSection("Article", ["No current or suggested weekly objective found."]),
      makeSection("Next", ["Set a weekly objective first, then run this command again."]),
    ], { draft: null });
  }
  const draft = createDraftPackage({
    weeklyObjectiveId: current.objectiveId,
    workflowId: current.linkedWorkflowId,
    title: current.title,
    suggestedMetaDescription: current.objective,
    suggestedInternalLinks: current.linkedArticles || [],
  });
  return response("create_weekly_article", "completed", [
    makeSection("Private Draft Package", [`${draft.title}: ${draft.draftReadinessScore}% ready`, line("Draft ID", draft.draftId), line("Status", draft.draftStatus)]),
  ], { draft }, { automaticArticlePublished: false });
}

function articleReadiness() {
  const brief = getDraftGenerationHermesBrief({ question: "Show article readiness" });
  const summary = getDraftGenerationSummary();
  return response("article_readiness", "completed", [
    makeSection("Article Readiness", [brief.draft ? `${brief.draft.title}: ${brief.draft.draftReadinessScore}% ready (${brief.draft.draftStatus})` : "No draft package found.", line("Ready for review", summary.dashboard.draftsReadyForReview), line("Average readiness", `${summary.dashboard.averageReadinessScore}%`)]),
    makeSection("Safety", ["Readiness only. Founder review remains mandatory."]),
  ], { brief, summary });
}

function missingInformation() {
  const brief = getDraftGenerationHermesBrief({ question: "What information is missing?" });
  return response("missing_information", "completed", [
    makeSection("Missing Information", brief.missingRequirements?.length ? brief.missingRequirements : ["No missing requirements reported for the closest draft."]),
    makeSection("Next Founder Answer", [brief.nextRecommendedQuestion ? `${brief.nextRecommendedQuestion.question}` : "No next interview question found."]),
  ], { brief });
}

function pendingArticleReviews() {
  const pendingReviews = searchReviewPackages({ status: "Pending" });
  return response("pending_article_reviews", "completed", [
    makeSection("Pending Article Reviews", formatItems(pendingReviews, (item) => `${item.title} — ${item.reviewId}`, "No pending article reviews.")),
  ], { pendingReviews });
}

function approveArticle(message) {
  const { reviewId } = extractReviewId(message, "approve_article");
  if (!reviewId) {
    return response("approve_article", "needs_review_id", [
      makeSection("Approval Needed", ["Send: Approve article <review_id>", "Approval must target a specific Founder Review package."]),
    ], { review: null });
  }
  const review = approveReview(reviewId, { reviewer: "Founder via Hermes iMessage" });
  return response("approve_article", "completed", [
    makeSection("Approved", [`${review.title} — ${review.currentStatus}`, line("Review ID", review.reviewId)]),
  ], { review });
}

function rejectArticle(message) {
  const { reviewId, rest } = extractReviewId(message, "reject_article");
  if (!reviewId) {
    return response("reject_article", "needs_review_id", [
      makeSection("Rejection Needed", ["Send: Reject article <review_id> because <reason>", "Rejection must target a specific Founder Review package."]),
    ], { review: null });
  }
  const reason = rest.replace(reviewId, "").replace(/^because\s+/i, "").trim() || "Rejected by Founder via Hermes iMessage.";
  const review = rejectReview(reviewId, reason, { reviewer: "Founder via Hermes iMessage" });
  return response("reject_article", "completed", [
    makeSection("Rejected", [`${review.title} — ${review.currentStatus}`, line("Reason", review.rejectionReason)]),
  ], { review });
}

function rememberThis(message) {
  const content = stripCommandPrefix(message, "remember_this");
  const prepared = prepareManualSave({ title: "Founder iMessage memory", content, source: "hermes_imessage", tags: ["imessage"] });
  return response("remember_this", "pending_confirmation", [
    makeSection("Prepared Memory", [prepared.preview.summary, "Reply with the existing Founder Assistant confirmation flow to save it."]),
  ], prepared);
}

function saveThisIdea(message) {
  const content = stripCommandPrefix(message, "save_this_idea");
  const prepared = executeFounderAssistantAction("remember_this", { title: "Founder iMessage idea", content: `Product idea: ${content}`, source: "hermes_imessage", category: "product_idea", tags: ["idea", "imessage"] });
  return response("save_this_idea", "pending_confirmation", [
    makeSection("Prepared Idea", [prepared.preview.summary, "Nothing saved until founder confirmation."]),
  ], prepared);
}

function founderGoals() {
  const dna = getFounderDNASummary();
  const goalEntries = searchFounderVault({ category: "founder_goal" });
  return response("goals", "completed", [
    makeSection("Founder Goals", [...(dna.longTermGoals || []), ...goalEntries.map((item) => item.title)].slice(0, 8).length ? [...(dna.longTermGoals || []), ...goalEntries.map((item) => item.title)].slice(0, 8) : ["No founder goals recorded yet."]),
    makeSection("DNA", [line("Founder", dna.founderName || "Not set"), line("Completion", `${dna.profileCompletionPercentage || 0}%`)]),
  ], { dna, goalEntries });
}

function weeklyObjective(input) {
  const summary = getWeeklyObjectiveSummary(input.date);
  return response("weekly_objective", "completed", [
    makeSection("Weekly Objective", [currentObjectiveLine(summary)]),
    makeSection("Open Objectives", formatItems(summary.recentObjectives, (item) => `${item.title} (${item.status})`, "No objectives recorded.")),
  ], { summary });
}

function systemHealth() {
  const s = systemSnapshots();
  return response("system_health", "completed", [
    makeSection("System Health", [
      line("Founder Assistant", s.assistant.privateByDefault ? "Operational" : "Needs review"),
      line("Vault", s.vault.privateByDefault ? "Operational" : "Needs review"),
      line("Founder DNA", s.dna.privateByDefault ? "Operational" : "Needs review"),
      line("Research", s.research.privateByDefault ? "Operational" : "Needs review"),
      line("News", s.news.privateByDefault ? "Operational" : "Needs review"),
      line("Reviews pending", s.reviews.dashboard.pendingReviews),
    ]),
  ], s);
}

function reviewQueue() {
  const summary = getFounderReviewSummary();
  const brief = getFounderReviewHermesBrief({ question: "Review queue" });
  return response("review_queue", "completed", [
    makeSection("Review Queue", [line("Pending", summary.dashboard.pendingReviews), line("Needs changes", summary.dashboard.reviewsNeedingChanges), line("Approved", summary.dashboard.approvedReviews)]),
    makeSection("Pending", formatItems(brief.pendingApprovals, (item) => `${item.title} — ${item.reviewId}`, "No pending review items.")),
  ], { summary, brief });
}

function researchSummary() {
  const summary = getResearchIntelligenceSummary();
  return response("research_summary", "completed", [
    makeSection("Research Summary", [line("Packages", summary.totalResearchPackages), line("Verified", summary.verifiedPackages), line("Needs review", summary.packagesRequiringReview), line("Trusted sources", summary.trustedSourceCount)]),
    makeSection("Topics", formatItems(summary.topResearchedTopics, (item) => `${item.topic} (${item.count})`, "No research topics yet.")),
  ], summary);
}

function newsSummary() {
  const summary = getNewsIntelligenceSummary();
  return response("news_summary", "completed", [
    makeSection("News Summary", [line("Stored opportunities", summary.totalOpportunities), line("New", summary.newOpportunities), line("High priority", summary.highPriorityOpportunities.length), "No live retrieval performed."]),
    makeSection("Opportunities", formatItems(summary.recentRecommendations, (item) => `${item.title} (${item.topic})`, "No stored opportunities yet.")),
  ], summary);
}

function executiveBriefing(input, commandId = "executive_briefing") {
  const s = systemSnapshots();
  return response(commandId, "completed", [
    makeSection("Executive Briefing", [currentObjectiveLine(s.objectives), line("Saved founder conversations", s.memory.totalConversations), line("Research packages", s.research.totalResearchPackages), line("News opportunities", s.news.totalOpportunities), line("Drafts ready", s.drafts.dashboard.draftsReadyForReview), line("Pending reviews", s.reviews.dashboard.pendingReviews)]),
    makeSection("Decision Needed", formatItems(s.reviews.pendingReviews, (item) => `Review ${item.title} — ${item.reviewId}`, "No pending founder approvals.")),
  ], { snapshots: s, date: input.date });
}

function seoSummary() {
  const drafts = getDraftGenerationSummary();
  const research = getResearchIntelligenceSummary();
  const publishing = getPublishingStatus();
  return response("seo_summary", "completed", [
    makeSection("SEO Summary", [line("Drafts", drafts.totalDrafts), line("Average readiness", `${drafts.dashboard.averageReadinessScore}%`), line("Research packages", research.totalResearchPackages), line("Published articles", publishing.publishedArticleCount)]),
  ], { drafts, research, publishing });
}

function brandGrowthSummary() {
  const assistant = getHermesFounderAssistantSummary();
  const dna = getFounderDNASummary();
  return response("brand_growth_summary", "completed", [
    makeSection("Brand Growth Summary", [line("Founder stories", assistant.totalFounderStories), line("Product ideas", assistant.totalProductIdeas), line("Business ideas", assistant.totalBusinessIdeas), line("Topics to own", (dna.activeTopics || []).join(", ") || "Not set")]),
  ], { assistant, dna });
}

function workflowOrchestrator(commandId, input) {
  const workflowOrchestrator = getFounderWorkflowOrchestrator(input);
  return response(commandId, "completed", workflowOrchestrator.sections.map((item) => makeSection(item.title, item.items)), { workflowOrchestrator });
}

function publishingIntegration(commandId, input) {
  const publishingIntegration = getPersonaOSPublishingIntegration(input);
  return response(commandId, "completed", publishingIntegration.sections.map((item) => makeSection(item.title, item.items)), { publishingIntegration });
}

export function executePersonaOSCommand(message, input = {}) {
  const normalized = normalizePersonaOSCommand(message);
  if (!normalized.commandId) throw new Error(`Unsupported PersonaOS iMessage command: ${message}`);
  switch (normalized.commandId) {
    case "good_morning":
    case "daily_summary":
      return dailyResponse(normalized.commandId, input);
    case "todays_work":
      return todaysWork(input);
    case "overnight_changes":
      return overnightChanges();
    case "create_weekly_article":
      return createWeeklyArticle(input);
    case "article_readiness":
      return articleReadiness();
    case "missing_information":
      return missingInformation();
    case "pending_article_reviews":
      return pendingArticleReviews();
    case "approve_article":
      return approveArticle(message);
    case "reject_article":
      return rejectArticle(message);
    case "remember_this":
      return rememberThis(message);
    case "save_this_idea":
      return saveThisIdea(message);
    case "recent_ideas": {
      const ideas = showRecentIdeas();
      return response("recent_ideas", "completed", [makeSection("Recent Ideas", formatItems(ideas.items, (item) => `${item.title} (${item.category || "idea"})`, "No recent ideas found."))], ideas);
    }
    case "weekly_objective":
      return weeklyObjective(input);
    case "goals":
      return founderGoals();
    case "system_health":
      return systemHealth();
    case "publishing_status":
      return publishingIntegration(normalized.commandId, input);
    case "review_queue":
      return reviewQueue();
    case "research_summary":
      return researchSummary();
    case "news_summary":
      return newsSummary();
    case "executive_briefing":
      return executiveBriefing(input);
    case "weekly_report":
      return executiveBriefing(input, "weekly_report");
    case "monthly_report":
      return executiveBriefing(input, "monthly_report");
    case "seo_summary":
      return seoSummary();
    case "brand_growth_summary":
      return brandGrowthSummary();
    case "workflow_next_action":
    case "workflow_stage":
    case "workflow_blockers":
      return workflowOrchestrator(normalized.commandId, input);
    case "article_publish_readiness":
    case "articles_waiting":
    case "ready_for_founder_approval":
      return publishingIntegration(normalized.commandId, input);
    default:
      throw new Error(`Unsupported PersonaOS iMessage command: ${message}`);
  }
}

export function formatPersonaOSCommandResponse(result) {
  if (result.commandId === "good_morning" && result.data?.morningRoutine) {
    return formatFounderMorningRoutineForIMessage(result.data.morningRoutine);
  }
  if (["workflow_next_action", "workflow_stage", "workflow_blockers"].includes(result.commandId) && result.data?.workflowOrchestrator) {
    return formatFounderWorkflowOrchestratorForIMessage(result.data.workflowOrchestrator);
  }
  if (["publishing_status", "article_publish_readiness", "articles_waiting", "ready_for_founder_approval"].includes(result.commandId) && result.data?.publishingIntegration) {
    return formatPersonaOSPublishingIntegrationForIMessage(result.data.publishingIntegration);
  }
  const lines = [`PersonaOS ${result.category}: ${commandMeta(result.commandId).phrases[0]}`];
  for (const section of result.sections || []) {
    if (section.title === "Safety") continue;
    lines.push("", section.title);
    for (const item of section.lines || []) lines.push(`- ${item}`);
  }
  if (result.displaySafetyFooter === true) {
    lines.push("", "Safety", `• ${STANDARD_PROTECTED_ACTION_FOOTER}`);
  }
  return lines.join("\n").slice(0, 1800);
}
