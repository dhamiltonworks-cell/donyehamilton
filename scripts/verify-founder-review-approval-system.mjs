import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/founder-review-approval-system.js",
  "content/founder-reviews/reviews.json",
  "src/app/api/personaos/founder-reviews/summary/route.ts",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing Founder Review & Approval System file: ${file}`);
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-founder-reviews-"));
process.env.PERSONAOS_REVIEW_PATH = join(tempDir, "reviews.json");
process.env.PERSONAOS_DRAFT_PATH = join(tempDir, "drafts.json");
process.env.PERSONAOS_INTERVIEW_PATH = join(tempDir, "interviews.json");
process.env.PERSONAOS_WORKFLOW_PATH = join(tempDir, "workflows.json");
process.env.PERSONAOS_WEEKLY_OBJECTIVE_PATH = join(tempDir, "objectives.json");
process.env.PERSONAOS_RESEARCH_PATH = join(tempDir, "research-packages.json");
process.env.PERSONAOS_NEWS_PATH = join(tempDir, "news-opportunities.json");
process.env.PERSONAOS_FOUNDER_MEMORY_PATH = join(tempDir, "conversations.json");
process.env.PERSONAOS_VAULT_PATH = join(tempDir, "vault.json");
process.env.PERSONAOS_FOUNDER_DNA_PATH = join(tempDir, "founder-dna.json");

const reviews = await import(`../src/lib/founder-review-approval-system.js?verify=${Date.now()}`);
const drafts = await import(`../src/lib/draft-generation-engine.js?verify=${Date.now()}`);
const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${Date.now()}`);
const objectives = await import(`../src/lib/weekly-founder-objective-system.js?verify=${Date.now()}`);
const interviews = await import(`../src/lib/founder-interview-engine.js?verify=${Date.now()}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${Date.now()}`);
const news = await import(`../src/lib/news-intelligence-engine.js?verify=${Date.now()}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);
const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${Date.now()}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${Date.now()}`);

const requiredExports = [
  "REVIEW_TYPES",
  "REVIEW_STATUSES",
  "REVIEW_ACTIONS",
  "REVIEW_PACKAGE_FIELDS",
  "readFounderReviewStore",
  "createReviewPackage",
  "retrieveReviewPackage",
  "updateReviewPackage",
  "deleteReviewPackage",
  "searchReviewPackages",
  "approveReview",
  "rejectReview",
  "requestReviewChanges",
  "archiveReview",
  "getFounderReviewDashboardSummary",
  "getFounderReviewSummary",
  "getFounderReviewHermesBrief",
];
for (const name of requiredExports) {
  if (!(name in reviews)) throw new Error(`Founder Review API missing export: ${name}`);
}
for (const field of ["reviewId", "reviewType", "relatedWorkflowId", "relatedDraftId", "relatedArticleId", "title", "summary", "requestedAction", "currentStatus", "reviewer", "approvalTimestamp", "rejectionReason", "createdAt", "updatedAt"]) {
  if (!reviews.REVIEW_PACKAGE_FIELDS.includes(field)) throw new Error(`Review Package model missing field: ${field}`);
}
for (const type of ["Draft Review", "Article Approval", "Research Approval", "Weekly Objective Approval", "Founder Memory Promotion", "Vault Promotion", "Future Social Post Approval", "Future Newsletter Approval"]) {
  if (!reviews.REVIEW_TYPES.includes(type)) throw new Error(`Missing review type: ${type}`);
}
for (const status of ["Pending", "In Review", "Approved", "Rejected", "Needs Changes", "Archived"]) {
  if (!reviews.REVIEW_STATUSES.includes(status)) throw new Error(`Missing review status: ${status}`);
}
for (const action of ["Approve", "Reject", "Request Changes", "Archive"]) {
  if (!reviews.REVIEW_ACTIONS.includes(action)) throw new Error(`Missing review action: ${action}`);
}

const initial = reviews.getFounderReviewSummary();
if (initial.totalReviews !== 0) throw new Error("Initial review summary should be empty");
if (initial.privateByDefault !== true) throw new Error("Reviews must be private by default");
if (initial.founderApprovalRequired !== true) throw new Error("Founder approval must be mandatory");
if (initial.automaticApprovalsEnabled !== false) throw new Error("Automatic approvals must be disabled");
if (initial.publishingEnabled !== false || initial.deploymentEnabled !== false || initial.indexingEnabled !== false) throw new Error("Public actions must be disabled");

