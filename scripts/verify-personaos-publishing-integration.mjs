import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "scripts/publishing-engine.mjs",
  "src/lib/personaos-publishing-integration.js",
  "src/lib/personaos-imessage-command-center.js",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing PersonaOS Publishing Engine Integration file: ${file}`);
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

const tempDir = mkdtempSync(join(tmpdir(), "personaos-publishing-integration-"));
setPersonaOSEnv(tempDir);

const stamp = Date.now();
const publishing = await import(`../src/lib/personaos-publishing-integration.js?verify=${stamp}`);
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
  "PERSONAOS_PUBLISHING_STATES",
  "getPersonaOSPublishingIntegration",
  "formatPersonaOSPublishingIntegrationForIMessage",
]) {
  if (!(name in publishing)) throw new Error(`Publishing Integration missing export: ${name}`);
}

const expectedStates = ["Planning", "Research Complete", "Interview Complete", "Draft Ready", "Founder Review", "Approved for Publishing", "Publishing Ready", "Published", "Archived"];
if (JSON.stringify(publishing.PERSONAOS_PUBLISHING_STATES) !== JSON.stringify(expectedStates)) throw new Error("Publishing states changed or missing");

const empty = publishing.getPersonaOSPublishingIntegration({ date: "2026-08-24" });
if (!["Planning", "Published"].includes(empty.currentPublishingState)) throw new Error("Empty/default integration should be Planning or Published when live content exists");
if (empty.safety.automaticPublishingPerformed !== false || empty.safety.automaticDeploymentPerformed !== false || empty.safety.automaticIndexingPerformed !== false || empty.safety.automaticPostingPerformed !== false) throw new Error("Publishing Integration safety flags failed");
if (empty.readyForPublishing !== false) throw new Error("Publishing Integration must not mark unapproved work ready");
const emptyText = publishing.formatPersonaOSPublishingIntegrationForIMessage(empty);
for (const heading of ["Current Publishing State", "Draft Readiness", "Founder Approval", "Publishing Queue", "Published Articles"]) {
  if (!emptyText.includes(heading)) throw new Error(`Formatted publishing summary missing ${heading}`);
}
if (emptyText.includes("draftBody") || emptyText.includes("Safety\n")) throw new Error("Publishing summary must not expose draft bodies or action footer");

// Seed PersonaOS systems using existing modules only.
dna.updateFounderDNA({ founderName: "Donye Hamilton", topicsToOwn: ["PersonaOS", "AI SEO"], products: ["PersonaOS", "4SCRN"], longTermGoals: ["Finish 4SCRN onboarding page"] });
const idea = memory.createConversation({ title: "Publishing bridge idea", content: "Private content body must not appear in publishing summaries.", category: "product_idea", source: "seed", tags: ["publishing"], relatedProducts: ["PersonaOS"] });
const researchPackage = research.createResearchPackage({ topic: "4SCRN publishing integration", sources: [{ name: "Official source", tier: "tier_1", url: "https://example.com/publishing", extractedSummary: "Verified source summary." }], verificationStatus: "verified", relatedProducts: ["4SCRN"] });
const opportunity = news.createNewsOpportunity({ topic: "OpenAI", title: "Stored publishing opportunity", summary: "Stored only. No live crawling.", priority: "high", confidence: 0.9, sourceTier: "tier_2" });
const workflow = workflows.createWorkflow({ workflowType: "weekly_article", title: "4SCRN publishing workflow", objective: "Prepare article for approval-gated publishing state tracking.", currentStage: "founder_review", linkedFounderMemoryEntryIds: [idea.id], linkedResearchPackageIds: [researchPackage.id] });
const objective = objectives.createWeeklyObjective({ weekStartDate: "2026-08-24", title: "Finish 4SCRN onboarding page", objective: "Prepare article for approval-gated publishing state tracking.", status: "Active", priority: "high", linkedWorkflowId: workflow.workflowId, linkedResearchPackageIds: [researchPackage.id], linkedNewsOpportunityIds: [opportunity.opportunityId] });
const interview = interviews.createFounderInterview({ workflowId: workflow.workflowId, weeklyObjectiveId: objective.objectiveId, interviewType: "weekly article", title: "Publishing integration founder interview" });
for (const question of interview.responses) {
  interviews.answerInterviewQuestion(interview.interviewId, question.questionId, `Founder answer for ${question.question}.`);
}
const draft = drafts.createDraftPackage({ workflowId: workflow.workflowId, interviewId: interview.interviewId, weeklyObjectiveId: objective.objectiveId, title: "4SCRN publishing integration article", suggestedMetaDescription: "How PersonaOS tracks publishing readiness safely.", suggestedInternalLinks: ["/articles/how-ai-is-changing-personal-branding"] });
const review = reviews.createReviewPackage({ reviewType: "Draft Review", relatedWorkflowId: workflow.workflowId, relatedDraftId: draft.draftId, relatedArticleId: draft.suggestedSlug, title: "Review 4SCRN publishing integration article", summary: "Founder review package.", requestedAction: "Approve or reject publishing readiness." });

const pending = publishing.getPersonaOSPublishingIntegration({ date: "2026-08-24" });
if (pending.currentPublishingState !== "Founder Review") throw new Error("Pending founder review should set Founder Review publishing state");
if (pending.founderApprovalStatus !== "Awaiting Founder Review") throw new Error("Pending review should be awaiting founder review");
if (pending.awaitingFounderReview < 1) throw new Error("Pending review count should be exposed");
if (pending.awaitingPublishingApproval < 1) throw new Error("Awaiting publishing approval should count pending approval packages");
if (pending.readyForPublishing !== false) throw new Error("Pending review must not be ready for publishing");
if (!pending.queue.some((item) => item.title.includes("4SCRN publishing integration"))) throw new Error("Publishing queue should include seeded draft/review title");
if (JSON.stringify(pending).includes("Private content body") || JSON.stringify(pending).includes("Founder answer for") || JSON.stringify(pending).includes("draftBody") || JSON.stringify(pending).includes("credential")) throw new Error("Publishing Integration leaked private bodies, draft bodies, or credential text");
const pendingText = publishing.formatPersonaOSPublishingIntegrationForIMessage(pending);
if (!pendingText.includes("Current Publishing State\n• Founder Review")) throw new Error("Formatted state missing Founder Review");
if (!pendingText.includes("Founder Approval\n• Awaiting Founder Review")) throw new Error("Formatted approval missing pending review status");
if (!pendingText.includes("Publishing Queue")) throw new Error("Formatted queue missing");
if (pendingText.includes("Private content body") || pendingText.includes("Founder answer for") || pendingText.includes("draftBody")) throw new Error("Formatted publishing summary leaked private content");

for (const message of ["Publishing status", "Is this article ready to publish?", "What articles are waiting?", "Show publishing queue", "What is ready for founder approval?"]) {
  const result = commandCenter.executePersonaOSCommand(message, { date: "2026-08-24" });
  if (result.category !== "Publishing") throw new Error(`${message} should route to Publishing category`);
  if (!result.data?.publishingIntegration) throw new Error(`${message} should use Publishing Engine Integration`);
  const formatted = commandCenter.formatPersonaOSCommandResponse(result);
  if (!formatted.includes("Current Publishing State") || !formatted.includes("Published Articles")) throw new Error(`${message} formatted output missing publishing summary`);
  if (formatted.includes("No publishing, deployment")) throw new Error(`${message} should not display protected-action footer`);
}

reviews.approveReview(review.reviewId, { reviewer: "Founder" });
const approved = publishing.getPersonaOSPublishingIntegration({ date: "2026-08-24" });
if (![
  "Approved for Publishing",
  "Publishing Ready",
].includes(approved.currentPublishingState)) throw new Error("Approved review should advance publishing state without publishing");
if (approved.readyForPublishing !== true) throw new Error("Approved review plus existing publishing reports should be publishing-ready state only");
if (approved.safety.automaticPublishingPerformed !== false) throw new Error("Approved readiness must still not publish automatically");

rmSync(tempDir, { recursive: true, force: true });
console.log("PersonaOS Publishing Engine Integration verification passed");
