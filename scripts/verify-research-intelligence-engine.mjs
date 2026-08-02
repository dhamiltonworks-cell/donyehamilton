import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/research-intelligence-engine.js",
  "content/research-intelligence/research-packages.json",
  "src/app/api/personaos/research-intelligence/summary/route.ts",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing Research Intelligence Engine file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-research-intelligence-"));
process.env.PERSONAOS_RESEARCH_PATH = join(tempDir, "research-packages.json");

const research = await import(`../src/lib/research-intelligence-engine.js?verify=${Date.now()}`);

const requiredExports = [
  "SOURCE_TIERS",
  "DEFAULT_RESEARCH_SOURCE_REGISTRY",
  "VERIFICATION_STATUSES",
  "createResearchPackage",
  "retrieveResearchPackage",
  "searchResearchPackages",
  "deleteResearchPackage",
  "updateResearchPackage",
  "generateResearchSummary",
  "evaluateTrustScore",
  "getResearchSourceRegistry",
  "getResearchIntelligenceSummary",
  "readResearchStore",
];
for (const name of requiredExports) {
  if (!(name in research)) throw new Error(`Research Intelligence API missing export: ${name}`);
}

for (const tier of ["tier_1", "tier_2", "tier_3", "tier_4"]) {
  if (!research.SOURCE_TIERS[tier]) throw new Error(`Missing source tier: ${tier}`);
}
if (research.SOURCE_TIERS.tier_4.canBePrimaryFactualSource !== false) {
  throw new Error("Tier 4 sources must never be primary factual sources");
}

const registry = research.getResearchSourceRegistry();
if (registry.length < 8) throw new Error("Research source registry should include trusted default sources");
if (!registry.some((source) => source.tier === "tier_1" && source.category.includes("official"))) {
  throw new Error("Registry missing Tier 1 official sources");
}
if (!registry.some((source) => source.tier === "tier_2" && source.name === "Reuters")) {
  throw new Error("Registry missing Tier 2 Reuters source");
}
if (!registry.some((source) => source.tier === "tier_4" && source.name === "Reddit")) {
  throw new Error("Registry missing Tier 4 community source");
}

const initial = research.getResearchIntelligenceSummary();
if (initial.totalResearchPackages !== 0) throw new Error("Initial research summary should be empty");
if (initial.privateByDefault !== true) throw new Error("Research summary must be private by default");
if (initial.publicUseRequiresFounderApproval !== true) throw new Error("Founder approval must be required before public use");
if (initial.autonomousWebResearchEnabled !== false) throw new Error("Autonomous web research must be disabled");
if (initial.newsIntelligenceEnabled !== false) throw new Error("News Intelligence must be disabled");
if (initial.articleGenerationEnabled !== false) throw new Error("Article generation must be disabled");
if (initial.researchContentExposedPublicly !== false) throw new Error("Research content must not be public");

const verifiedPackage = research.createResearchPackage({
  topic: "PersonaOS private founder intelligence",
  sources: [
    {
      name: "Official PersonaOS Documentation",
      tier: "tier_1",
      url: "https://example.com/docs/personaos",
      publicationDate: "2026-08-01",
      extractedSummary: "Official documentation describes private founder intelligence workflows.",
      suggestedCitation: "Official PersonaOS Documentation",
    },
    {
      name: "Reuters",
      tier: "tier_2",
      url: "https://www.reuters.com/technology/example",
      publicationDate: "2026-08-01",
      extractedSummary: "High-authority reporting confirms demand for trusted AI workflow governance.",
      suggestedCitation: "Reuters technology report",
    },
    {
      name: "Academic publication",
      tier: "tier_1",
      url: "https://arxiv.org/abs/0000.00000",
      publicationDate: "2026-07-28",
      extractedSummary: "Academic source supports deterministic trust scoring in research systems.",
      suggestedCitation: "Academic publication",
    },
  ],
  tags: ["personaos", "trust"],
  relatedProducts: ["PersonaOS"],
  relatedArticles: ["how-ai-is-changing-personal-branding"],
});
if (!verifiedPackage.id) throw new Error("Research package missing ID");
if (verifiedPackage.visibility !== "private") throw new Error("Research package must be private by default");
if (verifiedPackage.publicUseRequiresFounderApproval !== true) throw new Error("Research package must require Founder approval");
if (verifiedPackage.verificationStatus !== "verified") throw new Error(`Expected verified status, got ${verifiedPackage.verificationStatus}`);
if (verifiedPackage.confidenceScore < 0.8) throw new Error("Verified package confidence score should be high");
if (verifiedPackage.suggestedCitations.length !== 3) throw new Error("Suggested citations should be collected from sources");

