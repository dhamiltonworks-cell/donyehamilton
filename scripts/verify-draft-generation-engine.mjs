import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/draft-generation-engine.js",
  "content/draft-generation/drafts.json",
  "src/app/api/personaos/draft-generation/summary/route.ts",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing Draft Generation Engine file: ${file}`);
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-draft-generation-"));
process.env.PERSONAOS_DRAFT_PATH = join(tempDir, "drafts.json");
process.env.PERSONAOS_INTERVIEW_PATH = join(tempDir, "interviews.json");
process.env.PERSONAOS_WORKFLOW_PATH = join(tempDir, "workflows.json");
process.env.PERSONAOS_WEEKLY_OBJECTIVE_PATH = join(tempDir, "objectives.json");
process.env.PERSONAOS_RESEARCH_PATH = join(tempDir, "research-packages.json");
process.env.PERSONAOS_NEWS_PATH = join(tempDir, "news-opportunities.json");
process.env.PERSONAOS_FOUNDER_MEMORY_PATH = join(tempDir, "conversations.json");
process.env.PERSONAOS_VAULT_PATH = join(tempDir, "vault.json");
process.env.PERSONAOS_FOUNDER_DNA_PATH = join(tempDir, "founder-dna.json");

const drafts = await import(`../src/lib/draft-generation-engine.js?verify=${Date.now()}`);
const interviews = await import(`../src/lib/founder-interview-engine.js?verify=${Date.now()}`);
const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${Date.now()}`);
const objectives = await import(`../src/lib/weekly-founder-objective-system.js?verify=${Date.now()}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${Date.now()}`);
const news = await import(`../src/lib/news-intelligence-engine.js?verify=${Date.now()}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);
const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${Date.now()}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${Date.now()}`);

const requiredExports = [
  "DRAFT_STATUSES",
  "DRAFT_SECTIONS",
  "DRAFT_PACKAGE_FIELDS",
  "readDraftGenerationStore",
  "createDraftPackage",
  "retrieveDraftPackage",
  "updateDraftPackage",
  "deleteDraftPackage",
  "searchDraftPackages",
  "assembleDraftPackage",
  "calculateDraftReadiness",
  "prepareDraftSEO",
  "getDraftDashboardSummary",
  "getDraftGenerationSummary",
  "getDraftGenerationHermesBrief",
];
for (const name of requiredExports) {
  if (!(name in drafts)) throw new Error(`Draft Generation API missing export: ${name}`);
}

for (const field of ["draftId", "workflowId", "interviewId", "weeklyObjectiveId", "title", "summary", "draftBody", "suggestedSlug", "suggestedArticleCategory", "suggestedSEOTitle", "suggestedMetaDescription", "suggestedKeywords", "suggestedCanonicalURL", "suggestedInternalLinks", "suggestedExternalCitations", "suggestedDiagrams", "suggestedCTA", "draftReadinessScore", "draftStatus", "createdAt", "updatedAt"]) {
  if (!drafts.DRAFT_PACKAGE_FIELDS.includes(field)) throw new Error(`Draft Package model missing field: ${field}`);
}
for (const section of ["Introduction", "Founder Perspective", "Supporting Research", "Examples", "Key Takeaways", "Conclusion", "Call To Action"]) {
  if (!drafts.DRAFT_SECTIONS.includes(section)) throw new Error(`Missing structured draft section: ${section}`);
}
for (const status of ["draft", "in_progress", "ready_for_review", "approved", "rejected", "archived"]) {
  if (!drafts.DRAFT_STATUSES.includes(status)) throw new Error(`Missing draft status: ${status}`);
}

const initial = drafts.getDraftGenerationSummary();
if (initial.totalDrafts !== 0) throw new Error("Initial draft summary should be empty");
if (initial.privateByDefault !== true) throw new Error("Drafts must be private by default");
if (initial.founderApprovalRequired !== true) throw new Error("Founder approval required missing");
if (initial.publishingEnabled !== false || initial.deploymentEnabled !== false || initial.indexingEnabled !== false) throw new Error("Public actions must be disabled");
if (initial.automaticArticleGenerationEnabled !== false) throw new Error("Automatic article generation must be disabled");

