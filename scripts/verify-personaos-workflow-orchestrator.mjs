import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/personaos-workflow-orchestrator.js",
  "src/lib/personaos-imessage-command-center.js",
  "src/lib/personaos-morning-routine.js",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing PersonaOS Workflow Orchestrator file: ${file}`);
}

function setPersonaOSEnv(tempDir) {
  process.env.PERSONAOS_FOUNDER_MEMORY_PATH = join(tempDir, "conversations.json");
  process.env.PERSONAOS_VAULT_PATH = join(tempDir, "vault.json");
  process.env.PERSONAOS_FOUNDER_DNA_PATH = join(tempDir, "founder-dna.json");
  process.env.PERSONAOS_RESEARCH_PATH = join(tempDir, "research.json");
  process.env.PERSONAOS_NEWS_PATH = join(tempDir, "news.json");
  process.env.PERSONAOS_WORKFLOW_PATH = join(tempDir, "workflows.json");
  process.env.PERSONAOS_WEEKLY_OBJECTIVE_PATH = join(tempDir, "objectives.json");
  process.env.PERSONAOS_INTERVIEW_PATH = join(tempDir, "interviews.json");
  process.env.PERSONAOS_DRAFT_PATH = join(tempDir, "drafts.json");
  process.env.PERSONAOS_REVIEW_PATH = join(tempDir, "reviews.json");
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-workflow-orchestrator-"));
setPersonaOSEnv(tempDir);

const stamp = Date.now();
const orchestrator = await import(`../src/lib/personaos-workflow-orchestrator.js?verify=${stamp}`);
const commandCenter = await import(`../src/lib/personaos-imessage-command-center.js?verify=${stamp}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${stamp}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${stamp}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${stamp}`);
const news = await import(`../src/lib/news-intelligence-engine.js?verify=${stamp}`);
const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${stamp}`);
const objectives = await import(`../src/lib/weekly-founder-objective-system.js?verify=${stamp}`);
const interviews = await import(`../src/lib/founder-interview-engine.js?verify=${stamp}`);
const drafts = await import(`../src/lib/draft-generation-engine.js?verify=${stamp}`);
const reviews = await import(`../src/lib/founder-review-approval-system.js?verify=${stamp}`);

for (const name of [
  "FOUNDER_WORKFLOW_STAGES",
  "WORKFLOW_ORCHESTRATOR_PRIORITY_ORDER",
  "getFounderWorkflowOrchestrator",
  "formatFounderWorkflowOrchestratorForIMessage",
]) {
  if (!(name in orchestrator)) throw new Error(`Workflow Orchestrator missing export: ${name}`);
}

const expectedStages = ["Planning", "Research", "Interview", "Draft Generation", "Founder Review", "Ready for Publishing", "Published", "Monitoring"];
if (JSON.stringify(orchestrator.FOUNDER_WORKFLOW_STAGES) !== JSON.stringify(expectedStages)) {
  throw new Error("Founder Workflow stages changed or are missing");
}
const expectedPriority = [
  "founder_approvals_waiting",
  "weekly_objective_incomplete",
  "draft_requires_information",
  "draft_ready_for_review",
  "research_package_requires_review",
  "news_opportunity_available",
  "founder_memory_follow_up",
  "monitoring_published_content",
];
if (JSON.stringify(orchestrator.WORKFLOW_ORCHESTRATOR_PRIORITY_ORDER) !== JSON.stringify(expectedPriority)) {
  throw new Error("Workflow Orchestrator priority order changed or is not deterministic");
}

const emptyDecision = orchestrator.getFounderWorkflowOrchestrator({ date: "2026-08-17" });
if (!["Planning", "Monitoring"].includes(emptyDecision.currentStage)) throw new Error("Empty decision should start in Planning or Monitoring when published content exists");
if (!emptyDecision.recommendedAction?.text) throw new Error("Empty decision should recommend exactly one action");
if (emptyDecision.blockingItems.length !== 0) throw new Error("Empty decision should not fabricate blockers");
if (emptyDecision.safety.informationalOnly !== true) throw new Error("Workflow Orchestrator must be informational only");
if (emptyDecision.safety.automaticPublishingPerformed !== false || emptyDecision.safety.automaticApprovalPerformed !== false || emptyDecision.safety.liveWebRetrievalPerformed !== false) {
  throw new Error("Workflow Orchestrator safety flags failed");
}
const emptyText = orchestrator.formatFounderWorkflowOrchestratorForIMessage(emptyDecision);
for (const heading of ["Current Stage", "Current Priority", "Blocking Items", "Completed Stages", "Next Stage", "Recommended Action"]) {
  if (!emptyText.includes(heading)) throw new Error(`Formatted workflow summary missing ${heading}`);
}
if (emptyText.includes("Safety\n") || emptyText.includes("No publishing, deployment")) throw new Error("Workflow Orchestrator informational commands must not include safety footer");

