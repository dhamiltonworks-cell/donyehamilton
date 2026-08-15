import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/lib/personaos-google-intelligence.js",
  "src/lib/personaos-morning-routine.js",
  "src/lib/personaos-workflow-orchestrator.js",
  "src/lib/personaos-imessage-command-center.js",
  "src/lib/personaos-publishing-integration.js",
  "content/live-services/search-console-health.json",
  "content/live-services/analytics-health.json",
  "scripts/live-services.mjs",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing PersonaOS Google Intelligence file: ${file}`);
}

const tempDir = mkdtempSync(join(tmpdir(), "personaos-google-intelligence-"));
const liveDir = join(tempDir, "live-services");
mkdirSync(liveDir, { recursive: true });
process.env.PERSONAOS_GOOGLE_INTELLIGENCE_LIVE_SERVICES_DIR = liveDir;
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

function writeJson(name, data) {
  writeFileSync(join(liveDir, name), `${JSON.stringify(data, null, 2)}\n`);
}
function assertAwaiting(value, label) {
  if (value !== "Awaiting live integration.") throw new Error(`${label} should report Awaiting live integration.`);
}

writeJson("search-console-health.json", {
  schemaVersion: 1,
  id: "google-search-console",
  status: "Credential Missing",
  capabilities: ["property discovery", "sitemap discovery", "index coverage", "crawl status", "indexing history", "search performance retrieval"],
  liveChecks: [],
  missingCredentials: ["GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN"],
  indexingRequestsSubmitted: false,
  sitemapsModified: false,
  writeOperations: [{ operation: "request indexing", allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true }],
});
writeJson("analytics-health.json", {
  schemaVersion: 1,
  id: "google-analytics-4",
  status: "Credential Missing",
  capabilities: ["sessions", "users", "page views", "landing pages", "engagement", "traffic sources", "conversions", "article analytics"],
  liveChecks: [],
  missingCredentials: ["GA4_ACCESS_TOKEN", "GA4_PROPERTY_ID"],
  configurationModified: false,
  writeOperations: [{ operation: "modify GA configuration", allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true }],
});

const stamp = Date.now();
const google = await import(`../src/lib/personaos-google-intelligence.js?verify=${stamp}`);
const morning = await import(`../src/lib/personaos-morning-routine.js?verify=${stamp}`);
const workflow = await import(`../src/lib/personaos-workflow-orchestrator.js?verify=${stamp}`);
const commandCenter = await import(`../src/lib/personaos-imessage-command-center.js?verify=${stamp}`);

for (const name of ["GOOGLE_INTELLIGENCE_AWAITING", "getPersonaOSGoogleIntelligence", "formatPersonaOSGoogleIntelligenceForIMessage"]) {
  if (!(name in google)) throw new Error(`Google Intelligence missing export: ${name}`);
}

const unavailable = google.getPersonaOSGoogleIntelligence({ date: "2026-08-31" });
assertAwaiting(unavailable.searchConsole.totalImpressions, "Search Console impressions");
assertAwaiting(unavailable.searchConsole.totalClicks, "Search Console clicks");
assertAwaiting(unavailable.searchConsole.averageCtr, "Search Console CTR");
assertAwaiting(unavailable.searchConsole.averagePosition, "Search Console average position");
assertAwaiting(unavailable.analytics.users, "Analytics users");
assertAwaiting(unavailable.analytics.sessions, "Analytics sessions");
if (unavailable.safety.readOnly !== true) throw new Error("Google Intelligence must be read-only");
if (unavailable.safety.indexingRequestsSubmitted !== false || unavailable.safety.searchConsoleWriteActionsExecuted !== false || unavailable.safety.analyticsWriteActionsExecuted !== false) {
  throw new Error("Google Intelligence must not execute Google write actions");
}
const unavailableText = google.formatPersonaOSGoogleIntelligenceForIMessage(unavailable);
if (!unavailableText.includes("Awaiting live integration.")) throw new Error("Unavailable iMessage text must report awaiting live integration");
if (unavailableText.includes("Safety\n") || unavailableText.includes("No publishing, deployment")) throw new Error("Google informational commands must not show protected-action footer");
if (/draft body|conversation body|credential|token|secret/i.test(unavailableText)) throw new Error("Google iMessage text exposed private data or credentials");

writeJson("search-console-health.json", {
  schemaVersion: 1,
  id: "google-search-console",
  status: "Connected",
  propertyStatus: "Connected",
  sitemapStatus: "Submitted and readable",
  indexCoverageStatus: "Valid",
  recentIndexingStatus: "Newest published article not indexed yet",
  metrics: { totalImpressions: 6241, totalClicks: 147, averageCtr: 0.0236, averagePosition: 18.4 },
  topPages: [{ page: "/articles/how-ai-is-changing-personal-branding", clicks: 91, impressions: 3120, averagePosition: 9.8 }],
  topQueries: [{ query: "ai personal branding", clicks: 33, impressions: 1200, averagePosition: 8.4 }],
  liveChecks: [{ name: "search performance retrieval", status: "Connected", rows: 10 }],
  missingCredentials: [],
  indexingRequestsSubmitted: false,
  sitemapsModified: false,
  writeOperations: [{ operation: "request indexing", allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true }],
});
writeJson("analytics-health.json", {
  schemaVersion: 1,
  id: "google-analytics-4",
  status: "Connected",
  metrics: { users: 213, sessions: 301, activeUsers: 44, engagementRate: 0.61, averageEngagementTime: "1m 24s" },
  topPages: [{ page: "/articles/how-ai-is-changing-personal-branding", users: 98, sessions: 141 }],
  trafficSources: [{ source: "google / organic", users: 126, sessions: 176 }],
  engagementMetrics: { engagementRate: 0.61, averageEngagementTime: "1m 24s" },
  liveChecks: [{ name: "article analytics", status: "Connected", rows: 10 }],
  missingCredentials: [],
  configurationModified: false,
  writeOperations: [{ operation: "modify GA configuration", allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true }],
});

writeJson("google-projects.json", {
  schemaVersion: 1,
  defaultProject: "donyeHamilton",
  projects: {
    donyeHamilton: {
      id: "donyeHamilton",
      name: "DonyeHamilton",
      searchConsoleSite: "sc-domain:donyehamilton.com",
      ga4PropertyId: "548103491",
      measurementId: "G-Z9Q4Z675B8",
      searchConsole: {
        status: "Connected",
        propertyStatus: "Connected",
        sitemapStatus: "Submitted and readable",
        indexCoverageStatus: "Valid",
        recentIndexingStatus: "Newest published article not indexed yet",
        metrics: { totalImpressions: 6241, totalClicks: 147, averageCtr: 0.0236, averagePosition: 18.4 },
        topPages: [{ page: "/articles/how-ai-is-changing-personal-branding", clicks: 91, impressions: 3120, averagePosition: 9.8 }],
        topQueries: [{ query: "ai personal branding", clicks: 33, impressions: 1200, averagePosition: 8.4 }],
      },
      analytics: {
        status: "Connected",
        propertyId: "548103491",
        measurementId: "G-Z9Q4Z675B8",
        dataStreamDisplayName: "DonyeHamilton Website",
        metrics: { users: 213, sessions: 301, activeUsers: 44, engagementRate: 0.61, averageEngagementTime: "1m 24s" },
        topPages: [{ page: "/articles/how-ai-is-changing-personal-branding", users: 98, sessions: 141 }],
        trafficSources: [{ source: "google / organic", users: 126, sessions: 176 }],
      },
    },
    fourScrn: {
      id: "fourScrn",
      name: "4SCRN",
      searchConsoleSite: "sc-domain:4scrn.com",
      ga4PropertyId: "547694622",
      measurementId: "G-1KML9TYTLK",
      searchConsole: {
        status: "Connected",
        propertyStatus: "Connected",
        sitemapStatus: "Property accessible",
        indexCoverageStatus: "Search Analytics available",
        recentIndexingStatus: "4SCRN Search Console live data bridge active",
        metrics: { totalImpressions: 11, totalClicks: 0, averageCtr: 0, averagePosition: 49.2 },
        topPages: [{ page: "https://www.4scrn.com/", clicks: 0, impressions: 11, averagePosition: 49.2 }],
        topQueries: [{ query: "4 screen", clicks: 0, impressions: 3, averagePosition: 50.3 }],
      },
      analytics: {
        status: "Connected",
        propertyId: "547694622",
        measurementId: "G-1KML9TYTLK",
        dataStreamDisplayName: "4SCRN Website",
        metrics: { users: 0, sessions: 0, activeUsers: 0, engagementRate: 0, averageEngagementTime: "0s" },
        topPages: [],
        trafficSources: [],
      },
    },
  },
});

const live = google.getPersonaOSGoogleIntelligence({ date: "2026-08-31" });
if (live.searchConsole.propertyStatus !== "Connected") throw new Error("Search Console property status not surfaced");
if (live.searchConsole.sitemapStatus !== "Submitted and readable") throw new Error("Sitemap status not surfaced");
if (live.searchConsole.totalImpressions !== 6241 || live.searchConsole.totalClicks !== 147) throw new Error("Search Console live metrics not surfaced");
if (live.searchConsole.averageCtr !== "2.36%" || live.searchConsole.averagePosition !== 18.4) throw new Error("Search Console CTR/position not formatted deterministically");
if (live.analytics.users !== 213 || live.analytics.sessions !== 301 || live.analytics.activeUsers !== 44) throw new Error("Analytics live metrics not surfaced");
if (live.topPerformingPage.page !== "/articles/how-ai-is-changing-personal-branding") throw new Error("Top performing page not selected from verified live data");
const donyeHamilton = google.getPersonaOSGoogleIntelligence({ date: "2026-08-31", projectId: "donyeHamilton" });
const fourScrn = google.getPersonaOSGoogleIntelligence({ date: "2026-08-31", projectId: "fourScrn" });
if (live.project?.id !== "donyeHamilton" || donyeHamilton.project?.id !== "donyeHamilton" || fourScrn.project?.id !== "fourScrn") throw new Error("Google project metadata missing");
if (live.searchConsole.site !== "sc-domain:donyehamilton.com" || fourScrn.searchConsole.site !== "sc-domain:4scrn.com") throw new Error("Search Console sites were mixed");
if (donyeHamilton.searchConsole.site !== "sc-domain:donyehamilton.com" || donyeHamilton.analytics.propertyId !== "548103491") throw new Error("Explicit DonyeHamilton project did not resolve to DonyeHamilton targets");
if (live.analytics.propertyId !== "548103491" || live.analytics.measurementId !== "G-Z9Q4Z675B8") throw new Error("DonyeHamilton GA4 identifiers were not isolated");
if (fourScrn.analytics.propertyId !== "547694622" || fourScrn.analytics.measurementId !== "G-1KML9TYTLK") throw new Error("4SCRN GA4 identifiers were not isolated");
if (fourScrn.searchConsole.totalImpressions !== 11 || fourScrn.searchConsole.totalClicks !== 0 || fourScrn.analytics.users !== 0) throw new Error("4SCRN metrics were not isolated");
if (fourScrn.searchConsole.totalImpressions === live.searchConsole.totalImpressions || fourScrn.analytics.propertyId === live.analytics.propertyId) throw new Error("DonyeHamilton and 4SCRN metrics were mixed");
if (!live.workflowSignals.some((item) => item.includes("not indexed yet")) || !live.workflowSignals.some((item) => item.includes("top-performing page"))) {
  throw new Error("Workflow-safe Google signals missing");
}
const liveText = google.formatPersonaOSGoogleIntelligenceForIMessage(live);
for (const expected of ["Google Intelligence", "Search Console", "Impressions: 6,241", "Clicks: 147", "Average CTR: 2.36%", "Average Position: 18.4", "Analytics", "Users: 213", "Top Performing Page"]) {
  if (!liveText.includes(expected)) throw new Error(`Live Google text missing ${expected}`);
}

const morningBrief = morning.getFounderMorningRoutine({ date: "2026-08-31" });
const morningText = morning.formatFounderMorningRoutineForIMessage(morningBrief);
if (!morningText.includes("Search Console: Connected") || !morningText.includes("Impressions: 6,241") || !morningText.includes("Analytics: 213 users this week")) {
  throw new Error("Morning Routine did not include live Google metrics when available");
}

const workflowDecision = workflow.getFounderWorkflowOrchestrator({ date: "2026-08-31" });
if (!workflowDecision.data?.metrics?.google?.workflowSignals?.length) throw new Error("Workflow Orchestrator did not receive Google workflow signals");
if (!workflowDecision.sections.some((section) => section.items.some((item) => item.includes("not indexed yet") || item.includes("top-performing page")))) {
  throw new Error("Workflow Orchestrator should surface verified Google signals when in monitoring mode");
}

for (const [phrase, commandId] of [
  ["SEO summary", "seo_summary"],
  ["Google summary", "google_summary"],
  ["Search Console status", "search_console_status"],
  ["Analytics summary", "analytics_summary"],
  ["Website performance", "website_performance"],
  ["Top performing page", "top_performing_page"],
  ["How is my website doing?", "website_performance"],
]) {
  const normalized = commandCenter.normalizePersonaOSCommand(phrase);
  if (normalized.commandId !== commandId) throw new Error(`${phrase} normalized to ${normalized.commandId}, expected ${commandId}`);
  const result = commandCenter.executePersonaOSCommand(phrase, { date: "2026-08-31" });
  const text = commandCenter.formatPersonaOSCommandResponse(result);
  if (!text.includes("Google Intelligence")) throw new Error(`${phrase} did not route through Google Intelligence`);
  if (text.includes("No publishing, deployment")) throw new Error(`${phrase} should not show protected-action footer`);
}

rmSync(tempDir, { recursive: true, force: true });
console.log("PersonaOS Google Intelligence verification passed");
