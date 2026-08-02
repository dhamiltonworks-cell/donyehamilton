import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/founder-memory-engine.js",
  "src/app/api/personaos/founder-memory/summary/route.ts",
  "content/founder-intelligence/conversations.json",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing Founder Memory Engine file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-founder-memory-"));
const tempMemoryPath = join(tempDir, "conversations.json");
process.env.PERSONAOS_FOUNDER_MEMORY_PATH = tempMemoryPath;

const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);

const requiredExports = [
  "CONVERSATION_CATEGORIES",
  "CONVERSATION_VISIBILITY_LEVELS",
  "APPROVAL_STATUSES",
  "createConversation",
  "updateConversation",
  "deleteConversation",
  "searchConversations",
  "getConversation",
  "getRelatedConversations",
  "generateConversationSummary",
  "classifyConversation",
  "getFounderMemorySummary",
  "readFounderMemory",
];
for (const name of requiredExports) {
  if (!(name in memory)) throw new Error(`Founder Memory API missing export: ${name}`);
}

const requiredCategories = [
  "product_idea",
  "business_idea",
  "founder_story",
  "weekly_objective",
  "lesson_learned",
  "article_idea",
  "meeting_summary",
  "general_conversation",
];
for (const category of requiredCategories) {
  if (!memory.CONVERSATION_CATEGORIES.includes(category)) throw new Error(`Missing conversation category: ${category}`);
}
for (const visibility of ["private", "review", "public_approved"]) {
  if (!memory.CONVERSATION_VISIBILITY_LEVELS.includes(visibility)) throw new Error(`Missing conversation visibility: ${visibility}`);
}
for (const status of ["not_requested", "pending_review", "approved", "rejected"]) {
  if (!memory.APPROVAL_STATUSES.includes(status)) throw new Error(`Missing approval status: ${status}`);
}

const first = memory.createConversation({
  title: "PersonaOS weekly objective",
  content: "This week I want PersonaOS to explain why founder approval gates matter before publishing. It should connect to the AI personal branding article.",
  source: "manual_test",
  tags: ["personaos", "approval", "weekly"],
  relatedVaultEntryIds: ["fiv_manual_story"],
  relatedFounderDNAReferences: ["founderPhilosophy", "writingStyle"],
  relatedProducts: ["PersonaOS"],
  relatedArticles: ["how-ai-is-changing-personal-branding"],
  confidence: 0.91,
});

if (!first.id || !first.timestamp) throw new Error("Created conversation missing id/timestamp");
if (first.visibility !== "private") throw new Error("Conversations must default to private visibility");
if (first.founderApprovalStatus !== "not_requested") throw new Error("Founder approval should default to not_requested");
if (first.category !== "weekly_objective") throw new Error(`Expected weekly objective classification, got ${first.category}`);
if (!first.summary || first.summary.length < 20) throw new Error("Conversation summary was not generated");

const second = memory.createConversation({
  title: "Product idea for Vault dashboard",
  content: "A product idea: add a private dashboard card that shows recent article ideas, product ideas, and lessons learned without exposing full private conversations.",
  source: "manual_test",
  tags: ["dashboard", "product"],
  relatedConversationIds: [first.id],
  relatedProducts: ["PersonaOS"],
  confidence: 0.84,
});
if (second.category !== "product_idea") throw new Error(`Expected product idea classification, got ${second.category}`);

const third = memory.createConversation({
  title: "Lesson from approval systems",
  content: "Lesson learned: approval is not friction when the product is handling founder truth. It is trust infrastructure.",
  source: "manual_test",
  tags: ["lesson", "trust"],
  relatedConversationIds: [first.id, second.id],
  relatedProducts: ["PersonaOS"],
  founderApprovalStatus: "pending_review",
});
if (third.category !== "lesson_learned") throw new Error(`Expected lesson learned classification, got ${third.category}`);

const updated = memory.updateConversation(first.id, {
  tags: ["personaos", "approval", "weekly", "founder-memory"],
  relatedConversationIds: [second.id, third.id],
});
if (!updated.tags.includes("founder-memory")) throw new Error("Update did not persist tags");
if (!updated.relatedConversationIds.includes(third.id)) throw new Error("Update did not persist related conversation ids");