// Seed a realistic workflow state using existing PersonaOS modules only.
dna.updateFounderDNA({
  founderName: "Donye Hamilton",
  topicsToOwn: ["PersonaOS", "Founder Intelligence", "AI SEO"],
  products: ["PersonaOS", "4SCRN"],
  longTermGoals: ["Finish 4SCRN onboarding page"],
});
const idea = memory.createConversation({
  title: "4SCRN onboarding follow-up",
  content: "Private memory body must not appear in orchestrator iMessage summaries.",
  category: "product_idea",
  source: "seed",
  tags: ["4scrn"],
  relatedProducts: ["4SCRN"],
});
const verifiedResearch = research.createResearchPackage({
  topic: "4SCRN onboarding SEO",
  sources: [{ name: "Official research source", tier: "tier_1", url: "https://example.com/source", extractedSummary: "Verified summary." }],
  verificationStatus: "verified",
  relatedProducts: ["4SCRN"],
});
research.createResearchPackage({
  topic: "PersonaOS positioning",
  sources: [{ name: "Community source", tier: "tier_4", url: "https://example.com/community", extractedSummary: "Needs review." }],
  verificationStatus: "requires_review",
});
const opportunity = news.createNewsOpportunity({
  topic: "OpenAI",
  title: "OpenAI stored opportunity",
  summary: "Stored news only. No live crawling.",
  priority: "high",
  confidence: 0.92,
  sourceTier: "tier_2",
});
const workflow = workflows.createWorkflow({
  workflowType: "weekly_article",
  title: "4SCRN onboarding workflow",
  objective: "Turn onboarding work into an approval-gated article.",
  currentStage: "founder_review",
  priority: "high",
  linkedFounderMemoryEntryIds: [idea.id],
  linkedResearchPackageIds: [verifiedResearch.id],
});
const objective = objectives.createWeeklyObjective({
  weekStartDate: "2026-08-17",
  title: "Finish 4SCRN onboarding page",
  objective: "Finish onboarding and prepare the review-safe article package.",
  status: "Active",
  priority: "high",
  linkedWorkflowId: workflow.workflowId,
  linkedResearchPackageIds: [verifiedResearch.id],
  linkedFounderMemoryEntryIds: [idea.id],
  linkedNewsOpportunityIds: [opportunity.opportunityId],
});
const interview = interviews.createFounderInterview({
  workflowId: workflow.workflowId,
  weeklyObjectiveId: objective.objectiveId,
  interviewType: "weekly article",
  title: "4SCRN onboarding interview",
});
for (const question of interview.responses) {
  interviews.answerInterviewQuestion(interview.interviewId, question.questionId, `Founder answer for ${question.question}.`);
}
const readyDraft = drafts.createDraftPackage({
  workflowId: workflow.workflowId,
  interviewId: interview.interviewId,
  weeklyObjectiveId: objective.objectiveId,
  title: "4SCRN onboarding article",
  suggestedMetaDescription: "How 4SCRN improves sports multitasking.",
  suggestedInternalLinks: ["/articles/how-ai-is-changing-personal-branding"],
});
const draftWithMissingInfo = drafts.createDraftPackage({
  workflowId: workflow.workflowId,
  weeklyObjectiveId: objective.objectiveId,
  title: "PersonaOS founder workflow article",
});
const review = reviews.createReviewPackage({
  reviewType: "Draft Review",
  relatedWorkflowId: workflow.workflowId,
  relatedDraftId: readyDraft.draftId,
  relatedArticleId: readyDraft.suggestedSlug,
  title: "Review 4SCRN onboarding article",
  summary: "Founder review package.",
  requestedAction: "Approve or reject the draft.",
});

