import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const KNOWLEDGE_CATEGORIES = Object.freeze([
  "founder_story",
  "lesson_learned",
  "product_idea",
  "business_idea",
  "product_history",
  "founder_goal",
  "founder_belief",
  "founder_quote",
  "weekly_objective",
  "meeting_summary",
  "voice_transcript",
  "future_article_idea",
]);

export const VISIBILITY_LEVELS = Object.freeze(["private", "review", "public_approved"]);

const DEFAULT_VAULT = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS Founder Intelligence Vault MVP. Private by default. Public use requires explicit founder approval.",
  safety: {
    defaultVisibility: "private",
    publicUseRequiresFounderApproval: true,
    publishingIntegrationEnabled: false,
    conversationalWorkflowsEnabled: false,
  },
  entries: [],
});

function vaultPath() {
  return process.env.PERSONAOS_VAULT_PATH || path.join(process.cwd(), "content", "founder-intelligence", "vault.json");
}

function nowIso() {
  return new Date().toISOString();
}

function ensureVaultFile() {
  const filePath = vaultPath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_VAULT, null, 2)}\n`, "utf8");
  }
}

function normalizeArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function normalizeVisibility(value) {
  return VISIBILITY_LEVELS.includes(value) ? value : "private";
}

function normalizeCategory(value) {
  if (!KNOWLEDGE_CATEGORIES.includes(value)) {
    throw new Error(`Unsupported Founder Intelligence Vault category: ${value}`);
  }
  return value;
}

function normalizeConfidence(value) {
  if (typeof value !== "number" || Number.isNaN(value)) return 0.75;
  return Math.max(0, Math.min(1, value));
}

function normalizeEntry(input, existing = {}) {
  const timestamp = existing.timestamp || input.timestamp || nowIso();
  return {
    id: existing.id || input.id || `fiv_${crypto.randomUUID()}`,
    timestamp,
    updatedAt: input.updatedAt || nowIso(),
    category: normalizeCategory(input.category ?? existing.category),
    title: String(input.title ?? existing.title ?? "").trim(),
    content: String(input.content ?? existing.content ?? "").trim(),
    tags: normalizeArray(input.tags ?? existing.tags),
    relatedProducts: normalizeArray(input.relatedProducts ?? existing.relatedProducts),
    relatedArticles: normalizeArray(input.relatedArticles ?? existing.relatedArticles),
    relatedEntryIds: normalizeArray(input.relatedEntryIds ?? existing.relatedEntryIds),
    confidence: normalizeConfidence(input.confidence ?? existing.confidence),
    visibility: normalizeVisibility(input.visibility ?? existing.visibility ?? "private"),
  };
}

function validateEntry(entry) {
  if (!entry.title) throw new Error("Founder Intelligence Vault entry requires a title");
  if (!entry.content) throw new Error("Founder Intelligence Vault entry requires content");
  if (!entry.category) throw new Error("Founder Intelligence Vault entry requires a category");
  return entry;
}

function sortNewest(entries) {
  return [...entries].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
}

function persistVault(vault) {
  ensureVaultFile();
  const safeVault = {
    version: vault.version || DEFAULT_VAULT.version,
    description: vault.description || DEFAULT_VAULT.description,
    safety: {
      ...DEFAULT_VAULT.safety,
      ...(vault.safety || {}),
      defaultVisibility: "private",
      publicUseRequiresFounderApproval: true,
      publishingIntegrationEnabled: false,
    },
    entries: sortNewest(vault.entries || []),
  };
  fs.writeFileSync(vaultPath(), `${JSON.stringify(safeVault, null, 2)}\n`, "utf8");
  return safeVault;
}

export function readVault() {
  ensureVaultFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(vaultPath(), "utf8"));
    return {
      ...DEFAULT_VAULT,
      ...parsed,
      safety: { ...DEFAULT_VAULT.safety, ...(parsed.safety || {}) },
      entries: Array.isArray(parsed.entries) ? parsed.entries.map((entry) => normalizeEntry(entry, entry)) : [],
    };
  } catch (error) {
    throw new Error(`Unable to read Founder Intelligence Vault: ${error.message}`);
  }
}

export function createEntry(input) {
  const vault = readVault();
  const entry = validateEntry(normalizeEntry({ ...input, visibility: input.visibility || "private" }));
  vault.entries = [entry, ...vault.entries];
  persistVault(vault);
  return entry;
}

export function updateEntry(id, updates) {
  const vault = readVault();
  const index = vault.entries.findIndex((entry) => entry.id === id);
  if (index === -1) return null;
  const updated = validateEntry(normalizeEntry({ ...vault.entries[index], ...updates, id, timestamp: vault.entries[index].timestamp }, vault.entries[index]));
  vault.entries[index] = updated;
  persistVault(vault);
  return updated;
}

export function deleteEntry(id) {
  const vault = readVault();
  const originalLength = vault.entries.length;
  vault.entries = vault.entries
    .filter((entry) => entry.id !== id)
    .map((entry) => ({
      ...entry,
      relatedEntryIds: normalizeArray(entry.relatedEntryIds).filter((relatedId) => relatedId !== id),
      updatedAt: normalizeArray(entry.relatedEntryIds).includes(id) ? nowIso() : entry.updatedAt,
    }));
  persistVault(vault);
  return vault.entries.length !== originalLength;
}

export function getEntry(id) {
  return readVault().entries.find((entry) => entry.id === id) || null;
}

function includesInsensitive(value, keyword) {
  return String(value || "").toLowerCase().includes(String(keyword || "").toLowerCase());
}

function arrayIncludesInsensitive(values, target) {
  const normalized = String(target || "").toLowerCase();
  return normalizeArray(values).some((value) => value.toLowerCase() === normalized || value.toLowerCase().includes(normalized));
}

export function searchEntries(query = {}) {
  let entries = readVault().entries;
  if (query.keyword) {
    entries = entries.filter((entry) => [entry.title, entry.content, entry.category, ...entry.tags, ...entry.relatedProducts, ...entry.relatedArticles]
      .some((value) => includesInsensitive(value, query.keyword)));
  }
  if (query.category) {
    entries = entries.filter((entry) => entry.category === query.category);
  }
  if (Array.isArray(query.tags) && query.tags.length > 0) {
    entries = entries.filter((entry) => query.tags.every((tag) => arrayIncludesInsensitive(entry.tags, tag)));
  }
  if (query.from) {
    const from = new Date(query.from).getTime();
    entries = entries.filter((entry) => new Date(entry.timestamp).getTime() >= from);
  }
  if (query.to) {
    const to = new Date(query.to).getTime();
    entries = entries.filter((entry) => new Date(entry.timestamp).getTime() <= to);
  }
  if (query.relatedProduct) {
    entries = entries.filter((entry) => arrayIncludesInsensitive(entry.relatedProducts, query.relatedProduct));
  }
  if (query.visibility) {
    entries = entries.filter((entry) => entry.visibility === query.visibility);
  }
  return sortNewest(entries);
}

export function getRelatedEntries(id) {
  const vault = readVault();
  const entry = vault.entries.find((item) => item.id === id);
  if (!entry) return [];
  const relatedIds = new Set(normalizeArray(entry.relatedEntryIds));
  return sortNewest(vault.entries.filter((candidate) => {
    if (candidate.id === id) return false;
    if (relatedIds.has(candidate.id)) return true;
    return normalizeArray(candidate.relatedEntryIds).includes(id);
  }));
}

export function getVaultSummary(limit = 5) {
  const entries = sortNewest(readVault().entries);
  const categoryCounts = new Map();
  for (const entry of entries) {
    categoryCounts.set(entry.category, (categoryCounts.get(entry.category) || 0) + 1);
  }
  const publicApprovedCount = entries.filter((entry) => entry.visibility === "public_approved").length;
  return {
    totalEntries: entries.length,
    privateByDefault: true,
    publicApprovedCount,
    reviewCount: entries.filter((entry) => entry.visibility === "review").length,
    categories: [...categoryCounts.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category)),
    recentEntries: entries.slice(0, limit).map(toSummaryItem),
    recentIdeas: entries.filter((entry) => ["product_idea", "business_idea", "future_article_idea"].includes(entry.category)).slice(0, limit).map(toSummaryItem),
    recentLessons: entries.filter((entry) => entry.category === "lesson_learned").slice(0, limit).map(toSummaryItem),
    safety: {
      defaultVisibility: "private",
      publicUseRequiresFounderApproval: true,
      publishingIntegrationEnabled: false,
    },
  };
}

function toSummaryItem(entry) {
  return {
    id: entry.id,
    timestamp: entry.timestamp,
    category: entry.category,
    title: entry.title,
    tags: entry.tags,
    relatedProducts: entry.relatedProducts,
    confidence: entry.confidence,
    visibility: entry.visibility,
  };
}
