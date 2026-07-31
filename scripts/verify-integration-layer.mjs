import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const integrationDir = join(root, "content", "integrations");
const requiredFiles = [
  "scripts/integration-layer.mjs",
  "scripts/verify-integration-layer.mjs",
  "content/integrations/integration-status.json",
  "content/integrations/plugin-health.json",
  "content/integrations/credential-status.json",
  "content/integrations/analytics-summary.json",
  "content/integrations/deployment-summary.json",
  "content/integrations/social-status.json",
  "content/integrations/service-health.json",
  "content/integrations/system-readiness.json",
  "content/integrations/plugin-registry.json",
  "content/integrations/monitoring-report.json",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing Phase 8 file: ${file}`);
}
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const script of ["integrations:prepare", "integrations:verify", "test:integration-layer"]) {
  if (!packageJson.scripts?.[script]) throw new Error(`package.json missing script ${script}`);
}
const readJson = (file) => JSON.parse(readFileSync(join(integrationDir, file), "utf8"));
const registry = readJson("plugin-registry.json");
const status = readJson("integration-status.json");
const health = readJson("plugin-health.json");
const credentials = readJson("credential-status.json");
const analytics = readJson("analytics-summary.json");
const deployment = readJson("deployment-summary.json");
const social = readJson("social-status.json");
const serviceHealth = readJson("service-health.json");
const readiness = readJson("system-readiness.json");
const monitoring = readJson("monitoring-report.json");

const requiredMethods = ["connect", "authenticate", "health", "validate", "execute", "rollback", "disconnect"];
const requiredPlugins = ["google-search-console", "google-analytics-4", "github", "vercel", "linkedin", "x", "facebook", "instagram", "threads", "youtube", "newsletter", "crm"];
if (registry.schemaVersion !== 1) throw new Error("plugin registry schemaVersion must be 1");
for (const pluginId of requiredPlugins) {
  const plugin = registry.plugins?.find((item) => item.id === pluginId);
  if (!plugin) throw new Error(`plugin missing: ${pluginId}`);
  if (!plugin.version) throw new Error(`${pluginId} missing version`);
  if (!plugin.configuration) throw new Error(`${pluginId} missing configuration`);
  if (!plugin.discovery || !plugin.registered) throw new Error(`${pluginId} must support discovery and registration`);
  for (const method of requiredMethods) {
    if (!plugin.interface?.includes(method)) throw new Error(`${pluginId} missing interface method ${method}`);
  }
  if (plugin.productionActionsBlocked !== true) throw new Error(`${pluginId} must block production actions`);
}
for (const pluginId of requiredPlugins) {
  if (!status.integrations?.some((item) => item.id === pluginId)) throw new Error(`integration status missing ${pluginId}`);
  if (!health.plugins?.some((item) => item.id === pluginId)) throw new Error(`plugin health missing ${pluginId}`);
  if (!credentials.credentials?.some((item) => item.id === pluginId)) throw new Error(`credential status missing ${pluginId}`);
}
const gsc = status.integrations.find((item) => item.id === "google-search-console");
for (const capability of ["propertyDiscovery", "credentialValidation", "indexingRequests", "indexingStatus", "sitemapVerification", "crawlErrorRetrieval", "indexingHistory"]) {
  if (!gsc.capabilities?.includes(capability)) throw new Error(`GSC missing capability ${capability}`);
}
if (gsc.liveIndexingExecuted !== false) throw new Error("GSC must not execute live indexing");
const ga4 = status.integrations.find((item) => item.id === "google-analytics-4");
for (const capability of ["pageViews", "sessions", "users", "engagement", "acquisition", "articlePerformance", "organicTraffic", "customMetrics"]) {
  if (!ga4.capabilities?.includes(capability)) throw new Error(`GA4 missing capability ${capability}`);
}
if (analytics.productionQueriesExecuted !== false) throw new Error("analytics report must not execute production queries");
const github = status.integrations.find((item) => item.id === "github");
for (const capability of ["repositoryValidation", "branchStatus", "pullRequestPreparation", "releasePreparation", "deploymentReadiness", "commitVerification"]) {
  if (!github.capabilities?.includes(capability)) throw new Error(`GitHub missing capability ${capability}`);
}
if (github.productionActionsExecuted !== false) throw new Error("GitHub plugin must not push/create PR");
const vercel = status.integrations.find((item) => item.id === "vercel");
for (const capability of ["deploymentPreparation", "deploymentStatusRetrieval", "deploymentVerification", "rollbackPlanning", "productionVerification"]) {
  if (!vercel.capabilities?.includes(capability)) throw new Error(`Vercel missing capability ${capability}`);
}
if (vercel.productionActionsExecuted !== false) throw new Error("Vercel plugin must not deploy");
for (const id of ["linkedin", "x", "facebook", "instagram", "threads", "youtube"]) {
  const item = social.platforms?.find((platform) => platform.id === id);
  if (!item) throw new Error(`social status missing ${id}`);
  for (const capability of ["authentication", "profileValidation", "publishingPreparation", "schedulingPreparation", "analyticsRetrieval", "postHistory", "healthMonitoring"]) {
    if (!item.capabilities?.includes(capability)) throw new Error(`${id} social plugin missing ${capability}`);
  }
  if (item.automaticPosting !== false) throw new Error(`${id} must not auto-post`);
  if (!item.publishPayload) throw new Error(`${id} must generate publish payload`);
}
for (const id of ["newsletter", "crm"]) {
  const plugin = registry.plugins.find((item) => item.id === id);
  for (const capability of ["subscriberSync", "campaignPreparation", "segmentation", "audienceHealth"]) {
    if (!plugin.capabilities?.includes(capability)) throw new Error(`${id} missing ${capability}`);
  }
  if (plugin.providerAgnostic !== true) throw new Error(`${id} must remain provider-agnostic`);
}
for (const metric of ["authenticationFailures", "expiredCredentials", "apiQuotaUsage", "retryAttempts", "pluginAvailability", "serviceLatency", "failedOperations"]) {
  if (monitoring.metrics?.[metric] === undefined) throw new Error(`monitoring missing ${metric}`);
}
if (readiness.productionActionsBlocked !== true) throw new Error("system readiness must block production actions");
if (!readiness.extensibility?.newPluginsWithoutOrchestratorChanges) throw new Error("extensibility guarantee missing");
const serviceRegistry = JSON.parse(readFileSync(join(root, "content", "personaos", "service-registry.json"), "utf8"));
for (const pluginId of requiredPlugins) {
  if (!serviceRegistry.services?.some((service) => service.id === pluginId || service.pluginId === pluginId)) throw new Error(`PersonaOS service registry missing plugin ${pluginId}`);
}
const reports = readdirSync(integrationDir).filter((file) => file.endsWith(".json"));
for (const file of ["integration-status.json", "plugin-health.json", "credential-status.json", "analytics-summary.json", "deployment-summary.json", "social-status.json", "service-health.json", "system-readiness.json"]) {
  if (!reports.includes(file)) throw new Error(`missing integration dashboard report ${file}`);
}
console.log("integration-layer verification passed");