dna.updateFounderDNA({
  founderName: "Donye Tyler-Hamilton",
  publicBiography: "Founder building PersonaOS.",
  mission: "Keep founder truth private until approved.",
  vision: "Founder-led operating systems for content and growth.",
  coreValues: ["founder control", "truth", "systems"],
  writingStyle: "Direct founder-led explanation",
  communicationStyle: "Plainspoken operator voice",
  brandVoice: "Practical, sharp, founder-controlled",
  publicPositioning: "Founder of PersonaOS",
  topicsToOwn: ["PersonaOS"],
  topicsToAvoid: ["unverified hype"],
  preferredTerminology: ["Founder Approval", "PersonaOS"],
  products: ["PersonaOS"],
  companies: ["PersonaOS"],
  longTermGoals: ["Build founder-controlled systems"],
  areasOfExpertise: ["AI agents", "content systems"],
  founderPhilosophy: "Founder provides truth; PersonaOS provides system.",
  preferredArticleTone: "operator-led",
  preferredArticleLength: "medium",
  preferredReadingLevel: "clear executive",
});
const workflow = workflows.createWorkflow({ workflowType: "weekly_article", title: "Approval workflow", objective: "Route draft decisions through founder approval.", currentStage: "founder_review" });
const weeklyObjective = objectives.createWeeklyObjective({ weekStartDate: "2026-08-10", title: "Review PersonaOS draft", objective: "Review a private draft package before public action.", reasoning: "Founder approval is mandatory.", priority: "high", linkedWorkflowId: workflow.workflowId, status: "Completed", linkedArticles: ["how-ai-is-changing-personal-branding"] });
const researchPackage = research.createResearchPackage({ topic: "Founder approval systems", sources: [{ name: "Official policy", tier: "tier_1", url: "https://example.com/policy", publicationDate: "2026-08-02", extractedSummary: "Founder approval gates are required." }], tags: ["PersonaOS"] });
const opportunity = news.createNewsOpportunity({ topic: "PersonaOS", title: "Approval system opportunity", summary: "Review gates are a public trust angle.", priority: "high", confidence: 0.9, sourceTier: "tier_1", status: "approved", linkedResearchPackageIds: [researchPackage.id], linkedWorkflowIds: [workflow.workflowId] });
const memoryEntry = memory.createConversation({ title: "Founder review memory", content: "Nothing should leave PersonaOS without founder approval.", category: "lesson_learned", source: "manual_test" });
const vaultEntry = vault.createEntry({ category: "founder_belief", title: "Approval gate", content: "Founder Approval is the line between private preparation and public action.", tags: ["approval"] });
const interview = interviews.createFounderInterview({ workflowId: workflow.workflowId, weeklyObjectiveId: weeklyObjective.objectiveId, interviewType: "weekly_article", title: "Approval Interview", linkedFounderMemoryEntryIds: [memoryEntry.id], linkedVaultEntryIds: [vaultEntry.id], linkedResearchPackageIds: [researchPackage.id], linkedNewsOpportunityIds: [opportunity.opportunityId], linkedArticles: ["how-ai-is-changing-personal-branding"] });
for (const response of interview.responses) interviews.answerInterviewQuestion(interview.interviewId, response.questionId, `Founder answer for ${response.question}`, { confidence: 0.9 });
interviews.updateFounderInterview(interview.interviewId, { status: "completed", founderApprovalState: "ready_for_review" });
const draft = drafts.assembleDraftPackage({ workflowId: workflow.workflowId, interviewId: interview.interviewId, weeklyObjectiveId: weeklyObjective.objectiveId, title: "Founder Review Approval System" });
if (draft.draftStatus !== "ready_for_review") throw new Error("Fixture draft should be ready for review");

