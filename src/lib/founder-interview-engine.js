import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getFounderMemorySummary } from "./founder-memory-engine.js";
import { getVaultSummary } from "./founder-intelligence-vault.js";
import { getFounderDNASummary } from "./founder-dna-profile.js";
import { getWeeklyObjectiveSummary } from "./weekly-founder-objective-system.js";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { getNewsIntelligenceSummary } from "./news-intelligence-engine.js";
import { getWorkflowSummary } from "./founder-content-workflow-engine.js";

export const INTERVIEW_TYPES = Object.freeze([
  "weekly_article",
  "breaking_news_article",
  "founder_story",
  "product_announcement",
  "seo_pillar",
  "thought_leadership",
  "executive_briefing",
]);
export const INTERVIEW_STATUSES = Object.freeze(["draft", "active", "in_progress", "completed", "archived", "cancelled"]);
export const RESPONSE_COMPLETION_STATES = Object.freeze(["unanswered", "answered", "needs_follow_up", "skipped"]);
const FOUNDER_APPROVAL_STATES = Object.freeze(["not_requested", "ready_for_review", "approved", "rejected", "changes_requested"]);

const DEFAULT_QUESTION_TEMPLATES = Object.freeze({
  weekly_article: [
    "What should this week's article help the reader understand?",
    "What founder experience makes this topic real for you?",
    "What should stay private or unclaimed in this article?",
    "What action should the reader take after reading?",
  ],
  breaking_news_article: [
    "What happened, and why does it matter to your audience?",
    "What is your founder perspective on this development?",
    "What facts still need verification before drafting?",
    "What is the safest public angle for this news?",
  ],
  founder_story: [
    "What moment or lesson should this story center on?",
    "What changed in your thinking because of this experience?",
    "What details are safe to share publicly?",
    "What should another founder learn from this?",
  ],
  product_announcement: [
    "What changed in the product?",
    "Who is this announcement for?",
    "What user problem does this solve?",
    "What claims must be avoided until proven?",
  ],
  seo_pillar: [
    "What core topic should this pillar own?",
    "What subtopics must be covered?",
    "What founder POV makes this different from generic SEO content?",
    "What proof or citations are required before drafting?",
  ],
  thought_leadership: [
    "What strong point of view should this piece defend?",
    "What founder experience supports that point of view?",
    "What objection should the article address?",
    "What should the reader believe or do differently?",
  ],
  executive_briefing: [
    "What decision should this briefing help the founder make?",
    "What are the key risks and opportunities?",
    "What evidence should be reviewed before recommendations?",
    "What next action should remain founder-approved?",
  ],
});

const DEFAULT_STORE = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS Founder Interview Engine MVP. Private-by-default guided question framework before drafting.",
  safety: {
    defaultVisibility: "private",
    founderApprovalRequired: true,
    automaticInterviewsEnabled: false,
    aiGeneratedQuestionsEnabled: false,
    articleGenerationEnabled: false,
    draftCreationEnabled: false,
    publishingEnabled: false,
    publicResponseExposureEnabled: false,
  },
  questionTemplates: DEFAULT_QUESTION_TEMPLATES,
  interviews: [],
});

