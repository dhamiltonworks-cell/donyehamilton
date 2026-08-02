import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const SOURCE_TIERS = Object.freeze({
  tier_1: {
    label: "Tier 1",
    trustLevel: "highest",
    description: "Official, government, academic, and primary technical documentation sources.",
    baseScore: 1,
    canBePrimaryFactualSource: true,
  },
  tier_2: {
    label: "Tier 2",
    trustLevel: "high",
    description: "High-authority journalism and wire services.",
    baseScore: 0.85,
    canBePrimaryFactualSource: true,
  },
  tier_3: {
    label: "Tier 3",
    trustLevel: "contextual",
    description: "Industry experts and respected technical publications.",
    baseScore: 0.68,
    canBePrimaryFactualSource: true,
  },
  tier_4: {
    label: "Tier 4",
    trustLevel: "community_context",
    description: "Community discussion, forums, and public conversation. Context only; never primary factual proof.",
    baseScore: 0.32,
    canBePrimaryFactualSource: false,
  },
});

export const VERIFICATION_STATUSES = Object.freeze(["verified", "requires_review", "unverified"]);

export const DEFAULT_RESEARCH_SOURCE_REGISTRY = Object.freeze([
  { id: "official-company-newsrooms", name: "Official company newsrooms", tier: "tier_1", category: "official_company_newsroom", trusted: true },
  { id: "official-blogs", name: "Official blogs", tier: "tier_1", category: "official_blog", trusted: true },
  { id: "official-documentation", name: "Official documentation", tier: "tier_1", category: "official_documentation", trusted: true },
  { id: "developer-documentation", name: "Developer documentation", tier: "tier_1", category: "developer_documentation", trusted: true },
  { id: "government-agencies", name: "Government agencies", tier: "tier_1", category: "government_agency", trusted: true },
  { id: "academic-publications", name: "Academic publications", tier: "tier_1", category: "academic_publication", trusted: true },
  { id: "reuters", name: "Reuters", tier: "tier_2", category: "high_authority_journalism", trusted: true },
  { id: "associated-press", name: "Associated Press", tier: "tier_2", category: "high_authority_journalism", trusted: true },
  { id: "bloomberg", name: "Bloomberg", tier: "tier_2", category: "high_authority_journalism", trusted: true },
  { id: "technical-publications", name: "Respected technical publications", tier: "tier_3", category: "technical_publication", trusted: true },
  { id: "industry-experts", name: "Industry experts", tier: "tier_3", category: "industry_expert", trusted: true },
  { id: "reddit", name: "Reddit", tier: "tier_4", category: "community_discussion", trusted: false },
  { id: "public-forums", name: "Public forums", tier: "tier_4", category: "community_discussion", trusted: false },
]);

const DEFAULT_STORE = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS Research Intelligence Engine MVP. Private-by-default verified research layer. Public use requires explicit Founder approval.",
  safety: {
    defaultVisibility: "private",
    publicUseRequiresFounderApproval: true,
    autonomousWebResearchEnabled: false,
    newsIntelligenceEnabled: false,
    articleGenerationEnabled: false,
    publishingIntegrationEnabled: false,
    researchContentExposedPublicly: false,
  },
  sourceRegistry: DEFAULT_RESEARCH_SOURCE_REGISTRY,
  packages: [],
});

function getResearchPath() {
  return process.env.PERSONAOS_RESEARCH_PATH || path.join(process.cwd(), "content", "research-intelligence", "research-packages.json");
}