const keywordResults = memory.searchConversations({ keyword: "approval gates" });
if (keywordResults.length < 1) throw new Error("Keyword search failed");
const categoryResults = memory.searchConversations({ category: "product_idea" });
if (categoryResults.length !== 1 || categoryResults[0].id !== second.id) throw new Error("Category search failed");
const tagResults = memory.searchConversations({ tags: ["founder-memory"] });
if (tagResults.length !== 1 || tagResults[0].id !== first.id) throw new Error("Tag search failed");
const productResults = memory.searchConversations({ relatedProduct: "PersonaOS" });
if (productResults.length !== 3) throw new Error("Related product search failed");
const dateResults = memory.searchConversations({ from: "2000-01-01", to: "2999-01-01" });
if (dateResults.length !== 3) throw new Error("Date search failed");
const approvalResults = memory.searchConversations({ founderApprovalStatus: "pending_review" });
if (approvalResults.length !== 1 || approvalResults[0].id !== third.id) throw new Error("Approval status search failed");

const fetched = memory.getConversation(first.id);
if (!fetched || fetched.title !== first.title) throw new Error("Get conversation failed");

const relatedToFirst = memory.getRelatedConversations(first.id);
const relatedIds = relatedToFirst.map((entry) => entry.id).sort();
if (!relatedIds.includes(second.id) || !relatedIds.includes(third.id)) throw new Error("Related conversation lookup failed");

const manualSummary = memory.generateConversationSummary("Short sentence. Second sentence has more detail about the founder memory engine. Third sentence should not be required.");
if (!manualSummary.includes("Short sentence")) throw new Error("Manual summary generation failed");

const classifications = {
  product_idea: "Product idea: build a private dashboard",
  business_idea: "Business idea: package PersonaOS for founder teams",
  founder_story: "Founder story about building the first system",
  weekly_objective: "This week's objective is to improve content",
  lesson_learned: "Lesson learned from building approval gates",
  article_idea: "Article idea about founder memory",
  meeting_summary: "Meeting summary with action items",
  general_conversation: "Just a general conversation about the day",
};
for (const [expected, content] of Object.entries(classifications)) {
  const actual = memory.classifyConversation({ title: expected, content });
  if (actual !== expected) throw new Error(`Classification failed: expected ${expected}, got ${actual}`);
}

const summary = memory.getFounderMemorySummary();
if (summary.totalConversations !== 3) throw new Error("Summary totalConversations failed");
if (!summary.conversationsByCategory.some((item) => item.category === "product_idea" && item.count === 1)) throw new Error("Summary category counts failed");
if (!summary.articleIdeasDiscovered || !Array.isArray(summary.articleIdeasDiscovered)) throw new Error("Summary article ideas missing");
if (!summary.productIdeasDiscovered.some((item) => item.id === second.id)) throw new Error("Summary product ideas failed");
if (!summary.lessonsLearnedDiscovered.some((item) => item.id === third.id)) throw new Error("Summary lessons failed");
if (summary.privateByDefault !== true) throw new Error("Summary must expose private default safety");
if (summary.publicUseRequiresFounderApproval !== true) throw new Error("Summary must require Founder approval");
if (summary.automaticConversationCaptureEnabled !== false) throw new Error("Automatic conversation capture must remain disabled");

const removed = memory.deleteConversation(second.id);
if (!removed) throw new Error("Delete returned false");
if (memory.getConversation(second.id)) throw new Error("Delete did not remove conversation");
const firstAfterDelete = memory.getConversation(first.id);
if (firstAfterDelete.relatedConversationIds.includes(second.id)) throw new Error("Delete did not unlink related conversation ids");

const stored = memory.readFounderMemory();
if (stored.conversations.some((conversation) => conversation.visibility !== "private" && conversation.visibility !== "review" && conversation.visibility !== "public_approved")) {
  throw new Error("Invalid visibility stored");
}

rmSync(tempDir, { recursive: true, force: true });
console.log("Founder Memory Engine verification passed");