const review = reviews.createReviewPackage({
  reviewType: "Draft Review",
  relatedWorkflowId: workflow.workflowId,
  relatedDraftId: draft.draftId,
  relatedArticleId: "how-ai-is-changing-personal-branding",
  title: "Review Founder Review Approval System draft",
  summary: "Founder should review the private draft package before anything public happens.",
  requestedAction: "Approve draft for future founder-controlled article preparation",
  reviewer: "Founder",
});
if (!review.reviewId) throw new Error("Review missing ID");
if (review.reviewType !== "Draft Review") throw new Error("Review type not preserved");
if (review.relatedWorkflowId !== workflow.workflowId) throw new Error("Workflow integration missing");
if (review.relatedDraftId !== draft.draftId) throw new Error("Draft integration missing");
if (review.relatedArticleId !== "how-ai-is-changing-personal-branding") throw new Error("Article ID missing");
if (review.currentStatus !== "Pending") throw new Error("Review should default to Pending");
if (review.approvalTimestamp !== null) throw new Error("Approval timestamp should default null");
if (review.rejectionReason !== "") throw new Error("Rejection reason should default empty");
if (review.visibility !== "private") throw new Error("Review must remain private");
if (review.safety.noAutomaticApproval !== true || review.safety.noPublishing !== true || review.safety.noDeployment !== true || review.safety.noIndexing !== true) throw new Error("Safety gates missing");
if (review.automation.approvalsEnabled !== false || review.automation.publishingEnabled !== false || review.automation.deploymentEnabled !== false || review.automation.indexingEnabled !== false) throw new Error("Automation gates must stay off");
if (!review.integrations.draftGeneration.available || review.integrations.draftGeneration.draftId !== draft.draftId) throw new Error("Draft Generation integration missing");
if (!review.integrations.contentWorkflow.available || review.integrations.contentWorkflow.workflowId !== workflow.workflowId) throw new Error("Workflow integration metadata missing");
if (!review.integrations.founderDNA.available || !review.integrations.founderMemory.available || !review.integrations.founderIntelligenceVault.available || !review.integrations.weeklyObjective.available || !review.integrations.researchIntelligence.available || !review.integrations.newsIntelligence.available) throw new Error("Existing module integrations missing");

const retrieved = reviews.retrieveReviewPackage(review.reviewId);
if (!retrieved || retrieved.reviewId !== review.reviewId) throw new Error("Retrieve review failed");
const updated = reviews.updateReviewPackage(review.reviewId, { currentStatus: "In Review", reviewer: "Donye" });
if (updated.currentStatus !== "In Review" || updated.reviewer !== "Donye") throw new Error("Update review failed");
if (!reviews.searchReviewPackages({ status: "In Review" }).some((item) => item.reviewId === review.reviewId)) throw new Error("Search by status failed");
if (!reviews.searchReviewPackages({ reviewType: "Draft Review" }).some((item) => item.reviewId === review.reviewId)) throw new Error("Search by type failed");
if (!reviews.searchReviewPackages({ relatedDraftId: draft.draftId }).some((item) => item.reviewId === review.reviewId)) throw new Error("Search by draft failed");

const approved = reviews.approveReview(review.reviewId, { reviewer: "Donye" });
if (approved.currentStatus !== "Approved") throw new Error("Approve transition failed");
if (!approved.approvalTimestamp) throw new Error("Approve should set approval timestamp");
if (approved.publicActionExecuted !== false || approved.published !== false || approved.deployed !== false || approved.indexed !== false) throw new Error("Approval must not execute public actions");
const approvedDraft = drafts.retrieveDraftPackage(draft.draftId);
if (approvedDraft.draftStatus !== "approved") throw new Error("Approving draft review should mark private draft approved only");

const rejectReview = reviews.createReviewPackage({ reviewType: "Research Approval", title: "Reject weak research", summary: "Founder should reject weak research package.", requestedAction: "Approve research for use", relatedWorkflowId: workflow.workflowId });
const rejected = reviews.rejectReview(rejectReview.reviewId, "Not enough primary evidence", { reviewer: "Founder" });
if (rejected.currentStatus !== "Rejected") throw new Error("Reject transition failed");
if (rejected.rejectionReason !== "Not enough primary evidence") throw new Error("Reject reason missing");
if (rejected.approvalTimestamp !== null) throw new Error("Rejected review must not have approval timestamp");

const changesReview = reviews.createReviewPackage({ reviewType: "Article Approval", title: "Article needs changes", summary: "Article package needs edits.", requestedAction: "Approve article", relatedArticleId: "how-ai-is-changing-personal-branding" });
const needsChanges = reviews.requestReviewChanges(changesReview.reviewId, "Tighten founder perspective", { reviewer: "Founder" });
if (needsChanges.currentStatus !== "Needs Changes") throw new Error("Request changes transition failed");
if (!needsChanges.rejectionReason.includes("Tighten")) throw new Error("Request changes reason missing");

const archiveCandidate = reviews.createReviewPackage({ reviewType: "Future Social Post Approval", title: "Archive social idea", summary: "Future social post placeholder.", requestedAction: "Review future social post" });
const archived = reviews.archiveReview(archiveCandidate.reviewId, { reviewer: "Founder" });
if (archived.currentStatus !== "Archived") throw new Error("Archive transition failed");

