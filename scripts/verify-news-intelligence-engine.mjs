import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/news-intelligence-engine.js",
  "content/news-intelligence/news-opportunities.json",
  "src/app/api/personaos/news-intelligence/summary/route.ts",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing News Intelligence Engine file: ${file}`);
  }
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-news-intelligence-"));
process.env.PERSONAOS_NEWS_PATH = join(tempDir, "news-opportunities.json");
process.env.PERSONAOS_RESEARCH_PATH = join(tempDir, "research-packages.json");
process.env.PERSONAOS_WORKFLOW_PATH = join(tempDir, "workflows.json");
process.env.PERSONAOS_FOUNDER_MEMORY_PATH = join(tempDir, "conversations.json");

const news = await import(`../src/lib/news-intelligence-engine.js?verify=${Date.now()}`);
const research = await import(`../src/lib/research-intelligence-engine.js?verify=${Date.now()}`);
const workflows = await import(`../src/lib/founder-content-workflow-engine.js?verify=${Date.now()}`);
const memory = await import(`../src/lib/founder-memory-engine.js?verify=${Date.now()}`);
const assistant = await import(`../src/lib/hermes-founder-assistant.js?verify=${Date.now()}`);

const requiredExports = [
  "DEFAULT_TRACKED_TOPICS",
  "OPPORTUNITY_STATUSES",
  "RECOMMENDATION_TYPES",
  "createNewsOpportunity",
  "retrieveNewsOpportunity",
  "updateNewsOpportunity",
  "deleteNewsOpportunity",
  "searchNewsOpportunities",
  "getTrackedTopics",
  "updateTrackedTopics",
  "recommendOpportunityAction",
  "getNewsIntelligenceSummary",
  "getNewsHermesBrief",
  "readNewsStore",
];
for (const name of requiredExports) {
  if (!(name in news)) throw new Error(`News Intelligence API missing export: ${name}`);
}

for (const topic of ["OpenAI", "ChatGPT", "GPT models", "Apple", "Google", "Gemini", "Anthropic", "Claude", "Microsoft AI", "Meta AI", "xAI", "OpenClaw", "PersonaOS", "Hermes", "4SCRN", "SEO", "AI Agents"]) {
  if (!news.DEFAULT_TRACKED_TOPICS.includes(topic)) throw new Error(`Default topic missing: ${topic}`);
}
for (const status of ["new", "reviewing", "approved", "rejected", "archived"]) {
  if (!news.OPPORTUNITY_STATUSES.includes(status)) throw new Error(`Missing opportunity status: ${status}`);
}
for (const type of ["weekly_article", "breaking_news_article", "research_project", "ignore", "monitor"]) {
  if (!news.RECOMMENDATION_TYPES.includes(type)) throw new Error(`Missing recommendation type: ${type}`);
}

const initial = news.getNewsIntelligenceSummary();
if (initial.totalOpportunities !== 0) throw new Error("Initial news summary should be empty");
if (initial.privateByDefault !== true) throw new Error("News Intelligence must be private by default");
if (initial.founderApprovalRequired !== true) throw new Error("Founder approval must be required");
if (initial.liveWebCrawlingEnabled !== false) throw new Error("Live web crawling must be disabled");
if (initial.autonomousNewsMonitoringEnabled !== false) throw new Error("Autonomous monitoring must be disabled");
if (initial.automaticArticleGenerationEnabled !== false) throw new Error("Automatic article generation must be disabled");
if (initial.automaticWorkflowExecutionEnabled !== false) throw new Error("Automatic workflow execution must be disabled");
if (initial.automaticPublishingEnabled !== false) throw new Error("Automatic publishing must be disabled");

const topics = news.getTrackedTopics();
if (!topics.includes("OpenAI") || !topics.includes("4SCRN")) throw new Error("Tracked topics missing defaults");
const updatedTopics = news.updateTrackedTopics([...topics, "Founder Intelligence"]);
if (!updatedTopics.includes("Founder Intelligence")) throw new Error("Tracked topics should be configurable");

const researchPackage = research.createResearchPackage({
  topic: "OpenAI product announcement context",
  sources: [
    { name: "Official OpenAI Blog", tier: "tier_1", url: "https://openai.com/news/example", publicationDate: "2026-08-02", extractedSummary: "Official source describes a new model release." },
    { name: "Reuters", tier: "tier_2", url: "https://www.reuters.com/technology/example", publicationDate: "2026-08-02", extractedSummary: "Reuters confirms the broader market context." },
  ],
  relatedProducts: ["PersonaOS"],
});
const workflow = workflows.createWorkflow({
  workflowType: "research_project",
  title: "Monitor OpenAI launch",
  objective: "Review the OpenAI development manually before recommending content.",
  linkedResearchPackageIds: [researchPackage.id],
});
const conversation = memory.createConversation({
  title: "OpenAI content discussion",
  content: "Monitor OpenAI news and decide later if it is worth a founder article.",
  source: "manual_test",
  tags: ["OpenAI"],
});

const created = news.createNewsOpportunity({
  topic: "OpenAI",
  title: "OpenAI announces model update",
  summary: "Official source and Reuters context suggest this may become a timely founder content opportunity.",
  priority: "high",
  confidence: 0.91,
  sourceTier: "tier_1",
  suggestedWorkflowType: "breaking_news_article",
  suggestedArticleType: "Breaking News Article",
  recommendedAction: "Founder should review before any workflow starts.",
  linkedResearchPackageIds: [researchPackage.id],
  linkedWorkflowIds: [workflow.workflowId],
  linkedFounderMemoryEntryIds: [conversation.id],
});
if (!created.opportunityId) throw new Error("Opportunity missing ID");
if (created.status !== "new") throw new Error("Opportunity should default to new");
if (created.visibility !== "private") throw new Error("Opportunity must be private");
if (created.founderApprovalRequired !== true) throw new Error("Opportunity must require Founder approval");
if (created.automation.articleGenerationEnabled !== false) throw new Error("Article generation must be disabled");
if (created.automation.workflowExecutionEnabled !== false) throw new Error("Workflow execution must be disabled");
if (created.automation.publishingEnabled !== false) throw new Error("Publishing must be disabled");
if (created.integrations.researchIntelligence.linkedPackages[0] !== researchPackage.id) throw new Error("Research integration link missing");
if (created.integrations.contentWorkflow.linkedWorkflows[0] !== workflow.workflowId) throw new Error("Workflow integration link missing");
if (created.integrations.founderMemory.linkedEntries[0] !== conversation.id) throw new Error("Founder Memory integration link missing");
if (created.integrations.founderAssistant.available !== true) throw new Error("Founder Assistant integration missing");

const retrieved = news.retrieveNewsOpportunity(created.opportunityId);
if (!retrieved || retrieved.opportunityId !== created.opportunityId) throw new Error("Retrieve opportunity failed");

const updated = news.updateNewsOpportunity(created.opportunityId, { status: "reviewing", priority: "medium", recommendedAction: "Monitor for official follow-up." });
if (updated.status !== "reviewing") throw new Error("Update status failed");
if (updated.priority !== "medium") throw new Error("Update priority failed");

const second = news.createNewsOpportunity({
  topic: "Apple",
  title: "Apple AI rumor from community forum",
  summary: "Community discussion only; monitor but do not treat as primary factual source.",
  priority: "low",
  confidence: 0.42,
  sourceTier: "tier_4",
  suggestedWorkflowType: "research_project",
  suggestedArticleType: "Research Project",
});
const third = news.createNewsOpportunity({
  topic: "PersonaOS",
  title: "PersonaOS workflow milestone",
  summary: "Internal product milestone may support a weekly article after Founder review.",
  priority: "high",
  confidence: 0.84,
  sourceTier: "tier_1",
  suggestedWorkflowType: "weekly_article",
  suggestedArticleType: "Weekly Article",
});
news.updateNewsOpportunity(third.opportunityId, { status: "approved" });
const rejected = news.createNewsOpportunity({
  topic: "SEO",
  title: "Low-quality SEO rumor",
  summary: "Ignore this weak opportunity.",
  priority: "low",
  confidence: 0.21,
  sourceTier: "tier_4",
});
news.updateNewsOpportunity(rejected.opportunityId, { status: "rejected" });

if (!news.searchNewsOpportunities({ keyword: "OpenAI" }).some((item) => item.opportunityId === created.opportunityId)) throw new Error("Keyword search failed");
if (!news.searchNewsOpportunities({ topic: "Apple" }).some((item) => item.opportunityId === second.opportunityId)) throw new Error("Topic search failed");
if (!news.searchNewsOpportunities({ status: "approved" }).some((item) => item.opportunityId === third.opportunityId)) throw new Error("Status search failed");
if (!news.searchNewsOpportunities({ priority: "high" }).some((item) => item.opportunityId === third.opportunityId)) throw new Error("Priority search failed");
if (!news.searchNewsOpportunities({ sourceTier: "tier_4" }).some((item) => item.opportunityId === second.opportunityId)) throw new Error("Source tier search failed");
if (!news.searchNewsOpportunities({ linkedResearchPackageId: researchPackage.id }).some((item) => item.opportunityId === created.opportunityId)) throw new Error("Linked research search failed");

const recommendationHigh = news.recommendOpportunityAction(created);
if (recommendationHigh.type !== "breaking_news_article") throw new Error("High priority trusted news should recommend breaking news article");
const recommendationLow = news.recommendOpportunityAction(second);
if (recommendationLow.type !== "monitor") throw new Error("Low-confidence Tier 4 item should recommend monitor");
const recommendationIgnore = news.recommendOpportunityAction(rejected);
if (recommendationIgnore.type !== "ignore") throw new Error("Rejected opportunity should recommend ignore");

const briefAi = news.getNewsHermesBrief({ question: "What happened today in AI?" });
if (!briefAi.trackedTopics.some((topic) => topic === "OpenAI")) throw new Error("Hermes AI brief missing tracked topic");
if (briefAi.liveRetrievalPerformed !== false) throw new Error("Hermes brief must not perform live retrieval");
if (briefAi.items.some((item) => "integrations" in item)) throw new Error("Hermes brief should be dashboard-safe");
const briefApple = news.getNewsHermesBrief({ question: "Any important Apple news?", topic: "Apple" });
if (!briefApple.items.some((item) => item.topic === "Apple")) throw new Error("Hermes Apple brief failed");

const summary = news.getNewsIntelligenceSummary();
if (summary.totalOpportunities !== 4) throw new Error("Summary total opportunities incorrect");
if (summary.newOpportunities !== 1) throw new Error("Summary new opportunities incorrect");
if (summary.approvedOpportunities !== 1) throw new Error("Summary approved opportunities incorrect");
if (summary.rejectedOpportunities !== 1) throw new Error("Summary rejected opportunities incorrect");
if (!summary.topTrackedTopics.some((item) => item.topic === "OpenAI")) throw new Error("Summary top tracked topics missing OpenAI");
if (summary.highPriorityOpportunities.length < 1) throw new Error("Summary high-priority opportunities missing");
if (summary.recentRecommendations.length < 1) throw new Error("Summary recent recommendations missing");
if (summary.recentRecommendations.some((item) => "integrations" in item)) throw new Error("Dashboard summary must not expose private integration data");
if (summary.systemIntegrations.researchIntelligenceOperational !== true) throw new Error("Research integration summary missing");
if (summary.systemIntegrations.contentWorkflowOperational !== true) throw new Error("Workflow integration summary missing");
if (summary.systemIntegrations.founderAssistantOperational !== true) throw new Error("Founder Assistant integration summary missing");
if (summary.systemIntegrations.founderMemoryOperational !== true) throw new Error("Founder Memory integration summary missing");

const deleted = news.deleteNewsOpportunity(second.opportunityId);
if (deleted.opportunityId !== second.opportunityId) throw new Error("Delete opportunity failed");
if (news.retrieveNewsOpportunity(second.opportunityId) !== null) throw new Error("Deleted opportunity should not be retrievable");

rmSync(tempDir, { recursive: true, force: true });
console.log("News Intelligence Engine verification passed");
