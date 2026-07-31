#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const knowledgeDir = join(root, "content", "knowledge");
const generatedAt = process.env.KNOWLEDGE_ENGINE_DATE || "2026-07-31";

const categories = [
  "Donye Hamilton",
  "4SCRN",
  "Hermes",
  "PersonaOS",
  "AI",
  "SEO",
  "Entrepreneurship",
  "Marketing",
  "Technology",
  "Personal Branding",
];

function slugify(value) {
  return String(value).toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function entry(title, summary, detailedDescription, category, tags, relatedEntities, confidenceLevel, verificationStatus, sourceReferences) {
  return {
    id: slugify(title),
    title,
    summary,
    detailedDescription,
    category,
    tags,
    relatedEntities,
    confidenceLevel,
    verificationStatus,
    sourceReferences,
    lastUpdated: generatedAt,
  };
}

function stableWriteJson(fileName, data) {
  writeFileSync(join(knowledgeDir, fileName), `${JSON.stringify(data, null, 2)}\n`);
}

function countBy(items, field) {
  return items.reduce((counts, item) => {
    const value = item[field] ?? "Unknown";
    counts[value] = (counts[value] ?? 0) + 1;
    return counts;
  }, {});
}

function buildKnowledgeEntries() {
  return [
    entry(
      "Donye Hamilton Founder Identity",
      "Donye Hamilton is the canonical founder identity for DonyeHamilton.com content.",
      "Use Donye Hamilton as the authoritative founder reference for biography, mission, companies, products, writing voice, and founder-led opinions. Specific achievement claims require founder approval or source verification before publication.",
      "Donye Hamilton",
      ["founder", "biography", "personal brand"],
      ["4SCRN", "Hermes", "PersonaOS", "DonyeHamilton.com"],
      "medium",
      "Needs verification",
      ["internal:founder-profile"]
    ),
    entry(
      "4SCRN Product Positioning",
      "4SCRN is positioned as a multi-screen desktop workspace for focused browsing and multitasking.",
      "4SCRN should be described around four independent browser panels, focus workflows, sports/trading/research/productivity use cases, and future roadmap ideas only when those roadmap details are approved.",
      "4SCRN",
      ["4scrn", "multi-screen", "desktop workspace"],
      ["Donye Hamilton", "Hermes"],
      "high",
      "Verified",
      ["official:4scrn.com", "internal:brand-knowledge"]
    ),
    entry(
      "Hermes Content Operations Role",
      "Hermes supports content strategy, research, editorial reports, and approval-gated workflows.",
      "For DonyeHamilton.com, Hermes should be framed as an operational content and research layer that helps plan, verify, and package content. It should not be described as autonomously publishing without founder approval.",
      "Hermes",
      ["Hermes", "content operations", "approval-gated"],
      ["Content Engine", "Knowledge Engine", "PersonaOS"],
      "high",
      "Verified",
      ["internal:content-engine", "internal:editorial-intelligence"]
    ),
    entry(
      "PersonaOS Platform Direction",
      "PersonaOS is the future reusable platform direction for client-specific AI operating systems.",
      "PersonaOS should be treated as future platform positioning unless a launch, product page, or client deployment is verified. Content can explain the vision, but should separate prediction from shipped facts.",
      "PersonaOS",
      ["personaos", "platform", "future"],
      ["Hermes", "Donye Hamilton"],
      "medium",
      "Needs verification",
      ["internal:mission"]
    ),
    entry(
      "AI Agents Need Operating Context",
      "AI agents are strongest when connected to real workflows, source discipline, approvals, and verification.",
      "This is a founder point of view for AI writing: avoid hype, explain workflow design, and show how agents become useful through memory, tools, research, and quality gates.",
      "AI",
      ["AI agents", "workflow", "verification"],
      ["Hermes", "PersonaOS", "Knowledge Engine"],
      "medium",
      "Founder opinion",
      ["internal:founder-view"]
    ),
    entry(
      "SEO Source Of Record Strategy",
      "DonyeHamilton.com should operate as the canonical source of record for founder-led long-form content.",
      "SEO content should start from search intent, approved knowledge, internal links, external citations, frontmatter validation, and founder review before any article is published.",
      "SEO",
      ["SEO", "source of record", "content strategy"],
      ["DonyeHamilton.com", "Content Engine", "Knowledge Engine"],
      "high",
      "Verified",
      ["internal:content-engine", "internal:editorial-intelligence"]
    ),
    entry(
      "Entrepreneurship Systems Belief",
      "Founder-led companies compound when knowledge, execution, distribution, and learning are systemized.",
      "This should be framed as Donye's entrepreneurial perspective unless backed by external research. It connects content, software, AI operations, and personal brand building.",
      "Entrepreneurship",
      ["founder-led", "systems", "execution"],
      ["Donye Hamilton", "Hermes", "4SCRN"],
      "medium",
      "Founder opinion",
      ["internal:founder-profile"]
    ),
    entry(
      "Human Marketing Voice",
      "Marketing copy should be human, casual, direct, useful, and free of generic AI tone.",
      "For founder content and 4SCRN marketing, prefer natural language, short sections, clear claims, and no unsupported hype. Avoid dense paragraphs and over-polished corporate phrasing.",
      "Marketing",
      ["voice", "copy", "brand"],
      ["Donye Hamilton", "4SCRN", "Personal Branding"],
      "high",
      "Verified",
      ["internal:writing-preferences"]
    ),
    entry(
      "Technology Writing Lens",
      "Technology content should explain how software changes real work for founders and operators.",
      "DonyeHamilton.com technology articles should connect AI, software, automation, and content systems back to practical founder operations and decision-making.",
      "Technology",
      ["software", "automation", "operator systems"],
      ["Hermes", "PersonaOS", "Content Engine"],
      "medium",
      "Founder opinion",
      ["internal:founder-view"]
    ),
    entry(
      "Personal Brand Consistency",
      "DonyeHamilton.com should present Donye as a builder, founder, and operator with practical lessons.",
      "Personal branding content should connect biography, projects, products, beliefs, and lessons while avoiding unsupported exaggeration. Founder stories should be reused consistently across articles.",
      "Personal Branding",
      ["personal brand", "founder story", "authority"],
      ["Donye Hamilton", "DonyeHamilton.com"],
      "medium",
      "Needs verification",
      ["internal:founder-profile"]
    ),
  ];
}

function buildFounderProfile() {
  return {
    schemaVersion: 1,
    generatedAt,
    name: "Donye Hamilton",
    biography: "Donye Hamilton is a founder and builder focused on 4SCRN, Hermes, AI operations, content systems, and practical technology. Public biography details should be founder-approved before publication.",
    timeline: [
      { period: "Current", event: "Building 4SCRN and Hermes as founder-led product and operational systems.", verificationStatus: "Needs verification" },
      { period: "Current", event: "Building DonyeHamilton.com into a canonical source of record for founder-led writing.", verificationStatus: "Verified" },
      { period: "Future", event: "Extending reusable Hermes patterns toward PersonaOS for client-specific AI operating systems.", verificationStatus: "Founder opinion" },
    ],
    companies: ["4SCRN", "Abraxas Innovations"],
    products: ["4SCRN", "Hermes", "PersonaOS"],
    projects: ["DonyeHamilton.com Content Engine", "Editorial Intelligence Engine", "Knowledge & Research Engine", "4SCRN Growth Engine"],
    skills: ["founder operations", "AI workflows", "content strategy", "SEO", "marketing", "software systems", "automation"],
    mission: "Build practical AI and software systems that help founders operate, create, learn, and grow with more leverage.",
    writingStyle: ["natural", "clear", "founder-led", "direct", "educational", "short paragraphs", "no AI tone"],
    coreBeliefs: ["AI should support real workflows.", "Publishing needs approval gates.", "Founder knowledge should compound into reusable systems.", "Marketing should sound human."],
    frequentlyDiscussedTopics: ["AI agents", "4SCRN", "Hermes", "PersonaOS", "SEO", "entrepreneurship", "personal branding", "technology operations"],
    preferredTerminology: ["4SCRN", "Hermes", "PersonaOS", "Content Engine", "Editorial Intelligence Engine", "Knowledge Engine", "Founder Review", "approval-gated", "source of record"],
    achievements: [],
    milestones: ["Phase 2 approval-gated content workflow", "Phase 3 flagship AI personal branding pillar draft", "Phase 4 Editorial Intelligence Engine", "Phase 5 Knowledge & Research Engine"],
    futureGoals: ["Use DonyeHamilton.com as a durable source of record", "Power future PersonaOS clients with reusable knowledge foundations"],
    writingPreferences: ["separate facts from opinion", "mark unsupported claims", "keep drafts approval-gated", "avoid dense corporate language", "use founder-specific examples"],
  };
}

function buildEntityGraph() {
  return {
    schemaVersion: 1,
    generatedAt,
    nodes: ["Donye Hamilton", "4SCRN", "Hermes", "PersonaOS", "DonyeHamilton.com", "Content Engine", "Editorial Intelligence Engine", "Knowledge Engine", "Articles", "Keywords", "Categories", "Topics", "Events"].sort(),
    relationships: [
      { subject: "Donye Hamilton", predicate: "founded", object: "4SCRN", confidence: "medium", verificationStatus: "Needs verification" },
      { subject: "Donye Hamilton", predicate: "writes_on", object: "DonyeHamilton.com", confidence: "medium", verificationStatus: "Needs verification" },
      { subject: "Content Engine", predicate: "manages", object: "Articles", confidence: "high", verificationStatus: "Verified" },
      { subject: "Editorial Intelligence Engine", predicate: "plans", object: "Articles", confidence: "high", verificationStatus: "Verified" },
      { subject: "Knowledge Engine", predicate: "verifies", object: "Articles", confidence: "high", verificationStatus: "Verified" },
      { subject: "Hermes", predicate: "powers", object: "PersonaOS", confidence: "medium", verificationStatus: "Founder opinion" },
      { subject: "4SCRN", predicate: "connects_to_topic", object: "Technology", confidence: "medium", verificationStatus: "Verified" },
    ],
    queryableRelationshipFields: ["subject", "predicate", "object", "confidence", "verificationStatus"],
  };
}

function buildSources() {
  return {
    schemaVersion: 1,
    generatedAt,
    sources: [
      { id: "official-4scrn", title: "4SCRN Official Website", organization: "4SCRN", url: "https://www.4scrn.com", publicationDate: "", lastVerified: generatedAt, topics: ["4SCRN", "product"], reliabilityRating: "high", sourceType: "Official documentation" },
      { id: "internal-founder-profile", title: "Founder Profile Internal Knowledge", organization: "DonyeHamilton.com Content Engine", url: "internal://founder-profile", publicationDate: "", lastVerified: generatedAt, topics: ["Donye Hamilton", "founder"], reliabilityRating: "medium", sourceType: "Internal knowledge" },
      { id: "internal-editorial-intelligence", title: "Editorial Intelligence Engine Reports", organization: "DonyeHamilton.com Content Engine", url: "internal://content/reports", publicationDate: generatedAt, lastVerified: generatedAt, topics: ["SEO", "content", "editorial"], reliabilityRating: "high", sourceType: "Internal knowledge" },
      { id: "google-search-central", title: "Google Search Central Documentation", organization: "Google", url: "https://developers.google.com/search/docs", publicationDate: "", lastVerified: "", topics: ["SEO", "search"], reliabilityRating: "high", sourceType: "Official documentation" },
      { id: "nist-ai-risk", title: "AI Risk Management Framework", organization: "NIST", url: "https://www.nist.gov/itl/ai-risk-management-framework", publicationDate: "", lastVerified: "", topics: ["AI", "risk", "governance"], reliabilityRating: "high", sourceType: "Government" },
    ],
  };
}

function buildResearchQueue() {
  return {
    schemaVersion: 1,
    generatedAt,
    questions: [
      { id: "verify-founder-biography", question: "Which biography details are founder-approved for public DonyeHamilton.com articles?", topic: "Donye Hamilton", priority: "high", status: "open", reason: "Avoid unsupported biography claims." },
      { id: "verify-personaos-public-status", question: "What public wording should describe PersonaOS current status?", topic: "PersonaOS", priority: "high", status: "open", reason: "Prevent future-platform claims from sounding launched prematurely." },
      { id: "verify-4scrn-metrics", question: "Which 4SCRN usage, download, or customer metrics may be cited?", topic: "4SCRN", priority: "medium", status: "open", reason: "Quantitative marketing claims need proof." },
      { id: "seo-ai-statistics", question: "Which current AI/search/SEO statistics should support future articles?", topic: "SEO", priority: "medium", status: "open", reason: "External stats must be current before publication." },
    ],
  };
}

function buildVerificationReport(entries) {
  const claims = entries.map((item) => ({
    claim: item.summary,
    status: item.verificationStatus,
    confidence: item.confidenceLevel,
    sourceReferences: item.sourceReferences,
  }));
  return {
    schemaVersion: 1,
    generatedAt,
    claimCategories: ["Verified", "Needs verification", "Founder opinion", "Prediction", "Marketing statement"],
    claims,
    summary: countBy(claims, "status"),
  };
}

function buildKnowledgeSummary(entries, founderProfile, graph, sources, queue, verification) {
  return {
    schemaVersion: 1,
    generatedAt,
    subsystem: "Knowledge & Research Engine",
    entryCount: entries.length,
    categories,
    founderProfileReady: Boolean(founderProfile.name && founderProfile.writingStyle?.length),
    relationshipCount: graph.relationships.length,
    sourceCount: sources.sources.length,
    researchQueueCount: queue.questions.length,
    verificationCounts: verification.summary,
    contentIntegration: {
      reuseApprovedFounderKnowledge: true,
      reuseApprovedTerminology: true,
      suggestInternalLinks: true,
      reuseVerifiedFacts: true,
      reuseApprovedCitations: true,
      avoidContradictoryInformation: true,
      preserveWritingConsistency: true,
      publishAutomatically: false,
    },
  };
}

function buildReports() {
  mkdirSync(knowledgeDir, { recursive: true });
  const entries = buildKnowledgeEntries();
  const founderProfile = buildFounderProfile();
  const graph = buildEntityGraph();
  const sources = buildSources();
  const queue = buildResearchQueue();
  const verification = buildVerificationReport(entries);
  const summary = buildKnowledgeSummary(entries, founderProfile, graph, sources, queue, verification);
  const knowledgeBase = {
    schemaVersion: 1,
    generatedAt,
    subsystem: "Knowledge & Research Engine",
    policy: {
      reusableIndependentFromArticles: true,
      approvalRequiredBeforePublishing: true,
      separateVerifiedFactOpinionPredictionMarketing: true,
      neverOverwriteArticlesAutomatically: true,
    },
    categories,
    entries,
  };
  const reports = {
    "knowledge-base.json": knowledgeBase,
    "founder-profile.json": founderProfile,
    "entity-graph.json": graph,
    "source-library.json": sources,
    "research-queue.json": queue,
    "verification-report.json": verification,
    "knowledge-summary.json": summary,
  };
  for (const [file, data] of Object.entries(reports)) stableWriteJson(file, data);
  return reports;
}

function main() {
  const reports = buildReports();
  console.log(`Knowledge Engine reports generated: ${Object.keys(reports).length}`);
  console.log(`Directory: ${join("content", "knowledge")}`);
  console.log("Publishing: disabled");
}

main();
