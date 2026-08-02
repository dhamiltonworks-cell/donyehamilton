import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const CONVERSATION_CATEGORIES = Object.freeze([
  "product_idea",
  "business_idea",
  "founder_story",
  "weekly_objective",
  "lesson_learned",
  "article_idea",
  "meeting_summary",
  "general_conversation",
]);

export const CONVERSATION_VISIBILITY_LEVELS = Object.freeze(["private", "review", "public_approved"]);
export const APPROVAL_STATUSES = Object.freeze(["not_requested", "pending_review", "approved", "rejected"]);

const DEFAULT_MEMORY = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS Founder Memory Engine MVP. Private-by-default conversation layer. Public use requires explicit Founder approval.",
  safety: {
    defaultVisibility: "private",
    publicUseRequiresFounderApproval: true,
    automaticConversationCaptureEnabled: false,
    publishingIntegrationEnabled: false,
    voiceMemoIngestionEnabled: false,
    semanticRetrievalEnabled: false,
    researchIntelligenceEnabled: false,
  },
  conversations: [],
});

function memoryPath() {
  return process.env.PERSONAOS_FOUNDER_MEMORY_PATH || path.join(process.cwd(), "content", "founder-intelligence", "conversations.json");
}

function nowIso() {
  return new Date().toISOString();
}

