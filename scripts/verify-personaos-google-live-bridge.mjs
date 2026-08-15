import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const tempRoot = mkdtempSync(join(tmpdir(), "personaos-google-live-bridge-"));
const fixturePath = join(tempRoot, "google-bridge-fixture.json");
const liveDir = join(tempRoot, "content", "live-services");

function writeJson(file, data) {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

try {
  mkdirSync(join(tempRoot, "content", "integrations"), { recursive: true });
  mkdirSync(join(tempRoot, "content", "personaos"), { recursive: true });
  writeJson(join(tempRoot, "content", "integrations", "plugin-registry.json"), {
    schemaVersion: 1,
    plugins: [{ id: "google-search-console" }, { id: "google-analytics-4" }],
  });
  writeJson(join(tempRoot, "content", "personaos", "service-registry.json"), { schemaVersion: 1, services: [] });
  writeJson(fixturePath, {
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
          sitemapStatus: "Sitemap readable",
          indexCoverageStatus: "Valid",
          recentIndexingStatus: "Live Search Console bridge verified",
          metrics: { totalImpressions: 23, totalClicks: 6, averageCtr: 0.2608695652173913, averagePosition: 2.1304347826086953 },
          topPages: [{ page: "https://donyehamilton.com/", clicks: 5, impressions: 22, averagePosition: 2.1818181818181817 }],
          topQueries: [{ query: "donye hamilton", clicks: 2, impressions: 8, averagePosition: 1.5 }],
          liveChecks: [{ name: "search analytics summary", status: "Connected", httpStatus: 200, rows: 1 }],
        },
        analytics: {
          status: "Connected",
          propertyId: "548103491",
          measurementId: "G-Z9Q4Z675B8",
          dataStreamDisplayName: "DonyeHamilton Website",
          metrics: { users: 19, sessions: 21, activeUsers: 18, screenPageViews: 24, engagementRate: 0.72, averageEngagementTime: "1m 06s" },
          topPages: [{ page: "/", users: 18, sessions: 19, screenPageViews: 22 }],
          trafficSources: [{ source: "google / organic", users: 11, sessions: 12 }],
          liveChecks: [{ name: "GA4 Data API runReport", status: "Connected", httpStatus: 200, rows: 3 }],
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
          recentIndexingStatus: "4SCRN Search Console bridge verified",
          metrics: { totalImpressions: 11, totalClicks: 0, averageCtr: 0, averagePosition: 49.18181818181818 },
          topPages: [{ page: "https://www.4scrn.com/", clicks: 0, impressions: 11, averagePosition: 49.18181818181818 }],
          topQueries: [{ query: "4 screen", clicks: 0, impressions: 3, averagePosition: 50.333333333333336 }],
          liveChecks: [{ name: "search analytics summary", status: "Connected", httpStatus: 200, rows: 1 }],
        },
        analytics: {
          status: "Connected",
          propertyId: "547694622",
          measurementId: "G-1KML9TYTLK",
          dataStreamDisplayName: "4SCRN Website",
          metrics: { users: 0, sessions: 0, activeUsers: 0, screenPageViews: 0, engagementRate: 0, averageEngagementTime: "0s" },
          topPages: [],
          trafficSources: [],
          liveChecks: [{ name: "GA4 Data API runReport", status: "Connected", httpStatus: 200, rows: 0 }],
        },
      },
    },
    searchConsole: {
      status: "Connected",
      propertyStatus: "Connected",
      sitemapStatus: "Sitemap readable",
      indexCoverageStatus: "Valid",
      recentIndexingStatus: "Live Search Console bridge verified",
      metrics: { totalImpressions: 23, totalClicks: 6, averageCtr: 0.2608695652173913, averagePosition: 2.1304347826086953 },
      topPages: [{ page: "https://donyehamilton.com/", clicks: 5, impressions: 22, averagePosition: 2.1818181818181817 }],
      topQueries: [{ query: "donye hamilton", clicks: 2, impressions: 8, averagePosition: 1.5 }],
      liveChecks: [{ name: "search analytics summary", status: "Connected", httpStatus: 200, rows: 1 }],
    },
    analytics: {
      status: "Connected",
      propertyId: "548103491",
      measurementId: "G-Z9Q4Z675B8",
      dataStreamDisplayName: "DonyeHamilton Website",
      metrics: { users: 19, sessions: 21, activeUsers: 18, screenPageViews: 24, engagementRate: 0.72, averageEngagementTime: "1m 06s" },
      topPages: [{ page: "/", users: 18, sessions: 19, screenPageViews: 22 }],
      trafficSources: [{ source: "google / organic", users: 11, sessions: 12 }],
      liveChecks: [{ name: "GA4 Data API runReport", status: "Connected", httpStatus: 200, rows: 3 }],
    },
  });

  execFileSync("node", [join(root, "scripts", "live-services.mjs")], {
    cwd: tempRoot,
    env: {
      ...process.env,
      PERSONAOS_GOOGLE_BRIDGE_FIXTURE: fixturePath,
      LIVE_SERVICES_DATE: "2026-08-10",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const gsc = JSON.parse(readFileSync(join(liveDir, "search-console-health.json"), "utf8"));
  const ga4 = JSON.parse(readFileSync(join(liveDir, "analytics-health.json"), "utf8"));
  const projects = JSON.parse(readFileSync(join(liveDir, "google-projects.json"), "utf8"));
  if (gsc.status !== "Connected") throw new Error(`expected bridged Search Console status Connected, got ${gsc.status}`);
  if (gsc.metrics?.totalClicks !== 6 || gsc.metrics?.totalImpressions !== 23) throw new Error("bridged Search Console metrics not written");
  if (!gsc.topPages?.some((item) => item.page === "https://donyehamilton.com/")) throw new Error("bridged Search Console top page missing");
  if (ga4.status !== "Connected") throw new Error(`expected bridged GA4 status Connected, got ${ga4.status}`);
  if (ga4.propertyId !== "548103491" || ga4.measurementId !== "G-Z9Q4Z675B8") throw new Error("bridged GA4 identifiers not written");
  if (ga4.metrics?.users !== 19 || ga4.metrics?.sessions !== 21) throw new Error("bridged GA4 user/session metrics not written");
  if (projects.defaultProject !== "donyeHamilton") throw new Error("Google project snapshot must preserve DonyeHamilton as the default project");
  if (projects.projects?.donyeHamilton?.analytics?.propertyId !== "548103491") throw new Error("DonyeHamilton GA4 property missing from project snapshot");
  if (projects.projects?.fourScrn?.analytics?.propertyId !== "547694622") throw new Error("4SCRN GA4 property missing from project snapshot");
  if (projects.projects?.donyeHamilton?.analytics?.measurementId === projects.projects?.fourScrn?.analytics?.measurementId) throw new Error("Google project snapshot mixed measurement IDs");
  if (projects.projects?.donyeHamilton?.searchConsole?.metrics?.totalImpressions !== 23) throw new Error("DonyeHamilton Search Console metrics were not isolated");
  if (projects.projects?.fourScrn?.searchConsole?.metrics?.totalImpressions !== 11) throw new Error("4SCRN Search Console metrics were not isolated");
  const written = readFileSync(join(liveDir, "search-console-health.json"), "utf8") + readFileSync(join(liveDir, "analytics-health.json"), "utf8") + readFileSync(join(liveDir, "google-projects.json"), "utf8");
  if (/access_token|refresh_token|client_secret|Authorization|Bearer\s+/i.test(written)) throw new Error("bridge reports must not contain OAuth credentials or authorization headers");
  console.log("PersonaOS Google live bridge verification passed");
} finally {
  rmSync(tempRoot, { recursive: true, force: true });
}
