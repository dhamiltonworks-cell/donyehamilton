import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/hermes-founder-assistant.js",
  "src/app/api/personaos/hermes-founder-assistant/summary/route.ts",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing Hermes Founder Assistant file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-founder-assistant-"));
process.env.PERSONAOS_FOUNDER_MEMORY_PATH = join(tempDir, "conversations.json");
process.env.PERSONAOS_VAULT_PATH = join(tempDir, "vault.json");
process.env.PERSONAOS_FOUNDER_DNA_PATH = join(tempDir, "founder-dna.json");

const assistant = await import(`../src/lib/hermes-founder-assistant.js?verify=${Date.now()}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);
const vault = await import(`../src/lib/founder-intelligence-vault.js?verify=${Date.now()}`);
const dna = await import(`../src/lib/founder-dna-profile.js?verify=${Date.now()}`);

const requiredExports = [
  "ASSISTANT_ACTIONS",
  "prepareManualSave",
  "confirmManualSave",
  "saveConversationWithConfirmation",
  "retrieveConversation",
  "searchFounderConversations",
  "retrieveVaultEntry",
  "searchFounderVault",
  "retrieveFounderDNASummary",
  "showRecentIdeas",
  "showRecentLessons",
  "showWeeklyObjectives",
  "summarizeFounderWork",
  "getHermesFounderAssistantSummary",
  "executeFounderAssistantAction",
];
for (const name of requiredExports) {
  if (!(name in assistant)) throw new Error(`Hermes Founder Assistant API missing export: ${name}`);
}

for (const action of [
  "remember_this",
  "find_my_idea_about",
  "show_my_recent_ideas",
  "show_my_recent_lessons",
  "show_my_weekly_objectives",
  "search_my_founder_vault",
  "summarize_what_ive_been_working_on",
]) {
  if (!assistant.ASSISTANT_ACTIONS.includes(action)) throw new Error(`Missing assistant action: ${action}`);
}

const initialSummary = assistant.getHermesFounderAssistantSummary();
if (initialSummary.totalSavedConversations !== 0) throw new Error("Initial assistant summary should have zero saved conversations");
if (initialSummary.privateByDefault !== true) throw new Error("Assistant summary must be private by default");
if (initialSummary.requiresFounderConfirmationBeforeWrite !== true) throw new Error("Assistant must require confirmation before writes");
if (initialSummary.publishingIntegrationEnabled !== false) throw new Error("Assistant must not enable publishing integration");
if (initialSummary.automaticConversationCaptureEnabled !== false) throw new Error("Assistant must not enable automatic capture");

const prepared = assistant.prepareManualSave({
  title: "Remember this PersonaOS lesson",
  content: "Remember this. Lesson learned: approval gates make founder intelligence safer because private thoughts do not become public automatically.",
  source: "manual_hermes_test",
  tags: ["approval", "personaos"],
  relatedFounderDNAReferences: ["founderPhilosophy"],
  relatedProducts: ["PersonaOS"],
  relatedArticles: ["how-ai-is-changing-personal-branding"],
});
if (!prepared.confirmationRequired) throw new Error("Manual save preparation must require confirmation");
if (prepared.status !== "pending_confirmation") throw new Error("Manual save preparation should be pending confirmation");
if (!prepared.preview?.summary) throw new Error("Manual save preview missing summary");
if (memory.searchConversations({ keyword: "approval gates" }).length !== 0) throw new Error("Prepare manual save must not write conversation");

try {
  assistant.confirmManualSave(prepared, { confirmed: false });
  throw new Error("Unconfirmed manual save should fail");
} catch (error) {
  if (!String(error.message).includes("confirmation")) throw error;
}

const saved = assistant.confirmManualSave(prepared, { confirmed: true });
if (!saved.id) throw new Error("Confirmed manual save did not create conversation");
if (saved.visibility !== "private") throw new Error("Saved conversation must remain private");
if (saved.founderApprovalStatus !== "not_requested") throw new Error("Saved conversation must not be public-approved by default");

const weekly = assistant.saveConversationWithConfirmation({
  confirmed: true,
  title: "Weekly objective for PersonaOS",
  content: "This week's objective is to organize the Founder Assistant layer and keep it manual-only.",
  source: "manual_hermes_test",
  tags: ["weekly"],
  relatedProducts: ["PersonaOS"],
});
if (weekly.category !== "weekly_objective") throw new Error("Confirmed helper save failed classification");

const productIdea = memory.createConversation({
  title: "Product idea for assistant dashboard",
  content: "Product idea: show founder assistant command summaries without exposing private conversation text.",
  source: "seed",
  tags: ["assistant", "dashboard"],
  relatedProducts: ["PersonaOS"],
});
const businessIdea = memory.createConversation({
  title: "Business idea for founder teams",
  content: "Business idea: package PersonaOS as a private founder intelligence assistant for small founder teams.",
  source: "seed",
  tags: ["business"],
  relatedProducts: ["PersonaOS"],
});
const story = vault.createEntry({
  category: "founder_story",
  title: "Founder approval gate story",
  content: "A private founder story about treating approval as product infrastructure.",
  tags: ["approval", "founder"],
  relatedProducts: ["PersonaOS"],
});
const vaultProductIdea = vault.createEntry({
  category: "product_idea",
  title: "Assistant command router",
  content: "Build a safe command router for Hermes to access Founder Memory, Vault, and Founder DNA.",
  tags: ["assistant", "commands"],
  relatedProducts: ["PersonaOS"],
});
dna.updateFounderDNA({
  founderName: "Donye Hamilton",
  mission: "Build private founder intelligence infrastructure.",
  topicsToOwn: ["PersonaOS", "Founder Intelligence"],
  products: ["PersonaOS", "4SCRN"],
  founderPhilosophy: "The founder provides the truth. PersonaOS provides the system.",
});

const retrieved = assistant.retrieveConversation(saved.id);
if (!retrieved || retrieved.id !== saved.id) throw new Error("Retrieve conversation failed");
const conversationSearch = assistant.searchFounderConversations({ keyword: "assistant", relatedProduct: "PersonaOS" });
if (conversationSearch.length < 1) throw new Error("Search conversations workflow failed");
const retrievedVault = assistant.retrieveVaultEntry(story.id);
if (!retrievedVault || retrievedVault.id !== story.id) throw new Error("Retrieve Vault entry failed");
const vaultSearch = assistant.searchFounderVault({ keyword: "assistant", relatedProduct: "PersonaOS" });
if (vaultSearch.length !== 1 || vaultSearch[0].id !== vaultProductIdea.id) throw new Error("Search Vault workflow failed");
const dnaSummary = assistant.retrieveFounderDNASummary();
if (!dnaSummary.activeProducts.includes("PersonaOS")) throw new Error("Founder DNA summary integration failed");

const recentIdeas = assistant.showRecentIdeas();
if (recentIdeas.totalProductIdeas < 1 || recentIdeas.totalBusinessIdeas < 1) throw new Error("Recent ideas action failed");
if (recentIdeas.items.some((item) => "content" in item)) throw new Error("Recent ideas must not expose private content");
const recentLessons = assistant.showRecentLessons();
if (recentLessons.totalLessonsLearned < 1) throw new Error("Recent lessons action failed");
const weeklyObjectives = assistant.showWeeklyObjectives();
if (weeklyObjectives.totalWeeklyObjectives < 1) throw new Error("Weekly objectives action failed");

const workSummary = assistant.summarizeFounderWork();
if (workSummary.totalSavedConversations < 4) throw new Error("Work summary conversation count failed");
if (workSummary.totalProductIdeas < 1) throw new Error("Work summary product idea count failed");
if (workSummary.recentlyAddedEntries.some((item) => "content" in item)) throw new Error("Work summary must not expose private content");

const actionFind = assistant.executeFounderAssistantAction("find_my_idea_about", { keyword: "dashboard" });
if (actionFind.items.length < 1) throw new Error("Action find_my_idea_about failed");
const actionVault = assistant.executeFounderAssistantAction("search_my_founder_vault", { keyword: "approval" });
if (actionVault.items.length < 1) throw new Error("Action search_my_founder_vault failed");
const actionSummary = assistant.executeFounderAssistantAction("summarize_what_ive_been_working_on", {});
if (actionSummary.totalSavedConversations < 4) throw new Error("Action summarize failed");
const actionRememberPrepared = assistant.executeFounderAssistantAction("remember_this", { title: "Pending memory", content: "Remember this pending item." });
if (actionRememberPrepared.status !== "pending_confirmation") throw new Error("Action remember_this must prepare, not save automatically");

const finalSummary = assistant.getHermesFounderAssistantSummary();
if (finalSummary.totalSavedConversations < 4) throw new Error("Assistant summary total saved conversations failed");
if (finalSummary.totalFounderStories < 1) throw new Error("Assistant summary founder story count failed");
if (finalSummary.totalProductIdeas < 1) throw new Error("Assistant summary product idea count failed");
if (finalSummary.totalBusinessIdeas < 1) throw new Error("Assistant summary business idea count failed");
if (finalSummary.totalLessonsLearned < 1) throw new Error("Assistant summary lesson count failed");
if (finalSummary.totalWeeklyObjectives < 1) throw new Error("Assistant summary weekly objective count failed");
if (finalSummary.recentlyAddedEntries.some((item) => "content" in item)) throw new Error("Assistant dashboard summary must not expose private content");

rmSync(tempDir, { recursive: true, force: true });
console.log("Hermes Founder Assistant verification passed");