function ensureMemoryFile() {
  const filePath = memoryPath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_MEMORY, null, 2)}\n`, "utf8");
}

function normalizeArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function normalizeString(value) {
  return String(value ?? "").trim();
}

function normalizeConfidence(value) {
  if (typeof value !== "number" || Number.isNaN(value)) return 0.75;
  return Math.max(0, Math.min(1, value));
}

function normalizeVisibility(value) {
  return CONVERSATION_VISIBILITY_LEVELS.includes(value) ? value : "private";
}

function normalizeApprovalStatus(value) {
  return APPROVAL_STATUSES.includes(value) ? value : "not_requested";
}

function sortNewest(conversations) {
  return [...conversations].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
}

export function generateConversationSummary(content = "", options = {}) {
  const maxLength = options.maxLength || 240;
  const clean = normalizeString(content).replace(/\s+/g, " ");
  if (!clean) return "";
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
  let summary = sentences.slice(0, 2).join(" ").trim();
  if (summary.length > maxLength) summary = `${summary.slice(0, maxLength - 1).trim()}…`;
  return summary;
}

export function classifyConversation(input = {}) {
  const haystack = `${input.title || ""} ${input.content || ""}`.toLowerCase();
  const checks = [
    ["meeting_summary", ["meeting summary", "meeting notes", "action items", "recap"]],
    ["weekly_objective", ["weekly objective", "week's objective", "this week", "weekly goal"]],
    ["lesson_learned", ["lesson learned", "lesson:", "what i learned", "learned from"]],
    ["product_idea", ["product idea", "feature idea", "build a", "add a private dashboard", "product:"]],
    ["business_idea", ["business idea", "business model", "package personaos", "go-to-market", "revenue idea"]],
    ["founder_story", ["founder story", "my story", "story about", "when i built", "building the first"]],
    ["article_idea", ["article idea", "future article", "write about", "blog idea", "essay idea"]],
  ];
  for (const [category, needles] of checks) {
    if (needles.some((needle) => haystack.includes(needle))) return category;
  }
  return "general_conversation";
}

function normalizeConversation(input = {}, existing = {}) {
  const timestamp = existing.timestamp || input.timestamp || nowIso();
  const content = normalizeString(input.content ?? existing.content);
  const category = CONVERSATION_CATEGORIES.includes(input.category)
    ? input.category
    : CONVERSATION_CATEGORIES.includes(existing.category)
      ? existing.category
      : classifyConversation({ title: input.title ?? existing.title, content });
  return {
    id: existing.id || input.id || `fme_${crypto.randomUUID()}`,
    timestamp,
    updatedAt: input.updatedAt || nowIso(),
    title: normalizeString(input.title ?? existing.title),
    content,
    summary: normalizeString(input.summary ?? existing.summary) || generateConversationSummary(content),
    source: normalizeString(input.source ?? existing.source) || "manual",
    category,
    tags: normalizeArray(input.tags ?? existing.tags),
    confidence: normalizeConfidence(input.confidence ?? existing.confidence),
    visibility: normalizeVisibility(input.visibility ?? existing.visibility ?? "private"),
    founderApprovalStatus: normalizeApprovalStatus(input.founderApprovalStatus ?? existing.founderApprovalStatus ?? "not_requested"),
    relatedVaultEntryIds: normalizeArray(input.relatedVaultEntryIds ?? existing.relatedVaultEntryIds),
    relatedFounderDNAReferences: normalizeArray(input.relatedFounderDNAReferences ?? existing.relatedFounderDNAReferences),
    relatedProducts: normalizeArray(input.relatedProducts ?? existing.relatedProducts),
    relatedArticles: normalizeArray(input.relatedArticles ?? existing.relatedArticles),
    relatedConversationIds: normalizeArray(input.relatedConversationIds ?? existing.relatedConversationIds),
  };
}

function validateConversation(conversation) {
  if (!conversation.title) throw new Error("Founder Memory conversation requires a title");
  if (!conversation.content) throw new Error("Founder Memory conversation requires content");
  if (!CONVERSATION_CATEGORIES.includes(conversation.category)) throw new Error(`Unsupported conversation category: ${conversation.category}`);
  return conversation;
}

function persistMemory(memory) {
  ensureMemoryFile();
  const safeMemory = {
    version: memory.version || DEFAULT_MEMORY.version,
    description: memory.description || DEFAULT_MEMORY.description,
    safety: {
      ...DEFAULT_MEMORY.safety,
      ...(memory.safety || {}),
      defaultVisibility: "private",
      publicUseRequiresFounderApproval: true,
      automaticConversationCaptureEnabled: false,
      publishingIntegrationEnabled: false,
      voiceMemoIngestionEnabled: false,
      semanticRetrievalEnabled: false,
      researchIntelligenceEnabled: false,
    },
    conversations: sortNewest(memory.conversations || []),
  };
  fs.writeFileSync(memoryPath(), `${JSON.stringify(safeMemory, null, 2)}\n`, "utf8");
  return safeMemory;
}

export function readFounderMemory() {
  ensureMemoryFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(memoryPath(), "utf8"));
    return {
      ...DEFAULT_MEMORY,
      ...parsed,
      safety: { ...DEFAULT_MEMORY.safety, ...(parsed.safety || {}) },
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations.map((conversation) => normalizeConversation(conversation, conversation)) : [],
    };
  } catch (error) {
    throw new Error(`Unable to read Founder Memory Engine storage: ${error.message}`);
  }
}

export function createConversation(input) {
  const memory = readFounderMemory();
  const conversation = validateConversation(normalizeConversation({ ...input, visibility: input.visibility || "private" }));
  memory.conversations = [conversation, ...memory.conversations];
  persistMemory(memory);
  return conversation;
}

export function updateConversation(id, updates) {
  const memory = readFounderMemory();
  const index = memory.conversations.findIndex((conversation) => conversation.id === id);
  if (index === -1) return null;
  const updated = validateConversation(normalizeConversation({ ...memory.conversations[index], ...updates, id, timestamp: memory.conversations[index].timestamp }, memory.conversations[index]));
  memory.conversations[index] = updated;
  persistMemory(memory);
  return updated;
}

export function deleteConversation(id) {
  const memory = readFounderMemory();
  const originalLength = memory.conversations.length;
  memory.conversations = memory.conversations
    .filter((conversation) => conversation.id !== id)
    .map((conversation) => {
      const hadReference = normalizeArray(conversation.relatedConversationIds).includes(id);
      return {
        ...conversation,
        relatedConversationIds: normalizeArray(conversation.relatedConversationIds).filter((relatedId) => relatedId !== id),
        updatedAt: hadReference ? nowIso() : conversation.updatedAt,
      };
    });
  persistMemory(memory);
  return memory.conversations.length !== originalLength;
}

export function getConversation(id) {
  return readFounderMemory().conversations.find((conversation) => conversation.id === id) || null;
}

function includesInsensitive(value, keyword) {
  return String(value || "").toLowerCase().includes(String(keyword || "").toLowerCase());
}

function arrayIncludesInsensitive(values, target) {
  const normalized = String(target || "").toLowerCase();
  return normalizeArray(values).some((value) => value.toLowerCase() === normalized || value.toLowerCase().includes(normalized));
}

export function searchConversations(query = {}) {
  let conversations = readFounderMemory().conversations;
  if (query.keyword) {
    conversations = conversations.filter((conversation) => [
      conversation.title,
      conversation.content,
      conversation.summary,
      conversation.source,
      conversation.category,
      ...conversation.tags,
      ...conversation.relatedProducts,
      ...conversation.relatedArticles,
      ...conversation.relatedFounderDNAReferences,
    ].some((value) => includesInsensitive(value, query.keyword)));
  }
  if (query.category) conversations = conversations.filter((conversation) => conversation.category === query.category);
  if (Array.isArray(query.tags) && query.tags.length > 0) {
    conversations = conversations.filter((conversation) => query.tags.every((tag) => arrayIncludesInsensitive(conversation.tags, tag)));
  }
  if (query.from) {
    const from = new Date(query.from).getTime();
    conversations = conversations.filter((conversation) => new Date(conversation.timestamp).getTime() >= from);
  }
  if (query.to) {
    const to = new Date(query.to).getTime();
    conversations = conversations.filter((conversation) => new Date(conversation.timestamp).getTime() <= to);
  }
  if (query.relatedProduct) conversations = conversations.filter((conversation) => arrayIncludesInsensitive(conversation.relatedProducts, query.relatedProduct));
  if (query.relatedArticle) conversations = conversations.filter((conversation) => arrayIncludesInsensitive(conversation.relatedArticles, query.relatedArticle));
  if (query.relatedVaultEntryId) conversations = conversations.filter((conversation) => normalizeArray(conversation.relatedVaultEntryIds).includes(query.relatedVaultEntryId));
  if (query.relatedFounderDNAReference) conversations = conversations.filter((conversation) => normalizeArray(conversation.relatedFounderDNAReferences).includes(query.relatedFounderDNAReference));
  if (query.visibility) conversations = conversations.filter((conversation) => conversation.visibility === query.visibility);
  if (query.founderApprovalStatus) conversations = conversations.filter((conversation) => conversation.founderApprovalStatus === query.founderApprovalStatus);
  return sortNewest(conversations);
}

export function getRelatedConversations(id) {
  const memory = readFounderMemory();
  const conversation = memory.conversations.find((item) => item.id === id);
  if (!conversation) return [];
  const relatedIds = new Set(normalizeArray(conversation.relatedConversationIds));
  return sortNewest(memory.conversations.filter((candidate) => {
    if (candidate.id === id) return false;
    if (relatedIds.has(candidate.id)) return true;
    return normalizeArray(candidate.relatedConversationIds).includes(id);
  }));
}

export function getFounderMemorySummary(limit = 5) {
  const conversations = sortNewest(readFounderMemory().conversations);
  const categoryCounts = new Map();
  for (const conversation of conversations) {
    categoryCounts.set(conversation.category, (categoryCounts.get(conversation.category) || 0) + 1);
  }
  return {
    totalConversations: conversations.length,
    privateByDefault: true,
    publicUseRequiresFounderApproval: true,
    automaticConversationCaptureEnabled: false,
    publishingIntegrationEnabled: false,
    recentConversations: conversations.slice(0, limit).map(toSummaryItem),
    conversationsByCategory: [...categoryCounts.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category)),
    articleIdeasDiscovered: conversations.filter((conversation) => conversation.category === "article_idea").slice(0, limit).map(toSummaryItem),
    productIdeasDiscovered: conversations.filter((conversation) => conversation.category === "product_idea").slice(0, limit).map(toSummaryItem),
    lessonsLearnedDiscovered: conversations.filter((conversation) => conversation.category === "lesson_learned").slice(0, limit).map(toSummaryItem),
    safety: {
      defaultVisibility: "private",
      publicUseRequiresFounderApproval: true,
      automaticConversationCaptureEnabled: false,
      publishingIntegrationEnabled: false,
      voiceMemoIngestionEnabled: false,
      semanticRetrievalEnabled: false,
      researchIntelligenceEnabled: false,
    },
  };
}

function toSummaryItem(conversation) {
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
