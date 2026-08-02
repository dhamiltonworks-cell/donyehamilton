import {
  createConversation,
  getConversation,
  searchConversations,
  getFounderMemorySummary,
  generateConversationSummary,
  classifyConversation,
} from "./founder-memory-engine.js";
import { getEntry, searchEntries, getVaultSummary } from "./founder-intelligence-vault.js";
import { getFounderDNASummary } from "./founder-dna-profile.js";

export const ASSISTANT_ACTIONS = Object.freeze([
  "remember_this",
  "find_my_idea_about",
  "show_my_recent_ideas",
  "show_my_recent_lessons",
  "show_my_weekly_objectives",
  "search_my_founder_vault",
  "summarize_what_ive_been_working_on",
]);

function normalizeArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function normalizeString(value) {
  return String(value ?? "").trim();
}

function toConversationPreview(conversation) {
  return {
    id: conversation.id,
    timestamp: conversation.timestamp,
    title: conversation.title,
    summary: conversation.summary,
    source: conversation.source,
    category: conversation.category,
    tags: conversation.tags,
    confidence: conversation.confidence,
    visibility: conversation.visibility,
    founderApprovalStatus: conversation.founderApprovalStatus,
    relatedProducts: conversation.relatedProducts,
    relatedArticles: conversation.relatedArticles,
    relatedVaultEntryIds: conversation.relatedVaultEntryIds,
    relatedFounderDNAReferences: conversation.relatedFounderDNAReferences,
  };
}

function toVaultPreview(entry) {
  return {
    id: entry.id,
    timestamp: entry.timestamp,
    category: entry.category,
    title: entry.title,
    tags: entry.tags,
    relatedProducts: entry.relatedProducts,
    relatedArticles: entry.relatedArticles,
    confidence: entry.confidence,
    visibility: entry.visibility,
  };
}

function sortNewest(items) {
  return [...items].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
}

export function prepareManualSave(input = {}) {
  const title = normalizeString(input.title) || "Manual founder memory";
  const content = normalizeString(input.content);
  if (!content) throw new Error("Manual save requires conversation content");
  const category = input.category || classifyConversation({ title, content });
  const preview = {
    title,
    summary: normalizeString(input.summary) || generateConversationSummary(content),
    source: normalizeString(input.source) || "manual_hermes",
    category,
    tags: normalizeArray(input.tags),
    confidence: typeof input.confidence === "number" ? Math.max(0, Math.min(1, input.confidence)) : 0.75,
    visibility: "private",
    founderApprovalStatus: "not_requested",
    relatedVaultEntryIds: normalizeArray(input.relatedVaultEntryIds),
    relatedFounderDNAReferences: normalizeArray(input.relatedFounderDNAReferences),
    relatedProducts: normalizeArray(input.relatedProducts),
    relatedArticles: normalizeArray(input.relatedArticles),
    relatedConversationIds: normalizeArray(input.relatedConversationIds),
  };
  return {
    status: "pending_confirmation",
    confirmationRequired: true,
    writePerformed: false,
    publicUseApproved: false,
    message: "Founder confirmation required before saving this memory.",
    preview,
    pendingConversation: {
      ...preview,
      content,
    },
  };
}

export function confirmManualSave(prepared, options = {}) {
  if (options.confirmed !== true) {
    throw new Error("Founder confirmation is required before writing a new memory.");
  }
  const pending = prepared?.pendingConversation;
  if (!pending?.content) throw new Error("Prepared manual save payload is missing pending conversation content");
  return createConversation({
    ...pending,
    visibility: "private",
    founderApprovalStatus: "not_requested",
  });
}

export function saveConversationWithConfirmation(input = {}) {
  const { confirmed, ...conversationInput } = input;
  const prepared = prepareManualSave(conversationInput);
  return confirmManualSave(prepared, { confirmed });
}

export function retrieveConversation(id) {
  return getConversation(id);
}

export function searchFounderConversations(query = {}) {
  return searchConversations(query).map(toConversationPreview);
}

export function retrieveVaultEntry(id) {
  return getEntry(id);
}

export function searchFounderVault(query = {}) {
  return searchEntries(query).map(toVaultPreview);
}

export function retrieveFounderDNASummary() {
  return getFounderDNASummary();
}

export function showRecentIdeas(limit = 5) {
  const productConversations = searchConversations({ category: "product_idea" }).map(toConversationPreview);
  const businessConversations = searchConversations({ category: "business_idea" }).map(toConversationPreview);
  const articleConversations = searchConversations({ category: "article_idea" }).map(toConversationPreview);
  const vaultProductIdeas = searchEntries({ category: "product_idea" }).map(toVaultPreview);
  const vaultBusinessIdeas = searchEntries({ category: "business_idea" }).map(toVaultPreview);
  const vaultArticleIdeas = searchEntries({ category: "future_article_idea" }).map(toVaultPreview);
  const items = sortNewest([
    ...productConversations,
    ...businessConversations,
    ...articleConversations,
    ...vaultProductIdeas,
    ...vaultBusinessIdeas,
    ...vaultArticleIdeas,
  ]).slice(0, limit);
  return {
    totalProductIdeas: productConversations.length + vaultProductIdeas.length,
    totalBusinessIdeas: businessConversations.length + vaultBusinessIdeas.length,
    totalArticleIdeas: articleConversations.length + vaultArticleIdeas.length,
    items,
    privateByDefault: true,
    publicUseRequiresFounderApproval: true,
  };
}

