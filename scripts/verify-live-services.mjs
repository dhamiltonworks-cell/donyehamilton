import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const liveDir = join(root, "content", "live-services");
const requiredFiles = [
  "scripts/live-services.mjs",
  "scripts/verify-live-services.mjs",
  "content/live-services/live-services.json",
  "content/live-services/plugin-status.json",
  "content/live-services/account-health.json",
  "content/live-services/analytics-health.json",
  "content/live-services/search-console-health.json",
  "content/live-services/github-health.json",
  "content/live-services/vercel-health.json",
  "content/live-services/social-health.json",
  "content/live-services/execution-readiness.json",
  "content/live-services/monitoring.json",
  "content/live-services/write-abort-log.jsonl",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing Phase 10 file: ${file}`);
}
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const script of ["live:services", "live:verify", "test:live-services"]) {
  if (!packageJson.scripts?.[script]) throw new Error(`package.json missing script ${script}`);
}
const readJson = (file) => JSON.parse(readFileSync(join(liveDir, file), "utf8"));
const live = readJson("live-services.json");
const pluginStatus = readJson("plugin-status.json");
const account = readJson("account-health.json");
const analytics = readJson("analytics-health.json");
const gsc = readJson("search-console-health.json");
const github = readJson("github-health.json");
const vercel = readJson("vercel-health.json");
const social = readJson("social-health.json");
const readiness = readJson("execution-readiness.json");
const monitoring = readJson("monitoring.json");
const requiredReports = ["live-services.json", "plugin-status.json", "account-health.json", "analytics-health.json", "search-console-health.json", "github-health.json", "vercel-health.json", "social-health.json", "execution-readiness.json"];
for (const report of requiredReports) {
  if (!readdirSync(liveDir).includes(report)) throw new Error(`missing dashboard report ${report}`);
}
const requiredStatuses = ["Connected", "Disconnected", "Authentication Failed", "Credential Missing", "Permission Denied", "Quota Limited", "Ready"];
if (live.schemaVersion !== 1 || live.productionActionsBlocked !== true) throw new Error("live services must be schema v1 and production-blocked");
for (const status of requiredStatuses) {
  if (!live.supportedStatuses?.includes(status)) throw new Error(`missing plugin status ${status}`);
}
const requiredPlugins = ["github", "google-search-console", "google-analytics-4", "vercel", "linkedin", "x", "facebook", "instagram", "threads", "youtube"];
for (const pluginId of requiredPlugins) {
  const plugin = pluginStatus.plugins?.find((item) => item.id === pluginId);
  if (!plugin) throw new Error(`missing live plugin ${pluginId}`);
  if (!requiredStatuses.includes(plugin.status)) throw new Error(`${pluginId} has invalid status ${plugin.status}`);
  if (plugin.writeOperationsBlocked !== true) throw new Error(`${pluginId} write operations must be blocked`);
  if (plugin.productionActionsExecuted !== false) throw new Error(`${pluginId} must not execute production actions`);
}
for (const capability of ["repository validation", "branch discovery", "commit history", "release discovery", "pull request discovery", "workflow discovery", "deployment status", "contributor information"]) {
  if (!github.capabilities?.includes(capability)) throw new Error(`GitHub missing ${capability}`);
}
if (github.writeOperations?.some((op) => op.allowed !== false)) throw new Error("GitHub write operations must all be blocked");
for (const capability of ["property discovery", "sitemap discovery", "index coverage", "crawl status", "indexing history", "search performance retrieval"]) {
  if (!gsc.capabilities?.includes(capability)) throw new Error(`Search Console missing ${capability}`);
}
if (gsc.indexingRequestsSubmitted !== false || gsc.sitemapsModified !== false) throw new Error("Search Console must not submit indexing or modify sitemaps");
for (const capability of ["sessions", "users", "page views", "landing pages", "engagement", "traffic sources", "conversions", "article analytics"]) {
  if (!analytics.capabilities?.includes(capability)) throw new Error(`GA4 missing ${capability}`);
}
if (analytics.configurationModified !== false) throw new Error("GA4 configuration must not be modified");
for (const capability of ["project discovery", "deployment history", "deployment status", "environment discovery", "production health"]) {
  if (!vercel.capabilities?.includes(capability)) throw new Error(`Vercel missing ${capability}`);
}
if (vercel.deploymentsTriggered !== false || vercel.environmentModified !== false) throw new Error("Vercel must not deploy or modify env");
for (const platform of ["linkedin", "x", "facebook", "instagram", "threads", "youtube"]) {
  const item = social.platforms?.find((entry) => entry.id === platform);
  if (!item) throw new Error(`missing social platform ${platform}`);
  for (const capability of ["account verification", "profile information", "page information", "connected accounts", "publishing capability detection", "analytics retrieval"]) {
    if (!item.capabilities?.includes(capability)) throw new Error(`${platform} missing ${capability}`);
  }
  if (item.writeOperations?.some((op) => op.allowed !== false)) throw new Error(`${platform} write operations must be blocked`);
}
for (const operation of ["publishing", "deployments", "indexing", "PR creation", "social posting", "credential updates"]) {
  const rule = readiness.writeOperations?.find((item) => item.operation === operation);
  if (!rule) throw new Error(`missing execution readiness operation ${operation}`);
  if (rule.allowed !== false || !rule.requiredApproval?.includes("Founder")) throw new Error(`${operation} must require Founder approval and be blocked`);
}
for (const metric of ["apiLatency", "authenticationFailures", "quotaUsage", "expiredCredentials", "permissionFailures", "connectivity", "serviceUptime", "retryAttempts"]) {
  if (monitoring.metrics?.[metric] === undefined) throw new Error(`monitoring missing ${metric}`);
}
const abortLines = readFileSync(join(liveDir, "write-abort-log.jsonl"), "utf8").trim().split("\n").filter(Boolean);
if (abortLines.length < 1) throw new Error("write abort log must include simulated blocked write event");
for (const line of abortLines) {
  const event = JSON.parse(line);
  if (event.aborted !== true || event.productionActionExecuted !== false || !event.requiredApproval?.includes("Founder")) throw new Error("write abort event did not enforce Founder approval");
}
if (account.productionAccountsModified !== false) throw new Error("accounts must not be modified");
const integrationRegistry = JSON.parse(readFileSync(join(root, "content", "integrations", "plugin-registry.json"), "utf8"));
for (const pluginId of requiredPlugins) {
  const plugin = integrationRegistry.plugins?.find((item) => item.id === pluginId);
  if (!plugin?.liveService || plugin.liveService.writeOperationsBlocked !== true) throw new Error(`integration registry missing live service status for ${pluginId}`);
}
console.log("live-services verification passed");