const reviewPackage = research.createResearchPackage({
  topic: "Forum reaction to founder AI tools",
  sources: [
    {
      name: "Reddit",
      tier: "tier_4",
      url: "https://www.reddit.com/r/example/comments/123",
      publicationDate: "2025-01-01",
      extractedSummary: "Community discussion provides context but not primary factual proof.",
    },
  ],
  conflictingClaims: ["Some community comments conflict about whether founders want automation."],
  tags: ["community"],
});
if (reviewPackage.verificationStatus !== "requires_review") throw new Error("Tier 4/conflicting package should require review");
if (reviewPackage.confidenceScore >= verifiedPackage.confidenceScore) throw new Error("Tier 4 package should score below verified package");
if (reviewPackage.primaryFactualSourceAllowed !== false) throw new Error("Tier 4-only package cannot be primary factual source");

const stalePackage = research.createResearchPackage({
  topic: "Old AI branding claim",
  sources: [
    {
      name: "Industry Expert Blog",
      tier: "tier_3",
      url: "https://example.com/expert/old-ai-branding",
      publicationDate: "2020-01-01",
      extractedSummary: "Old expert context about AI branding.",
    },
  ],
  tags: ["branding"],
});
if (stalePackage.confidenceScore >= verifiedPackage.confidenceScore) throw new Error("Stale package should score below fresh verified package");

const retrieved = research.retrieveResearchPackage(verifiedPackage.id);
if (!retrieved || retrieved.id !== verifiedPackage.id) throw new Error("Retrieve Research Package failed");

const updated = research.updateResearchPackage(verifiedPackage.id, {
  topic: "PersonaOS verified private founder intelligence",
  tags: ["personaos", "trust", "verified"],
});
if (!updated.topic.includes("verified")) throw new Error("Update Research Package failed");
if (!updated.tags.includes("verified")) throw new Error("Updated tags missing");

const keywordSearch = research.searchResearchPackages({ keyword: "founder intelligence" });
if (!keywordSearch.some((pkg) => pkg.id === verifiedPackage.id)) throw new Error("Keyword search failed");
const tagSearch = research.searchResearchPackages({ tag: "community" });
if (!tagSearch.some((pkg) => pkg.id === reviewPackage.id)) throw new Error("Tag search failed");
const statusSearch = research.searchResearchPackages({ verificationStatus: "verified" });
if (!statusSearch.some((pkg) => pkg.id === verifiedPackage.id)) throw new Error("Verification status search failed");
const productSearch = research.searchResearchPackages({ relatedProduct: "PersonaOS" });
if (!productSearch.some((pkg) => pkg.id === verifiedPackage.id)) throw new Error("Related product search failed");
const tierSearch = research.searchResearchPackages({ sourceTier: "tier_4" });
if (!tierSearch.some((pkg) => pkg.id === reviewPackage.id)) throw new Error("Source tier search failed");

const generatedSummary = research.generateResearchSummary(updated);
if (!generatedSummary.includes("PersonaOS verified private founder intelligence")) throw new Error("Generate Research Summary missing topic");
if (!generatedSummary.includes("verified")) throw new Error("Generate Research Summary missing verification status");

const trustEvaluation = research.evaluateTrustScore({
  sources: updated.sources,
  conflictingClaims: updated.conflictingClaims,
});
if (trustEvaluation.score !== updated.confidenceScore) throw new Error("Trust scoring should be deterministic and stored on package");
if (trustEvaluation.factors.duplicateConfirmationAcrossSources !== true) throw new Error("Trust evaluation should detect duplicate confirmation across sources");
if (trustEvaluation.factors.missingVerification !== false) throw new Error("Verified package should not be missing verification");

const summary = research.getResearchIntelligenceSummary();
if (summary.totalResearchPackages !== 3) throw new Error("Dashboard total research packages incorrect");
if (summary.verifiedPackages !== 1) throw new Error("Verified package count incorrect");
if (summary.packagesRequiringReview < 2) throw new Error("Packages requiring review count incorrect");
if (!summary.topResearchedTopics.some((item) => item.topic.includes("PersonaOS"))) throw new Error("Top researched topics missing PersonaOS topic");
if (summary.trustedSourceCount < 3) throw new Error("Trusted source count should include Tier 1-3 sources");
if (summary.recentPackages.some((item) => "sources" in item || "conflictingClaims" in item)) throw new Error("Dashboard summary must not expose private research content");

const deleted = research.deleteResearchPackage(stalePackage.id);
if (deleted.id !== stalePackage.id) throw new Error("Delete Research Package failed");
if (research.retrieveResearchPackage(stalePackage.id) !== null) throw new Error("Deleted package should not be retrievable");

rmSync(tempDir, { recursive: true, force: true });
console.log("Research Intelligence Engine verification passed");
