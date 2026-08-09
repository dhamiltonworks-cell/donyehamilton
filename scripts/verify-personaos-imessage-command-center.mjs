import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/personaos-imessage-command-center.js",
  "src/app/api/personaos/imessage-command-center/route.ts",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing PersonaOS iMessage Command Center file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-imessage-command-center-"));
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

const commandCenter = await import(`../src/lib/personaos-imessage-command-center.js?verify=${Date.now()}`);
const assistant = await import(`../src/lib/hermes-founder-assistant.js?verify=${Date.now()}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${Date.now()}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);
const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${Date.now()}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${Date.now()}`);
const news = await import(`../src/lib/news-intelligence-engine.js?verify=${Date.now()}`);
const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${Date.now()}`);
const objectives = await import(`../src/lib/weekly-founder-objective-system.js?verify=${Date.now()}`);
const interviews = await import(`../src/lib/founder-interview-engine.js?verify=${Date.now()}`);
const drafts = await import(`../src/lib/draft-generation-engine.js?verify=${Date.now()}`);
const reviews = await import(`../src/lib/founder-review-approval-system.js?verify=${Date.now()}`);

const requiredExports = [
  "IMESSAGE_COMMAND_CATALOG",
  "PERSONAOS_IMESSAGE_SAFETY",
  "normalizePersonaOSCommand",
  "listPersonaOSCommands",
  "executePersonaOSCommand",
  "formatPersonaOSCommandResponse",
];
for (const name of requiredExports) {
  if (!(name in commandCenter)) throw new Error(`iMessage Command Center missing export: ${name}`);
}

const requiredCommands = [
  "good_morning",
  "daily_summary",
  "todays_work",
  "overnight_changes",
  "create_weekly_article",
  "article_readiness",
  "missing_information",
  "pending_article_reviews",
  "approve_article",
  "reject_article",
  "remember_this",
  "save_this_idea",
  "recent_ideas",
  "weekly_objective",
  "goals",
  "system_health",
  "publishing_status",
  "review_queue",
  "research_summary",
  "news_summary",
  "executive_briefing",
  "weekly_report",
  "monthly_report",
  "seo_summary",
  "google_summary",
  "search_console_status",
  "analytics_summary",
  "website_performance",
  "top_performing_page",
  "brand_growth_summary",
  "workflow_next_action",
  "workflow_stage",
  "workflow_blockers",
  "article_publish_readiness",
  "articles_waiting",
  "ready_for_founder_approval",
];
const catalogIds = commandCenter.IMESSAGE_COMMAND_CATALOG.map((item) => item.id);
for (const commandId of requiredCommands) {
  if (!catalogIds.includes(commandId)) throw new Error(`Missing supported iMessage command: ${commandId}`);
}

for (const phrase of [
  "Good morning",
  "Daily summary",
  "What should I work on today?",
  "What changed overnight?",
  "Create this week's article",
  "Show article readiness",
  "What information is missing?",
  "Show pending article reviews",
  "Show recent ideas",
  "Show weekly objective",
  "Show my goals",
  "System health",
  "Publishing status",
  "Review queue",
  "Research summary",
  "News summary",
  "Executive briefing",
  "Weekly report",
  "Monthly report",
  "SEO summary",
  "Google summary",
  "Search Console status",
  "Analytics summary",
  "Website performance",
  "Top performing page",
  "How is my website doing?",
  "Brand growth summary",
  "What should I do next?",
  "Where am I in my workflow?",
  "What's blocking me?",
  "Show current workflow",
  "Show next step",
  "Is this article ready to publish?",
  "What articles are waiting?",
  "Show publishing queue",
  "What is ready for founder approval?",
]) {
  const normalized = commandCenter.normalizePersonaOSCommand(phrase);
  if (!normalized.commandId) throw new Error(`Could not normalize phrase: ${phrase}`);
}

const commandList = commandCenter.listPersonaOSCommands();
if (commandList.length !== requiredCommands.length) throw new Error("Command list should expose every MVP command");
if (commandList.some((item) => !item.phrases?.length || !item.category)) throw new Error("Command catalog entries need category and phrases");

// Seed existing PersonaOS systems. The Command Center must reuse these modules rather than duplicate storage.
dna.updateFounderDNA({
  founderName: "Donye Hamilton",
  mission: "Build private founder intelligence infrastructure.",
  vision: "Founder-controlled operating systems for content and brand growth.",
  longTermGoals: ["Grow PersonaOS", "Protect founder truth", "Build 4SCRN"],
  topicsToOwn: ["PersonaOS", "Founder Intelligence", "AI SEO"],
  products: ["PersonaOS", "4SCRN"],
  founderPhilosophy: "The founder provides the truth. PersonaOS provides the system.",
});
const savedIdea = memory.createConversation({
  title: "PersonaOS command idea",
  content: "Save this idea: iMessage should become the founder command center for PersonaOS while away from the computer.",
  source: "seed",
  category: "product_idea",
  tags: ["imessage", "personaos"],
  relatedProducts: ["PersonaOS"],
});
vault.createEntry({
  category: "founder_goal",
  title: "PersonaOS founder goal",
  content: "Keep founder approval mandatory before any public action.",
  tags: ["goals"],
  relatedProducts: ["PersonaOS"],
});
const researchPackage = research.createResearchPackage({
  topic: "AI personal branding",
  sources: [{ name: "Official AI source", tier: "tier_1", url: "https://example.com/ai", extractedSummary: "AI branding source." }],
  tags: ["seo", "brand"],
  relatedProducts: ["PersonaOS"],
});
const newsOpportunity = news.createNewsOpportunity({
  topic: "OpenAI",
  title: "OpenAI product update",
  summary: "Stored opportunity only. No live crawling happened.",
  priority: "high",
  confidence: 0.85,
  sourceTier: "tier_2",
});
const workflow = workflows.createWorkflow({
  workflowType: "weekly_article",
  title: "Weekly PersonaOS article",
  objective: "Turn this week's founder objective into a private article package.",
  priority: "high",
  linkedResearchPackageIds: [researchPackage.id],
  linkedNewsOpportunityIds: [newsOpportunity.opportunityId],
});
const objective = objectives.createWeeklyObjective({
  weekStartDate: "2026-08-03",
  title: "PersonaOS iMessage Command Center",
  objective: "Let the founder manage PersonaOS through Hermes iMessage summaries and approval-safe commands.",
  reasoning: "The founder needs mobile command access without dashboards.",
  priority: "high",
  status: "Ready for Draft",
  linkedWorkflowId: workflow.workflowId,
  linkedResearchPackageIds: [researchPackage.id],
  linkedNewsOpportunityIds: [newsOpportunity.opportunityId],
  linkedFounderMemoryEntryIds: [savedIdea.id],
});
const interview = interviews.createFounderInterview({
  workflowId: workflow.workflowId,
  weeklyObjectiveId: objective.objectiveId,
  interviewType: "weekly article",
  title: "PersonaOS iMessage founder interview",
});
for (const question of interview.responses) {
  interviews.answerInterviewQuestion(interview.interviewId, question.questionId, `Founder answer for ${question.question}.`);
}
const existingDraft = drafts.createDraftPackage({
  workflowId: workflow.workflowId,
  interviewId: interview.interviewId,
  weeklyObjectiveId: objective.objectiveId,
  title: "PersonaOS iMessage Command Center",
  suggestedMetaDescription: "A founder-controlled iMessage command center for PersonaOS.",
  suggestedInternalLinks: ["/articles/how-ai-is-changing-personal-branding"],
});
const review = reviews.createReviewPackage({
  reviewType: "Draft Review",
  relatedWorkflowId: workflow.workflowId,
  relatedDraftId: existingDraft.draftId,
  relatedArticleId: existingDraft.suggestedSlug,
  title: "Review PersonaOS iMessage article",
  summary: "Founder review package for the private draft.",
  requestedAction: "Approve or reject the article draft.",
});

const daily = commandCenter.executePersonaOSCommand("Good morning", { date: "2026-08-04" });
if (daily.commandId !== "good_morning" || daily.category !== "Daily") throw new Error("Good morning command returned wrong command metadata");
if (!daily.data?.morningRoutine) throw new Error("Good morning response must use Founder Morning Routine service");
if (!daily.sections.some((section) => section.title === "Today's Focus" || section.title === "Suggested Next Action")) throw new Error("Good morning response needs Morning Routine sections");
if (daily.safety.automaticPublishingPerformed !== false) throw new Error("Daily command must not publish");
if (daily.safety.privateByDefault !== true) throw new Error("Daily command must remain private");
const formattedDaily = commandCenter.formatPersonaOSCommandResponse(daily);
if (formattedDaily.includes("No publishing, deployment, indexing, posting, or approval actions")) throw new Error("Good morning must not display protected-action safety footer");
if (formattedDaily.includes("Safety\n")) throw new Error("Good morning must not display a safety footer section");

const work = commandCenter.executePersonaOSCommand("What should I work on today?", { date: "2026-08-04" });
if (!work.sections.some((section) => /Weekly Objective/.test(section.title))) throw new Error("Today's work command must use weekly objective system");

const created = commandCenter.executePersonaOSCommand("Create this week's article", { date: "2026-08-04" });
if (created.commandId !== "create_weekly_article") throw new Error("Create weekly article command mismatch");
if (!created.data?.draft?.draftId) throw new Error("Create weekly article should create or return a private draft package");
if (created.safety.automaticArticlePublished !== false || created.safety.founderApprovalRequired !== true) throw new Error("Create weekly article safety flags failed");
if (drafts.searchDraftPackages({}).length < 2) throw new Error("Create weekly article should use Draft Generation Engine storage");
const formattedCreate = commandCenter.formatPersonaOSCommandResponse(created);
if (!formattedCreate.includes("Safety\n• No publishing, deployment, indexing, posting, or approval actions will occur without Founder approval.")) throw new Error("Create weekly article must display the standard protected-action safety footer");

const readiness = commandCenter.executePersonaOSCommand("Show article readiness");
if (!readiness.sections.some((section) => section.title === "Article Readiness")) throw new Error("Article readiness section missing");
const missing = commandCenter.executePersonaOSCommand("What information is missing?");
if (!missing.sections.some((section) => section.title === "Missing Information")) throw new Error("Missing information section missing");
const pending = commandCenter.executePersonaOSCommand("Show pending article reviews");
if (!pending.data?.pendingReviews?.some((item) => item.reviewId === review.reviewId)) throw new Error("Pending reviews command must show review queue");

const approvalWithoutId = commandCenter.executePersonaOSCommand("Approve article");
if (approvalWithoutId.status !== "needs_review_id" || approvalWithoutId.safety.automaticApprovalPerformed !== false) throw new Error("Approve article without id must not approve automatically");
if (!commandCenter.formatPersonaOSCommandResponse(approvalWithoutId).includes("Safety\n• No publishing, deployment, indexing, posting, or approval actions will occur without Founder approval.")) throw new Error("Approve article prompt must display protected-action safety footer");
const approved = commandCenter.executePersonaOSCommand(`Approve article ${review.reviewId}`);
if (approved.status !== "completed" || approved.data.review.currentStatus !== "Approved") throw new Error("Approve article with review id failed");
if (approved.safety.published !== false || approved.safety.deployed !== false || approved.safety.indexed !== false) throw new Error("Approve article must not publish/deploy/index");

const rejectReview = reviews.createReviewPackage({
  reviewType: "Article Approval",
  relatedArticleId: "personaos-reject-test",
  title: "Reject test article",
  summary: "Test rejection path.",
  requestedAction: "Reject if not ready.",
});
const rejected = commandCenter.executePersonaOSCommand(`Reject article ${rejectReview.reviewId} because not founder ready`);
if (rejected.status !== "completed" || rejected.data.review.currentStatus !== "Rejected") throw new Error("Reject article with review id failed");
if (!rejected.data.review.rejectionReason.includes("not founder ready")) throw new Error("Reject article should preserve reason text");

const remember = commandCenter.executePersonaOSCommand("Remember this: Approval gates protect founder truth");
if (remember.status !== "pending_confirmation" || remember.data.writePerformed !== false) throw new Error("Remember command should prepare memory only");
if (memory.searchConversations({ keyword: "protect founder truth" }).length !== 0) throw new Error("Remember command must not write without explicit confirmation");
const saveIdea = commandCenter.executePersonaOSCommand("Save this idea: PersonaOS iMessage triage cards");
if (saveIdea.status !== "pending_confirmation" || saveIdea.data.preview.category !== "product_idea") throw new Error("Save idea should prepare a product idea memory");
const recentIdeas = commandCenter.executePersonaOSCommand("Show recent ideas");
if (!recentIdeas.data.items.some((item) => item.id === savedIdea.id)) throw new Error("Recent ideas command should reuse Founder Assistant ideas");
const goals = commandCenter.executePersonaOSCommand("Show my goals");
if (!goals.sections.some((section) => section.title === "Founder Goals")) throw new Error("Goals command missing Founder Goals section");

for (const phrase of ["System health", "Publishing status", "Review queue", "Research summary", "News summary", "Executive briefing", "Weekly report", "Monthly report", "SEO summary", "Brand growth summary"]) {
  const response = commandCenter.executePersonaOSCommand(phrase, { date: "2026-08-04" });
  if (!response.commandId) throw new Error(`Command response missing command id for ${phrase}`);
  if (!Array.isArray(response.sections) || response.sections.length === 0) throw new Error(`Command response missing sections for ${phrase}`);
  if (response.safety.privateByDefault !== true) throw new Error(`Command must stay private: ${phrase}`);
  if (response.safety.automaticPublishingPerformed !== false) throw new Error(`Command must not publish: ${phrase}`);
  const formatted = commandCenter.formatPersonaOSCommandResponse(response);
  if (formatted.includes("No publishing, deployment, indexing, posting, or approval actions")) throw new Error(`Informational command must not display protected-action safety footer: ${phrase}`);
}

const formatted = commandCenter.formatPersonaOSCommandResponse(commandCenter.executePersonaOSCommand("Executive briefing", { date: "2026-08-04" }));
if (!formatted.includes("PersonaOS")) throw new Error("Formatted iMessage response missing PersonaOS heading");
if (formatted.includes("Founder approval required")) throw new Error("Executive briefing must not display safety footer copy");
if (formatted.length > 1800) throw new Error("Formatted iMessage response should stay concise for SMS/iMessage");

try {
  commandCenter.executePersonaOSCommand("Launch public publishing now");
  throw new Error("Unsupported command should fail safely");
} catch (error) {
  if (!String(error.message).includes("Unsupported PersonaOS iMessage command")) throw error;
}

rmSync(tempDir, { recursive: true, force: true });
console.log("PersonaOS iMessage Command Center verification passed");