function ensureStore() {
  const filePath = getResearchPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_STORE, null, 2)}\n`);
  }
}

export function readResearchStore() {
  ensureStore();
  const parsed = JSON.parse(fs.readFileSync(getResearchPath(), "utf8"));
  return {
    ...DEFAULT_STORE,
    ...parsed,
    safety: { ...DEFAULT_STORE.safety, ...(parsed.safety || {}) },
    sourceRegistry: parsed.sourceRegistry || DEFAULT_RESEARCH_SOURCE_REGISTRY,
    packages: Array.isArray(parsed.packages) ? parsed.packages : [],
  };
}

function writeResearchStore(store) {
  fs.writeFileSync(getResearchPath(), `${JSON.stringify(store, null, 2)}\n`);
}

function normalizeString(value) {
  return String(value ?? "").trim();
}

function normalizeArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function normalizeDate(value) {
  const text = normalizeString(value);
  if (!text) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeSource(source = {}) {
  const tier = SOURCE_TIERS[source.tier] ? source.tier : "tier_4";
  return {
    name: normalizeString(source.name) || "Unspecified source",
    tier,
    url: normalizeString(source.url),
    publicationDate: normalizeDate(source.publicationDate),
    extractedSummary: normalizeString(source.extractedSummary),
    suggestedCitation: normalizeString(source.suggestedCitation) || normalizeString(source.name),
  };
}

function makeId(topic) {
  const slug = normalizeString(topic).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48) || "research";
  return `research_${slug}_${crypto.randomBytes(4).toString("hex")}`;
}

function daysSince(dateText) {
  if (!dateText) return Infinity;
  const date = new Date(dateText);
  if (Number.isNaN(date.getTime())) return Infinity;
  const ms = Date.now() - date.getTime();
  return Math.max(0, ms / (1000 * 60 * 60 * 24));
}

function freshnessFactor(sources) {
  if (!sources.length) return 0;
  const freshest = Math.min(...sources.map((source) => daysSince(source.publicationDate)));
  if (freshest <= 90) return 1;
  if (freshest <= 365) return 0.85;
  if (freshest <= 730) return 0.65;
  if (freshest <= 1460) return 0.4;
  return 0.2;
}

export function evaluateTrustScore(input = {}) {
  const sources = (input.sources || []).map(normalizeSource);
  const conflictingClaims = normalizeArray(input.conflictingClaims);
  const baseSourceScore = sources.length
    ? sources.reduce((sum, source) => sum + SOURCE_TIERS[source.tier].baseScore, 0) / sources.length
    : 0;
  const primaryFactualSourceAllowed = sources.some((source) => SOURCE_TIERS[source.tier].canBePrimaryFactualSource);
  const trustedSources = sources.filter((source) => source.tier !== "tier_4");
  const duplicateConfirmationAcrossSources = trustedSources.length >= 2;
  const freshFactor = freshnessFactor(sources);
  const missingVerification = sources.length === 0 || !primaryFactualSourceAllowed;
  let score = baseSourceScore * 0.55 + freshFactor * 0.2;
  if (duplicateConfirmationAcrossSources) score += 0.18;
  if (primaryFactualSourceAllowed) score += 0.07;
  if (conflictingClaims.length) score -= 0.18;
  if (missingVerification) score -= 0.2;
  score = Math.max(0, Math.min(1, Number(score.toFixed(2))));
  let verificationStatus = "requires_review";
  if (score >= 0.8 && duplicateConfirmationAcrossSources && !conflictingClaims.length && !missingVerification) verificationStatus = "verified";
  else if (!sources.length) verificationStatus = "unverified";
  return {
    score,
    verificationStatus,
    primaryFactualSourceAllowed,
    factors: {
      sourceTierScore: Number(baseSourceScore.toFixed(2)),
      publicationFreshness: freshFactor,
      duplicateConfirmationAcrossSources,
      missingVerification,
      conflictingClaimsPresent: conflictingClaims.length > 0,
    },
  };
}

function buildPackage(input = {}, existing = {}) {
  const topic = normalizeString(input.topic ?? existing.topic);
  if (!topic) throw new Error("Research package topic is required");
  const sources = input.sources ? input.sources.map(normalizeSource) : existing.sources || [];
  const conflictingClaims = normalizeArray(input.conflictingClaims ?? existing.conflictingClaims);
  const trust = evaluateTrustScore({ sources, conflictingClaims });
  const timestamp = existing.researchTimestamp || nowIso();
  const suggestedCitations = sources.map((source) => source.suggestedCitation).filter(Boolean);
  const summary = normalizeString(input.summary ?? input.extractedSummary ?? existing.summary) || generateResearchSummary({ topic, sources, conflictingClaims, verificationStatus: trust.verificationStatus, confidenceScore: trust.score });
  return {
    id: existing.id || input.id || makeId(topic),
    topic,
    researchTimestamp: timestamp,
    updatedAt: existing.id ? nowIso() : timestamp,
    sources,
    sourceList: sources.map((source) => ({ name: source.name, tier: source.tier, url: source.url, publicationDate: source.publicationDate })),
    summary,
    confidenceScore: trust.score,
    conflictingClaims,
    suggestedCitations,
    verificationStatus: trust.verificationStatus,
    trustFactors: trust.factors,
    primaryFactualSourceAllowed: trust.primaryFactualSourceAllowed,
    tags: normalizeArray(input.tags ?? existing.tags),
    relatedProducts: normalizeArray(input.relatedProducts ?? existing.relatedProducts),
    relatedArticles: normalizeArray(input.relatedArticles ?? existing.relatedArticles),
    visibility: "private",
    publicUseRequiresFounderApproval: true,
    autonomousWebResearchEnabled: false,
    newsIntelligenceEnabled: false,
    articleGenerationEnabled: false,
    publishingIntegrationEnabled: false,
  };
}

export function createResearchPackage(input = {}) {
  const store = readResearchStore();
  const pkg = buildPackage(input);
  store.packages.push(pkg);
  writeResearchStore(store);
  return pkg;
}

export function retrieveResearchPackage(id) {
  const store = readResearchStore();
  return store.packages.find((pkg) => pkg.id === id) || null;
}

export function updateResearchPackage(id, updates = {}) {
  const store = readResearchStore();
  const index = store.packages.findIndex((pkg) => pkg.id === id);
  if (index === -1) throw new Error(`Research package not found: ${id}`);
  const updated = buildPackage({ ...store.packages[index], ...updates }, store.packages[index]);
  store.packages[index] = updated;
  writeResearchStore(store);
  return updated;
}

export function deleteResearchPackage(id) {
  const store = readResearchStore();
  const index = store.packages.findIndex((pkg) => pkg.id === id);
  if (index === -1) throw new Error(`Research package not found: ${id}`);
  const [deleted] = store.packages.splice(index, 1);
  writeResearchStore(store);
  return deleted;
}

export function searchResearchPackages(query = {}) {
  const keyword = normalizeString(query.keyword).toLowerCase();
  const tag = normalizeString(query.tag).toLowerCase();
  const verificationStatus = normalizeString(query.verificationStatus);
  const relatedProduct = normalizeString(query.relatedProduct).toLowerCase();
  const relatedArticle = normalizeString(query.relatedArticle).toLowerCase();
  const sourceTier = normalizeString(query.sourceTier);
  const topic = normalizeString(query.topic).toLowerCase();
  const store = readResearchStore();
  return store.packages.filter((pkg) => {
    const searchable = [pkg.topic, pkg.summary, ...(pkg.tags || []), ...(pkg.sources || []).map((source) => `${source.name} ${source.extractedSummary}`)].join(" ").toLowerCase();
    if (keyword && !searchable.includes(keyword)) return false;
    if (topic && !pkg.topic.toLowerCase().includes(topic)) return false;
    if (tag && !(pkg.tags || []).some((item) => item.toLowerCase() === tag)) return false;
    if (verificationStatus && pkg.verificationStatus !== verificationStatus) return false;
    if (relatedProduct && !(pkg.relatedProducts || []).some((item) => item.toLowerCase() === relatedProduct)) return false;
    if (relatedArticle && !(pkg.relatedArticles || []).some((item) => item.toLowerCase() === relatedArticle)) return false;
    if (sourceTier && !(pkg.sources || []).some((source) => source.tier === sourceTier)) return false;
    return true;
  }).sort((a, b) => String(b.researchTimestamp).localeCompare(String(a.researchTimestamp)));
}

export function generateResearchSummary(input = {}) {
  const topic = normalizeString(input.topic) || "Untitled research package";
  const status = normalizeString(input.verificationStatus) || "requires_review";
  const confidence = typeof input.confidenceScore === "number" ? input.confidenceScore : evaluateTrustScore(input).score;
  const sourceCount = Array.isArray(input.sources) ? input.sources.length : 0;
  const conflictCount = Array.isArray(input.conflictingClaims) ? input.conflictingClaims.length : 0;
  return `${topic}: ${sourceCount} source${sourceCount === 1 ? "" : "s"}; verification status ${status}; confidence ${confidence}. ${conflictCount ? `${conflictCount} conflicting claim${conflictCount === 1 ? "" : "s"} require review.` : "No conflicting claims recorded."}`;
}

export function getResearchSourceRegistry() {
  return readResearchStore().sourceRegistry;
}

function toPackagePreview(pkg) {
  return {
    id: pkg.id,
    topic: pkg.topic,
    researchTimestamp: pkg.researchTimestamp,
    updatedAt: pkg.updatedAt,
    verificationStatus: pkg.verificationStatus,
    confidenceScore: pkg.confidenceScore,
    sourceTiers: [...new Set((pkg.sources || []).map((source) => source.tier))],
    tags: pkg.tags || [],
    relatedProducts: pkg.relatedProducts || [],
    relatedArticles: pkg.relatedArticles || [],
    visibility: pkg.visibility,
  };
}

export function getResearchIntelligenceSummary(limit = 5) {
  const store = readResearchStore();
  const packages = store.packages || [];
  const topicCounts = new Map();
  for (const pkg of packages) topicCounts.set(pkg.topic, (topicCounts.get(pkg.topic) || 0) + 1);
  const trustedSourceUrls = new Set();
  for (const pkg of packages) {
    for (const source of pkg.sources || []) {
      if (source.tier !== "tier_4") trustedSourceUrls.add(source.url || source.name);
    }
  }
  return {
    totalResearchPackages: packages.length,
    verifiedPackages: packages.filter((pkg) => pkg.verificationStatus === "verified").length,
    packagesRequiringReview: packages.filter((pkg) => pkg.verificationStatus !== "verified").length,
    topResearchedTopics: [...topicCounts.entries()].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count).slice(0, limit),
    trustedSourceCount: trustedSourceUrls.size,
    recentPackages: packages.map(toPackagePreview).sort((a, b) => String(b.researchTimestamp).localeCompare(String(a.researchTimestamp))).slice(0, limit),
    sourceRegistryCount: store.sourceRegistry.length,
    privateByDefault: store.safety.defaultVisibility === "private",
    publicUseRequiresFounderApproval: store.safety.publicUseRequiresFounderApproval === true,
    autonomousWebResearchEnabled: store.safety.autonomousWebResearchEnabled === true,
    newsIntelligenceEnabled: store.safety.newsIntelligenceEnabled === true,
    articleGenerationEnabled: store.safety.articleGenerationEnabled === true,
    publishingIntegrationEnabled: store.safety.publishingIntegrationEnabled === true,
    researchContentExposedPublicly: store.safety.researchContentExposedPublicly === true,
  };
}