export function showRecentLessons(limit = 5) {
  const memoryLessons = searchConversations({ category: "lesson_learned" }).map(toConversationPreview);
  const vaultLessons = searchEntries({ category: "lesson_learned" }).map(toVaultPreview);
  return {
    totalLessonsLearned: memoryLessons.length + vaultLessons.length,
    items: sortNewest([...memoryLessons, ...vaultLessons]).slice(0, limit),
    privateByDefault: true,
    publicUseRequiresFounderApproval: true,
  };
}

export function showWeeklyObjectives(limit = 5) {
  const memoryObjectives = searchConversations({ category: "weekly_objective" }).map(toConversationPreview);
  const vaultObjectives = searchEntries({ category: "weekly_objective" }).map(toVaultPreview);
  return {
    totalWeeklyObjectives: memoryObjectives.length + vaultObjectives.length,
    items: sortNewest([...memoryObjectives, ...vaultObjectives]).slice(0, limit),
    privateByDefault: true,
    publicUseRequiresFounderApproval: true,
  };
}

export function summarizeFounderWork(limit = 5) {
  const memorySummary = getFounderMemorySummary(limit);
  const vaultSummary = getVaultSummary(limit);
  const ideas = showRecentIdeas(limit);
  const lessons = showRecentLessons(limit);
  const weeklyObjectives = showWeeklyObjectives(limit);
  const recentlyAddedEntries = sortNewest([
    ...memorySummary.recentConversations,
    ...vaultSummary.recentEntries,
  ]).slice(0, limit);
  return {
    totalSavedConversations: memorySummary.totalConversations,
    totalFounderStories: searchConversations({ category: "founder_story" }).length + searchEntries({ category: "founder_story" }).length,
    totalProductIdeas: ideas.totalProductIdeas,
    totalBusinessIdeas: ideas.totalBusinessIdeas,
    totalLessonsLearned: lessons.totalLessonsLearned,
    totalWeeklyObjectives: weeklyObjectives.totalWeeklyObjectives,
    recentlyAddedEntries,
    activeFounderDNATopics: getFounderDNASummary().activeTopics,
    activeFounderDNAProducts: getFounderDNASummary().activeProducts,
    privateByDefault: true,
    publicUseRequiresFounderApproval: true,
    automaticConversationCaptureEnabled: false,
    publishingIntegrationEnabled: false,
  };
}

export function getHermesFounderAssistantSummary(limit = 5) {
  const summary = summarizeFounderWork(limit);
  return {
    ...summary,
    requiresFounderConfirmationBeforeWrite: true,
    availableActions: [...ASSISTANT_ACTIONS],
    dashboardSafeOnly: true,
    noPrivateContentExposed: true,
    voiceMemoIngestionEnabled: false,
    semanticRetrievalEnabled: false,
    researchIntelligenceEnabled: false,
  };
}

export function executeFounderAssistantAction(action, params = {}) {
  if (!ASSISTANT_ACTIONS.includes(action)) throw new Error(`Unsupported Hermes Founder Assistant action: ${action}`);
  switch (action) {
    case "remember_this":
      return prepareManualSave(params);
    case "find_my_idea_about": {
      const keyword = params.keyword || params.query || "";
      const conversations = searchConversations({ keyword }).filter((item) => ["product_idea", "business_idea", "article_idea"].includes(item.category)).map(toConversationPreview);
      const vaultEntries = searchEntries({ keyword }).filter((item) => ["product_idea", "business_idea", "future_article_idea"].includes(item.category)).map(toVaultPreview);
      return { items: sortNewest([...conversations, ...vaultEntries]), privateByDefault: true, publicUseRequiresFounderApproval: true };
    }
    case "show_my_recent_ideas":
      return showRecentIdeas(params.limit);
    case "show_my_recent_lessons":
      return showRecentLessons(params.limit);
    case "show_my_weekly_objectives":
      return showWeeklyObjectives(params.limit);
    case "search_my_founder_vault":
      return { items: searchFounderVault({ keyword: params.keyword || params.query, category: params.category, relatedProduct: params.relatedProduct }), privateByDefault: true, publicUseRequiresFounderApproval: true };
    case "summarize_what_ive_been_working_on":
      return summarizeFounderWork(params.limit);
    default:
      throw new Error(`Unsupported Hermes Founder Assistant action: ${action}`);
  }
}