function interviewPath() {
  return process.env.PERSONAOS_INTERVIEW_PATH || path.join(process.cwd(), "content", "founder-interviews", "interviews.json");
}
function ensureStore() {
  const filePath = interviewPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_STORE, null, 2)}\n`);
}
export function readFounderInterviewStore() {
  ensureStore();
  const parsed = JSON.parse(fs.readFileSync(interviewPath(), "utf8"));
  return {
    ...DEFAULT_STORE,
    ...parsed,
    safety: { ...DEFAULT_STORE.safety, ...(parsed.safety || {}) },
    questionTemplates: { ...DEFAULT_QUESTION_TEMPLATES, ...(parsed.questionTemplates || {}) },
    interviews: Array.isArray(parsed.interviews) ? parsed.interviews : [],
  };
}
function writeFounderInterviewStore(store) {
  fs.writeFileSync(interviewPath(), `${JSON.stringify(store, null, 2)}\n`);
}
function nowIso() { return new Date().toISOString(); }
function normalizeString(value) { return String(value ?? "").trim(); }
function normalizeArray(value) { return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : []; }
function validType(type) { return INTERVIEW_TYPES.includes(type) ? type : "weekly_article"; }
function validStatus(status) { return INTERVIEW_STATUSES.includes(status) ? status : "draft"; }
function validCompletionState(state) { return RESPONSE_COMPLETION_STATES.includes(state) ? state : "unanswered"; }
function validApprovalState(state) { return FOUNDER_APPROVAL_STATES.includes(state) ? state : "not_requested"; }
function makeId(title) {
  const raw = normalizeString(title).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48) || "interview";
  return `fi_${raw}_${crypto.randomBytes(4).toString("hex")}`;
}
function makeQuestionId(index) { return `q_${String(index + 1).padStart(2, "0")}`; }

export function getQuestionTemplates() {
  return readFounderInterviewStore().questionTemplates;
}
export function updateQuestionTemplates(interviewType, questions = []) {
  const type = validType(interviewType);
  const normalized = normalizeArray(questions);
  if (!normalized.length) throw new Error("Question templates cannot be empty");
  const store = readFounderInterviewStore();
  store.questionTemplates = { ...store.questionTemplates, [type]: normalized };
  writeFounderInterviewStore(store);
  return store.questionTemplates;
}

function createResponses(interviewType, existingResponses = null) {
  if (Array.isArray(existingResponses) && existingResponses.length) return existingResponses;
  const templates = getQuestionTemplates()[validType(interviewType)] || DEFAULT_QUESTION_TEMPLATES.weekly_article;
  return templates.map((question, index) => ({
    questionId: makeQuestionId(index),
    question,
    founderResponse: "",
    responseTimestamp: null,
    completionState: "unanswered",
    confidence: 0,
    linkedMemoryIds: [],
  }));
}
function calcProgress(responses = []) {
  const total = responses.length;
  const questionsAnswered = responses.filter((r) => r.completionState === "answered").length;
  const questionsRemaining = Math.max(0, total - questionsAnswered);
  const completionPercentage = total ? Math.round((questionsAnswered / total) * 100) : 0;
  const unanswered = responses.filter((r) => r.completionState !== "answered");
  return {
    questionsAnswered,
    questionsRemaining,
    completionPercentage,
    missingInformation: unanswered.map((r) => r.question),
    recommendedFollowUpQuestions: unanswered.slice(0, 3).map((r) => r.question),
    readyForDrafting: total > 0 && questionsAnswered === total,
  };
}
function integrations(input = {}) {
  return {
    founderMemory: { available: true, linkedEntries: normalizeArray(input.linkedFounderMemoryEntryIds), automaticCaptureEnabled: false },
    vault: { available: true, linkedEntries: normalizeArray(input.linkedVaultEntryIds), publicUseRequiresFounderApproval: true },
    founderDNA: { available: true, usedForTemplateContext: true, aiQuestionGenerationEnabled: false },
    weeklyObjective: { available: true, objectiveId: normalizeString(input.weeklyObjectiveId) },
    researchIntelligence: { available: true, linkedPackages: normalizeArray(input.linkedResearchPackageIds), automaticResearchEnabled: false },
    newsIntelligence: { available: true, linkedOpportunities: normalizeArray(input.linkedNewsOpportunityIds), autonomousMonitoringEnabled: false },
    contentWorkflow: { available: true, workflowId: normalizeString(input.workflowId), automaticWorkflowExecutionEnabled: false },
  };
}
function buildInterview(input = {}, existing = {}) {
  const interviewType = validType(input.interviewType ?? existing.interviewType);
  const title = normalizeString(input.title ?? existing.title);
  if (!title) throw new Error("Interview title is required");
  const responses = createResponses(interviewType, input.responses ?? existing.responses);
  const progress = calcProgress(responses);
  const linkedFounderMemoryEntryIds = normalizeArray(input.linkedFounderMemoryEntryIds ?? existing.linkedFounderMemoryEntryIds);
  const linkedVaultEntryIds = normalizeArray(input.linkedVaultEntryIds ?? existing.linkedVaultEntryIds);
  const linkedResearchPackageIds = normalizeArray(input.linkedResearchPackageIds ?? existing.linkedResearchPackageIds);
  const linkedNewsOpportunityIds = normalizeArray(input.linkedNewsOpportunityIds ?? existing.linkedNewsOpportunityIds);
  const linkedArticles = normalizeArray(input.linkedArticles ?? existing.linkedArticles);
  const workflowId = normalizeString(input.workflowId ?? existing.workflowId);
  const weeklyObjectiveId = normalizeString(input.weeklyObjectiveId ?? existing.weeklyObjectiveId);
  return {
    interviewId: existing.interviewId || input.interviewId || makeId(title),
    workflowId,
    weeklyObjectiveId,
    interviewType,
    title,
    status: validStatus(input.status ?? existing.status),
    completionPercentage: progress.completionPercentage,
    createdAt: existing.createdAt || nowIso(),
    updatedAt: nowIso(),
    linkedFounderMemoryEntryIds,
    linkedVaultEntryIds,
    linkedResearchPackageIds,
    linkedNewsOpportunityIds,
    linkedArticles,
    founderApprovalState: validApprovalState(input.founderApprovalState ?? existing.founderApprovalState),
    responses,
    progress,
    visibility: "private",
    founderApprovalRequired: true,
    integrations: integrations({ workflowId, weeklyObjectiveId, linkedFounderMemoryEntryIds, linkedVaultEntryIds, linkedResearchPackageIds, linkedNewsOpportunityIds }),
    automation: {
      automaticInterviewsEnabled: false,
      aiGeneratedQuestionsEnabled: false,
      articleGenerationEnabled: false,
      draftCreationEnabled: false,
      publishingEnabled: false,
    },
    safety: {
      privateByDefault: true,
      noPublicResponses: true,
      founderApprovalRequired: true,
      noAutomaticInterviews: true,
      noAiGeneratedQuestions: true,
      noArticleGeneration: true,
      noDraftCreation: true,
      noPublishing: true,
    },
  };
}

export function createFounderInterview(input = {}) {
  const store = readFounderInterviewStore();
  const interview = buildInterview(input);
  store.interviews.push(interview);
  writeFounderInterviewStore(store);
  return interview;
}
export function retrieveFounderInterview(interviewId) {
  return readFounderInterviewStore().interviews.find((item) => item.interviewId === interviewId) || null;
}
export function updateFounderInterview(interviewId, updates = {}) {
  const store = readFounderInterviewStore();
  const index = store.interviews.findIndex((item) => item.interviewId === interviewId);
  if (index === -1) throw new Error(`Founder interview not found: ${interviewId}`);
  const updated = buildInterview({ ...store.interviews[index], ...updates }, store.interviews[index]);
  store.interviews[index] = updated;
  writeFounderInterviewStore(store);
  return updated;
}
export function deleteFounderInterview(interviewId) {
  const store = readFounderInterviewStore();
  const index = store.interviews.findIndex((item) => item.interviewId === interviewId);
  if (index === -1) throw new Error(`Founder interview not found: ${interviewId}`);
  const [deleted] = store.interviews.splice(index, 1);
  writeFounderInterviewStore(store);
  return deleted;
}
export function searchFounderInterviews(query = {}) {
  const keyword = normalizeString(query.keyword).toLowerCase();
  const status = normalizeString(query.status);
  const interviewType = normalizeString(query.interviewType);
  const workflowId = normalizeString(query.workflowId);
  const weeklyObjectiveId = normalizeString(query.weeklyObjectiveId);
  return readFounderInterviewStore().interviews.filter((item) => {
    const searchable = [item.title, item.interviewType, item.status, item.workflowId, item.weeklyObjectiveId, ...item.linkedArticles].join(" ").toLowerCase();
    if (keyword && !searchable.includes(keyword)) return false;
    if (status && item.status !== status) return false;
    if (interviewType && item.interviewType !== interviewType) return false;
    if (workflowId && item.workflowId !== workflowId) return false;
    if (weeklyObjectiveId && item.weeklyObjectiveId !== weeklyObjectiveId) return false;
    return true;
  }).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
export function answerInterviewQuestion(interviewId, questionId, founderResponse, options = {}) {
  const interview = retrieveFounderInterview(interviewId);
  if (!interview) throw new Error(`Founder interview not found: ${interviewId}`);
  const responses = interview.responses.map((response) => {
    if (response.questionId !== questionId) return response;
    return {
      ...response,
      founderResponse: normalizeString(founderResponse),
      responseTimestamp: nowIso(),
      completionState: validCompletionState(options.completionState || "answered"),
      confidence: Math.max(0, Math.min(1, Number(options.confidence ?? response.confidence ?? 0.8))),
      linkedMemoryIds: normalizeArray(options.linkedMemoryIds ?? response.linkedMemoryIds),
    };
  });
  if (!responses.some((r) => r.questionId === questionId)) throw new Error(`Question not found: ${questionId}`);
  const nextStatus = interview.status === "draft" ? "in_progress" : interview.status;
  return updateFounderInterview(interviewId, { responses, status: nextStatus });
}
export function getInterviewProgress(interviewId) {
  const interview = retrieveFounderInterview(interviewId);
  if (!interview) throw new Error(`Founder interview not found: ${interviewId}`);
  return calcProgress(interview.responses);
}
export function getNextInterviewQuestion(interviewId) {
  const interview = retrieveFounderInterview(interviewId);
  if (!interview) throw new Error(`Founder interview not found: ${interviewId}`);
  return interview.responses.find((r) => r.completionState !== "answered") || null;
}
function preview(item) {
  if (!item) return null;
  const progress = calcProgress(item.responses || []);
  return {
    interviewId: item.interviewId,
    workflowId: item.workflowId,
    weeklyObjectiveId: item.weeklyObjectiveId,
    interviewType: item.interviewType,
    title: item.title,
    status: item.status,
    completionPercentage: progress.completionPercentage,
    questionsAnswered: progress.questionsAnswered,
    questionsRemaining: progress.questionsRemaining,
    founderApprovalState: item.founderApprovalState,
    linkedFounderMemoryEntryCount: item.linkedFounderMemoryEntryIds.length,
    linkedVaultEntryCount: item.linkedVaultEntryIds.length,
    linkedResearchPackageCount: item.linkedResearchPackageIds.length,
    linkedNewsOpportunityCount: item.linkedNewsOpportunityIds.length,
    linkedArticleCount: item.linkedArticles.length,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    visibility: item.visibility,
  };
}
function countBy(items, key) {
  const map = new Map();
  for (const item of items) map.set(item[key], (map.get(item[key]) || 0) + 1);
  return [...map.entries()].map(([value, count]) => ({ [key]: value, count }));
}
export function getFounderInterviewSummary(limit = 5) {
  const store = readFounderInterviewStore();
  const items = store.interviews;
  const previews = items.map(preview).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return {
    totalInterviews: items.length,
    activeInterviews: items.filter((item) => ["active", "in_progress", "draft"].includes(item.status)).length,
    completedInterviews: items.filter((item) => item.status === "completed").length,
    interviewCompletion: items.length ? Math.round(items.reduce((sum, item) => sum + calcProgress(item.responses).completionPercentage, 0) / items.length) : 0,
    draftReadyInterviews: previews.filter((item) => item.completionPercentage === 100 && item.status !== "archived" && item.status !== "cancelled").slice(0, limit),
    unansweredQuestions: items.reduce((sum, item) => sum + calcProgress(item.responses).questionsRemaining, 0),
    interviewTypes: countBy(items, "interviewType"),
    recentInterviews: previews.slice(0, limit),
    privateByDefault: store.safety.defaultVisibility === "private",
    founderApprovalRequired: store.safety.founderApprovalRequired === true,
    automaticInterviewsEnabled: store.safety.automaticInterviewsEnabled === true,
    aiGeneratedQuestionsEnabled: store.safety.aiGeneratedQuestionsEnabled === true,
    articleGenerationEnabled: store.safety.articleGenerationEnabled === true,
    draftCreationEnabled: store.safety.draftCreationEnabled === true,
    publishingEnabled: store.safety.publishingEnabled === true,
    publicResponseExposureEnabled: store.safety.publicResponseExposureEnabled === true,
    hermesPreparation: {
      canAskNextQuestionLater: true,
      canContinueInterviewLater: true,
      canListMissingInformationLater: true,
      canCheckDraftReadinessLater: true,
      automaticConversationEnabled: false,
    },
    systemIntegrations: {
      founderMemoryOperational: getFounderMemorySummary().privateByDefault === true,
      vaultOperational: getVaultSummary().privateByDefault === true,
      founderDNAOperational: getFounderDNASummary().privateByDefault === true,
      weeklyObjectiveOperational: getWeeklyObjectiveSummary().privateByDefault === true,
      researchIntelligenceOperational: getResearchIntelligenceSummary().privateByDefault === true,
      newsIntelligenceOperational: getNewsIntelligenceSummary().privateByDefault === true,
      contentWorkflowOperational: getWorkflowSummary().privateByDefault === true,
    },
  };
}
export function getFounderInterviewHermesBrief(input = {}) {
  const question = normalizeString(input.question).toLowerCase();
  let interview = input.interviewId ? retrieveFounderInterview(input.interviewId) : null;
  if (!interview) interview = searchFounderInterviews({ status: "active" })[0] || searchFounderInterviews({ status: "in_progress" })[0] || null;
  const progress = interview ? calcProgress(interview.responses) : null;
  let recommendedResponseType = "continue_interview";
  if (question.includes("ask next")) recommendedResponseType = "next_question";
  if (question.includes("missing")) recommendedResponseType = "missing_information";
  if (question.includes("ready")) recommendedResponseType = "draft_readiness";
  return {
    question: input.question || "Founder interview brief",
    recommendedResponseType,
    interview: preview(interview),
    nextQuestion: interview ? getNextInterviewQuestion(interview.interviewId) : null,
    missingInformation: progress ? progress.missingInformation : [],
    recommendedFollowUpQuestions: progress ? progress.recommendedFollowUpQuestions : [],
    readyForDrafting: progress ? progress.readyForDrafting : false,
    automaticConversationStarted: false,
    automaticInterviewStarted: false,
    aiGeneratedQuestionsCreated: false,
    articleGenerated: false,
    draftCreated: false,
    published: false,
    founderApprovalRequired: true,
  };
}
