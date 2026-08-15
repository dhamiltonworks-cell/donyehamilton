import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/personaos-morning-routine.js",
  "src/lib/personaos-imessage-command-center.js",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing PersonaOS Morning Routine file: ${file}`);
}

function setPersonaOSEnv(tempDir) {
  process.env.PERSONAOS_GOOGLE_INTELLIGENCE_LIVE_SERVICES_DIR = join(tempDir, "live-services");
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

const tempDir = mkdtempSync(join(tmpdir(), "personaos-morning-routine-"));
setPersonaOSEnv(tempDir);

const stamp = Date.now();
const morning = await import(`../src/lib/personaos-morning-routine.js?verify=${stamp}`);
const commandCenter = await import(`../src/lib/personaos-imessage-command-center.js?verify=${stamp}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${stamp}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${stamp}`);
const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${stamp}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${stamp}`);
const news = await import(`../src/lib/news-intelligence-engine.js?verify=${stamp}`);
const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${stamp}`);
const objectives = await import(`../src/lib/weekly-founder-objective-system.js?verify=${stamp}`);
const interviews = await import(`../src/lib/founder-interview-engine.js?verify=${stamp}`);
const drafts = await import(`../src/lib/draft-generation-engine.js?verify=${stamp}`);
const reviews = await import(`../src/lib/founder-review-approval-system.js?verify=${stamp}`);

for (const name of [
  "MORNING_ROUTINE_PRIORITY_ORDER",
  "getFounderMorningRoutine",
  "formatFounderMorningRoutineForIMessage",
]) {
  if (!(name in morning)) throw new Error(`Morning Routine missing export: ${name}`);
}

const expectedPriority = [
  "founder_reviews_waiting",
  "weekly_objective",
  "draft_completion",
  "research_needing_review",
  "news_opportunities",
  "founder_memory_reminders",
];
if (JSON.stringify(morning.MORNING_ROUTINE_PRIORITY_ORDER) !== JSON.stringify(expectedPriority)) {
  throw new Error("Morning Routine priority order changed or is not deterministic");
}

const emptyBrief = morning.getFounderMorningRoutine({ date: "2026-08-10" });
const emptyText = morning.formatFounderMorningRoutineForIMessage(emptyBrief);
if (!emptyText.startsWith("Good morning")) throw new Error("Empty briefing should still greet the founder");
if (emptyText.includes("Safety\n") || emptyText.includes("No publishing, deployment")) throw new Error("Morning briefing must not display safety footer");
if (emptyText.includes("Projects\n") || emptyText.includes("Research\n")) throw new Error("Morning briefing should omit empty update sections");
if (!emptyBrief.suggestedNextAction?.text) throw new Error("Empty briefing needs exactly one suggested next action");
if (emptyBrief.sections.some((section) => section.items.some((item) => /content:|draftBody|conversation body|credential/i.test(item)))) {
  throw new Error("Morning briefing must not expose private bodies or credentials");
}

// Seed a realistic morning state using only existing PersonaOS systems.
dna.updateFounderDNA({
  founderName: "Donye Hamilton",
  mission: "Build founder-controlled operating systems.",
  vision: "PersonaOS turns founder truth into approval-safe operations.",
  longTermGoals: ["Grow PersonaOS", "Protect founder truth", "Finish 4SCRN onboarding page"],
  topicsToOwn: ["PersonaOS", "Founder Intelligence", "AI SEO"],
  products: ["PersonaOS", "4SCRN"],
  founderPhilosophy: "The founder provides the truth. PersonaOS provides the system.",
});
const idea = memory.createConversation({
  title: "4SCRN onboarding idea",
  content: "Save this idea: the 4SCRN onboarding page should make install help obvious.",
  category: "product_idea",
  source: "seed",
  tags: ["4scrn", "onboarding"],
  relatedProducts: ["4SCRN"],
});
memory.createConversation({
  title: "Founder lesson on concise briefings",
  content: "Lesson learned: morning briefings should show only the next operational move.",
  category: "lesson_learned",
  source: "seed",
  tags: ["morning"],
  relatedProducts: ["PersonaOS"],
});
vault.createEntry({
  category: "founder_goal",
  title: "Finish 4SCRN onboarding page",
  content: "Private goal body should never appear in iMessage summaries.",
  tags: ["4scrn"],
  relatedProducts: ["4SCRN"],
});
const verifiedResearch = research.createResearchPackage({
  topic: "AI onboarding UX",
  sources: [{ name: "Official UX source", tier: "tier_1", url: "https://example.com/ux", extractedSummary: "Verified onboarding research." }],
  verificationStatus: "verified",
  tags: ["onboarding"],
  relatedProducts: ["4SCRN"],
});
research.createResearchPackage({
  topic: "AI SEO internal links",
  sources: [{ name: "Community note", tier: "tier_4", url: "https://example.com/community", extractedSummary: "Needs review." }],
  verificationStatus: "requires_review",
  tags: ["seo"],
});
const openAiNews = news.createNewsOpportunity({
  topic: "OpenAI",
  title: "OpenAI stored update",
  summary: "Stored update only. No live crawling.",
  priority: "high",
  confidence: 0.9,
  sourceTier: "tier_2",
});
const workflow = workflows.createWorkflow({
  workflowType: "weekly_article",
  title: "4SCRN onboarding article",
  objective: "Turn the onboarding work into a founder-safe article draft.",
  priority: "high",
  linkedResearchPackageIds: [verifiedResearch.id],
  linkedNewsOpportunityIds: [openAiNews.opportunityId],
});
const objective = objectives.createWeeklyObjective({
  weekStartDate: "2026-08-10",
  title: "Finish 4SCRN onboarding page",
  objective: "Finish 4SCRN onboarding page and prepare the related founder article review.",
  reasoning: "This is the highest leverage product-growth task this week.",
  priority: "high",
  status: "Active",
  linkedWorkflowId: workflow.workflowId,
  linkedResearchPackageIds: [verifiedResearch.id],
  linkedNewsOpportunityIds: [openAiNews.opportunityId],
  linkedFounderMemoryEntryIds: [idea.id],
});
const interview = interviews.createFounderInterview({
  workflowId: workflow.workflowId,
  weeklyObjectiveId: objective.objectiveId,
  interviewType: "weekly article",
  title: "4SCRN onboarding founder interview",
});
for (const question of interview.responses) {
  interviews.answerInterviewQuestion(interview.interviewId, question.questionId, `Founder answer for ${question.question}.`);
}
const draft = drafts.createDraftPackage({
  workflowId: workflow.workflowId,
  interviewId: interview.interviewId,
  weeklyObjectiveId: objective.objectiveId,
  title: "4SCRN onboarding page",
  suggestedMetaDescription: "How 4SCRN makes sports multitasking easier for fans.",
  suggestedInternalLinks: ["/articles/how-ai-is-changing-personal-branding"],
});
const reviewA = reviews.createReviewPackage({
  reviewType: "Draft Review",
  relatedWorkflowId: workflow.workflowId,
  relatedDraftId: draft.draftId,
  relatedArticleId: draft.suggestedSlug,
  title: "Review 4SCRN onboarding article",
  summary: "Founder review package for the 4SCRN onboarding article.",
  requestedAction: "Approve or reject the article draft.",
});
const reviewB = reviews.createReviewPackage({
  reviewType: "Article Approval",
  relatedArticleId: "founder-morning-routine",
  title: "Approve morning routine article package",
  summary: "Founder review package for morning routine messaging.",
  requestedAction: "Approve or reject the article package.",
});

const brief = morning.getFounderMorningRoutine({ date: "2026-08-10" });
if (brief.founderName !== "Donye Hamilton") throw new Error("Morning briefing should personalize founder name");
if (brief.safety.informationalOnly !== true) throw new Error("Morning routine must be informational only");
if (brief.safety.automaticPublishingPerformed !== false || brief.safety.liveWebRetrievalPerformed !== false) throw new Error("Morning routine safety flags failed");
if (brief.prioritySource !== "founder_reviews_waiting") throw new Error("Founder reviews must be highest priority when waiting");
if (!brief.suggestedNextAction.text.includes("Review")) throw new Error("Suggested next action should prioritize pending reviews");
if (brief.sections.filter((section) => section.title === "Suggested Next Action").length !== 1) throw new Error("Briefing must include exactly one Suggested Next Action section");
for (const title of ["Today's Focus", "Projects", "Research", "Founder", "Business", "Suggested Next Action"]) {
  if (!brief.sections.some((section) => section.title === title)) throw new Error(`Morning briefing missing section: ${title}`);
}
if (!brief.sections.find((section) => section.title === "Projects").items.some((item) => item.includes("Pending reviews: 2"))) throw new Error("Projects section should show pending review count");
if (!brief.sections.find((section) => section.title === "Research").items.some((item) => item.includes("No live retrieval"))) throw new Error("Research section must state no live retrieval");
if (!brief.sections.find((section) => section.title === "Business").items.some((item) => item.includes("Awaiting live integration."))) throw new Error("Business section should report unavailable live integrations clearly");
const text = morning.formatFounderMorningRoutineForIMessage(brief);
if (!text.startsWith("Good morning, Donye Hamilton.")) throw new Error("Formatted Good morning greeting mismatch");
if (!text.includes("Today's Focus\n• Finish 4SCRN onboarding page")) throw new Error("Formatted briefing missing today's focus");
if (!text.includes("Suggested Next Action\n• Review")) throw new Error("Formatted briefing missing suggested next action");
if (text.includes("Safety\n") || text.includes("No publishing, deployment")) throw new Error("Formatted morning briefing must not include safety footer");
if (text.includes("Private goal body") || text.includes("Founder answer for") || text.includes("draftBody") || text.includes("credential")) {
  throw new Error("Formatted morning briefing leaked private bodies, draft bodies, or credential text");
}
if (text.length > 1600) throw new Error("Formatted morning briefing should remain concise for iMessage");

const imessage = commandCenter.executePersonaOSCommand("Good morning", { date: "2026-08-10" });
if (imessage.data?.morningRoutine?.prioritySource !== "founder_reviews_waiting") throw new Error("Good morning command must use Morning Routine service");
const imessageText = commandCenter.formatPersonaOSCommandResponse(imessage);
if (!imessageText.startsWith("Good morning, Donye Hamilton.")) throw new Error("Good morning iMessage formatting must come from Morning Routine service");
if (imessageText.includes("Safety\n")) throw new Error("Good morning iMessage must not display safety footer");

reviews.approveReview(reviewA.reviewId, { reviewer: "Founder" });
reviews.approveReview(reviewB.reviewId, { reviewer: "Founder" });
const noReviewBrief = morning.getFounderMorningRoutine({ date: "2026-08-10" });
if (noReviewBrief.prioritySource !== "weekly_objective") throw new Error("Weekly objective should be next priority after reviews are cleared");
if (!noReviewBrief.suggestedNextAction.text.includes("Finish 4SCRN onboarding page")) throw new Error("Weekly objective should drive next action when reviews are clear");

rmSync(tempDir, { recursive: true, force: true });
console.log("PersonaOS Morning Routine verification passed");
