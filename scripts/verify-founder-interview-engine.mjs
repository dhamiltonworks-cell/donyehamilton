import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/founder-interview-engine.js",
  "content/founder-interviews/interviews.json",
  "src/app/api/personaos/founder-interviews/summary/route.ts",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing Founder Interview Engine file: ${file}`);
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-founder-interviews-"));
process.env.PERSONAOS_INTERVIEW_PATH = join(tempDir, "interviews.json");
process.env.PERSONAOS_WORKFLOW_PATH = join(tempDir, "workflows.json");
process.env.PERSONAOS_WEEKLY_OBJECTIVE_PATH = join(tempDir, "objectives.json");
process.env.PERSONAOS_RESEARCH_PATH = join(tempDir, "research-packages.json");
process.env.PERSONAOS_NEWS_PATH = join(tempDir, "news-opportunities.json");
process.env.PERSONAOS_FOUNDER_MEMORY_PATH = join(tempDir, "conversations.json");
process.env.PERSONAOS_VAULT_PATH = join(tempDir, "vault.json");
process.env.PERSONAOS_FOUNDER_DNA_PATH = join(tempDir, "founder-dna.json");

const interviews = await import(`../src/lib/founder-interview-engine.js?verify=${Date.now()}`);
const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${Date.now()}`);
const objectives = await import(`../src/lib/weekly-founder-objective-system.js?verify=${Date.now()}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${Date.now()}`);
const news = await import(`../src/lib/news-intelligence-engine.js?verify=${Date.now()}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);
const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${Date.now()}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${Date.now()}`);

const requiredExports = [
  "INTERVIEW_TYPES",
  "INTERVIEW_STATUSES",
  "RESPONSE_COMPLETION_STATES",
  "createFounderInterview",
  "retrieveFounderInterview",
  "updateFounderInterview",
  "deleteFounderInterview",
  "searchFounderInterviews",
  "getQuestionTemplates",
  "updateQuestionTemplates",
  "answerInterviewQuestion",
  "getInterviewProgress",
  "getNextInterviewQuestion",
  "getFounderInterviewHermesBrief",
  "getFounderInterviewSummary",
  "readFounderInterviewStore",
];
for (const name of requiredExports) {
  if (!(name in interviews)) throw new Error(`Founder Interview API missing export: ${name}`);
}

for (const type of ["weekly_article", "breaking_news_article", "founder_story", "product_announcement", "seo_pillar", "thought_leadership", "executive_briefing"]) {
  if (!interviews.INTERVIEW_TYPES.includes(type)) throw new Error(`Missing interview type: ${type}`);
}
for (const status of ["draft", "active", "in_progress", "completed", "archived", "cancelled"]) {
  if (!interviews.INTERVIEW_STATUSES.includes(status)) throw new Error(`Missing interview status: ${status}`);
}
for (const state of ["unanswered", "answered", "needs_follow_up", "skipped"]) {
  if (!interviews.RESPONSE_COMPLETION_STATES.includes(state)) throw new Error(`Missing response completion state: ${state}`);
}

const initial = interviews.getFounderInterviewSummary();
if (initial.totalInterviews !== 0) throw new Error("Initial interview summary should be empty");
if (initial.privateByDefault !== true) throw new Error("Interviews must be private by default");
if (initial.founderApprovalRequired !== true) throw new Error("Founder approval must be required");
if (initial.automaticInterviewsEnabled !== false) throw new Error("Automatic interviews must be disabled");
if (initial.aiGeneratedQuestionsEnabled !== false) throw new Error("AI-generated questions must be disabled");
if (initial.articleGenerationEnabled !== false) throw new Error("Article generation must be disabled");
if (initial.draftCreationEnabled !== false) throw new Error("Draft creation must be disabled");
if (initial.publishingEnabled !== false) throw new Error("Publishing must be disabled");

const templateMap = interviews.getQuestionTemplates();
if (!Array.isArray(templateMap.weekly_article) || templateMap.weekly_article.length < 4) throw new Error("Weekly article question templates missing");
const updatedTemplates = interviews.updateQuestionTemplates("thought_leadership", [
  "What strong point of view should this thought leadership piece defend?",
  "What experience makes this point of view yours?",
  "What should the reader do differently after reading it?",
]);
if (updatedTemplates.thought_leadership.length !== 3) throw new Error("Question templates should be configurable");

dna.updateFounderDNA({ topicsToOwn: ["AI Agents", "PersonaOS"], products: ["PersonaOS", "Hermes"], writingStyle: "Direct founder-led explanation" });
const workflow = workflows.createWorkflow({ workflowType: "weekly_article", title: "Weekly article workflow", objective: "Prepare a weekly founder-led article." });
const weeklyObjective = objectives.createWeeklyObjective({ weekStartDate: "2026-08-03", title: "Explain AI operating systems", objective: "Collect founder knowledge before drafting.", reasoning: "Founder perspective is required.", priority: "high", linkedWorkflowId: workflow.workflowId });
const researchPackage = research.createResearchPackage({ topic: "AI operating systems evidence", sources: [{ name: "Official docs", tier: "tier_1", url: "https://example.com/docs", publicationDate: "2026-08-02", extractedSummary: "Official evidence." }] });
const opportunity = news.createNewsOpportunity({ topic: "AI Agents", title: "AI agents update", summary: "Relevant opportunity for founder review.", priority: "high", confidence: 0.88, sourceTier: "tier_1" });
const memoryEntry = memory.createConversation({ title: "Founder interview prep", content: "Founder wants to explain AI operating systems before drafting.", category: "weekly_objective", source: "manual_test" });
const vaultEntry = vault.createEntry({ category: "founder_story", title: "Founder context", content: "Founder learned systems matter more than raw content volume." });