const pendingDecision = orchestrator.getFounderWorkflowOrchestrator({ date: "2026-08-17" });
if (pendingDecision.currentStage !== "Founder Review") throw new Error("Pending founder approval should put workflow in Founder Review stage");
if (pendingDecision.nextStage !== "Ready for Publishing") throw new Error("Founder Review should point next to Ready for Publishing");
if (pendingDecision.currentPriority !== "founder_approvals_waiting") throw new Error("Pending approval should be highest priority");
if (!pendingDecision.recommendedAction.text.includes("Review 4SCRN onboarding article")) throw new Error("Recommended action should identify the pending review");
if (!pendingDecision.blockingItems.some((item) => item.includes("Founder approval waiting"))) throw new Error("Blocking items should identify founder approval waiting");
for (const stage of ["Planning", "Research", "Interview", "Draft Generation"]) {
  if (!pendingDecision.completedStages.includes(stage)) throw new Error(`Expected completed stage: ${stage}`);
}
if (pendingDecision.completedStages.includes("Founder Review")) throw new Error("Founder Review should not be completed while approval is pending");
if (pendingDecision.actions.length !== 1) throw new Error("Workflow Orchestrator should recommend exactly one action");
if (JSON.stringify(pendingDecision).includes("Private memory body") || JSON.stringify(pendingDecision).includes("Founder answer for") || JSON.stringify(pendingDecision).includes("draftBody") || JSON.stringify(pendingDecision).includes("credential")) {
  throw new Error("Workflow Orchestrator leaked private bodies, draft bodies, or credential text");
}
const pendingText = orchestrator.formatFounderWorkflowOrchestratorForIMessage(pendingDecision);
if (!pendingText.includes("Current Stage\n• Founder Review")) throw new Error("Formatted current stage missing");
if (!pendingText.includes("Current Priority\n• Founder approvals waiting")) throw new Error("Formatted current priority missing");
if (!pendingText.includes("Blocking Items\n• Founder approval waiting")) throw new Error("Formatted blockers missing");
if (!pendingText.includes("Recommended Action\n• Review 4SCRN onboarding article")) throw new Error("Formatted recommended action missing");
if (pendingText.includes("Private memory body") || pendingText.includes("Founder answer for") || pendingText.includes("draftBody") || pendingText.includes("Safety\n")) {
  throw new Error("Formatted workflow summary leaked private content or safety footer");
}

for (const message of ["What should I do next?", "Where am I in my workflow?", "What's blocking me?", "Show current workflow", "Show next step"]) {
  const result = commandCenter.executePersonaOSCommand(message, { date: "2026-08-17" });
  if (result.category !== "Workflow") throw new Error(`${message} should route to Workflow category`);
  if (result.data?.workflowOrchestrator?.currentPriority !== "founder_approvals_waiting") throw new Error(`${message} should use Workflow Orchestrator decision layer`);
  const formatted = commandCenter.formatPersonaOSCommandResponse(result);
  if (!formatted.includes("Current Stage") || !formatted.includes("Recommended Action")) throw new Error(`${message} formatted output missing workflow summary`);
  if (formatted.includes("No publishing, deployment")) throw new Error(`${message} should not display protected-action footer`);
}

reviews.approveReview(review.reviewId, { reviewer: "Founder" });
const afterApproval = orchestrator.getFounderWorkflowOrchestrator({ date: "2026-08-17" });
if (afterApproval.currentPriority !== "weekly_objective_incomplete") throw new Error("Weekly objective should be next priority after approvals are cleared");
if (afterApproval.currentStage !== "Planning") throw new Error("Weekly objective incomplete should report Planning stage");
if (!afterApproval.recommendedAction.text.includes("Finish 4SCRN onboarding page")) throw new Error("Weekly objective should drive next action after approvals");

objectives.completeWeeklyObjective(objective.objectiveId);
const missingInfoDecision = orchestrator.getFounderWorkflowOrchestrator({ date: "2026-08-17" });
if (missingInfoDecision.currentPriority !== "draft_requires_information") throw new Error("Draft missing info should be next priority after weekly objective completion");
if (missingInfoDecision.currentStage !== "Draft Generation") throw new Error("Draft missing info should report Draft Generation stage");
if (!missingInfoDecision.blockingItems.some((item) => item.includes("Draft requires information"))) throw new Error("Missing-info blocker should identify a draft requiring information");

rmSync(tempDir, { recursive: true, force: true });
console.log("PersonaOS Founder Workflow Orchestrator verification passed");
