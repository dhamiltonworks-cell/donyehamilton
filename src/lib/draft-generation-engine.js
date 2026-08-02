import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getFounderDNA, getFounderDNASummary } from "./founder-dna-profile.js";
import { getConversation, getFounderMemorySummary } from "./founder-memory-engine.js";
import { getEntry, getVaultSummary } from "./founder-intelligence-vault.js";
import { retrieveWeeklyObjective, getWeeklyObjectiveSummary } from "./weekly-founder-objective-system.js";
import { retrieveFounderInterview, getFounderInterviewSummary, getNextInterviewQuestion } from "./founder-interview-engine.js";
import { retrieveResearchPackage, getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { retrieveNewsOpportunity, getNewsIntelligenceSummary } from "./news-intelligence-engine.js";
import { retrieveWorkflow, getWorkflowSummary } from "./founder-content-workflow-engine.js";

export const DRAFT_STATUSES = Object.freeze(["draft", "in_progress", "ready_for_review", "approved", "rejected", "archived"]);
export const DRAFT_SECTIONS = Object.freeze([
  "Introduction",
  "Founder Perspective",
  "Supporting Research",
  "Examples",
  "Key Takeaways",
  "Conclusion",
  "Call To Action",
]);
export const DRAFT_PACKAGE_FIELDS = Object.freeze([
  "draftId",
  "workflowId",
  "interviewId",
  "weeklyObjectiveId",
  "title",
  "summary",
  "draftBody",
  "suggestedSlug",
  "suggestedArticleCategory",
  "suggestedSEOTitle",
  "suggestedMetaDescription",
  "suggestedKeywords",
  "suggestedCanonicalURL",
  "suggestedInternalLinks",
  "suggestedExternalCitations",
  "suggestedDiagrams",
  "suggestedCTA",
  "draftReadinessScore",
  "draftStatus",
  "createdAt",
  "updatedAt",
]);

const DEFAULT_STORE = Object.freeze({
  version: "1.0.0",
  description: "PersonaOS Draft Generation Engine MVP. Private draft package assembly layer. It prepares drafts but never publishes, deploys, indexes, or creates public articles automatically.",
  safety: {
    defaultVisibility: "private",
    founderApprovalRequired: true,
    draftPreparationEnabled: true,
    automaticArticleGenerationEnabled: false,
    automaticPublishingEnabled: false,
    automaticDeploymentEnabled: false,
    automaticIndexingEnabled: false,
    publicDraftExposureEnabled: false,
  },
  drafts: [],
});

function draftPath() {
  return process.env.PERSONAOS_DRAFT_PATH || path.join(process.cwd(), "content", "draft-generation", "drafts.json");
}
function ensureStore() {
  const filePath = draftPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, `${JSON.stringify(DEFAULT_STORE, null, 2)}\n`);
}
export function readDraftGenerationStore() {
  ensureStore();
  const parsed = JSON.parse(fs.readFileSync(draftPath(), "utf8"));
  return {
    ...DEFAULT_STORE,
    ...parsed,
    safety: { ...DEFAULT_STORE.safety, ...(parsed.safety || {}) },
    drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
  };
}
function writeDraftGenerationStore(store) {
  fs.writeFileSync(draftPath(), `${JSON.stringify(store, null, 2)}\n`);
}
function nowIso() { return new Date().toISOString(); }
function normalizeString(value) { return String(value ?? "").trim(); }
function normalizeArray(value) { return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : []; }
function slugify(value) { return normalizeString(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "personaos-draft"; }
function makeId(title) { return `draft_${slugify(title).replace(/-/g, "_").slice(0, 48)}_${crypto.randomBytes(4).toString("hex")}`; }
function clampScore(value) { return Math.max(0, Math.min(100, Math.round(value))); }
function validStatus(status) { return DRAFT_STATUSES.includes(status) ? status : "draft"; }
function unique(values) { return [...new Set(normalizeArray(values))]; }
function firstSentence(text) {
  const clean = normalizeString(text).replace(/\s+/g, " ");
  if (!clean) return "";
  const match = clean.match(/[^.!?]+[.!?]+/);
  return (match ? match[0] : clean).trim();
}
function safeTruncate(text, length) {
  const clean = normalizeString(text).replace(/\s+/g, " ");
  if (clean.length <= length) return clean;
  return clean.slice(0, length - 1).trim().replace(/[,.\s]+$/, "") + "…";
}
function getPublishingPipelineAvailable() {
  return fs.existsSync(path.join(process.cwd(), "scripts", "publishing-engine.mjs")) && fs.existsSync(path.join(process.cwd(), "content", "articles"));
}
function resolveContext(input = {}) {
  const workflow = input.workflow || (input.workflowId ? retrieveWorkflow(input.workflowId) : null);
  const interview = input.interview || (input.interviewId ? retrieveFounderInterview(input.interviewId) : null);
  const weeklyObjective = input.weeklyObjective || (input.weeklyObjectiveId ? retrieveWeeklyObjective(input.weeklyObjectiveId) : null);
  const founderDNA = input.founderDNA || getFounderDNA();
  const memoryIds = unique([...(input.linkedFounderMemoryEntryIds || []), ...(interview?.linkedFounderMemoryEntryIds || []), ...(weeklyObjective?.linkedFounderMemoryEntryIds || []), ...(workflow?.linkedFounderMemoryEntryIds || [])]);
  const vaultIds = unique([...(input.linkedVaultEntryIds || []), ...(interview?.linkedVaultEntryIds || []), ...(weeklyObjective?.linkedVaultEntryIds || []), ...(workflow?.linkedVaultEntryIds || [])]);
  const researchIds = unique([...(input.linkedResearchPackageIds || []), ...(interview?.linkedResearchPackageIds || []), ...(weeklyObjective?.linkedResearchPackageIds || []), ...(workflow?.linkedResearchPackageIds || [])]);
  const newsIds = unique([...(input.linkedNewsOpportunityIds || []), ...(interview?.linkedNewsOpportunityIds || []), ...(weeklyObjective?.linkedNewsOpportunityIds || [])]);
  const linkedArticles = unique([...(input.linkedArticles || []), ...(interview?.linkedArticles || []), ...(weeklyObjective?.linkedArticles || []), ...(workflow?.linkedArticles || [])]);
  return {
    workflow,
    interview,
    weeklyObjective,
    founderDNA,
    founderMemoryEntries: memoryIds.map(getConversation).filter(Boolean),
    vaultEntries: vaultIds.map(getEntry).filter(Boolean),
    researchPackages: researchIds.map(retrieveResearchPackage).filter(Boolean),
    newsOpportunities: newsIds.map(retrieveNewsOpportunity).filter(Boolean),
    linkedArticles,
  };
}
function interviewCompletion(interview) {
  if (!interview?.responses?.length) return 0;
  return Math.round((interview.responses.filter((r) => r.completionState === "answered").length / interview.responses.length) * 100);
}
function dnaCompletion(founderDNA) {
  const summary = getFounderDNASummary();
  if (founderDNA?.id === getFounderDNA().id) return summary.profileCompletionPercentage || 0;
  const keys = ["founderName", "publicBiography", "mission", "vision", "coreValues", "writingStyle", "communicationStyle", "brandVoice", "publicPositioning", "topicsToOwn", "topicsToAvoid", "preferredTerminology", "products", "companies", "longTermGoals", "areasOfExpertise", "founderPhilosophy", "preferredArticleTone", "preferredArticleLength", "preferredReadingLevel"];
  const complete = keys.filter((key) => Array.isArray(founderDNA?.[key]) ? founderDNA[key].length : normalizeString(founderDNA?.[key])).length;
  return Math.round((complete / keys.length) * 100);
}
export function calculateDraftReadiness(input = {}) {
  const context = input.interview || input.weeklyObjective || input.founderDNA || input.researchPackages || input.newsOpportunities ? input : resolveContext(input);
  const interviewScore = interviewCompletion(context.interview);
  const weeklyComplete = context.weeklyObjective?.status === "Completed" || context.weeklyObjective?.status === "Ready for Draft";
  const dnaScore = context.founderDNA ? dnaCompletion(context.founderDNA) : 0;
  const researchAvailable = (context.researchPackages || []).length > 0;
  const newsAvailable = (context.newsOpportunities || []).length > 0;
  const metadata = input.metadata || input;
  const hasMetadata = Boolean(normalizeString(metadata.title) || normalizeString(input.suggestedSEOTitle)) && Boolean(normalizeString(input.suggestedSlug) || normalizeString(metadata.suggestedSlug)) && Boolean(normalizeString(input.suggestedMetaDescription));
  const hasInternalLinks = normalizeArray(input.suggestedInternalLinks || context.linkedArticles).length > 0;
  const missingRequirements = [];
  if (interviewScore < 100) missingRequirements.push("Founder Interview completion");
  if (!weeklyComplete) missingRequirements.push("Weekly Objective completion");
  if (dnaScore < 80) missingRequirements.push("Founder DNA completeness");
  if (!researchAvailable) missingRequirements.push("Research availability");
  if (!newsAvailable) missingRequirements.push("News availability");
  if (!hasMetadata) missingRequirements.push("Required metadata");
  if (!hasInternalLinks) missingRequirements.push("Internal linking suggestions");
  const score = clampScore((interviewScore * 0.22) + (weeklyComplete ? 15 : 0) + (Math.min(dnaScore, 100) * 0.18) + (researchAvailable ? 15 : 0) + (newsAvailable ? 8 : 0) + (hasMetadata ? 14 : 0) + (hasInternalLinks ? 8 : 0));
  return { score, missingRequirements, readyForReview: score >= 85 && missingRequirements.length === 0 };
}
export function prepareDraftSEO(input = {}) {
  const title = normalizeString(input.title || input.weeklyObjective?.title || input.interview?.title || "PersonaOS Draft");
  const founderDNA = input.founderDNA || {};
  const researchPackages = input.researchPackages || [];
  const newsOpportunities = input.newsOpportunities || [];
  const suggestedSlug = slugify(input.suggestedSlug || title);
  const topics = unique([...(founderDNA.topicsToOwn || []), ...(researchPackages || []).map((pkg) => pkg.topic), ...(newsOpportunities || []).map((item) => item.topic), title]);
  const primaryKeyword = topics.find(Boolean) || title;
  const secondaryKeywords = unique([...topics.slice(1), ...(founderDNA.products || []), ...(founderDNA.preferredTerminology || [])]).slice(0, 8);
  const suggestedInternalLinks = unique([...(input.linkedArticles || []), ...(input.weeklyObjective?.linkedArticles || []), ...(input.interview?.linkedArticles || []), ...(researchPackages || []).flatMap((pkg) => pkg.relatedArticles || [])])
    .map((link) => link.startsWith("/") ? link : `/articles/${slugify(link)}`)
    .slice(0, 8);
  const suggestedExternalCitations = (researchPackages || []).flatMap((pkg) => (pkg.sources || []).map((source) => ({ name: source.name, url: source.url, tier: source.tier, suggestedCitation: source.suggestedCitation || source.name }))).filter((source) => source.name || source.url).slice(0, 10);
  const descriptionBase = input.weeklyObjective?.objective || input.interview?.title || `${title} prepared with Founder DNA, Founder Memory, research, and news context.`;
  return {
    suggestedSEOTitle: safeTruncate(input.suggestedSEOTitle || title, 70),
    suggestedMetaDescription: safeTruncate(input.suggestedMetaDescription || descriptionBase, 155),
    primaryKeyword,
    secondaryKeywords,
    suggestedKeywords: unique([primaryKeyword, ...secondaryKeywords]).slice(0, 10),
    suggestedSlug,
    suggestedCanonicalURL: input.suggestedCanonicalURL || `https://donyehamilton.com/articles/${suggestedSlug}`,
    suggestedArticleCategory: input.suggestedArticleCategory || (input.workflow?.workflowType === "seo_pillar_article" ? "SEO" : "AI Systems"),
    suggestedInternalLinks,
    suggestedExternalCitations,
  };
}
function section(heading, purpose, sourceSignals, bullets) {
  return { heading, purpose, sourceSignals, preparedNotes: normalizeArray(bullets) };
}
function buildDraftBody(context, input = {}) {
  const interviewAnswers = (context.interview?.responses || []).filter((r) => r.completionState === "answered").map((r) => `${r.question}: ${r.founderResponse}`);
  const researchNotes = context.researchPackages.map((pkg) => `${pkg.topic}: ${pkg.summary}`);
  const newsNotes = context.newsOpportunities.map((item) => `${item.title}: ${item.summary}`);
  const memoryNotes = context.founderMemoryEntries.map((item) => `${item.title}: ${item.summary || firstSentence(item.content)}`);
  const vaultNotes = context.vaultEntries.map((item) => `${item.title}: ${firstSentence(item.content)}`);
  return {
    format: "structured_private_draft_package",
    contentGeneratedForPublicUse: false,
    sections: [
      section("Introduction", "Frame the topic and reader promise before drafting.", ["weekly_objective", "founder_dna"], [context.weeklyObjective?.objective, context.founderDNA?.publicPositioning]),
      section("Founder Perspective", "Capture the founder point of view without publishing it.", ["founder_interview", "founder_memory", "founder_intelligence_vault"], [...interviewAnswers.slice(0, 4), ...memoryNotes.slice(0, 2), ...vaultNotes.slice(0, 2)]),
      section("Supporting Research", "Prepare evidence and citations for founder review.", ["research_intelligence", "news_intelligence"], [...researchNotes, ...newsNotes]),
      section("Examples", "List examples that could support the future article.", ["founder_memory", "founder_intelligence_vault", "research_intelligence"], [...memoryNotes.slice(0, 3), ...vaultNotes.slice(0, 3)]),
      section("Key Takeaways", "Prepare private takeaway candidates.", ["founder_dna", "weekly_objective", "founder_interview"], [context.founderDNA?.founderPhilosophy, context.weeklyObjective?.reasoning, ...interviewAnswers.slice(0, 2)]),
      section("Conclusion", "Prepare a closing direction for later founder-approved drafting.", ["weekly_objective", "founder_dna"], [context.weeklyObjective?.objective, context.founderDNA?.mission]),
      section("Call To Action", "Suggest a CTA for founder review only.", ["founder_dna", "workflow"], [input.suggestedCTA || "Invite the reader to review PersonaOS as a founder-controlled system."]),
    ],
  };
}
function buildIntegrations(context) {
  return {
    founderDNA: { available: Boolean(context.founderDNA), usedForPrivateContextOnly: true, publicUseRequiresFounderApproval: true },
    founderMemory: { available: true, linkedEntries: context.founderMemoryEntries.map((item) => item.id), publicUseRequiresFounderApproval: true },
    founderIntelligenceVault: { available: true, linkedEntries: context.vaultEntries.map((item) => item.id), publicUseRequiresFounderApproval: true },
    weeklyObjective: { available: Boolean(context.weeklyObjective), objectiveId: context.weeklyObjective?.objectiveId || "" },
    founderInterview: { available: Boolean(context.interview), interviewId: context.interview?.interviewId || "", completionPercentage: interviewCompletion(context.interview) },
    researchIntelligence: { available: true, linkedPackages: context.researchPackages.map((pkg) => pkg.id), automaticResearchEnabled: false },
    newsIntelligence: { available: true, linkedOpportunities: context.newsOpportunities.map((item) => item.opportunityId), autonomousMonitoringEnabled: false },
    contentWorkflow: { available: Boolean(context.workflow), workflowId: context.workflow?.workflowId || "", automaticWorkflowExecutionEnabled: false },
    publishingPipeline: { available: getPublishingPipelineAvailable(), automaticPublishingEnabled: false, founderApprovalRequired: true },
  };
}
function buildDraftPackage(input = {}, existing = {}) {
  const context = resolveContext({ ...existing, ...input });
  const title = normalizeString(input.title ?? existing.title ?? context.weeklyObjective?.title ?? context.interview?.title);
  if (!title) throw new Error("Draft title is required");
  const seo = prepareDraftSEO({ ...input, ...context, title });
  const draftBody = input.draftBody || existing.draftBody || buildDraftBody(context, { ...input, title });
  const suggestedCTA = normalizeString(input.suggestedCTA ?? existing.suggestedCTA) || "Review this private draft package and approve what can become a public article.";
  const summarySource = context.weeklyObjective?.objective || firstSentence(context.interview?.responses?.find((r) => r.founderResponse)?.founderResponse) || "private draft package assembled from PersonaOS context.";
  const summary = normalizeString(input.summary ?? existing.summary) || safeTruncate(`${title}: ${summarySource}`, 280);
  const readiness = calculateDraftReadiness({ ...context, title, suggestedSlug: seo.suggestedSlug, suggestedMetaDescription: seo.suggestedMetaDescription, suggestedInternalLinks: seo.suggestedInternalLinks });
  const createdAt = existing.createdAt || nowIso();
  const draftStatus = validStatus(input.draftStatus ?? existing.draftStatus ?? (readiness.readyForReview ? "ready_for_review" : "in_progress"));
  return {
    draftId: existing.draftId || input.draftId || makeId(title),
    workflowId: normalizeString(input.workflowId ?? existing.workflowId ?? context.workflow?.workflowId),
    interviewId: normalizeString(input.interviewId ?? existing.interviewId ?? context.interview?.interviewId),
    weeklyObjectiveId: normalizeString(input.weeklyObjectiveId ?? existing.weeklyObjectiveId ?? context.weeklyObjective?.objectiveId),
    title,
    summary,
    draftBody,
    suggestedSlug: seo.suggestedSlug,
    suggestedArticleCategory: seo.suggestedArticleCategory,
    suggestedSEOTitle: seo.suggestedSEOTitle,
    suggestedMetaDescription: seo.suggestedMetaDescription,
    suggestedKeywords: seo.suggestedKeywords,
    primaryKeyword: seo.primaryKeyword,
    secondaryKeywords: seo.secondaryKeywords,
    suggestedCanonicalURL: seo.suggestedCanonicalURL,
    suggestedInternalLinks: seo.suggestedInternalLinks,
    suggestedExternalCitations: seo.suggestedExternalCitations,
    suggestedDiagrams: normalizeArray(input.suggestedDiagrams ?? existing.suggestedDiagrams ?? ["Founder-controlled PersonaOS draft workflow diagram"]),
    suggestedCTA,
    draftReadinessScore: readiness.score,
    missingRequirements: readiness.missingRequirements,
    draftStatus,
    createdAt,
    updatedAt: nowIso(),
    visibility: "private",
    founderApprovalRequired: true,
    integrations: buildIntegrations(context),
    automation: {
      articleGenerationEnabled: false,
      publishingEnabled: false,
      deploymentEnabled: false,
      indexingEnabled: false,
      workflowExecutionEnabled: false,
    },
    safety: {
      privateByDefault: true,
      founderApprovalRequired: true,
      noPublishing: true,
      noDeployment: true,
      noIndexing: true,
      noAutomaticArticleCreation: true,
      noPublicDraftExposure: true,
    },
  };
}
export function createDraftPackage(input = {}) {
  const store = readDraftGenerationStore();
  const draft = buildDraftPackage(input);
  store.drafts.push(draft);
  writeDraftGenerationStore(store);
  return draft;
}
export function assembleDraftPackage(input = {}) { return createDraftPackage(input); }
export function retrieveDraftPackage(draftId) { return readDraftGenerationStore().drafts.find((item) => item.draftId === draftId) || null; }
export function updateDraftPackage(draftId, updates = {}) {
  const store = readDraftGenerationStore();
  const index = store.drafts.findIndex((item) => item.draftId === draftId);
  if (index === -1) throw new Error(`Draft package not found: ${draftId}`);
  const updated = buildDraftPackage({ ...store.drafts[index], ...updates }, store.drafts[index]);
  store.drafts[index] = updated;
  writeDraftGenerationStore(store);
  return updated;
}
export function deleteDraftPackage(draftId) {
  const store = readDraftGenerationStore();
  const index = store.drafts.findIndex((item) => item.draftId === draftId);
  if (index === -1) throw new Error(`Draft package not found: ${draftId}`);
  const [deleted] = store.drafts.splice(index, 1);
  writeDraftGenerationStore(store);
  return deleted;
}
export function searchDraftPackages(query = {}) {
  const keyword = normalizeString(query.keyword).toLowerCase();
  const status = normalizeString(query.status || query.draftStatus);
  const workflowId = normalizeString(query.workflowId);
  const interviewId = normalizeString(query.interviewId);
  const weeklyObjectiveId = normalizeString(query.weeklyObjectiveId);
  return readDraftGenerationStore().drafts.filter((item) => {
    const searchable = [item.title, item.summary, item.suggestedArticleCategory, item.suggestedSlug, ...(item.suggestedKeywords || [])].join(" ").toLowerCase();
    if (keyword && !searchable.includes(keyword)) return false;
    if (status && item.draftStatus !== status) return false;
    if (workflowId && item.workflowId !== workflowId) return false;
    if (interviewId && item.interviewId !== interviewId) return false;
    if (weeklyObjectiveId && item.weeklyObjectiveId !== weeklyObjectiveId) return false;
    return true;
  }).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
function previewDraft(item) {
  return {
    draftId: item.draftId,
    workflowId: item.workflowId,
    interviewId: item.interviewId,
    weeklyObjectiveId: item.weeklyObjectiveId,
    title: item.title,
    suggestedSlug: item.suggestedSlug,
    suggestedArticleCategory: item.suggestedArticleCategory,
    draftReadinessScore: item.draftReadinessScore,
    draftStatus: item.draftStatus,
    missingRequirementCount: item.missingRequirements?.length || 0,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    visibility: item.visibility,
  };
}
export function getDraftDashboardSummary() {
  const drafts = readDraftGenerationStore().drafts;
  const average = drafts.length ? Math.round(drafts.reduce((sum, item) => sum + (item.draftReadinessScore || 0), 0) / drafts.length) : 0;
  return {
    draftsCreated: drafts.length,
    draftsInProgress: drafts.filter((item) => ["draft", "in_progress"].includes(item.draftStatus)).length,
    draftsReadyForReview: drafts.filter((item) => item.draftStatus === "ready_for_review").length,
    draftsApproved: drafts.filter((item) => item.draftStatus === "approved").length,
    draftsRejected: drafts.filter((item) => item.draftStatus === "rejected").length,
    averageReadinessScore: average,
  };
}
export function getDraftGenerationSummary(limit = 5) {
  const store = readDraftGenerationStore();
  const drafts = store.drafts;
  const recentDrafts = drafts.map(previewDraft).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, limit);
  return {
    totalDrafts: drafts.length,
    dashboard: getDraftDashboardSummary(),
    recentDrafts,
    readyForReviewDrafts: recentDrafts.filter((item) => item.draftStatus === "ready_for_review"),
    privateByDefault: store.safety.defaultVisibility === "private",
    founderApprovalRequired: store.safety.founderApprovalRequired === true,
    draftPreparationEnabled: store.safety.draftPreparationEnabled === true,
    automaticArticleGenerationEnabled: store.safety.automaticArticleGenerationEnabled === true,
    publishingEnabled: store.safety.automaticPublishingEnabled === true,
    deploymentEnabled: store.safety.automaticDeploymentEnabled === true,
    indexingEnabled: store.safety.automaticIndexingEnabled === true,
    publicDraftExposureEnabled: store.safety.publicDraftExposureEnabled === true,
    hermesPreparation: {
      canPrepareMyDraftLater: true,
      canFindClosestDraftLater: true,
      canListMissingInformationLater: true,
      canRecommendNextAnswerLater: true,
      conversationalAIImplemented: false,
    },
    systemIntegrations: {
      founderDNAOperational: getFounderDNASummary().privateByDefault === true,
      founderMemoryOperational: getFounderMemorySummary().privateByDefault === true,
      vaultOperational: getVaultSummary().privateByDefault === true,
      weeklyObjectiveOperational: getWeeklyObjectiveSummary().privateByDefault === true,
      founderInterviewOperational: getFounderInterviewSummary().privateByDefault === true,
      researchIntelligenceOperational: getResearchIntelligenceSummary().privateByDefault === true,
      newsIntelligenceOperational: getNewsIntelligenceSummary().privateByDefault === true,
      contentWorkflowOperational: getWorkflowSummary().privateByDefault === true,
      publishingPipelineOperational: getPublishingPipelineAvailable(),
    },
  };
}
export function getDraftGenerationHermesBrief(input = {}) {
  const question = normalizeString(input.question).toLowerCase();
  const drafts = searchDraftPackages({});
  const selected = input.draftId ? retrieveDraftPackage(input.draftId) : drafts.sort((a, b) => (b.draftReadinessScore || 0) - (a.draftReadinessScore || 0))[0] || null;
  let recommendedResponseType = "draft_preparation_status";
  if (question.includes("closest")) recommendedResponseType = "closest_to_completion";
  if (question.includes("missing")) recommendedResponseType = "missing_information";
  if (question.includes("answer next") || question.includes("what should i answer")) recommendedResponseType = "next_founder_answer";
  let nextRecommendedQuestion = null;
  if (selected?.interviewId) {
    try { nextRecommendedQuestion = getNextInterviewQuestion(selected.interviewId); } catch { nextRecommendedQuestion = null; }
  }
  return {
    question: input.question || "Draft generation brief",
    recommendedResponseType,
    closestDraft: selected ? previewDraft(selected) : null,
    draft: selected ? previewDraft(selected) : null,
    missingRequirements: selected?.missingRequirements || [],
    nextRecommendedQuestion,
    articleGenerated: false,
    published: false,
    deployed: false,
    indexed: false,
    automaticWorkflowExecuted: false,
    founderApprovalRequired: true,
  };
}