const interview = interviews.createFounderInterview({
  workflowId: workflow.workflowId,
  weeklyObjectiveId: weeklyObjective.objectiveId,
  interviewType: "weekly_article",
  title: "Weekly AI Operating Systems Interview",
  linkedFounderMemoryEntryIds: [memoryEntry.id],
  linkedVaultEntryIds: [vaultEntry.id],
  linkedResearchPackageIds: [researchPackage.id],
  linkedNewsOpportunityIds: [opportunity.opportunityId],
  linkedArticles: ["how-ai-is-changing-personal-branding"],
});
if (!interview.interviewId) throw new Error("Interview missing ID");
if (interview.workflowId !== workflow.workflowId) throw new Error("Workflow ID missing");
if (interview.weeklyObjectiveId !== weeklyObjective.objectiveId) throw new Error("Weekly objective ID missing");
if (interview.status !== "draft") throw new Error("Interview should default to draft");
if (interview.completionPercentage !== 0) throw new Error("New interview should be 0% complete");
if (interview.visibility !== "private") throw new Error("Interview must be private");
if (interview.founderApprovalState !== "not_requested") throw new Error("Founder approval state default missing");
if (!Array.isArray(interview.responses) || interview.responses.length < 4) throw new Error("Interview should have question responses from templates");
if (!interview.responses.every((r) => r.question && r.completionState === "unanswered" && r.founderResponse === "")) throw new Error("Response model defaults incorrect");
if (interview.integrations.founderMemory.linkedEntries[0] !== memoryEntry.id) throw new Error("Founder Memory integration missing");
if (interview.integrations.vault.linkedEntries[0] !== vaultEntry.id) throw new Error("Vault integration missing");
if (interview.integrations.founderDNA.available !== true) throw new Error("Founder DNA integration missing");
if (interview.integrations.weeklyObjective.objectiveId !== weeklyObjective.objectiveId) throw new Error("Weekly Objective integration missing");
if (interview.integrations.researchIntelligence.linkedPackages[0] !== researchPackage.id) throw new Error("Research integration missing");
if (interview.integrations.newsIntelligence.linkedOpportunities[0] !== opportunity.opportunityId) throw new Error("News integration missing");
if (interview.integrations.contentWorkflow.workflowId !== workflow.workflowId) throw new Error("Workflow integration metadata missing");
if (interview.automation.articleGenerationEnabled !== false) throw new Error("Article generation must be disabled");
if (interview.automation.draftCreationEnabled !== false) throw new Error("Draft creation must be disabled");
if (interview.automation.publishingEnabled !== false) throw new Error("Publishing must be disabled");

const retrieved = interviews.retrieveFounderInterview(interview.interviewId);
if (!retrieved || retrieved.interviewId !== interview.interviewId) throw new Error("Retrieve interview failed");
const updated = interviews.updateFounderInterview(interview.interviewId, { status: "active", title: "Updated Weekly Interview" });
if (updated.status !== "active" || updated.title !== "Updated Weekly Interview") throw new Error("Update interview failed");

const q1 = updated.responses[0].questionId;
const answeredOne = interviews.answerInterviewQuestion(interview.interviewId, q1, "Founders should focus on systems because one-off content does not compound.", { confidence: 0.91, linkedMemoryIds: [memoryEntry.id] });
if (answeredOne.responses[0].completionState !== "answered") throw new Error("Answer state failed");
if (answeredOne.responses[0].confidence !== 0.91) throw new Error("Answer confidence failed");
if (answeredOne.responses[0].linkedMemoryIds[0] !== memoryEntry.id) throw new Error("Answer linked memory IDs missing");
const progressOne = interviews.getInterviewProgress(interview.interviewId);
if (progressOne.questionsAnswered !== 1) throw new Error("Progress answered count failed");
if (progressOne.questionsRemaining !== answeredOne.responses.length - 1) throw new Error("Progress remaining count failed");
if (progressOne.completionPercentage <= 0 || progressOne.completionPercentage >= 100) throw new Error("Progress completion percentage failed");
if (!progressOne.missingInformation.length) throw new Error("Missing information should be listed");
if (!progressOne.recommendedFollowUpQuestions.length) throw new Error("Follow-up questions should be listed");
const nextQuestion = interviews.getNextInterviewQuestion(interview.interviewId);
if (!nextQuestion || nextQuestion.questionId === q1) throw new Error("Next question lookup failed");

