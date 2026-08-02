import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { getWorkflowSummary } from "./founder-content-workflow-engine.js";
import { getHermesFounderAssistantSummary } from "./hermes-founder-assistant.js";
import { getFounderMemorySummary } from "./founder-memory-engine.js";

export const DEFAULT_TRACKED_TOPICS = Object.freeze([
  "OpenAI",
  "ChatGPT",
  "GPT models",
  "Apple",
  "Google",
  "Gemini",
  "Anthropic",
  "Claude",
  "Microsoft AI",
  "Meta AI",
  "xAI",
  "OpenClaw",
  "PersonaOS",
  "Hermes",
  "4SCRN",
  "SEO",
  "AI Agents",
]);

export const OPPORTUNITY_STATUSES = Object.freeze(["new", "reviewing", "approved", "rejected", "archived"]);
export const RECOMMENDATION_TYPES = Object.freeze(["weekly_article", "breaking_news_article", "research_project", "ignore", "monitor"]);
export const PRIORITIES = Object.freeze(["low", "medium", "high"]);

const DEFAULT_STORE = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS News Intelligence Engine MVP. Private-by-default opportunity framework. No live retrieval or automatic execution.",
  safety: {
    defaultVisibility: "private",
    founderApprovalRequired: true,
    liveWebCrawlingEnabled: false,
    autonomousNewsMonitoringEnabled: false,
    automaticArticleGenerationEnabled: false,
    automaticWorkflowExecutionEnabled: false,
    automaticPublishingEnabled: false,
    publicOpportunityExposureEnabled: false,
  },
  trackedTopics: DEFAULT_TRACKED_TOPICS,
  opportunities: [],
});

function newsPath() {
  return process.env.PERSONAOS_NEWS_PATH || path.join(process.cwd(), "content", "news-intelligence", "news-opportunities.json");
}