const emptyReadiness = drafts.calculateDraftReadiness({});
if (emptyReadiness.score >= 50) throw new Error("Empty readiness should be low");
for (const missing of ["Founder Interview completion", "Weekly Objective completion", "Founder DNA completeness", "Research availability", "News availability", "Required metadata", "Internal linking suggestions"]) {
  if (!emptyReadiness.missingRequirements.includes(missing)) throw new Error(`Missing readiness requirement: ${missing}`);
}

dna.updateFounderDNA({
  founderName: "Donye Tyler-Hamilton",
  publicBiography: "Founder building PersonaOS.",
  mission: "Help founders turn private truth into controlled public systems.",
  vision: "Founder-led operating systems for brand and growth.",
  coreValues: ["founder control", "truth", "systems"],
  writingStyle: "Direct founder-led explanation",
  communicationStyle: "Plainspoken operator voice",
  brandVoice: "Practical, sharp, and founder-controlled",
  publicPositioning: "Founder of PersonaOS and Hermes-led growth systems",
  topicsToOwn: ["AI operating systems", "founder-led content", "PersonaOS"],
  topicsToAvoid: ["unverified hype"],
  preferredTerminology: ["Founder Approval", "PersonaOS"],
  products: ["PersonaOS", "Hermes"],
  companies: ["PersonaOS"],
  longTermGoals: ["Build private-to-public founder intelligence systems"],
  areasOfExpertise: ["AI agents", "SEO systems"],
  founderPhilosophy: "Founder provides truth; PersonaOS provides system.",
  preferredArticleTone: "operator-led",
  preferredArticleLength: "medium",
  preferredReadingLevel: "clear executive",
});
const workflow = workflows.createWorkflow({ workflowType: "weekly_article", title: "Draft workflow", objective: "Prepare a founder-led article draft package.", currentStage: "draft_generation" });
const weeklyObjective = objectives.createWeeklyObjective({ weekStartDate: "2026-08-03", title: "Explain PersonaOS draft systems", objective: "Prepare a draft package that turns founder answers into a review-ready outline.", reasoning: "Founder-controlled content needs structure before publishing.", priority: "high", linkedWorkflowId: workflow.workflowId, status: "Completed", linkedArticles: ["how-ai-is-changing-personal-branding"] });
const researchPackage = research.createResearchPackage({ topic: "AI operating systems evidence", sources: [
  { name: "Official PersonaOS docs", tier: "tier_1", url: "https://example.com/personaos", publicationDate: "2026-08-02", extractedSummary: "PersonaOS is a private founder intelligence system." },
  { name: "Founder systems report", tier: "tier_2", url: "https://example.com/report", publicationDate: "2026-08-01", extractedSummary: "Founder-led workflows reduce generic content risk." },
], tags: ["PersonaOS"], relatedArticles: ["how-ai-is-changing-personal-branding"] });
const opportunity = news.createNewsOpportunity({ topic: "PersonaOS", title: "Founders need controlled AI drafting", summary: "A timely angle for a founder-led PersonaOS draft.", priority: "high", confidence: 0.9, sourceTier: "tier_1", status: "approved", linkedResearchPackageIds: [researchPackage.id], linkedWorkflowIds: [workflow.workflowId] });
const memoryEntry = memory.createConversation({ title: "Draft generation memory", content: "Founder wants draft prep to stay private and approval-controlled.", category: "article_idea", source: "manual_test", relatedArticles: ["personaos-draft-generation"] });
const vaultEntry = vault.createEntry({ category: "founder_belief", title: "Founder-controlled drafting", content: "Drafting should assemble truth and structure without publishing automatically.", tags: ["PersonaOS"] });
const interview = interviews.createFounderInterview({
  workflowId: workflow.workflowId,
  weeklyObjectiveId: weeklyObjective.objectiveId,
  interviewType: "weekly_article",
  title: "PersonaOS Draft Generation Interview",
  linkedFounderMemoryEntryIds: [memoryEntry.id],
  linkedVaultEntryIds: [vaultEntry.id],
  linkedResearchPackageIds: [researchPackage.id],
  linkedNewsOpportunityIds: [opportunity.opportunityId],
  linkedArticles: ["how-ai-is-changing-personal-branding"],
});
let completedInterview = interview;
for (const response of interview.responses) {
  completedInterview = interviews.answerInterviewQuestion(interview.interviewId, response.questionId, `Founder answer: ${response.question} PersonaOS should prepare private drafts with evidence, founder perspective, and approval gates.`, { confidence: 0.88, linkedMemoryIds: [memoryEntry.id] });
}
completedInterview = interviews.updateFounderInterview(interview.interviewId, { status: "completed", founderApprovalState: "ready_for_review" });