const memoryPromotion = reviews.createReviewPackage({ reviewType: "Founder Memory Promotion", title: "Memory promotion", summary: "Review whether a private memory can be promoted later.", requestedAction: "Approve memory promotion", relatedWorkflowId: workflow.workflowId });
const vaultPromotion = reviews.createReviewPackage({ reviewType: "Vault Promotion", title: "Vault promotion", summary: "Review whether private vault context can be promoted later.", requestedAction: "Approve vault promotion" });
const objectiveApproval = reviews.createReviewPackage({ reviewType: "Weekly Objective Approval", title: "Objective approval", summary: "Review weekly objective.", requestedAction: "Approve weekly objective", relatedWorkflowId: workflow.workflowId });
const newsletterApproval = reviews.createReviewPackage({ reviewType: "Future Newsletter Approval", title: "Newsletter approval", summary: "Future newsletter approval placeholder.", requestedAction: "Approve newsletter later" });
if (!memoryPromotion.reviewId || !vaultPromotion.reviewId || !objectiveApproval.reviewId || !newsletterApproval.reviewId) throw new Error("Supported review type creation failed");

const dashboard = reviews.getFounderReviewDashboardSummary();
if (dashboard.pendingReviews < 4) throw new Error("Dashboard pending count failed");
if (dashboard.approvedReviews !== 1) throw new Error("Dashboard approved count failed");
if (dashboard.rejectedReviews !== 1) throw new Error("Dashboard rejected count failed");
if (dashboard.reviewsNeedingChanges !== 1) throw new Error("Dashboard needs changes count failed");
if (dashboard.completedReviews < 3) throw new Error("Dashboard completed count failed");
if (typeof dashboard.averageApprovalTimeHours !== "number") throw new Error("Dashboard average approval time missing");
if (JSON.stringify(dashboard).includes("Founder answer")) throw new Error("Dashboard must not expose private draft/interview content");

const summary = reviews.getFounderReviewSummary();
if (summary.totalReviews !== 8) throw new Error("Summary total reviews failed");
if (summary.dashboard.pendingReviews < 4) throw new Error("Summary dashboard missing");
if (summary.recentReviews.some((item) => "privateDraftContent" in item || "draftBody" in item)) throw new Error("Summary must not expose private content");
if (summary.systemIntegrations.draftGenerationOperational !== true) throw new Error("Draft integration summary missing");
if (summary.systemIntegrations.contentWorkflowOperational !== true) throw new Error("Workflow integration summary missing");
if (summary.systemIntegrations.founderMemoryOperational !== true) throw new Error("Founder Memory integration summary missing");
if (summary.systemIntegrations.vaultOperational !== true) throw new Error("Vault integration summary missing");
if (summary.systemIntegrations.founderDNAOperational !== true) throw new Error("Founder DNA integration summary missing");
if (summary.systemIntegrations.weeklyObjectiveOperational !== true) throw new Error("Weekly Objective integration summary missing");
if (summary.systemIntegrations.researchIntelligenceOperational !== true) throw new Error("Research integration summary missing");
if (summary.systemIntegrations.newsIntelligenceOperational !== true) throw new Error("News integration summary missing");
if (summary.systemIntegrations.publishingPipelineOperational !== true) throw new Error("Publishing pipeline should remain operational");

const hermesPending = reviews.getFounderReviewHermesBrief({ question: "Show my pending approvals." });
if (!hermesPending.pendingApprovals.length) throw new Error("Hermes pending approvals prep failed");
const hermesNeedsReview = reviews.getFounderReviewHermesBrief({ question: "What still needs my review?" });
if (!hermesNeedsReview.itemsNeedingReview.length) throw new Error("Hermes needs review prep failed");
const hermesApprove = reviews.getFounderReviewHermesBrief({ question: "Approve this draft.", reviewId: newsletterApproval.reviewId });
if (hermesApprove.recommendedAction !== "Approve" || hermesApprove.automaticApprovalExecuted !== false) throw new Error("Hermes approve prep failed");
const hermesReject = reviews.getFounderReviewHermesBrief({ question: "Reject this proposal.", reviewId: newsletterApproval.reviewId });
if (hermesReject.recommendedAction !== "Reject" || hermesReject.automaticRejectionExecuted !== false) throw new Error("Hermes reject prep failed");
if (hermesReject.published !== false || hermesReject.deployed !== false || hermesReject.indexed !== false) throw new Error("Hermes brief must not trigger public actions");

const deleted = reviews.deleteReviewPackage(newsletterApproval.reviewId);
if (deleted.reviewId !== newsletterApproval.reviewId) throw new Error("Delete review failed");
if (reviews.retrieveReviewPackage(newsletterApproval.reviewId) !== null) throw new Error("Deleted review should not be retrievable");

rmSync(tempDir, { recursive: true, force: true });
console.log("Founder Review & Approval System verification passed");
