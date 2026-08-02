import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/founder-intelligence-vault.js",
  "src/app/api/personaos/vault/summary/route.ts",
  "content/founder-intelligence/vault.json",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing Founder Intelligence Vault file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-vault-"));
const tempVaultPath = join(tempDir, "vault.json");
process.env.PERSONAOS_VAULT_PATH = tempVaultPath;

const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${Date.now()}`);

const requiredExports = [
  "KNOWLEDGE_CATEGORIES",
  "VISIBILITY_LEVELS",
  "createEntry",
  "updateEntry",
  "deleteEntry",
  "searchEntries",
  "getEntry",
  "getRelatedEntries",
  "getVaultSummary",
  "readVault",
];
for (const name of requiredExports) {
  if (!(name in vault)) throw new Error(`Vault API missing export: ${name}`);
}

const requiredCategories = [
  "founder_story",
  "lesson_learned",
  "product_idea",
  "business_idea",
  "product_history",
  "founder_goal",
  "founder_belief",
  "founder_quote",
  "weekly_objective",
  "meeting_summary",
  "voice_transcript",
  "future_article_idea",
];
for (const category of requiredCategories) {
  if (!vault.KNOWLEDGE_CATEGORIES.includes(category)) {
    throw new Error(`Missing required category: ${category}`);
  }
}

for (const visibility of ["private", "review", "public_approved"]) {
  if (!vault.VISIBILITY_LEVELS.includes(visibility)) {
    throw new Error(`Missing visibility level: ${visibility}`);
  }
}

const story = vault.createEntry({
  category: "founder_story",
  title: "First publishing pipeline lesson",
  content: "Building the first publishing pipeline proved approval gates protect founder trust.",
  tags: ["personaos", "approval"],
  relatedProducts: ["PersonaOS"],
  relatedArticles: ["how-ai-is-changing-personal-branding"],
  confidence: 0.94,
});

if (!story.id || !story.timestamp) throw new Error("Created entry missing id or timestamp");
if (story.visibility !== "private") throw new Error("Entries must default to private visibility");
if (story.category !== "founder_story") throw new Error("Created entry category mismatch");

const lesson = vault.createEntry({
  category: "lesson_learned",
  title: "Approval is infrastructure",
  content: "Approval should be designed into publishing systems, not added afterward.",
  tags: ["approval", "publishing"],
  relatedProducts: ["PersonaOS"],
  relatedEntryIds: [story.id],
});

const articleIdea = vault.createEntry({
  category: "future_article_idea",
  title: "Why approval is a feature",
  content: "A future Founder Journal about approval gates as product infrastructure.",
  tags: ["article", "approval"],
  relatedProducts: ["PersonaOS"],
  relatedEntryIds: [story.id, lesson.id],
  visibility: "review",
});

const updatedStory = vault.updateEntry(story.id, {
  tags: ["personaos", "approval", "founder-trust"],
  relatedEntryIds: [lesson.id, articleIdea.id],
});
if (!updatedStory.tags.includes("founder-trust")) throw new Error("Update did not persist tags");

const keywordResults = vault.searchEntries({ keyword: "approval gates" });
if (keywordResults.length < 2) throw new Error("Keyword search failed");

const categoryResults = vault.searchEntries({ category: "future_article_idea" });
if (categoryResults.length !== 1 || categoryResults[0].id !== articleIdea.id) throw new Error("Category search failed");

const tagResults = vault.searchEntries({ tags: ["founder-trust"] });
if (tagResults.length !== 1 || tagResults[0].id !== story.id) throw new Error("Tag search failed");

const productResults = vault.searchEntries({ relatedProduct: "PersonaOS" });
if (productResults.length !== 3) throw new Error("Related product search failed");

const dateResults = vault.searchEntries({ from: "2000-01-01", to: "2999-01-01" });
if (dateResults.length !== 3) throw new Error("Date search failed");

const relatedToStory = vault.getRelatedEntries(story.id);
const relatedIds = relatedToStory.map((entry) => entry.id).sort();
if (!relatedIds.includes(lesson.id) || !relatedIds.includes(articleIdea.id)) {
  throw new Error("Related entry lookup failed");
}

const fetched = vault.getEntry(story.id);
if (!fetched || fetched.title !== story.title) throw new Error("Get entry failed");

const summary = vault.getVaultSummary();
if (summary.totalEntries !== 3) throw new Error("Summary totalEntries failed");
if (!summary.categories.some((item) => item.category === "founder_story" && item.count === 1)) throw new Error("Summary categories failed");
if (!summary.recentIdeas.some((entry) => entry.id === articleIdea.id)) throw new Error("Summary recentIdeas failed");
if (!summary.recentLessons.some((entry) => entry.id === lesson.id)) throw new Error("Summary recentLessons failed");

const removed = vault.deleteEntry(lesson.id);
if (!removed) throw new Error("Delete returned false");
if (vault.getEntry(lesson.id)) throw new Error("Delete did not remove entry");
const storyAfterDelete = vault.getEntry(story.id);
if (storyAfterDelete.relatedEntryIds.includes(lesson.id)) throw new Error("Delete did not unlink related entry references");

const stored = vault.readVault();
if (stored.entries.some((entry) => entry.visibility !== "private" && entry.visibility !== "review" && entry.visibility !== "public_approved")) {
  throw new Error("Invalid visibility stored");
}

rmSync(tempDir, { recursive: true, force: true });
console.log("Founder Intelligence Vault verification passed");
