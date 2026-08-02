import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/founder-dna-profile.js",
  "src/app/api/personaos/founder-dna/summary/route.ts",
  "content/founder-intelligence/founder-dna.json",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing Founder DNA Profile file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-founder-dna-"));
const tempProfilePath = join(tempDir, "founder-dna.json");
process.env.PERSONAOS_FOUNDER_DNA_PATH = tempProfilePath;

const dna = await import(`../src/lib/founder-dna-profile.js?verify=${Date.now()}`);

const requiredExports = [
  "FOUNDER_DNA_FIELDS",
  "RECOMMENDED_FOUNDER_DNA_FIELDS",
  "getFounderDNA",
  "updateFounderDNA",
  "resetFounderDNA",
  "validateFounderDNA",
  "getFounderDNASummary",
  "getPublishingProfile",
  "getConversationProfile",
];
for (const name of requiredExports) {
  if (!(name in dna)) throw new Error(`Founder DNA API missing export: ${name}`);
}

const requiredFields = [
  "founderName",
  "publicBiography",
  "mission",
  "vision",
  "coreValues",
  "writingStyle",
  "communicationStyle",
  "brandVoice",
  "publicPositioning",
  "topicsToOwn",
  "topicsToAvoid",
  "preferredTerminology",
  "products",
  "companies",
  "longTermGoals",
  "areasOfExpertise",
  "founderPhilosophy",
  "preferredArticleTone",
  "preferredArticleLength",
  "preferredReadingLevel",
];
for (const field of requiredFields) {
  if (!dna.FOUNDER_DNA_FIELDS.includes(field)) throw new Error(`Missing Founder DNA field: ${field}`);
}

const initial = dna.getFounderDNA();
if (!initial.id || !initial.createdAt || !initial.updatedAt) throw new Error("Initial profile missing id/timestamps");
if (initial.visibility !== "private") throw new Error("Founder DNA must default to private visibility");
if (initial.safety?.publicUseRequiresFounderApproval !== true) throw new Error("Founder approval must be required for public use");
if (initial.safety?.publishingIntegrationEnabled !== false) throw new Error("Publishing integration must remain disabled");
if (initial.safety?.conversationCaptureEnabled !== false) throw new Error("Conversation capture must remain disabled");

const validationBefore = dna.validateFounderDNA();
if (validationBefore.valid !== false) throw new Error("Empty Founder DNA should not validate as complete");
if (!validationBefore.missingRecommendedFields.includes("founderName")) throw new Error("Validation should report missing founderName");

const updated = dna.updateFounderDNA({
  founderName: "Donye Hamilton",
  publicBiography: "Founder building PersonaOS and founder-led operating systems.",
  mission: "Help founders turn truth into systems without losing judgment.",
  vision: "A founder intelligence platform that remembers, recommends, and keeps the founder in control.",
  coreValues: ["Founder control", "Approval before public use", "Systems over noise"],
  writingStyle: "Direct, practical, founder-led, plain language.",
  communicationStyle: "Concise COO-style updates with clear next actions.",
  brandVoice: "Human, strategic, trustworthy, no hype.",
  publicPositioning: "Founder of PersonaOS and 4SCRN building AI operating infrastructure for founders.",
  topicsToOwn: ["PersonaOS", "founder intelligence", "AI operating systems", "personal branding systems"],
  topicsToAvoid: ["unsupported growth claims", "private customer details"],
  preferredTerminology: ["Founder Intelligence", "approval gate", "source of record", "operating layer"],
  products: ["PersonaOS", "4SCRN"],
  companies: ["DonyeHamilton.com"],
  longTermGoals: ["Build PersonaOS into the founder intelligence platform"],
  areasOfExpertise: ["AI systems", "content infrastructure", "founder operations"],
  founderPhilosophy: "The founder provides the truth. PersonaOS provides the system.",
  preferredArticleTone: "Founder-led, useful, clear, not corporate.",
  preferredArticleLength: "1200-2500 words depending on article type",
  preferredReadingLevel: "Accessible professional, roughly grade 8-10",
});

if (updated.visibility !== "private") throw new Error("Update must preserve private visibility by default");
if (updated.founderName !== "Donye Hamilton") throw new Error("Update did not persist founderName");
if (!updated.products.includes("PersonaOS")) throw new Error("Update did not persist products");

const validationAfter = dna.validateFounderDNA();
if (validationAfter.valid !== true) throw new Error("Completed Founder DNA should validate");
if (validationAfter.completionPercentage !== 100) throw new Error("Completed Founder DNA should be 100% complete");

const summary = dna.getFounderDNASummary();
if (summary.profileCompletionPercentage !== 100) throw new Error("Summary completion failed");
if (!summary.activeTopics.includes("PersonaOS")) throw new Error("Summary active topics failed");
if (!summary.activeProducts.includes("PersonaOS")) throw new Error("Summary active products failed");
if (summary.privateByDefault !== true) throw new Error("Summary must expose private default safety");
if (!summary.lastUpdated) throw new Error("Summary missing lastUpdated");

const publishingProfile = dna.getPublishingProfile();
for (const field of ["writingStyle", "founderTone", "positioning", "preferredArticleTone", "preferredArticleLength", "preferredReadingLevel"]) {
  if (!(field in publishingProfile)) throw new Error(`Publishing profile missing ${field}`);
}
if (publishingProfile.publicUseRequiresFounderApproval !== true) throw new Error("Publishing profile must require founder approval");

const conversationProfile = dna.getConversationProfile();
for (const field of ["founderName", "communicationStyle", "brandVoice", "preferredTerminology", "topicsToAvoid", "founderPhilosophy"]) {
  if (!(field in conversationProfile)) throw new Error(`Conversation profile missing ${field}`);
}
if (conversationProfile.conversationCaptureEnabled !== false) throw new Error("Conversation capture must remain disabled");

const partial = dna.updateFounderDNA({ mission: "Updated mission" });
if (partial.founderName !== "Donye Hamilton") throw new Error("Partial update should preserve existing fields");
if (partial.mission !== "Updated mission") throw new Error("Partial update failed");

const reset = dna.resetFounderDNA({ development: true });
if (reset.founderName !== "") throw new Error("Development reset did not clear profile");
try {
  dna.resetFounderDNA();
  throw new Error("Reset without development flag should fail");
} catch (error) {
  if (!String(error.message).includes("development")) throw error;
}

rmSync(tempDir, { recursive: true, force: true });
console.log("Founder DNA Profile verification passed");
