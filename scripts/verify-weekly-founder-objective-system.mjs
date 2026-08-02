import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/weekly-founder-objective-system.js",
  "content/weekly-founder-objectives/objectives.json",
  "src/app/api/personaos/weekly-founder-objectives/summary/route.ts",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing Weekly Founder Objective System file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-weekly-objectives-"));
process.env.PERSONAOS_WEEKLY_OBJECTIVE_PATH = join(tempDir, "objectives.json");
process.env.PERSONAOS_WORKFLOW_PATH = join(tempDir, "workflows.json");
process.env.PERSONAOS_RESEARCH_PATH = join(tempDir, "research-packages.json");
process.env.PERSONAOS_NEWS_PATH = join(tempDir, "news-opportunities.json");
process.env.PERSONAOS_FOUNDER_MEMORY_PATH = join(tempDir, "conversations.json");
process.env.PERSONAOS_VAULT_PATH = join(tempDir, "vault.json");
process.env.PERSONAOS_FOUNDER_DNA_PATH = join(tempDir, "founder-dna.json");

const objectives = await import(`../src/lib/weekly-founder-objective-system.js?verify=${Date.now()}`);
const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${Date.now()}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${Date.now()}`);
const news = await import(`../src/lib/news-intelligence-engine.js?verify=${Date.now()}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);
const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${Date.now()}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${Date.now()}`);

const requiredExports = [
  "OBJECTIVE_STATUSES",
  "createWeeklyObjective",
  "retrieveWeeklyObjective",
  "updateWeeklyObjective",
  "deleteWeeklyObjective",
  "searchWeeklyObjectives",
  "activateWeeklyObjective",
  "archiveWeeklyObjective",
  "completeWeeklyObjective",
  "getCurrentWeeklyObjective",
  "getSuggestedNextObjective",
  "getWeeklyObjectiveHermesBrief",
  "getWeeklyObjectiveSummary",
  "readWeeklyObjectiveStore",
];
for (const name of requiredExports) {
  if (!(name in objectives)) throw new Error(`Weekly Objective API missing export: ${name}`);
}

for (const status of ["Draft", "Active", "In Progress", "Ready for Interview", "Ready for Draft", "Completed", "Archived"]) {
  if (!objectives.OBJECTIVE_STATUSES.includes(status)) throw new Error(`Missing objective status: ${status}`);
}

const initial = objectives.getWeeklyObjectiveSummary();
if (initial.totalObjectives !== 0) throw new Error("Initial weekly objective summary should be empty");
if (initial.currentWeeklyObjective !== null) throw new Error("Initial current objective should be null");
if (initial.privateByDefault !== true) throw new Error("Weekly objectives must be private by default");
if (initial.founderApprovalRequired !== true) throw new Error("Founder approval must be required");
if (initial.automaticArticleGenerationEnabled !== false) throw new Error("Automatic article generation must be disabled");
if (initial.automaticPublishingEnabled !== false) throw new Error("Automatic publishing must be disabled");
if (initial.automaticWorkflowExecutionEnabled !== false) throw new Error("Automatic workflow execution must be disabled");

const createdWorkflow = workflows.createWorkflow({
  workflowType: "weekly_article",
  title: "Weekly AI agents article workflow",
  objective: "Prepare a founder-led weekly article about AI agents after review.",
});
const researchPackage = research.createResearchPackage({
  topic: "AI agents weekly context",
  sources: [{ name: "Official documentation", tier: "tier_1", url: "https://example.com/docs", publicationDate: "2026-08-02", extractedSummary: "Official context." }],
});
const opportunity = news.createNewsOpportunity({
  topic: "AI Agents",
  title: "AI agent framework update",
  summary: "A high-priority opportunity worth founder review.",
  priority: "high",
  confidence: 0.86,
  sourceTier: "tier_1",
});
const conversation = memory.createConversation({
  title: "Weekly founder objective idea",
  content: "Focus this week on explaining why founders need AI agents and operating systems.",
  category: "weekly_objective",
  source: "manual_test",
});
const vaultEntry = vault.createEntry({
  category: "weekly_objective",
  title: "Founder weekly focus",
  content: "Weekly focus should be founder-led content about AI agents.",
});
dna.updateFounderDNA({ topicsToOwn: ["AI Agents", "PersonaOS"], products: ["PersonaOS", "Hermes"] });

const objective = objectives.createWeeklyObjective({
  weekStartDate: "2026-08-03",
  title: "Explain why founders need AI operating systems",
  objective: "Use the weekly founder objective to prepare one founder-led content workflow.",
  reasoning: "This topic connects PersonaOS, Hermes, AI agents, and founder-led content strategy.",
  priority: "high",
  linkedWorkflowId: createdWorkflow.workflowId,
  linkedResearchPackageIds: [researchPackage.id],
  linkedFounderMemoryEntryIds: [conversation.id],
  linkedVaultEntryIds: [vaultEntry.id],
  linkedNewsOpportunityIds: [opportunity.opportunityId],
  linkedArticles: ["how-ai-is-changing-personal-branding"],
});

if (!objective.objectiveId) throw new Error("Objective missing ID");
if (objective.status !== "Draft") throw new Error("Objective should default to Draft");
if (objective.visibility !== "private") throw new Error("Objective must be private");
if (objective.founderApprovalRequired !== true) throw new Error("Objective must require Founder approval");
if (objective.linkedWorkflowId !== createdWorkflow.workflowId) throw new Error("Workflow link missing");
if (objective.linkedResearchPackageIds[0] !== researchPackage.id) throw new Error("Research link missing");
if (objective.linkedFounderMemoryEntryIds[0] !== conversation.id) throw new Error("Founder Memory link missing");
if (objective.linkedVaultEntryIds[0] !== vaultEntry.id) throw new Error("Vault link missing");
if (objective.linkedNewsOpportunityIds[0] !== opportunity.opportunityId) throw new Error("News Intelligence link missing");
if (objective.integrations.founderDNA.available !== true) throw new Error("Founder DNA integration missing");
if (objective.integrations.newsIntelligence.linkedOpportunities[0] !== opportunity.opportunityId) throw new Error("News Intelligence integration metadata missing");
if (objective.automation.articleGenerationEnabled !== false) throw new Error("Objective must not generate articles automatically");
if (objective.automation.publishingEnabled !== false) throw new Error("Objective must not publish automatically");
if (objective.automation.workflowExecutionEnabled !== false) throw new Error("Objective must not execute workflows automatically");

const retrieved = objectives.retrieveWeeklyObjective(objective.objectiveId);
if (!retrieved || retrieved.objectiveId !== objective.objectiveId) throw new Error("Retrieve weekly objective failed");

const updated = objectives.updateWeeklyObjective(objective.objectiveId, { status: "Ready for Interview", priority: "medium", reasoning: "Updated reasoning for founder interview." });
if (updated.status !== "Ready for Interview") throw new Error("Update status failed");
if (updated.priority !== "medium") throw new Error("Update priority failed");

const active = objectives.activateWeeklyObjective(objective.objectiveId);
if (active.status !== "Active") throw new Error("Activate weekly objective failed");
const inProgress = objectives.updateWeeklyObjective(objective.objectiveId, { status: "In Progress" });
if (inProgress.status !== "In Progress") throw new Error("Set in-progress status failed");
const readyDraft = objectives.updateWeeklyObjective(objective.objectiveId, { status: "Ready for Draft" });
if (readyDraft.status !== "Ready for Draft") throw new Error("Set ready-for-draft status failed");

const completedObj = objectives.createWeeklyObjective({
  weekStartDate: "2026-07-27",
  title: "Complete last week's Founder SEO lesson",
  objective: "Review and complete last week's founder SEO content objective.",
  reasoning: "Previous week objective for dashboard completion counts.",
  priority: "low",
});
objectives.completeWeeklyObjective(completedObj.objectiveId);

const overdueObj = objectives.createWeeklyObjective({
  weekStartDate: "2026-07-20",
  title: "Old open objective",
  objective: "This objective should be considered overdue if still active.",
  reasoning: "Used to verify overdue objective summaries.",
  priority: "medium",
  status: "Active",
});

const suggested = objectives.createWeeklyObjective({
  weekStartDate: "2026-08-10",
  title: "Suggested PersonaOS founder article",
  objective: "Potential next weekly article idea.",
  reasoning: "High priority draft should become suggested next objective.",
  priority: "high",
  status: "Draft",
});

if (!objectives.searchWeeklyObjectives({ keyword: "operating systems" }).some((item) => item.objectiveId === objective.objectiveId)) throw new Error("Keyword search failed");
if (!objectives.searchWeeklyObjectives({ status: "Draft" }).some((item) => item.objectiveId === suggested.objectiveId)) throw new Error("Status search failed");
if (!objectives.searchWeeklyObjectives({ priority: "high" }).some((item) => item.objectiveId === suggested.objectiveId)) throw new Error("Priority search failed");
if (!objectives.searchWeeklyObjectives({ linkedWorkflowId: createdWorkflow.workflowId }).some((item) => item.objectiveId === objective.objectiveId)) throw new Error("Workflow integration search failed");
if (!objectives.searchWeeklyObjectives({ linkedNewsOpportunityId: opportunity.opportunityId }).some((item) => item.objectiveId === objective.objectiveId)) throw new Error("News integration search failed");
if (!objectives.searchWeeklyObjectives({ linkedResearchPackageId: researchPackage.id }).some((item) => item.objectiveId === objective.objectiveId)) throw new Error("Research integration search failed");

const current = objectives.getCurrentWeeklyObjective("2026-08-05");
if (!current || current.objectiveId !== objective.objectiveId) throw new Error("Current weekly objective failed");
const next = objectives.getSuggestedNextObjective();
if (!next || next.objectiveId !== suggested.objectiveId) throw new Error("Suggested next objective failed");

const hermesFocus = objectives.getWeeklyObjectiveHermesBrief({ question: "What should we focus on this week?", date: "2026-08-05" });
if (!hermesFocus.currentWeeklyObjective || hermesFocus.currentWeeklyObjective.objectiveId !== objective.objectiveId) throw new Error("Hermes weekly focus brief failed");
if (hermesFocus.automaticConversationStarted !== false) throw new Error("Hermes brief must not start conversations automatically");
if (hermesFocus.automaticArticleGenerated !== false) throw new Error("Hermes brief must not generate articles");
if (hermesFocus.automaticWorkflowExecuted !== false) throw new Error("Hermes brief must not execute workflows");

const hermesOpen = objectives.getWeeklyObjectiveHermesBrief({ question: "What objectives are still open?", date: "2026-08-05" });
if (!hermesOpen.openObjectives.some((item) => item.objectiveId === objective.objectiveId)) throw new Error("Hermes open objectives brief failed");
const hermesArticle = objectives.getWeeklyObjectiveHermesBrief({ question: "What article should I write next?", date: "2026-08-05" });
if (!hermesArticle.suggestedNextObjective || hermesArticle.suggestedNextObjective.objectiveId !== suggested.objectiveId) throw new Error("Hermes next article brief failed");

const summary = objectives.getWeeklyObjectiveSummary("2026-08-05");
if (summary.totalObjectives !== 4) throw new Error("Summary total objectives incorrect");
if (!summary.currentWeeklyObjective || summary.currentWeeklyObjective.objectiveId !== objective.objectiveId) throw new Error("Summary current objective incorrect");
if (summary.completedObjectives !== 1) throw new Error("Summary completed objectives incorrect");
if (summary.activeObjectives < 2) throw new Error("Summary active objectives incorrect");
if (!summary.overdueObjectives.some((item) => item.objectiveId === overdueObj.objectiveId)) throw new Error("Summary overdue objectives missing");
if (!summary.suggestedNextObjective || summary.suggestedNextObjective.objectiveId !== suggested.objectiveId) throw new Error("Summary suggested objective incorrect");
if (!summary.linkedWorkflows.some((item) => item.workflowId === createdWorkflow.workflowId)) throw new Error("Summary linked workflows missing");
if (summary.currentWeeklyObjective.reasoning) throw new Error("Dashboard summary must not expose private reasoning");
if (summary.systemIntegrations.founderMemoryOperational !== true) throw new Error("Founder Memory integration summary missing");
if (summary.systemIntegrations.vaultOperational !== true) throw new Error("Vault integration summary missing");
if (summary.systemIntegrations.founderDNAOperational !== true) throw new Error("Founder DNA integration summary missing");
if (summary.systemIntegrations.researchIntelligenceOperational !== true) throw new Error("Research integration summary missing");
if (summary.systemIntegrations.newsIntelligenceOperational !== true) throw new Error("News integration summary missing");
if (summary.systemIntegrations.contentWorkflowOperational !== true) throw new Error("Workflow integration summary missing");

const archived = objectives.archiveWeeklyObjective(overdueObj.objectiveId);
if (archived.status !== "Archived") throw new Error("Archive weekly objective failed");
const deleted = objectives.deleteWeeklyObjective(suggested.objectiveId);
if (deleted.objectiveId !== suggested.objectiveId) throw new Error("Delete weekly objective failed");
if (objectives.retrieveWeeklyObjective(suggested.objectiveId) !== null) throw new Error("Deleted objective should not be retrievable");

rmSync(tempDir, { recursive: true, force: true });
console.log("Weekly Founder Objective System verification passed");
