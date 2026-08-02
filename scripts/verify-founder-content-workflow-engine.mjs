import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/founder-content-workflow-engine.js",
  "content/founder-content-workflows/workflows.json",
  "src/app/api/personaos/founder-content-workflows/summary/route.ts",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing Founder Content Workflow Engine file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-content-workflow-"));
process.env.PERSONAOS_WORKFLOW_PATH = join(tempDir, "workflows.json");
process.env.PERSONAOS_VAULT_PATH = join(tempDir, "vault.json");
process.env.PERSONAOS_FOUNDER_MEMORY_PATH = join(tempDir, "conversations.json");
process.env.PERSONAOS_RESEARCH_PATH = join(tempDir, "research-packages.json");
process.env.PERSONAOS_FOUNDER_DNA_PATH = join(tempDir, "founder-dna.json");

const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${Date.now()}`);
const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${Date.now()}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${Date.now()}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${Date.now()}`);

const requiredExports = [
  "WORKFLOW_TYPES",
  "WORKFLOW_STAGES",
  "WORKFLOW_STATUSES",
  "createWorkflow",
  "updateWorkflow",
  "deleteWorkflow",
  "retrieveWorkflow",
  "searchWorkflows",
  "advanceWorkflowStage",
  "cancelWorkflow",
  "getWorkflowSummary",
  "getWorkflowNextAction",
  "readWorkflowStore",
];
for (const name of requiredExports) {
  if (!(name in workflows)) throw new Error(`Workflow API missing export: ${name}`);
}

for (const type of [
  "weekly_article",
  "breaking_news_article",
  "founder_story",
  "product_announcement",
  "seo_pillar_article",
  "executive_briefing",
  "research_project",
]) {
  if (!workflows.WORKFLOW_TYPES.includes(type)) throw new Error(`Missing workflow type: ${type}`);
}

const expectedStages = [
  "draft_objective",
  "research",
  "founder_interview",
  "draft_generation",
  "founder_review",
  "approval",
  "publishing",
  "performance_tracking",
];
if (JSON.stringify(workflows.WORKFLOW_STAGES.map((stage) => stage.id)) !== JSON.stringify(expectedStages)) {
  throw new Error("Workflow stages must match requested order");
}

const initialSummary = workflows.getWorkflowSummary();
if (initialSummary.totalWorkflows !== 0) throw new Error("Initial workflow summary should be empty");
if (initialSummary.privateByDefault !== true) throw new Error("Workflow summary must be private by default");
if (initialSummary.founderApprovalRequiredBeforePublication !== true) throw new Error("Founder approval must be required before publication");
if (initialSummary.automaticArticleGenerationEnabled !== false) throw new Error("Automatic article generation must be disabled");
if (initialSummary.autonomousResearchEnabled !== false) throw new Error("Autonomous research must be disabled");
if (initialSummary.automaticPublishingEnabled !== false) throw new Error("Automatic publishing must be disabled");
if (initialSummary.newsIntelligenceEnabled !== false) throw new Error("News Intelligence must be disabled");

const vaultEntry = vault.createEntry({
  category: "future_article_idea",
  title: "PersonaOS workflow idea",
  content: "A private idea for guiding founder content through approval gates.",
  tags: ["workflow"],
  relatedProducts: ["PersonaOS"],
});
const conversation = memory.createConversation({
  title: "Founder workflow discussion",
  content: "Weekly objective: turn founder ideas into a guided workflow without automatic publishing.",
  source: "manual_test",
  tags: ["workflow"],
  relatedProducts: ["PersonaOS"],
});
const researchPackage = research.createResearchPackage({
  topic: "Approval-gated founder content workflows",
  sources: [
    { name: "Official documentation", tier: "tier_1", url: "https://example.com/docs", publicationDate: "2026-08-01", extractedSummary: "Official source describes approval-gated workflows." },
    { name: "Reuters", tier: "tier_2", url: "https://www.reuters.com/example", publicationDate: "2026-08-01", extractedSummary: "High-authority source confirms governance demand." },
  ],
  relatedProducts: ["PersonaOS"],
});
dna.updateFounderDNA({
  founderName: "Donye Hamilton",
  mission: "Build private founder intelligence infrastructure.",
  products: ["PersonaOS"],
  topicsToOwn: ["Founder Intelligence"],
});