let fullyAnswered = answeredOne;
for (const response of fullyAnswered.responses.filter((r) => r.completionState !== "answered")) {
  fullyAnswered = interviews.answerInterviewQuestion(interview.interviewId, response.questionId, `Founder response for ${response.question}`, { confidence: 0.8 });
}
const completeProgress = interviews.getInterviewProgress(interview.interviewId);
if (completeProgress.completionPercentage !== 100) throw new Error("Complete progress should be 100%");
const completed = interviews.updateFounderInterview(interview.interviewId, { status: "completed", founderApprovalState: "ready_for_review" });
if (completed.status !== "completed") throw new Error("Complete interview status failed");
if (completed.founderApprovalState !== "ready_for_review") throw new Error("Founder approval state update failed");

const activeInterview = interviews.createFounderInterview({ workflowId: workflow.workflowId, weeklyObjectiveId: weeklyObjective.objectiveId, interviewType: "founder_story", title: "Founder Story Interview", status: "active" });
const draftReadyInterview = interviews.createFounderInterview({ workflowId: workflow.workflowId, weeklyObjectiveId: weeklyObjective.objectiveId, interviewType: "seo_pillar", title: "SEO Pillar Interview", status: "in_progress" });
for (const response of draftReadyInterview.responses) {
  interviews.answerInterviewQuestion(draftReadyInterview.interviewId, response.questionId, `Answer for ${response.question}`, { confidence: 0.83 });
}

if (!interviews.searchFounderInterviews({ keyword: "Weekly" }).some((item) => item.interviewId === interview.interviewId)) throw new Error("Keyword search failed");
if (!interviews.searchFounderInterviews({ status: "active" }).some((item) => item.interviewId === activeInterview.interviewId)) throw new Error("Status search failed");
if (!interviews.searchFounderInterviews({ interviewType: "seo_pillar" }).some((item) => item.interviewId === draftReadyInterview.interviewId)) throw new Error("Type search failed");
if (!interviews.searchFounderInterviews({ workflowId: workflow.workflowId }).some((item) => item.interviewId === interview.interviewId)) throw new Error("Workflow search failed");
if (!interviews.searchFounderInterviews({ weeklyObjectiveId: weeklyObjective.objectiveId }).some((item) => item.interviewId === interview.interviewId)) throw new Error("Weekly objective search failed");

const hermesNext = interviews.getFounderInterviewHermesBrief({ question: "What should I ask next?", interviewId: activeInterview.interviewId });
if (!hermesNext.nextQuestion || hermesNext.automaticConversationStarted !== false) throw new Error("Hermes next-question brief failed");
const hermesMissing = interviews.getFounderInterviewHermesBrief({ question: "What information is still missing?", interviewId: activeInterview.interviewId });
if (!hermesMissing.missingInformation.length) throw new Error("Hermes missing information brief failed");
const hermesReady = interviews.getFounderInterviewHermesBrief({ question: "Is this interview ready for drafting?", interviewId: draftReadyInterview.interviewId });
if (hermesReady.readyForDrafting !== true) throw new Error("Hermes draft readiness failed");
if (hermesReady.articleGenerated !== false || hermesReady.draftCreated !== false || hermesReady.published !== false) throw new Error("Hermes must not trigger generation/draft/publish");

const summary = interviews.getFounderInterviewSummary();
if (summary.totalInterviews !== 3) throw new Error("Summary total interviews incorrect");
if (summary.completedInterviews !== 1) throw new Error("Summary completed interviews incorrect");
if (summary.activeInterviews < 1) throw new Error("Summary active interviews incorrect");
if (!summary.draftReadyInterviews.some((item) => item.interviewId === draftReadyInterview.interviewId)) throw new Error("Summary draft-ready interviews missing");
if (summary.unansweredQuestions < 1) throw new Error("Summary unanswered questions incorrect");
if (!summary.interviewTypes.some((item) => item.interviewType === "weekly_article")) throw new Error("Summary interview types missing");
if (summary.recentInterviews.some((item) => "responses" in item)) throw new Error("Summary must not expose private responses");
if (summary.systemIntegrations.founderMemoryOperational !== true) throw new Error("Founder Memory summary integration missing");
if (summary.systemIntegrations.vaultOperational !== true) throw new Error("Vault summary integration missing");
if (summary.systemIntegrations.founderDNAOperational !== true) throw new Error("Founder DNA summary integration missing");
if (summary.systemIntegrations.weeklyObjectiveOperational !== true) throw new Error("Weekly Objective summary integration missing");
if (summary.systemIntegrations.researchIntelligenceOperational !== true) throw new Error("Research summary integration missing");
if (summary.systemIntegrations.newsIntelligenceOperational !== true) throw new Error("News summary integration missing");
if (summary.systemIntegrations.contentWorkflowOperational !== true) throw new Error("Workflow summary integration missing");

const deleted = interviews.deleteFounderInterview(activeInterview.interviewId);
if (deleted.interviewId !== activeInterview.interviewId) throw new Error("Delete interview failed");
if (interviews.retrieveFounderInterview(activeInterview.interviewId) !== null) throw new Error("Deleted interview should not be retrievable");

rmSync(tempDir, { recursive: true, force: true });
console.log("Founder Interview Engine verification passed");