const seo = drafts.prepareDraftSEO({
  title: "PersonaOS Draft Generation Engine",
  weeklyObjective,
  founderDNA: dna.getFounderDNA(),
  researchPackages: [researchPackage],
  newsOpportunities: [opportunity],
});
if (!seo.suggestedSEOTitle.includes("PersonaOS Draft Generation Engine")) throw new Error("SEO title preparation failed");
if (!seo.primaryKeyword) throw new Error("Primary keyword missing");
if (!seo.suggestedSlug.includes("personaos-draft-generation-engine")) throw new Error("Suggested slug failed");
if (!seo.suggestedCanonicalURL.includes("https://donyehamilton.com/articles/")) throw new Error("Canonical URL failed");
if (!seo.suggestedInternalLinks.includes("/articles/how-ai-is-changing-personal-branding")) throw new Error("Internal links missing existing article");
if (!seo.suggestedExternalCitations.some((item) => item.url === "https://example.com/personaos")) throw new Error("External citations missing research source");

const draft = drafts.assembleDraftPackage({
  workflowId: workflow.workflowId,
  interviewId: completedInterview.interviewId,
  weeklyObjectiveId: weeklyObjective.objectiveId,
  title: "PersonaOS Draft Generation Engine",
});
if (!draft.draftId) throw new Error("Draft missing ID");
if (draft.workflowId !== workflow.workflowId) throw new Error("Workflow ID missing from draft");
if (draft.interviewId !== completedInterview.interviewId) throw new Error("Interview ID missing from draft");
if (draft.weeklyObjectiveId !== weeklyObjective.objectiveId) throw new Error("Weekly Objective ID missing from draft");
if (!draft.summary.includes("PersonaOS")) throw new Error("Draft summary not assembled");
if (!draft.draftBody.sections || draft.draftBody.sections.length !== drafts.DRAFT_SECTIONS.length) throw new Error("Structured sections missing");
if (!draft.draftBody.sections.find((section) => section.heading === "Founder Perspective")?.sourceSignals.includes("founder_interview")) throw new Error("Founder Perspective should use interview signal");
if (!draft.draftBody.sections.find((section) => section.heading === "Supporting Research")?.sourceSignals.includes("research_intelligence")) throw new Error("Supporting Research should use research signal");
if (!Array.isArray(draft.suggestedKeywords) || draft.suggestedKeywords.length < 2) throw new Error("Suggested keywords missing");
if (!draft.suggestedCTA) throw new Error("Suggested CTA missing");
if (draft.draftReadinessScore < 90) throw new Error(`Draft should be highly ready, got ${draft.draftReadinessScore}`);
if (draft.draftStatus !== "ready_for_review") throw new Error("Complete draft should be ready for review");
if (draft.visibility !== "private") throw new Error("Draft must remain private");
if (draft.safety.noPublishing !== true || draft.safety.noDeployment !== true || draft.safety.noIndexing !== true || draft.safety.noAutomaticArticleCreation !== true) throw new Error("Draft safety gates missing");
if (draft.automation.articleGenerationEnabled !== false || draft.automation.publishingEnabled !== false || draft.automation.deploymentEnabled !== false || draft.automation.indexingEnabled !== false) throw new Error("Automation gates must remain off");
if (!draft.integrations.founderDNA.available || !draft.integrations.founderMemory.available || !draft.integrations.founderIntelligenceVault.available || !draft.integrations.weeklyObjective.available || !draft.integrations.founderInterview.available || !draft.integrations.researchIntelligence.available || !draft.integrations.newsIntelligence.available) throw new Error("Required module integration missing");

