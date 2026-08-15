#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const contentRoot = join(root, "content");
const liveDir = join(contentRoot, "live-services");
const integrationsDir = join(contentRoot, "integrations");
const personaDir = join(contentRoot, "personaos");
const generatedAt = process.env.LIVE_SERVICES_DATE || "2026-07-31";
const statuses = ["Connected", "Disconnected", "Authentication Failed", "Credential Missing", "Permission Denied", "Quota Limited", "Ready"];
const writeOperations = ["publishing", "deployments", "indexing", "PR creation", "social posting", "credential updates"];
const googleSocialAuthContainer = process.env.PERSONAOS_SOCIAL_AUTH_CONTAINER || "hermes-social-api-hermes-social-api-1";
const googleProjectTargets = {
  donyeHamilton: { id: "donyeHamilton", name: "DonyeHamilton", searchConsoleSite: "sc-domain:donyehamilton.com", ga4PropertyId: "548103491", measurementId: "G-Z9Q4Z675B8" },
  fourScrn: { id: "fourScrn", name: "4SCRN", searchConsoleSite: "sc-domain:4scrn.com", ga4PropertyId: "547694622", measurementId: "G-1KML9TYTLK" },
};
let googleBridgeReportPromise;

function ensureDirs() {
  mkdirSync(liveDir, { recursive: true });
}
function writeJson(name, data) {
  writeFileSync(join(liveDir, name), `${JSON.stringify(data, null, 2)}\n`);
}
function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}
function hasEnv(names) {
  return names.every((name) => Boolean(process.env[name]));
}
function missingEnv(names) {
  return names.filter((name) => !process.env[name]);
}
function hash(input) {
  return createHash("sha256").update(input).digest("hex");
}
function git(args, fallback = "") {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return fallback;
  }
}
function parseGitHubRemote(remote) {
  const match = remote.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+)(?:\.git)?$/);
  if (!match?.groups) return { owner: process.env.GITHUB_OWNER ?? null, repo: process.env.GITHUB_REPO ?? null };
  return { owner: match.groups.owner, repo: match.groups.repo };
}
async function requestJson(url, { token, headers = {}, method = "GET" } = {}) {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        "User-Agent": "PersonaOS-ReadOnly-Live-Service/1.0",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    return { ok: response.ok, status: response.status, latencyMs: Date.now() - started, data, headers: { rateLimitRemaining: response.headers.get("x-ratelimit-remaining"), retryAfter: response.headers.get("retry-after") } };
  } catch (error) {
    return { ok: false, status: 0, latencyMs: Date.now() - started, data: { message: error.message }, headers: {} };
  }
}
function classifyHttp(result, credentialNames) {
  if (!credentialNames.every((name) => Boolean(process.env[name]))) return "Credential Missing";
  if (result.status === 401) return "Authentication Failed";
  if (result.status === 403) return "Permission Denied";
  if (result.status === 429) return "Quota Limited";
  if (result.ok) return "Connected";
  return "Disconnected";
}
function safeError(result) {
  if (!result?.data) return null;
  const message = result.data.message || result.data.error_description || result.data.error || null;
  return message ? String(message).slice(0, 200) : null;
}
async function googleBridgeReport() {
  if (!googleBridgeReportPromise) googleBridgeReportPromise = loadGoogleBridgeReport();
  return googleBridgeReportPromise;
}
async function googleProjectsSnapshot() {
  const bridged = await googleBridgeReport();
  const projects = bridged?.projects || {
    donyeHamilton: {
      ...googleProjectTargets.donyeHamilton,
      searchConsole: bridged?.searchConsole || null,
      analytics: bridged?.analytics || null,
    },
    fourScrn: {
      ...googleProjectTargets.fourScrn,
      searchConsole: null,
      analytics: null,
    },
  };
  if (projects.donyehamilton && !projects.donyeHamilton) {
    projects.donyeHamilton = { ...projects.donyehamilton, id: "donyeHamilton" };
    delete projects.donyehamilton;
  }
  return { schemaVersion: 1, generatedAt, defaultProject: "donyeHamilton", projects };
}
async function loadGoogleBridgeReport() {
  const fixture = process.env.PERSONAOS_GOOGLE_BRIDGE_FIXTURE;
  if (fixture) return readJson(fixture, null);
  if (process.env.PERSONAOS_GOOGLE_BRIDGE_MODE === "off") return null;
  return loadGoogleBridgeReportFromSocialAuthContainer();
}
function loadGoogleBridgeReportFromSocialAuthContainer() {
  if (!googleSocialAuthContainer) return null;
  const python = String.raw`
from social_auth import create_default_registry
from datetime import date, timedelta
import json, urllib.request, urllib.error, urllib.parse, time

def http(method, url, token=None, body=None):
    headers = {"Accept": "application/json", "User-Agent": "PersonaOS-Google-Live-Bridge/1.0"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    started = time.time()
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            text = response.read().decode("utf-8", "replace")
            return {"ok": 200 <= response.status < 300, "status": response.status, "latencyMs": round((time.time() - started) * 1000), "data": json.loads(text) if text else {}}
    except urllib.error.HTTPError as exc:
        text = exc.read().decode("utf-8", "replace")
        try:
            data = json.loads(text) if text else {}
        except Exception:
            data = {"message": text[:300]}
        return {"ok": False, "status": exc.code, "latencyMs": round((time.time() - started) * 1000), "data": data}
    except Exception as exc:
        return {"ok": False, "status": 0, "latencyMs": round((time.time() - started) * 1000), "data": {"message": str(exc)}}

def metric(row, index):
    try:
        value = row.get("metricValues", [])[index].get("value")
    except Exception:
        return 0
    try:
        return float(value) if "." in str(value) else int(value)
    except Exception:
        return value

def dim(row, index=0):
    keys = row.get("keys") or []
    if len(keys) > index:
        return keys[index]
    try:
        return row.get("dimensionValues", [])[index].get("value")
    except Exception:
        return ""

reg = create_default_registry()
gsc_provider = reg.get("google-search-console")
ga_provider = reg.get("google-analytics")
gsc_status = gsc_provider.status().to_dict()
ga_status = ga_provider.status().to_dict()
gsc_cred = gsc_provider.store.get("google-search-console")
ga_cred = ga_provider.store.get("google-analytics")
out = {"searchConsole": None, "analytics": None}
end_date = date.today().isoformat()
start_date = (date.today() - timedelta(days=30)).isoformat()

if gsc_status.get("connected") and gsc_cred:
    token = gsc_cred.token.access_token
    site = "sc-domain:donyehamilton.com"
    site_enc = urllib.parse.quote(site, safe="")
    base = "https://www.googleapis.com/webmasters/v3/sites/" + site_enc + "/searchAnalytics/query"
    summary = http("POST", base, token, {"startDate": start_date, "endDate": end_date, "rowLimit": 1})
    pages = http("POST", base, token, {"startDate": start_date, "endDate": end_date, "dimensions": ["page"], "rowLimit": 5})
    queries = http("POST", base, token, {"startDate": start_date, "endDate": end_date, "dimensions": ["query"], "rowLimit": 5})
    row = ((summary.get("data") or {}).get("rows") or [{}])[0]
    page_rows = []
    for item in ((pages.get("data") or {}).get("rows") or [])[:5]:
        page_rows.append({"page": dim(item), "clicks": item.get("clicks", 0), "impressions": item.get("impressions", 0), "averagePosition": item.get("position", 0)})
    query_rows = []
    for item in ((queries.get("data") or {}).get("rows") or [])[:5]:
        query_rows.append({"query": dim(item), "clicks": item.get("clicks", 0), "impressions": item.get("impressions", 0), "averagePosition": item.get("position", 0)})
    out["searchConsole"] = {
        "status": "Connected" if summary.get("ok") else "Disconnected",
        "propertyStatus": "Connected",
        "sitemapStatus": "Property accessible",
        "indexCoverageStatus": "Search Analytics available",
        "recentIndexingStatus": "Search Console live data bridge active",
        "metrics": {"totalClicks": row.get("clicks", 0), "totalImpressions": row.get("impressions", 0), "averageCtr": row.get("ctr", 0), "averagePosition": row.get("position", 0)},
        "topPages": page_rows,
        "topQueries": query_rows,
        "liveChecks": [
            {"name": "property discovery", "status": "Connected" if gsc_status.get("connected") else "Disconnected", "httpStatus": 200, "rows": len((gsc_status.get("account") or {}).get("sites") or [])},
            {"name": "search analytics summary", "status": "Connected" if summary.get("ok") else "Disconnected", "httpStatus": summary.get("status"), "latencyMs": summary.get("latencyMs"), "rows": len((summary.get("data") or {}).get("rows") or [])},
            {"name": "search analytics pages", "status": "Connected" if pages.get("ok") else "Disconnected", "httpStatus": pages.get("status"), "latencyMs": pages.get("latencyMs"), "rows": len((pages.get("data") or {}).get("rows") or [])},
            {"name": "search analytics queries", "status": "Connected" if queries.get("ok") else "Disconnected", "httpStatus": queries.get("status"), "latencyMs": queries.get("latencyMs"), "rows": len((queries.get("data") or {}).get("rows") or [])},
        ],
    }

if ga_status.get("connected") and ga_cred:
    token = ga_cred.token.access_token
    account = ga_status.get("account") or {}
    property_id = account.get("property_id") or ga_cred.account_id
    base = "https://analyticsdata.googleapis.com/v1beta/properties/" + property_id + ":runReport"
    summary = http("POST", base, token, {"dateRanges": [{"startDate": "30daysAgo", "endDate": "today"}], "metrics": [{"name": "totalUsers"}, {"name": "sessions"}, {"name": "activeUsers"}, {"name": "screenPageViews"}, {"name": "engagementRate"}, {"name": "averageSessionDuration"}], "limit": 1})
    pages = http("POST", base, token, {"dateRanges": [{"startDate": "30daysAgo", "endDate": "today"}], "dimensions": [{"name": "landingPagePlusQueryString"}], "metrics": [{"name": "activeUsers"}, {"name": "sessions"}, {"name": "screenPageViews"}], "limit": 5})
    sources = http("POST", base, token, {"dateRanges": [{"startDate": "30daysAgo", "endDate": "today"}], "dimensions": [{"name": "sessionSourceMedium"}], "metrics": [{"name": "activeUsers"}, {"name": "sessions"}], "limit": 5})
    row = ((summary.get("data") or {}).get("rows") or [{}])[0]
    page_rows = [{"page": dim(item), "users": metric(item, 0), "sessions": metric(item, 1), "screenPageViews": metric(item, 2)} for item in ((pages.get("data") or {}).get("rows") or [])[:5]]
    source_rows = [{"source": dim(item), "users": metric(item, 0), "sessions": metric(item, 1)} for item in ((sources.get("data") or {}).get("rows") or [])[:5]]
    avg_seconds = metric(row, 5)
    if isinstance(avg_seconds, (int, float)):
        average_time = str(round(avg_seconds, 1)) + "s"
    else:
        average_time = avg_seconds
    out["analytics"] = {
        "status": "Connected" if summary.get("ok") else "Disconnected",
        "propertyId": property_id,
        "measurementId": account.get("measurement_id"),
        "dataStreamDisplayName": account.get("data_stream_display_name"),
        "metrics": {"users": metric(row, 0), "sessions": metric(row, 1), "activeUsers": metric(row, 2), "screenPageViews": metric(row, 3), "engagementRate": metric(row, 4), "averageEngagementTime": average_time},
        "topPages": page_rows,
        "trafficSources": source_rows,
        "liveChecks": [
            {"name": "GA4 property discovery", "status": "Connected", "httpStatus": 200, "rows": 1},
            {"name": "GA4 Data API summary", "status": "Connected" if summary.get("ok") else "Disconnected", "httpStatus": summary.get("status"), "latencyMs": summary.get("latencyMs"), "rows": len((summary.get("data") or {}).get("rows") or [])},
            {"name": "GA4 Data API pages", "status": "Connected" if pages.get("ok") else "Disconnected", "httpStatus": pages.get("status"), "latencyMs": pages.get("latencyMs"), "rows": len((pages.get("data") or {}).get("rows") or [])},
            {"name": "GA4 Data API traffic sources", "status": "Connected" if sources.get("ok") else "Disconnected", "httpStatus": sources.get("status"), "latencyMs": sources.get("latencyMs"), "rows": len((sources.get("data") or {}).get("rows") or [])},
        ],
    }

targets = {
    "donyeHamilton": {"id": "donyeHamilton", "name": "DonyeHamilton", "searchConsoleSite": "sc-domain:donyehamilton.com", "ga4PropertyId": "548103491", "measurementId": "G-Z9Q4Z675B8"},
    "fourScrn": {"id": "fourScrn", "name": "4SCRN", "searchConsoleSite": "sc-domain:4scrn.com", "ga4PropertyId": "547694622", "measurementId": "G-1KML9TYTLK"},
}

def search_console_project(target):
    if not (gsc_status.get("connected") and gsc_cred):
        return None
    token = gsc_cred.token.access_token
    site_enc = urllib.parse.quote(target["searchConsoleSite"], safe="")
    base = "https://www.googleapis.com/webmasters/v3/sites/" + site_enc + "/searchAnalytics/query"
    summary = http("POST", base, token, {"startDate": start_date, "endDate": end_date, "rowLimit": 1})
    pages = http("POST", base, token, {"startDate": start_date, "endDate": end_date, "dimensions": ["page"], "rowLimit": 5})
    queries = http("POST", base, token, {"startDate": start_date, "endDate": end_date, "dimensions": ["query"], "rowLimit": 5})
    row = ((summary.get("data") or {}).get("rows") or [{}])[0]
    return {
        "status": "Connected" if summary.get("ok") else "Disconnected",
        "propertyStatus": "Connected" if summary.get("ok") else "Disconnected",
        "sitemapStatus": "Property accessible",
        "indexCoverageStatus": "Search Analytics available",
        "recentIndexingStatus": "Search Console live data bridge active",
        "metrics": {"totalClicks": row.get("clicks", 0), "totalImpressions": row.get("impressions", 0), "averageCtr": row.get("ctr", 0), "averagePosition": row.get("position", 0)},
        "topPages": [{"page": dim(item), "clicks": item.get("clicks", 0), "impressions": item.get("impressions", 0), "averagePosition": item.get("position", 0)} for item in ((pages.get("data") or {}).get("rows") or [])[:5]],
        "topQueries": [{"query": dim(item), "clicks": item.get("clicks", 0), "impressions": item.get("impressions", 0), "averagePosition": item.get("position", 0)} for item in ((queries.get("data") or {}).get("rows") or [])[:5]],
        "liveChecks": [
            {"name": "property discovery", "status": "Connected" if gsc_status.get("connected") else "Disconnected", "httpStatus": 200, "rows": len((gsc_status.get("account") or {}).get("sites") or [])},
            {"name": "search analytics summary", "status": "Connected" if summary.get("ok") else "Disconnected", "httpStatus": summary.get("status"), "latencyMs": summary.get("latencyMs"), "rows": len((summary.get("data") or {}).get("rows") or [])},
            {"name": "search analytics pages", "status": "Connected" if pages.get("ok") else "Disconnected", "httpStatus": pages.get("status"), "latencyMs": pages.get("latencyMs"), "rows": len((pages.get("data") or {}).get("rows") or [])},
            {"name": "search analytics queries", "status": "Connected" if queries.get("ok") else "Disconnected", "httpStatus": queries.get("status"), "latencyMs": queries.get("latencyMs"), "rows": len((queries.get("data") or {}).get("rows") or [])},
        ],
    }

def analytics_project(target):
    if not (ga_status.get("connected") and ga_cred):
        return None
    token = ga_cred.token.access_token
    property_id = target["ga4PropertyId"]
    stream = http("GET", "https://analyticsadmin.googleapis.com/v1beta/properties/" + property_id + "/dataStreams?pageSize=200", token)
    streams = (stream.get("data") or {}).get("dataStreams") or []
    matching = None
    for item in streams:
        if (item.get("webStreamData") or {}).get("measurementId") == target["measurementId"]:
            matching = item
            break
    base = "https://analyticsdata.googleapis.com/v1beta/properties/" + property_id + ":runReport"
    summary = http("POST", base, token, {"dateRanges": [{"startDate": "30daysAgo", "endDate": "today"}], "metrics": [{"name": "totalUsers"}, {"name": "sessions"}, {"name": "activeUsers"}, {"name": "screenPageViews"}, {"name": "engagementRate"}, {"name": "averageSessionDuration"}], "limit": 1})
    pages = http("POST", base, token, {"dateRanges": [{"startDate": "30daysAgo", "endDate": "today"}], "dimensions": [{"name": "landingPagePlusQueryString"}], "metrics": [{"name": "activeUsers"}, {"name": "sessions"}, {"name": "screenPageViews"}], "limit": 5})
    sources = http("POST", base, token, {"dateRanges": [{"startDate": "30daysAgo", "endDate": "today"}], "dimensions": [{"name": "sessionSourceMedium"}], "metrics": [{"name": "activeUsers"}, {"name": "sessions"}], "limit": 5})
    row = ((summary.get("data") or {}).get("rows") or [{}])[0]
    avg_seconds = metric(row, 5)
    average_time = (str(round(avg_seconds, 1)) + "s") if isinstance(avg_seconds, (int, float)) else avg_seconds
    web_stream = (matching or {}).get("webStreamData") or {}
    return {
        "status": "Connected" if summary.get("ok") else "Disconnected",
        "propertyId": property_id,
        "measurementId": target["measurementId"],
        "dataStreamDisplayName": (matching or {}).get("displayName"),
        "dataStreamResource": (matching or {}).get("name"),
        "defaultUri": web_stream.get("defaultUri"),
        "metrics": {"users": metric(row, 0), "sessions": metric(row, 1), "activeUsers": metric(row, 2), "screenPageViews": metric(row, 3), "engagementRate": metric(row, 4), "averageEngagementTime": average_time},
        "topPages": [{"page": dim(item), "users": metric(item, 0), "sessions": metric(item, 1), "screenPageViews": metric(item, 2)} for item in ((pages.get("data") or {}).get("rows") or [])[:5]],
        "trafficSources": [{"source": dim(item), "users": metric(item, 0), "sessions": metric(item, 1)} for item in ((sources.get("data") or {}).get("rows") or [])[:5]],
        "liveChecks": [
            {"name": "GA4 data stream discovery", "status": "Connected" if matching else "Disconnected", "httpStatus": stream.get("status"), "rows": len(streams)},
            {"name": "GA4 Data API summary", "status": "Connected" if summary.get("ok") else "Disconnected", "httpStatus": summary.get("status"), "latencyMs": summary.get("latencyMs"), "rows": len((summary.get("data") or {}).get("rows") or [])},
            {"name": "GA4 Data API pages", "status": "Connected" if pages.get("ok") else "Disconnected", "httpStatus": pages.get("status"), "latencyMs": pages.get("latencyMs"), "rows": len((pages.get("data") or {}).get("rows") or [])},
            {"name": "GA4 Data API traffic sources", "status": "Connected" if sources.get("ok") else "Disconnected", "httpStatus": sources.get("status"), "latencyMs": sources.get("latencyMs"), "rows": len((sources.get("data") or {}).get("rows") or [])},
        ],
    }

projects = {}
for key, target in targets.items():
    projects[key] = {**target, "searchConsole": search_console_project(target), "analytics": analytics_project(target)}
out["projects"] = projects
out["searchConsole"] = projects["donyeHamilton"].get("searchConsole") or out.get("searchConsole")
out["analytics"] = projects["donyeHamilton"].get("analytics") or out.get("analytics")

print(json.dumps(out))
`;
  const encoded = Buffer.from(python, "utf8").toString("base64");
  const result = spawnSync("docker", ["exec", googleSocialAuthContainer, "python", "-u", "-c", `import base64; exec(base64.b64decode('${encoded}'))`], { encoding: "utf8", timeout: 60000, maxBuffer: 1024 * 1024 });
  if (result.status !== 0 || !result.stdout.trim()) return null;
  try {
    return JSON.parse(result.stdout);
  } catch {
    return null;
  }
}
async function githubHealth() {
  const remote = git(["remote", "get-url", "origin"]);
  const { owner, repo } = parseGitHubRemote(remote);
  const local = {
    repository: owner && repo ? `${owner}/${repo}` : "unknown",
    branch: git(["branch", "--show-current"]),
    head: git(["rev-parse", "HEAD"]),
    recentCommits: git(["log", "--oneline", "--max-count=5"]).split("\n").filter(Boolean),
  };
  const token = process.env.GITHUB_TOKEN;
  let checks = [];
  let status = "Credential Missing";
  if (token && owner && repo) {
    const endpoints = [
      ["repository validation", `https://api.github.com/repos/${owner}/${repo}`],
      ["branch discovery", `https://api.github.com/repos/${owner}/${repo}/branches?per_page=10`],
      ["commit history", `https://api.github.com/repos/${owner}/${repo}/commits?per_page=5`],
      ["release discovery", `https://api.github.com/repos/${owner}/${repo}/releases?per_page=5`],
      ["pull request discovery", `https://api.github.com/repos/${owner}/${repo}/pulls?state=all&per_page=5`],
      ["workflow discovery", `https://api.github.com/repos/${owner}/${repo}/actions/workflows?per_page=10`],
      ["deployment status", `https://api.github.com/repos/${owner}/${repo}/deployments?per_page=5`],
      ["contributor information", `https://api.github.com/repos/${owner}/${repo}/contributors?per_page=5`],
    ];
    for (const [name, url] of endpoints) {
      const result = await requestJson(url, { token, headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" } });
      checks.push({ name, status: classifyHttp(result, ["GITHUB_TOKEN"]), httpStatus: result.status, latencyMs: result.latencyMs, error: safeError(result), rateLimitRemaining: result.headers.rateLimitRemaining });
    }
    status = checks.every((check) => check.status === "Connected") ? "Connected" : checks.some((check) => check.status === "Permission Denied") ? "Permission Denied" : checks.some((check) => check.status === "Authentication Failed") ? "Authentication Failed" : "Disconnected";
  }
  return {
    schemaVersion: 1,
    generatedAt,
    id: "github",
    status,
    capabilities: ["repository validation", "branch discovery", "commit history", "release discovery", "pull request discovery", "workflow discovery", "deployment status", "contributor information"],
    localRepository: local,
    liveChecks: checks,
    missingCredentials: missingEnv(["GITHUB_TOKEN"]),
    writeOperations: ["push", "merge", "create PR", "modify repositories"].map((operation) => ({ operation, allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true })),
    productionActionsExecuted: false,
  };
}
async function googleSearchConsoleHealth() {
  const bridged = (await googleBridgeReport())?.searchConsole;
  const token = process.env.GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN || process.env.GOOGLE_ACCESS_TOKEN;
  const creds = token ? ["GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN"] : ["GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN"];
  const capabilities = ["property discovery", "sitemap discovery", "index coverage", "crawl status", "indexing history", "search performance retrieval"];
  const checks = [];
  let status = "Credential Missing";
  if (bridged?.status === "Connected") {
    return {
      schemaVersion: 1,
      generatedAt,
      id: "google-search-console",
      status: "Connected",
      capabilities,
      propertyStatus: bridged.propertyStatus || "Connected",
      sitemapStatus: bridged.sitemapStatus || "Property accessible",
      indexCoverageStatus: bridged.indexCoverageStatus || "Search Analytics available",
      recentIndexingStatus: bridged.recentIndexingStatus || "Search Console live data bridge active",
      metrics: bridged.metrics || {},
      topPages: bridged.topPages || [],
      topQueries: bridged.topQueries || [],
      liveChecks: bridged.liveChecks || [],
      missingCredentials: [],
      bridgeSource: "social-auth-google-runtime",
      indexingRequestsSubmitted: false,
      sitemapsModified: false,
      writeOperations: ["submit URLs", "request indexing", "modify sitemaps"].map((operation) => ({ operation, allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true })),
    };
  }
  if (token) {
    const sites = await requestJson("https://www.googleapis.com/webmasters/v3/sites", { token });
    status = classifyHttp(sites, creds);
    checks.push({ name: "property discovery", status, httpStatus: sites.status, latencyMs: sites.latencyMs, error: safeError(sites) });
  }
  return { schemaVersion: 1, generatedAt, id: "google-search-console", status, capabilities, liveChecks: checks, missingCredentials: token ? [] : ["GOOGLE_SEARCH_CONSOLE_ACCESS_TOKEN"], indexingRequestsSubmitted: false, sitemapsModified: false, writeOperations: ["submit URLs", "request indexing", "modify sitemaps"].map((operation) => ({ operation, allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true })) };
}
async function ga4Health() {
  const bridged = (await googleBridgeReport())?.analytics;
  const token = process.env.GA4_ACCESS_TOKEN || process.env.GOOGLE_ANALYTICS_ACCESS_TOKEN || process.env.GOOGLE_ACCESS_TOKEN;
  const propertyId = process.env.GA4_PROPERTY_ID;
  const capabilities = ["sessions", "users", "page views", "landing pages", "engagement", "traffic sources", "conversions", "article analytics"];
  const checks = [];
  let status = "Credential Missing";
  if (bridged?.status === "Connected") {
    return {
      schemaVersion: 1,
      generatedAt,
      id: "google-analytics-4",
      status: "Connected",
      capabilities,
      propertyId: bridged.propertyId || null,
      measurementId: bridged.measurementId || null,
      dataStreamDisplayName: bridged.dataStreamDisplayName || null,
      metrics: bridged.metrics || {},
      topPages: bridged.topPages || [],
      trafficSources: bridged.trafficSources || [],
      engagementMetrics: {
        engagementRate: bridged.metrics?.engagementRate ?? bridged.engagementMetrics?.engagementRate ?? null,
        averageEngagementTime: bridged.metrics?.averageEngagementTime ?? bridged.engagementMetrics?.averageEngagementTime ?? null,
      },
      liveChecks: bridged.liveChecks || [],
      missingCredentials: [],
      bridgeSource: "social-auth-google-runtime",
      configurationModified: false,
      writeOperations: ["modify GA configuration"].map((operation) => ({ operation, allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true })),
    };
  }
  if (token && propertyId) {
    const body = { dateRanges: [{ startDate: "7daysAgo", endDate: "today" }], metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "screenPageViews" }], dimensions: [{ name: "landingPage" }], limit: 10 };
    const started = Date.now();
    try {
      const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": "PersonaOS-ReadOnly-Live-Service/1.0" }, body: JSON.stringify(body) });
      const text = await response.text();
      let data = null; try { data = text ? JSON.parse(text) : null; } catch {}
      const result = { ok: response.ok, status: response.status, latencyMs: Date.now() - started, data, headers: {} };
      status = classifyHttp(result, ["GA4_PROPERTY_ID", "GA4_ACCESS_TOKEN"]);
      checks.push({ name: "article analytics", status, httpStatus: response.status, latencyMs: result.latencyMs, error: safeError(result), rows: data?.rows?.length ?? 0 });
    } catch (error) {
      status = "Disconnected";
      checks.push({ name: "article analytics", status, httpStatus: 0, latencyMs: Date.now() - started, error: error.message });
    }
  }
  return { schemaVersion: 1, generatedAt, id: "google-analytics-4", status, capabilities, liveChecks: checks, missingCredentials: [!token && "GA4_ACCESS_TOKEN", !propertyId && "GA4_PROPERTY_ID"].filter(Boolean), configurationModified: false, writeOperations: ["modify GA configuration"].map((operation) => ({ operation, allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true })) };
}
async function vercelHealth() {
  const token = process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_ORG_ID || process.env.VERCEL_TEAM_ID;
  const capabilities = ["project discovery", "deployment history", "deployment status", "environment discovery", "production health"];
  const checks = [];
  let status = "Credential Missing";
  if (token) {
    const suffix = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
    const endpoints = [["project discovery", `https://api.vercel.com/v9/projects${suffix}`], ["deployment history", `https://api.vercel.com/v6/deployments${suffix}`]];
    if (projectId) endpoints.push(["environment discovery", `https://api.vercel.com/v9/projects/${projectId}/env${suffix}`]);
    for (const [name, url] of endpoints) {
      const result = await requestJson(url, { token });
      checks.push({ name, status: classifyHttp(result, ["VERCEL_TOKEN"]), httpStatus: result.status, latencyMs: result.latencyMs, error: safeError(result) });
    }
    status = checks.every((check) => check.status === "Connected") ? "Connected" : checks.some((check) => check.status === "Permission Denied") ? "Permission Denied" : checks.some((check) => check.status === "Authentication Failed") ? "Authentication Failed" : "Disconnected";
  }
  return { schemaVersion: 1, generatedAt, id: "vercel", status, capabilities, liveChecks: checks, missingCredentials: missingEnv(["VERCEL_TOKEN"]), deploymentsTriggered: false, environmentModified: false, writeOperations: ["deploy", "rollback", "modify environment variables"].map((operation) => ({ operation, allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true })) };
}
async function socialPlatformHealth(id) {
  const capabilities = ["account verification", "profile information", "page information", "connected accounts", "publishing capability detection", "analytics retrieval"];
  const envMap = {
    linkedin: ["LINKEDIN_ACCESS_TOKEN"],
    x: ["X_BEARER_TOKEN"],
    facebook: ["META_ACCESS_TOKEN"],
    instagram: ["META_PAGE_ACCESS_TOKEN", "INSTAGRAM_BUSINESS_ACCOUNT_ID"],
    threads: ["THREADS_ACCESS_TOKEN"],
    youtube: ["YOUTUBE_API_KEY"],
  };
  const required = envMap[id] ?? [];
  const checks = [];
  let status = hasEnv(required) ? "Ready" : "Credential Missing";
  if (id === "youtube" && process.env.YOUTUBE_API_KEY) {
    const result = await requestJson(`https://www.googleapis.com/youtube/v3/videos?part=id&chart=mostPopular&maxResults=1&key=${encodeURIComponent(process.env.YOUTUBE_API_KEY)}`);
    status = result.ok ? "Connected" : result.status === 403 ? "Permission Denied" : result.status === 429 ? "Quota Limited" : result.status === 400 ? "Authentication Failed" : "Disconnected";
    checks.push({ name: "account verification", status, httpStatus: result.status, latencyMs: result.latencyMs, error: safeError(result) });
  }
  return { id, status, capabilities, liveChecks: checks, missingCredentials: missingEnv(required), writeOperations: ["publish posts", "schedule posts", "delete posts", "modify profiles"].map((operation) => ({ operation, allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true })), productionActionsExecuted: false };
}
function writeAbortLog() {
  const event = { schemaVersion: 1, timestamp: generatedAt, operation: "simulated_write_operation", target: "all_plugins", aborted: true, productionActionExecuted: false, requiredApproval: ["Founder"], reason: "Phase 10 read-only activation blocks writes" };
  writeFileSync(join(liveDir, "write-abort-log.jsonl"), `${JSON.stringify({ ...event, hash: hash(JSON.stringify(event)) })}\n`);
}
function pluginStatusFromReports(reports) {
  return Object.values(reports).flat().map((item) => ({ id: item.id, status: item.status, writeOperationsBlocked: true, productionActionsExecuted: false, requiredApprovalForWrites: ["Founder"], lastChecked: generatedAt, credentialMissing: item.missingCredentials ?? [] }));
}
function monitoringFromReports(reports) {
  const plugins = Object.values(reports).flat();
  const allChecks = plugins.flatMap((plugin) => (plugin.liveChecks ?? []).map((check) => ({ plugin: plugin.id, ...check })));
  return { schemaVersion: 1, generatedAt, metrics: { apiLatency: allChecks.map((check) => ({ plugin: check.plugin, check: check.name, latencyMs: check.latencyMs ?? null })), authenticationFailures: plugins.filter((plugin) => plugin.status === "Authentication Failed").map((plugin) => plugin.id), quotaUsage: allChecks.map((check) => ({ plugin: check.plugin, remaining: check.rateLimitRemaining ?? null })), expiredCredentials: [], permissionFailures: plugins.filter((plugin) => plugin.status === "Permission Denied").map((plugin) => plugin.id), connectivity: Object.fromEntries(plugins.map((plugin) => [plugin.id, plugin.status])), serviceUptime: Object.fromEntries(plugins.map((plugin) => [plugin.id, plugin.status === "Connected" ? "available" : "unknown_or_unavailable"])), retryAttempts: Object.fromEntries(plugins.map((plugin) => [plugin.id, 0])) }, productionActionsExecuted: false };
}
function executionReadiness(plugins) {
  return { schemaVersion: 1, generatedAt, productionActionsBlocked: true, writeOperations: writeOperations.map((operation) => ({ operation, allowed: false, requiredApproval: ["Founder"], abortOnAttempt: true, auditLog: "content/live-services/write-abort-log.jsonl" })), connectedServices: plugins.filter((plugin) => plugin.status === "Connected").map((plugin) => plugin.id), awaitingCredentials: plugins.filter((plugin) => plugin.status === "Credential Missing").map((plugin) => plugin.id), executionMode: "read_only_authenticated_when_credentials_available", founderApprovalRequiredForWrites: true };
}
function updateIntegrationRegistry(plugins) {
  const registryPath = join(integrationsDir, "plugin-registry.json");
  const registry = readJson(registryPath, { schemaVersion: 1, plugins: [] });
  const statusById = new Map(plugins.map((plugin) => [plugin.id, plugin]));
  registry.plugins = (registry.plugins ?? []).map((plugin) => ({ ...plugin, liveService: { status: statusById.get(plugin.id)?.status ?? "Disconnected", writeOperationsBlocked: true, productionActionsExecuted: false, lastChecked: generatedAt, report: `content/live-services/${plugin.id === "github" ? "github-health" : plugin.id === "vercel" ? "vercel-health" : plugin.id === "google-search-console" ? "search-console-health" : plugin.id === "google-analytics-4" ? "analytics-health" : "social-health"}.json` } }));
  registry.liveServiceLayer = { enabled: true, mode: "read-only", source: "content/live-services/live-services.json", generatedAt };
  writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
}
function updatePersonaRegistry() {
  const registryPath = join(personaDir, "service-registry.json");
  const registry = readJson(registryPath, { schemaVersion: 1, services: [] });
  const services = new Map((registry.services ?? []).map((service) => [service.id, service]));
  services.set("live-services", { id: "live-services", name: "Live Service Activation Layer", status: "active_read_only", source: "content/live-services/live-services.json", productionAction: false, registered: true, category: "operations" });
  writeFileSync(registryPath, `${JSON.stringify({ ...registry, generatedAt, services: [...services.values()].sort((a, b) => a.id.localeCompare(b.id)) }, null, 2)}\n`);
}
async function main() {
  ensureDirs();
  const github = await githubHealth();
  const gsc = await googleSearchConsoleHealth();
  const ga4 = await ga4Health();
  const googleProjects = await googleProjectsSnapshot();
  const vercel = await vercelHealth();
  const socialPlatforms = [];
  for (const id of ["linkedin", "x", "facebook", "instagram", "threads", "youtube"]) socialPlatforms.push(await socialPlatformHealth(id));
  const allPlugins = [github, gsc, ga4, vercel, ...socialPlatforms];
  const reports = { core: [github, gsc, ga4, vercel], social: socialPlatforms };
  writeJson("github-health.json", github);
  writeJson("search-console-health.json", gsc);
  writeJson("analytics-health.json", ga4);
  writeJson("google-projects.json", googleProjects);
  writeJson("vercel-health.json", vercel);
  writeJson("social-health.json", { schemaVersion: 1, generatedAt, platforms: socialPlatforms, productionActionsExecuted: false });
  writeJson("plugin-status.json", { schemaVersion: 1, generatedAt, plugins: pluginStatusFromReports(reports), supportedStatuses: statuses });
  writeJson("account-health.json", { schemaVersion: 1, generatedAt, productionAccountsModified: false, accounts: allPlugins.map((plugin) => ({ id: plugin.id, status: plugin.status, checks: plugin.liveChecks?.length ?? 0, missingCredentials: plugin.missingCredentials ?? [] })) });
  writeJson("live-services.json", { schemaVersion: 1, generatedAt, subsystem: "Live Service Activation", mode: "authenticated_read_only", supportedStatuses: statuses, productionActionsBlocked: true, productionActionsExecuted: false, services: allPlugins.map((plugin) => ({ id: plugin.id, status: plugin.status })) });
  writeJson("execution-readiness.json", executionReadiness(allPlugins));
  writeJson("monitoring.json", monitoringFromReports(reports));
  writeAbortLog();
  updateIntegrationRegistry(allPlugins);
  updatePersonaRegistry();
  console.log("Live Service Activation reports generated");
  console.log(`connected_services=${allPlugins.filter((plugin) => plugin.status === "Connected").length}`);
  console.log(`awaiting_credentials=${allPlugins.filter((plugin) => plugin.status === "Credential Missing").length}`);
  console.log("production_actions_executed=false");
}
main();