const created = workflows.createWorkflow({
  workflowType: "weekly_article",
  title: "Weekly PersonaOS workflow article",
  objective: "Create a founder-approved article workflow without automating article generation or publishing.",
  priority: "high",
  owner: "Donye Hamilton",
  linkedFounderMemoryEntryIds: [conversation.id],
  linkedVaultEntryIds: [vaultEntry.id],
  linkedResearchPackageIds: [researchPackage.id],
  linkedArticles: ["how-ai-is-changing-personal-branding"],
});
if (!created.workflowId) throw new Error("Workflow missing ID");
if (created.status !== "active") throw new Error("New workflow should be active");
if (created.currentStage !== "draft_objective") throw new Error("New workflow should start at Draft Objective");
if (created.approvalState !== "not_requested") throw new Error("New workflow approval state should not be requested");
if (created.visibility !== "private") throw new Error("Workflow must be private by default");
if (created.automation.articleGenerationEnabled !== false) throw new Error("Article generation must remain disabled");
if (created.automation.publishingEnabled !== false) throw new Error("Publishing automation must remain disabled");
if (created.automation.researchEnabled !== false) throw new Error("Autonomous research must remain disabled");

const retrieved = workflows.retrieveWorkflow(created.workflowId);
if (!retrieved || retrieved.workflowId !== created.workflowId) throw new Error("Retrieve Workflow failed");
if (!retrieved.integrations.founderMemory.linkedEntries.includes(conversation.id)) throw new Error("Founder Memory link missing");
if (!retrieved.integrations.founderVault.linkedEntries.includes(vaultEntry.id)) throw new Error("Vault link missing");
if (!retrieved.integrations.researchIntelligence.linkedPackages.includes(researchPackage.id)) throw new Error("Research package link missing");
if (retrieved.integrations.founderDNA.available !== true) throw new Error("Founder DNA integration should be available");
if (retrieved.integrations.publishingPipeline.available !== true) throw new Error("Publishing Pipeline integration should be available");

const updated = workflows.updateWorkflow(created.workflowId, {
  title: "Updated weekly PersonaOS workflow article",
  priority: "medium",
  approvalState: "review_required",
});
if (!updated.title.startsWith("Updated")) throw new Error("Update Workflow title failed");
if (updated.priority !== "medium") throw new Error("Update Workflow priority failed");
if (updated.approvalState !== "review_required") throw new Error("Update Workflow approval state failed");

const keywordSearch = workflows.searchWorkflows({ keyword: "PersonaOS workflow" });
if (!keywordSearch.some((item) => item.workflowId === created.workflowId)) throw new Error("Workflow keyword search failed");
const typeSearch = workflows.searchWorkflows({ workflowType: "weekly_article" });
if (!typeSearch.some((item) => item.workflowId === created.workflowId)) throw new Error("Workflow type search failed");
const stageSearch = workflows.searchWorkflows({ stage: "draft_objective" });
if (!stageSearch.some((item) => item.workflowId === created.workflowId)) throw new Error("Workflow stage search failed");
const linkedSearch = workflows.searchWorkflows({ linkedResearchPackageId: researchPackage.id });
if (!linkedSearch.some((item) => item.workflowId === created.workflowId)) throw new Error("Linked research package search failed");