const retrieved = drafts.retrieveDraftPackage(draft.draftId);
if (!retrieved || retrieved.draftId !== draft.draftId) throw new Error("Retrieve draft failed");
const updated = drafts.updateDraftPackage(draft.draftId, { draftStatus: "approved", suggestedCTA: "Ask the founder to review the prepared draft." });
if (updated.draftStatus !== "approved") throw new Error("Update draft failed");
if (!drafts.searchDraftPackages({ status: "approved" }).some((item) => item.draftId === draft.draftId)) throw new Error("Search by status failed");
if (!drafts.searchDraftPackages({ workflowId: workflow.workflowId }).some((item) => item.draftId === draft.draftId)) throw new Error("Search by workflow failed");

const incompleteInterview = interviews.createFounderInterview({ workflowId: workflow.workflowId, weeklyObjectiveId: weeklyObjective.objectiveId, interviewType: "weekly_article", title: "Incomplete interview" });
const incompleteDraft = drafts.assembleDraftPackage({ workflowId: workflow.workflowId, interviewId: incompleteInterview.interviewId, weeklyObjectiveId: weeklyObjective.objectiveId, title: "Incomplete Draft" });
if (incompleteDraft.draftStatus !== "in_progress") throw new Error("Incomplete draft should stay in progress");
if (!incompleteDraft.missingRequirements.includes("Founder Interview completion")) throw new Error("Incomplete draft missing requirements failed");

const dashboard = drafts.getDraftDashboardSummary();
if (dashboard.draftsCreated !== 2) throw new Error("Dashboard drafts created count failed");
if (dashboard.draftsInProgress !== 1) throw new Error("Dashboard in-progress count failed");
if (dashboard.draftsApproved !== 1) throw new Error("Dashboard approved count failed");
if (dashboard.averageReadinessScore <= 0) throw new Error("Dashboard average readiness score failed");
if (JSON.stringify(dashboard).includes("Founder answer:")) throw new Error("Dashboard summary must not expose draft/interview content");

const summary = drafts.getDraftGenerationSummary();
if (summary.totalDrafts !== 2) throw new Error("Summary total drafts failed");
if (summary.dashboard.draftsCreated !== 2) throw new Error("Summary dashboard missing");
if (summary.systemIntegrations.founderDNAOperational !== true) throw new Error("Founder DNA integration summary missing");
if (summary.systemIntegrations.founderMemoryOperational !== true) throw new Error("Founder Memory integration summary missing");
if (summary.systemIntegrations.vaultOperational !== true) throw new Error("Vault integration summary missing");
if (summary.systemIntegrations.weeklyObjectiveOperational !== true) throw new Error("Weekly Objective integration summary missing");
if (summary.systemIntegrations.founderInterviewOperational !== true) throw new Error("Interview integration summary missing");
if (summary.systemIntegrations.researchIntelligenceOperational !== true) throw new Error("Research integration summary missing");
if (summary.systemIntegrations.newsIntelligenceOperational !== true) throw new Error("News integration summary missing");
if (summary.systemIntegrations.publishingPipelineOperational !== true) throw new Error("Publishing pipeline should still be available");
if (summary.recentDrafts.some((item) => "draftBody" in item)) throw new Error("Summary must not expose draft content");

const hermesClosest = drafts.getDraftGenerationHermesBrief({ question: "What draft is closest to completion?" });
if (!hermesClosest.closestDraft || hermesClosest.closestDraft.draftId !== updated.draftId) throw new Error("Hermes closest draft preparation failed");
const hermesMissing = drafts.getDraftGenerationHermesBrief({ question: "What information is missing?", draftId: incompleteDraft.draftId });
if (!hermesMissing.missingRequirements.includes("Founder Interview completion")) throw new Error("Hermes missing information preparation failed");
const hermesNext = drafts.getDraftGenerationHermesBrief({ question: "What should I answer next?", draftId: incompleteDraft.draftId });
if (!hermesNext.nextRecommendedQuestion) throw new Error("Hermes next answer preparation failed");
if (hermesNext.articleGenerated !== false || hermesNext.published !== false || hermesNext.deployed !== false || hermesNext.indexed !== false) throw new Error("Hermes brief must not execute public actions");

const deleted = drafts.deleteDraftPackage(incompleteDraft.draftId);
if (deleted.draftId !== incompleteDraft.draftId) throw new Error("Delete draft failed");
if (drafts.retrieveDraftPackage(incompleteDraft.draftId) !== null) throw new Error("Deleted draft should not be retrievable");

rmSync(tempDir, { recursive: true, force: true });
console.log("Draft Generation Engine verification passed");
