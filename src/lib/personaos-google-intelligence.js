import fs from "node:fs";
import path from "node:path";

export const GOOGLE_INTELLIGENCE_AWAITING = "Awaiting live integration.";

const SAFETY = Object.freeze({
  readOnly: true,
  informationalOnly: true,
  privateByDefault: true,
  founderApprovalRequiredForProtectedActions: true,
  indexingRequestsSubmitted: false,
  sitemapsModified: false,
  searchConsoleWriteActionsExecuted: false,
  analyticsWriteActionsExecuted: false,
  publishingPerformed: false,
  deploymentPerformed: false,
});

function clean(value) {
  return String(value ?? "").trim();
}

function reportPath(...parts) {
  return path.join(process.cwd(), ...parts);
}

function liveServicesDir() {
  return process.env.PERSONAOS_GOOGLE_INTELLIGENCE_LIVE_SERVICES_DIR || reportPath("content", "live-services");
}

function readJsonIfExists(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function awaitingIfMissing(value) {
  if (value === undefined || value === null || value === "") return GOOGLE_INTELLIGENCE_AWAITING;
  return value;
}

function numberOrAwaiting(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : GOOGLE_INTELLIGENCE_AWAITING;
}

function formatInteger(value) {
  return typeof value === "number" ? value.toLocaleString("en-US") : value;
}

function formatCtr(value) {
  if (value === undefined || value === null || value === "") return GOOGLE_INTELLIGENCE_AWAITING;
  if (typeof value === "string" && value.trim().endsWith("%")) return value.trim();
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return GOOGLE_INTELLIGENCE_AWAITING;
  return `${(parsed * 100).toFixed(2)}%`;
}

function formatPosition(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Number(parsed.toFixed(1)) : GOOGLE_INTELLIGENCE_AWAITING;
}

function connected(report) {
  return ["Connected", "Ready"].includes(report?.status);
}

const PROJECT_ALIASES = Object.freeze({
  donyehamilton: "donyeHamilton",
  donyeHamilton: "donyeHamilton",
  fourScrn: "fourScrn",
  "4scrn": "fourScrn",
});

function canonicalProjectId(value) {
  const id = clean(value) || "donyeHamilton";
  return PROJECT_ALIASES[id] || id;
}

function projectFromSnapshot(snapshot, id) {
  return snapshot?.projects?.[id]
    || (id === "donyeHamilton" ? snapshot?.projects?.donyehamilton : null)
    || (id === "fourScrn" ? snapshot?.projects?.["4scrn"] : null);
}

function projectSnapshot(dir, projectId) {
  const snapshot = readJsonIfExists(path.join(dir, "google-projects.json"), null);
  const hasExplicitProject = clean(projectId) !== "";
  const id = canonicalProjectId(projectId || snapshot?.defaultProject);
  const defaultId = canonicalProjectId(snapshot?.defaultProject);
  const project = projectFromSnapshot(snapshot, id);
  if (!project && snapshot) {
    return { id, project: null, searchConsoleReport: {}, analyticsReport: {} };
  }
  const shouldFallbackToLegacyReports = !hasExplicitProject && id === defaultId;
  return {
    id,
    project,
    searchConsoleReport: project?.searchConsole ? { ...project.searchConsole, searchConsoleSite: project.searchConsoleSite || project.site } : shouldFallbackToLegacyReports ? null : {},
    analyticsReport: project?.analytics ? {
      ...project.analytics,
      propertyId: project.analytics.propertyId || project.ga4PropertyId,
      measurementId: project.analytics.measurementId || project.measurementId,
    } : shouldFallbackToLegacyReports ? null : {},
  };
}

function firstArray(...arrays) {
  for (const arr of arrays) if (Array.isArray(arr) && arr.length) return arr;
  return [];
}

function normalizePage(item = {}) {
  return {
    page: clean(item.page || item.url || item.path || item.dimensionValues?.[0]?.value) || GOOGLE_INTELLIGENCE_AWAITING,
    clicks: numberOrAwaiting(item.clicks),
    impressions: numberOrAwaiting(item.impressions),
    users: numberOrAwaiting(item.users),
    sessions: numberOrAwaiting(item.sessions),
    averagePosition: item.averagePosition === undefined ? GOOGLE_INTELLIGENCE_AWAITING : formatPosition(item.averagePosition),
  };
}

function normalizeQuery(item = {}) {
  return {
    query: clean(item.query || item.keyword || item.dimensionValues?.[0]?.value) || GOOGLE_INTELLIGENCE_AWAITING,
    clicks: numberOrAwaiting(item.clicks),
    impressions: numberOrAwaiting(item.impressions),
    averagePosition: item.averagePosition === undefined ? GOOGLE_INTELLIGENCE_AWAITING : formatPosition(item.averagePosition),
  };
}

function searchConsoleSummary(report) {
  const metrics = report?.metrics || report?.performance || {};
  const available = connected(report);
  return {
    site: awaitingIfMissing(report?.site || report?.searchConsoleSite),
    status: report?.status || GOOGLE_INTELLIGENCE_AWAITING,
    propertyStatus: available ? awaitingIfMissing(report.propertyStatus || report.status) : GOOGLE_INTELLIGENCE_AWAITING,
    sitemapStatus: available ? awaitingIfMissing(report.sitemapStatus) : GOOGLE_INTELLIGENCE_AWAITING,
    indexCoverageStatus: available ? awaitingIfMissing(report.indexCoverageStatus) : GOOGLE_INTELLIGENCE_AWAITING,
    totalImpressions: available ? numberOrAwaiting(metrics.totalImpressions ?? metrics.impressions) : GOOGLE_INTELLIGENCE_AWAITING,
    totalClicks: available ? numberOrAwaiting(metrics.totalClicks ?? metrics.clicks) : GOOGLE_INTELLIGENCE_AWAITING,
    averageCtr: available ? formatCtr(metrics.averageCtr ?? metrics.ctr) : GOOGLE_INTELLIGENCE_AWAITING,
    averagePosition: available ? formatPosition(metrics.averagePosition ?? metrics.position) : GOOGLE_INTELLIGENCE_AWAITING,
    topPages: available ? firstArray(report.topPages, report.pages).map(normalizePage).slice(0, 5) : [],
    topQueries: available ? firstArray(report.topQueries, report.queries).map(normalizeQuery).slice(0, 5) : [],
    recentIndexingStatus: available ? awaitingIfMissing(report.recentIndexingStatus || report.indexingStatus) : GOOGLE_INTELLIGENCE_AWAITING,
    liveChecks: report?.liveChecks || [],
    missingCredentials: report?.missingCredentials || [],
  };
}

function analyticsSummary(report) {
  const metrics = report?.metrics || report?.analytics || {};
  const available = connected(report);
  return {
    propertyId: awaitingIfMissing(report?.propertyId),
    measurementId: awaitingIfMissing(report?.measurementId),
    dataStreamDisplayName: awaitingIfMissing(report?.dataStreamDisplayName),
    status: report?.status || GOOGLE_INTELLIGENCE_AWAITING,
    users: available ? numberOrAwaiting(metrics.users) : GOOGLE_INTELLIGENCE_AWAITING,
    sessions: available ? numberOrAwaiting(metrics.sessions) : GOOGLE_INTELLIGENCE_AWAITING,
    activeUsers: available ? numberOrAwaiting(metrics.activeUsers) : GOOGLE_INTELLIGENCE_AWAITING,
    topPages: available ? firstArray(report.topPages, report.pages, report.landingPages).map(normalizePage).slice(0, 5) : [],
    trafficSources: available ? firstArray(report.trafficSources, report.sources).map((item = {}) => ({ source: clean(item.source || item.sessionSourceMedium || item.name) || GOOGLE_INTELLIGENCE_AWAITING, users: numberOrAwaiting(item.users), sessions: numberOrAwaiting(item.sessions) })).slice(0, 5) : [],
    engagementMetrics: available ? {
      engagementRate: awaitingIfMissing(metrics.engagementRate ?? report.engagementMetrics?.engagementRate),
      averageEngagementTime: awaitingIfMissing(metrics.averageEngagementTime ?? report.engagementMetrics?.averageEngagementTime),
    } : { engagementRate: GOOGLE_INTELLIGENCE_AWAITING, averageEngagementTime: GOOGLE_INTELLIGENCE_AWAITING },
    liveChecks: report?.liveChecks || [],
    missingCredentials: report?.missingCredentials || [],
  };
}

function topPerformingPage(gsc, analytics) {
  const candidates = [
    ...(gsc.topPages || []).map((item) => ({ ...item, source: "Search Console", score: typeof item.clicks === "number" ? item.clicks : 0 })),
    ...(analytics.topPages || []).map((item) => ({ ...item, source: "Analytics", score: typeof item.users === "number" ? item.users : 0 })),
  ].filter((item) => item.page && item.page !== GOOGLE_INTELLIGENCE_AWAITING);
  return candidates.sort((a, b) => b.score - a.score)[0] || { page: GOOGLE_INTELLIGENCE_AWAITING, source: GOOGLE_INTELLIGENCE_AWAITING };
}

function workflowSignals(gsc, analytics, topPage) {
  const signals = [];
  if (typeof gsc.recentIndexingStatus === "string" && gsc.recentIndexingStatus !== GOOGLE_INTELLIGENCE_AWAITING) {
    signals.push(gsc.recentIndexingStatus);
  }
  if (topPage.page !== GOOGLE_INTELLIGENCE_AWAITING) {
    signals.push(`${topPage.page} is currently your top-performing page from ${topPage.source}.`);
  }
  if (typeof analytics.users === "number") signals.push(`Analytics reports ${analytics.users.toLocaleString("en-US")} users this week.`);
  return signals;
}

function sectionsFor(summary) {
  return [
    {
      title: "Search Console",
      items: [
        `Property: ${summary.searchConsole.propertyStatus}`,
        `Sitemap: ${summary.searchConsole.sitemapStatus}`,
        `Index Coverage: ${summary.searchConsole.indexCoverageStatus}`,
        `Impressions: ${formatInteger(summary.searchConsole.totalImpressions)}`,
        `Clicks: ${formatInteger(summary.searchConsole.totalClicks)}`,
        `Average CTR: ${summary.searchConsole.averageCtr}`,
        `Average Position: ${summary.searchConsole.averagePosition}`,
      ],
    },
    {
      title: "Analytics",
      items: [
        `Users: ${formatInteger(summary.analytics.users)}`,
        `Sessions: ${formatInteger(summary.analytics.sessions)}`,
        `Active Users: ${formatInteger(summary.analytics.activeUsers)}`,
        `Engagement Rate: ${summary.analytics.engagementMetrics.engagementRate}`,
        `Average Engagement Time: ${summary.analytics.engagementMetrics.averageEngagementTime}`,
      ],
    },
    {
      title: "Top Performing Page",
      items: [summary.topPerformingPage.page === GOOGLE_INTELLIGENCE_AWAITING ? GOOGLE_INTELLIGENCE_AWAITING : `${summary.topPerformingPage.page} (${summary.topPerformingPage.source})`],
    },
    {
      title: "Top Queries",
      items: summary.searchConsole.topQueries.length ? summary.searchConsole.topQueries.map((item) => `${item.query}: ${formatInteger(item.clicks)} clicks, ${formatInteger(item.impressions)} impressions`) : [GOOGLE_INTELLIGENCE_AWAITING],
    },
    {
      title: "Traffic Sources",
      items: summary.analytics.trafficSources.length ? summary.analytics.trafficSources.map((item) => `${item.source}: ${formatInteger(item.users)} users`) : [GOOGLE_INTELLIGENCE_AWAITING],
    },
  ];
}

export function getPersonaOSGoogleIntelligence(input = {}) {
  const date = clean(input.date) || new Date().toISOString().slice(0, 10);
  const dir = liveServicesDir();
  const project = projectSnapshot(dir, input.projectId);
  const searchConsoleReport = project.searchConsoleReport ?? readJsonIfExists(path.join(dir, "search-console-health.json"), {});
  const analyticsReport = project.analyticsReport ?? readJsonIfExists(path.join(dir, "analytics-health.json"), {});
  const searchConsole = searchConsoleSummary(searchConsoleReport);
  const analytics = analyticsSummary(analyticsReport);
  const topPage = topPerformingPage(searchConsole, analytics);
  const summary = {
    kind: "personaos_google_intelligence",
    date,
    project: project.project ? {
      id: project.project.id || project.id,
      name: project.project.name || project.id,
      searchConsoleSite: project.project.searchConsoleSite || project.project.site,
      ga4PropertyId: project.project.ga4PropertyId || project.project.propertyId,
      measurementId: project.project.measurementId,
    } : null,
    searchConsole,
    analytics,
    topPerformingPage: topPage,
    workflowSignals: workflowSignals(searchConsole, analytics, topPage),
    sections: [],
    safety: { ...SAFETY },
  };
  summary.sections = sectionsFor(summary);
  return summary;
}

export function formatPersonaOSGoogleIntelligenceForIMessage(summary) {
  const lines = ["Google Intelligence"];
  for (const section of summary.sections || []) {
    lines.push("", section.title);
    for (const item of section.items || []) lines.push(`• ${item}`);
  }
  return lines.join("\n").slice(0, 1600);
}