const advanced1 = workflows.advanceWorkflowStage(created.workflowId);
if (advanced1.currentStage !== "research") throw new Error("Advance to Research failed");
if (advanced1.stageHistory.length < 2) throw new Error("Stage history should record advancement");
const explicitAdvance = workflows.advanceWorkflowStage(created.workflowId, "founder_interview");
if (explicitAdvance.currentStage !== "founder_interview") throw new Error("Explicit stage advance failed");
try {
  workflows.advanceWorkflowStage(created.workflowId, "publishing");
  throw new Error("Out-of-order stage advance should fail");
} catch (error) {
  if (!String(error.message).includes("next stage")) throw error;
}

let finalWorkflow = explicitAdvance;
for (const stage of ["draft_generation", "founder_review", "approval", "publishing", "performance_tracking"]) {
  finalWorkflow = workflows.advanceWorkflowStage(created.workflowId, stage);
}
if (finalWorkflow.status !== "completed") throw new Error("Workflow should complete at Performance Tracking");
if (finalWorkflow.currentStage !== "performance_tracking") throw new Error("Completed workflow should be at Performance Tracking");

const blocked = workflows.createWorkflow({
  workflowType: "research_project",
  title: "Blocked research project",
  objective: "Collect sources later without autonomous research.",
  status: "blocked",
  priority: "low",
});
const cancelled = workflows.cancelWorkflow(blocked.workflowId, "Founder paused this workflow");
if (cancelled.status !== "cancelled") throw new Error("Cancel Workflow failed");
if (!cancelled.cancelReason.includes("Founder paused")) throw new Error("Cancel reason missing");

const nextAction = workflows.getWorkflowNextAction(created.workflowId);
if (nextAction.status !== "completed") throw new Error("Completed workflow next action should report completed");
const activeWorkflow = workflows.createWorkflow({
  workflowType: "seo_pillar_article",
  title: "SEO pillar article workflow",
  objective: "Coordinate research and founder review without drafting automatically.",
  priority: "high",
});
const activeNextAction = workflows.getWorkflowNextAction(activeWorkflow.workflowId);
if (!activeNextAction.recommendedAction.includes("Draft Objective")) throw new Error("Next action should recommend current stage work");
if (activeNextAction.automationAllowed !== false) throw new Error("Next action must not allow automation");

const summary = workflows.getWorkflowSummary();
if (summary.totalWorkflows !== 3) throw new Error("Workflow summary total incorrect");
if (summary.completedWorkflows !== 1) throw new Error("Workflow summary completed count incorrect");
if (summary.activeWorkflows !== 1) throw new Error("Workflow summary active count incorrect");
if (summary.blockedWorkflows !== 0) throw new Error("Cancelled workflow should not count as blocked");
if (!summary.workflowsByType.some((item) => item.workflowType === "weekly_article" && item.count === 1)) throw new Error("Workflows by type missing weekly article");
if (!summary.workflowsByStage.some((item) => item.stage === "performance_tracking" && item.count === 1)) throw new Error("Workflows by stage missing performance tracking");
if (summary.recentlyCompletedWorkflows.some((item) => "objective" in item || "integrations" in item)) throw new Error("Summary must not expose private workflow content");
if (summary.systemIntegrations.founderVaultOperational !== true) throw new Error("Vault integration summary missing");
if (summary.systemIntegrations.founderDNAOperational !== true) throw new Error("Founder DNA integration summary missing");
if (summary.systemIntegrations.founderMemoryOperational !== true) throw new Error("Founder Memory integration summary missing");
if (summary.systemIntegrations.researchIntelligenceOperational !== true) throw new Error("Research Intelligence integration summary missing");
if (summary.systemIntegrations.publishingPipelineOperational !== true) throw new Error("Publishing Pipeline integration summary missing");

const deleted = workflows.deleteWorkflow(activeWorkflow.workflowId);
if (deleted.workflowId !== activeWorkflow.workflowId) throw new Error("Delete Workflow failed");
if (workflows.retrieveWorkflow(activeWorkflow.workflowId) !== null) throw new Error("Deleted workflow should not be retrievable");

rmSync(tempDir, { recursive: true, force: true });
console.log("Founder Content Workflow Engine verification passed");