function ensureStore() {
  const filePath = newsPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_STORE, null, 2)}\n`);
}

export function readNewsStore() {
  ensureStore();
  const parsed = JSON.parse(fs.readFileSync(newsPath(), "utf8"));
  return {
    ...DEFAULT_STORE,
    ...parsed,
    safety: { ...DEFAULT_STORE.safety, ...(parsed.safety || {}) },
    trackedTopics: Array.isArray(parsed.trackedTopics) ? parsed.trackedTopics : DEFAULT_TRACKED_TOPICS,
    opportunities: Array.isArray(parsed.opportunities) ? parsed.opportunities : [],
  };
}

function writeNewsStore(store) {
  fs.writeFileSync(newsPath(), `${JSON.stringify(store, null, 2)}\n`);
}

function nowIso() { return new Date().toISOString(); }
function normalizeString(value) { return String(value ?? "").trim(); }
function normalizeArray(value) { return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : []; }
function validStatus(status) { return OPPORTUNITY_STATUSES.includes(status) ? status : "new"; }
function validPriority(priority) { return PRIORITIES.includes(priority) ? priority : "medium"; }
function validRecommendation(type) { return RECOMMENDATION_TYPES.includes(type) ? type : "monitor"; }
function makeId(title) {
  const slug = normalizeString(title).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48) || "news";
  return `news_${slug}_${crypto.randomBytes(4).toString("hex")}`;
}

export function getTrackedTopics() {
  return readNewsStore().trackedTopics;
}

export function updateTrackedTopics(topics = []) {
  const store = readNewsStore();
  const normalized = [...new Set(normalizeArray(topics))];
  if (!normalized.length) throw new Error("Tracked topics cannot be empty");
  store.trackedTopics = normalized;
  writeNewsStore(store);
  return store.trackedTopics;
}

export function recommendOpportunityAction(opportunity = {}) {
  const status = normalizeString(opportunity.status);
  const priority = validPriority(opportunity.priority);
  const confidence = typeof opportunity.confidence === "number" ? opportunity.confidence : 0.5;
  const sourceTier = normalizeString(opportunity.sourceTier) || "tier_4";
  if (status === "rejected" || status === "archived") {
    return { type: "ignore", label: "Ignore", recommendedAction: "Ignore or archive this opportunity. Founder rejected it or it is no longer useful." };
  }
  if (priority === "high" && confidence >= 0.8 && ["tier_1", "tier_2"].includes(sourceTier)) {
    return { type: "breaking_news_article", label: "Breaking News Article", recommendedAction: "Founder should review this timely opportunity before starting a breaking-news workflow." };
  }
  if (confidence >= 0.7 && ["tier_1", "tier_2", "tier_3"].includes(sourceTier)) {
    return { type: "weekly_article", label: "Weekly Article", recommendedAction: "Consider this for a founder-reviewed weekly article." };
  }
  if (confidence >= 0.35) {
    return { type: "monitor", label: "Monitor", recommendedAction: "Monitor this development. Do not start a workflow automatically." };
  }
  return { type: "ignore", label: "Ignore", recommendedAction: "Low-confidence opportunity. Ignore unless the Founder asks to revisit it." };
}

function buildIntegrations(input = {}) {
  return {
    researchIntelligence: { available: true, linkedPackages: normalizeArray(input.linkedResearchPackageIds), automaticResearchEnabled: false },
    contentWorkflow: { available: true, linkedWorkflows: normalizeArray(input.linkedWorkflowIds), automaticWorkflowExecutionEnabled: false },
    founderAssistant: { available: true, preparedQuestions: ["What happened today in AI?", "What should I write about?", "Any important Apple news?", "Anything new with OpenAI?"] },
    founderMemory: { available: true, linkedEntries: normalizeArray(input.linkedFounderMemoryEntryIds), automaticCaptureEnabled: false },
  };
}

function buildOpportunity(input = {}, existing = {}) {
  const topic = normalizeString(input.topic ?? existing.topic);
  const title = normalizeString(input.title ?? existing.title);
  const summary = normalizeString(input.summary ?? existing.summary);
  if (!topic) throw new Error("News opportunity topic is required");
  if (!title) throw new Error("News opportunity title is required");
  if (!summary) throw new Error("News opportunity summary is required");
  const createdAt = existing.createdAt || nowIso();
  const confidence = Math.max(0, Math.min(1, Number(input.confidence ?? existing.confidence ?? 0.5)));
  const priority = validPriority(input.priority ?? existing.priority);
  const sourceTier = normalizeString(input.sourceTier ?? existing.sourceTier) || "tier_4";
  const recommendation = recommendOpportunityAction({ ...existing, ...input, priority, confidence, sourceTier, status: input.status ?? existing.status });
  const suggestedWorkflowType = validRecommendation(input.suggestedWorkflowType ?? existing.suggestedWorkflowType ?? recommendation.type);
  const suggestedArticleType = normalizeString(input.suggestedArticleType ?? existing.suggestedArticleType) || recommendation.label;
  const recommendedAction = normalizeString(input.recommendedAction ?? existing.recommendedAction) || recommendation.recommendedAction;
  const linkedResearchPackageIds = normalizeArray(input.linkedResearchPackageIds ?? existing.linkedResearchPackageIds);
  const linkedWorkflowIds = normalizeArray(input.linkedWorkflowIds ?? existing.linkedWorkflowIds);
  const linkedFounderMemoryEntryIds = normalizeArray(input.linkedFounderMemoryEntryIds ?? existing.linkedFounderMemoryEntryIds);
  return {
    opportunityId: existing.opportunityId || input.opportunityId || makeId(title),
    topic,
    title,
    summary,
    priority,
    confidence,
    sourceTier,
    suggestedWorkflowType,
    suggestedArticleType,
    recommendedAction,
    recommendationType: recommendation.type,
    createdAt,
    updatedAt: nowIso(),
    status: validStatus(input.status ?? existing.status),
    visibility: "private",
    founderApprovalRequired: true,
    linkedResearchPackageIds,
    linkedWorkflowIds,
    linkedFounderMemoryEntryIds,
    integrations: buildIntegrations({ linkedResearchPackageIds, linkedWorkflowIds, linkedFounderMemoryEntryIds }),
    automation: {
      liveWebCrawlingEnabled: false,
      autonomousMonitoringEnabled: false,
      articleGenerationEnabled: false,
      workflowExecutionEnabled: false,
      researchExecutionEnabled: false,
      publishingEnabled: false,
    },
    safety: {
      privateByDefault: true,
      founderApprovalRequired: true,
      nothingPublicAutomatically: true,
      noAutomaticArticleGeneration: true,
      noAutomaticWorkflowExecution: true,
      noAutomaticPublishing: true,
    },
  };
}

export function createNewsOpportunity(input = {}) {
  const store = readNewsStore();
  const opportunity = buildOpportunity(input);
  if (!store.trackedTopics.includes(opportunity.topic)) store.trackedTopics.push(opportunity.topic);
  store.opportunities.push(opportunity);
  writeNewsStore(store);
  return opportunity;
}

export function retrieveNewsOpportunity(opportunityId) {
  return readNewsStore().opportunities.find((item) => item.opportunityId === opportunityId) || null;
}

export function updateNewsOpportunity(opportunityId, updates = {}) {
  const store = readNewsStore();
  const index = store.opportunities.findIndex((item) => item.opportunityId === opportunityId);
  if (index === -1) throw new Error(`News opportunity not found: ${opportunityId}`);
  const updated = buildOpportunity({ ...store.opportunities[index], ...updates }, store.opportunities[index]);
  store.opportunities[index] = updated;
  writeNewsStore(store);
  return updated;
}

export function deleteNewsOpportunity(opportunityId) {
  const store = readNewsStore();
  const index = store.opportunities.findIndex((item) => item.opportunityId === opportunityId);
  if (index === -1) throw new Error(`News opportunity not found: ${opportunityId}`);
  const [deleted] = store.opportunities.splice(index, 1);
  writeNewsStore(store);
  return deleted;
}

export function searchNewsOpportunities(query = {}) {
  const keyword = normalizeString(query.keyword).toLowerCase();
  const topic = normalizeString(query.topic).toLowerCase();
  const status = normalizeString(query.status);
  const priority = normalizeString(query.priority);
  const sourceTier = normalizeString(query.sourceTier);
  const linkedResearchPackageId = normalizeString(query.linkedResearchPackageId);
  const linkedWorkflowId = normalizeString(query.linkedWorkflowId);
  const linkedFounderMemoryEntryId = normalizeString(query.linkedFounderMemoryEntryId);
  return readNewsStore().opportunities.filter((item) => {
    const searchable = [item.topic, item.title, item.summary, item.recommendedAction, item.suggestedArticleType].join(" ").toLowerCase();
    if (keyword && !searchable.includes(keyword)) return false;
    if (topic && item.topic.toLowerCase() !== topic) return false;
    if (status && item.status !== status) return false;
    if (priority && item.priority !== priority) return false;
    if (sourceTier && item.sourceTier !== sourceTier) return false;
    if (linkedResearchPackageId && !item.linkedResearchPackageIds.includes(linkedResearchPackageId)) return false;
    if (linkedWorkflowId && !item.linkedWorkflowIds.includes(linkedWorkflowId)) return false;
    if (linkedFounderMemoryEntryId && !item.linkedFounderMemoryEntryIds.includes(linkedFounderMemoryEntryId)) return false;
    return true;
  }).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

function increment(map, key) { map.set(key, (map.get(key) || 0) + 1); }
function toPreview(item) {
  return {
    opportunityId: item.opportunityId,
    topic: item.topic,
    title: item.title,
    priority: item.priority,
    confidence: item.confidence,
    sourceTier: item.sourceTier,
    suggestedWorkflowType: item.suggestedWorkflowType,
    suggestedArticleType: item.suggestedArticleType,
    recommendedAction: item.recommendedAction,
    recommendationType: item.recommendationType,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    status: item.status,
    visibility: item.visibility,
  };
}

export function getNewsIntelligenceSummary(limit = 5) {
  const store = readNewsStore();
  const opportunities = store.opportunities;
  const topicCounts = new Map();
  for (const item of opportunities) increment(topicCounts, item.topic);
  const recent = opportunities.map(toPreview).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return {
    totalOpportunities: opportunities.length,
    newOpportunities: opportunities.filter((item) => item.status === "new").length,
    approvedOpportunities: opportunities.filter((item) => item.status === "approved").length,
    rejectedOpportunities: opportunities.filter((item) => item.status === "rejected").length,
    reviewingOpportunities: opportunities.filter((item) => item.status === "reviewing").length,
    archivedOpportunities: opportunities.filter((item) => item.status === "archived").length,
    topTrackedTopics: [...topicCounts.entries()].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count).slice(0, limit),
    highPriorityOpportunities: recent.filter((item) => item.priority === "high").slice(0, limit),
    recentRecommendations: recent.slice(0, limit),
    trackedTopics: store.trackedTopics,
    privateByDefault: store.safety.defaultVisibility === "private",
    founderApprovalRequired: store.safety.founderApprovalRequired === true,
    liveWebCrawlingEnabled: store.safety.liveWebCrawlingEnabled === true,
    autonomousNewsMonitoringEnabled: store.safety.autonomousNewsMonitoringEnabled === true,
    automaticArticleGenerationEnabled: store.safety.automaticArticleGenerationEnabled === true,
    automaticWorkflowExecutionEnabled: store.safety.automaticWorkflowExecutionEnabled === true,
    automaticPublishingEnabled: store.safety.automaticPublishingEnabled === true,
    publicOpportunityExposureEnabled: store.safety.publicOpportunityExposureEnabled === true,
    hermesPreparation: {
      canAnswerWhatHappenedTodayLater: true,
      canSuggestWhatToWriteAboutLater: true,
      canFilterByTopicLater: true,
      liveRetrievalEnabled: false,
    },
    systemIntegrations: {
      researchIntelligenceOperational: getResearchIntelligenceSummary().privateByDefault === true,
      contentWorkflowOperational: getWorkflowSummary().privateByDefault === true,
      founderAssistantOperational: getHermesFounderAssistantSummary().privateByDefault === true,
      founderMemoryOperational: getFounderMemorySummary().privateByDefault === true,
    },
  };
}

export function getNewsHermesBrief(input = {}) {
  const question = normalizeString(input.question).toLowerCase();
  const topic = normalizeString(input.topic);
  let items = [];
  if (topic) items = searchNewsOpportunities({ topic }).map(toPreview);
  else if (question.includes("apple")) items = searchNewsOpportunities({ topic: "Apple" }).map(toPreview);
  else if (question.includes("openai")) items = searchNewsOpportunities({ topic: "OpenAI" }).map(toPreview);
  else if (question.includes("write")) items = searchNewsOpportunities({ priority: "high" }).map(toPreview);
  else items = searchNewsOpportunities({}).map(toPreview);
  return {
    question: input.question || "News intelligence brief",
    trackedTopics: getTrackedTopics(),
    items: items.slice(0, 5),
    liveRetrievalPerformed: false,
    autonomousMonitoringPerformed: false,
    automaticWorkflowStarted: false,
    automaticArticleGenerated: false,
    automaticPublishingPerformed: false,
    founderReviewRequired: true,
  };
}
