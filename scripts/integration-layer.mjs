#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const contentRoot = join(root, "content");
const integrationDir = join(contentRoot, "integrations");
const personaDir = join(contentRoot, "personaos");
const generatedAt = process.env.INTEGRATION_LAYER_DATE || "2026-07-31";
const pluginInterface = ["connect", "authenticate", "health", "validate", "execute", "rollback", "disconnect"];
const productionActions = ["publish", "deploy", "push", "merge", "request_indexing", "post_to_social", "modify_production_credentials"];

function ensureDirs() {
  mkdirSync(integrationDir, { recursive: true });
  mkdirSync(personaDir, { recursive: true });
}
function writeJson(fileName, data) {
  writeFileSync(join(integrationDir, fileName), `${JSON.stringify(data, null, 2)}\n`);
}
function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}
function envStatus(names) {
  const present = names.filter((name) => Boolean(process.env[name]));
  return {
    status: present.length === names.length ? "available" : "unavailable",
    presentVariables: present,
    missingVariables: names.filter((name) => !present.includes(name)),
    valuesExposed: false,
  };
}
function plugin({ id, name, category, version = "1.0.0", capabilities, credentialVariables = [], dependencies = [], providerAgnostic = false }) {
  const creds = envStatus(credentialVariables);
  return {
    id,
    name,
    category,
    version,
    registered: true,
    discovery: true,
    interface: pluginInterface,
    configuration: {
      mode: "report-only",
      productionActionsBlocked: true,
      credentialVariables,
      secretsStoredInRepo: false,
      approvalRequiredForExecute: true,
    },
    capabilities,
    dependencies,
    providerAgnostic,
    credentialStatus: creds.status,
    healthStatus: creds.status === "available" ? "ready_for_read_only_validation" : "waiting_for_credentials",
    productionActionsBlocked: true,
  };
}
function buildPlugins() {
  return [
    plugin({
      id: "google-search-console",
      name: "Google Search Console Plugin",
      category: "search",
      capabilities: ["propertyDiscovery", "credentialValidation", "indexingRequests", "indexingStatus", "sitemapVerification", "crawlErrorRetrieval", "indexingHistory"],
      credentialVariables: ["GOOGLE_APPLICATION_CREDENTIALS", "GOOGLE_SEARCH_CONSOLE_SITE_URL"],
      dependencies: ["sitemap", "publishedUrl", "founderApproval"],
    }),
    plugin({
      id: "google-analytics-4",
      name: "Google Analytics 4 Plugin",
      category: "analytics",
      capabilities: ["pageViews", "sessions", "users", "engagement", "acquisition", "articlePerformance", "organicTraffic", "customMetrics"],
      credentialVariables: ["GA4_PROPERTY_ID", "GOOGLE_APPLICATION_CREDENTIALS"],
      dependencies: ["publishedUrl"],
    }),
    plugin({
      id: "github",
      name: "GitHub Plugin",
      category: "deployment",
      capabilities: ["repositoryValidation", "branchStatus", "pullRequestPreparation", "releasePreparation", "deploymentReadiness", "commitVerification"],
      credentialVariables: ["GITHUB_TOKEN"],
      dependencies: ["gitRepository", "featureBranch", "founderApproval"],
    }),
    plugin({
      id: "vercel",
      name: "Vercel Plugin",
      category: "deployment",
      capabilities: ["deploymentPreparation", "deploymentStatusRetrieval", "deploymentVerification", "rollbackPlanning", "productionVerification"],
      credentialVariables: ["VERCEL_TOKEN", "VERCEL_PROJECT_ID", "VERCEL_ORG_ID"],
      dependencies: ["github", "approvedPullRequest", "founderApproval"],
    }),
    ...["linkedin", "x", "facebook", "instagram", "threads", "youtube"].map((id) => plugin({
      id,
      name: `${id === "x" ? "X" : id[0].toUpperCase() + id.slice(1)} Social Plugin`,
      category: "social",
      capabilities: ["authentication", "profileValidation", "publishingPreparation", "schedulingPreparation", "analyticsRetrieval", "postHistory", "healthMonitoring"],
      credentialVariables: socialCredentialVariables(id),
      dependencies: ["approvedArticle", "socialPackage", "founderApproval"],
    })),
    plugin({
      id: "newsletter",
      name: "Newsletter Plugin",
      category: "audience",
      capabilities: ["subscriberSync", "campaignPreparation", "segmentation", "audienceHealth"],
      credentialVariables: ["NEWSLETTER_PROVIDER", "NEWSLETTER_API_KEY"],
      dependencies: ["approvedArticle", "founderApproval"],
      providerAgnostic: true,
    }),
    plugin({
      id: "crm",
      name: "CRM Plugin",
      category: "audience",
      capabilities: ["subscriberSync", "campaignPreparation", "segmentation", "audienceHealth"],
      credentialVariables: ["CRM_PROVIDER", "CRM_API_KEY"],
      dependencies: ["approvedAudiencePlan", "founderApproval"],
      providerAgnostic: true,
    }),
  ];
}
function socialCredentialVariables(id) {
  const map = {
    linkedin: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_ACCESS_TOKEN"],
    x: ["X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_TOKEN_SECRET", "X_BEARER_TOKEN"],
    facebook: ["META_APP_ID", "META_APP_SECRET", "META_ACCESS_TOKEN", "META_PAGE_ACCESS_TOKEN"],
    instagram: ["META_APP_ID", "META_APP_SECRET", "INSTAGRAM_BUSINESS_ACCOUNT_ID", "META_PAGE_ACCESS_TOKEN"],
    threads: ["THREADS_CLIENT_ID", "THREADS_CLIENT_SECRET", "THREADS_ACCESS_TOKEN"],
    youtube: ["YOUTUBE_API_KEY", "YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET"],
  };
  return map[id] ?? [];
}
function methodContracts(pluginItem) {
  return pluginInterface.map((method) => ({
    method,
    pluginId: pluginItem.id,
    productionAction: method === "execute" ? "blocked_without_founder_approval" : false,
    reportOnly: true,
    returns: method === "health" ? "status, latency, quota, credential state" : "structured result with errors and rollback plan",
  }));
}
function integrationStatus(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    subsystem: "PersonaOS Integration & Automation Layer",
    productionActionsBlocked: true,
    productionActionsExecuted: false,
    integrations: plugins.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      version: item.version,
      status: item.credentialStatus === "available" ? "configured_report_only" : "waiting_for_credentials",
      capabilities: item.capabilities,
      credentialStatus: item.credentialStatus,
      healthStatus: item.healthStatus,
      liveIndexingExecuted: false,
      productionActionsExecuted: false,
      automaticPosting: false,
      interfaceContracts: methodContracts(item),
    })),
  };
}
function pluginHealth(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    plugins: plugins.map((item) => ({
      id: item.id,
      availability: "available_locally",
      healthStatus: item.healthStatus,
      dependenciesValid: item.dependencies.every(Boolean),
      latencyMs: null,
      quota: { status: "unknown_until_authenticated", used: null, remaining: null },
      retries: { attempts: 0, maxRetries: 2 },
      lastChecked: generatedAt,
      errors: item.credentialStatus === "available" ? [] : ["credentials unavailable"],
    })),
  };
}
function credentialStatus(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    valuesExposed: false,
    productionCredentialsModified: false,
    credentials: plugins.map((item) => ({
      id: item.id,
      status: item.credentialStatus,
      requiredVariables: item.configuration.credentialVariables,
      missingVariables: envStatus(item.configuration.credentialVariables).missingVariables,
      expired: "unknown_until_authenticated",
      lastValidated: null,
    })),
  };
}
function analyticsSummary(plugins) {
  const ga4 = plugins.find((item) => item.id === "google-analytics-4");
  return {
    schemaVersion: 1,
    generatedAt,
    productionQueriesExecuted: false,
    provider: "google-analytics-4",
    credentialStatus: ga4.credentialStatus,
    metricsSupported: ["pageViews", "sessions", "users", "engagement", "acquisition", "articlePerformance", "organicTraffic", "customMetrics"],
    currentData: { status: "unavailable", reason: ga4.credentialStatus === "available" ? "live analytics query intentionally not executed in Phase 8" : "GA4 credentials unavailable" },
    reportOnly: true,
  };
}
function deploymentSummary(plugins) {
  const github = plugins.find((item) => item.id === "github");
  const vercel = plugins.find((item) => item.id === "vercel");
  return {
    schemaVersion: 1,
    generatedAt,
    productionActionsExecuted: false,
    github: { credentialStatus: github.credentialStatus, supports: github.capabilities, pushExecuted: false, pullRequestCreated: false },
    vercel: { credentialStatus: vercel.credentialStatus, supports: vercel.capabilities, deploymentExecuted: false },
    readiness: "plan_ready_credentials_pending",
    rollbackPlanningAvailable: true,
  };
}
function socialStatus(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    automaticPosting: false,
    productionActionsExecuted: false,
    platforms: plugins.filter((item) => item.category === "social").map((item) => ({
      id: item.id,
      name: item.name,
      credentialStatus: item.credentialStatus,
      capabilities: item.capabilities,
      automaticPosting: false,
      publishPayload: {
        status: "generated_template_only",
        requiresFounderApproval: true,
        longVersion: "Use approved social-package.json content after article approval.",
        shortVersion: "Approval-gated post payload placeholder.",
        cta: "Read after founder approval.",
        hashtags: ["#PersonaOS", "#SEO", "#PersonalBranding"],
      },
      analyticsRetrieval: { status: "planned", productionQueryExecuted: false },
      postHistory: { status: "planned", productionQueryExecuted: false },
    })),
  };
}
function serviceHealth(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    serviceAvailability: plugins.map((item) => ({ id: item.id, available: true, authenticated: item.credentialStatus === "available", health: item.healthStatus })),
    failedOperations: [],
    productionActionsBlocked: true,
  };
}
function monitoringReport(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    metrics: {
      authenticationFailures: plugins.filter((item) => item.credentialStatus !== "available").map((item) => item.id),
      expiredCredentials: [],
      apiQuotaUsage: Object.fromEntries(plugins.map((item) => [item.id, { status: "unknown_until_authenticated", used: null, remaining: null }])),
      retryAttempts: Object.fromEntries(plugins.map((item) => [item.id, 0])),
      pluginAvailability: Object.fromEntries(plugins.map((item) => [item.id, "available_locally"])),
      serviceLatency: Object.fromEntries(plugins.map((item) => [item.id, null])),
      failedOperations: [],
    },
    monitoringMode: "local_report_only",
  };
}
function systemReadiness(plugins) {
  const configured = plugins.filter((item) => item.credentialStatus === "available").length;
  return {
    schemaVersion: 1,
    generatedAt,
    productionActionsBlocked: true,
    productionActions,
    readinessScore: Math.round((configured / plugins.length) * 100),
    status: configured === plugins.length ? "integrations_configured_report_only" : "integration_framework_ready_credentials_pending",
    blockers: plugins.filter((item) => item.credentialStatus !== "available").map((item) => ({ id: item.id, reason: "credentials unavailable" })),
    extensibility: {
      newPluginsWithoutOrchestratorChanges: true,
      registrationFile: "content/integrations/plugin-registry.json",
      consistentInterface: pluginInterface,
    },
  };
}
function registerPluginsWithPersonaOS(plugins) {
  const registryPath = join(personaDir, "service-registry.json");
  const registry = readJson(registryPath, { schemaVersion: 1, generatedAt, services: [] });
  const existing = new Map((registry.services ?? []).map((service) => [service.id, service]));
  for (const item of plugins) {
    existing.set(item.id, {
      ...(existing.get(item.id) ?? {}),
      id: item.id,
      pluginId: item.id,
      name: item.name,
      status: item.credentialStatus === "available" ? "registered_report_only" : "registered_credentials_pending",
      source: "content/integrations/plugin-registry.json",
      productionAction: false,
      registered: true,
      pluginVersion: item.version,
      category: item.category,
    });
  }
  writeFileSync(registryPath, `${JSON.stringify({ ...registry, generatedAt, services: [...existing.values()].sort((a, b) => a.id.localeCompare(b.id)) }, null, 2)}\n`);
}
function main() {
  ensureDirs();
  const previousRegistry = readJson(join(integrationDir, "plugin-registry.json"), { plugins: [], securityLayer: null });
  const previousSecurityById = new Map((previousRegistry.plugins ?? []).map((plugin) => [plugin.id, plugin.security]).filter(([, security]) => Boolean(security)));
  const previousLiveById = new Map((previousRegistry.plugins ?? []).map((plugin) => [plugin.id, plugin.liveService]).filter(([, liveService]) => Boolean(liveService)));
  const plugins = buildPlugins().map((plugin) => ({
    ...plugin,
    ...(previousSecurityById.has(plugin.id) ? { security: previousSecurityById.get(plugin.id) } : {}),
    ...(previousLiveById.has(plugin.id) ? { liveService: previousLiveById.get(plugin.id) } : {}),
  }));
  const registry = {
    schemaVersion: 1,
    generatedAt,
    securityLayer: previousRegistry.securityLayer ?? null,
    pluginSystem: {
      interface: pluginInterface,
      supports: ["plugin registration", "plugin discovery", "plugin versioning", "plugin configuration", "plugin health monitoring", "dependency validation"],
      productionActionsBlocked: true,
      secretsStoredInRepo: false,
    },
    plugins,
  };
  writeJson("plugin-registry.json", registry);
  writeJson("integration-status.json", integrationStatus(plugins));
  writeJson("plugin-health.json", pluginHealth(plugins));
  writeJson("credential-status.json", credentialStatus(plugins));
  writeJson("analytics-summary.json", analyticsSummary(plugins));
  writeJson("deployment-summary.json", deploymentSummary(plugins));
  writeJson("social-status.json", socialStatus(plugins));
  writeJson("service-health.json", serviceHealth(plugins));
  writeJson("system-readiness.json", systemReadiness(plugins));
  writeJson("monitoring-report.json", monitoringReport(plugins));
  registerPluginsWithPersonaOS(plugins);
  console.log("Integration & Automation reports generated");
  console.log(`plugins=${plugins.length}`);
  console.log("production_actions_executed=false");
  console.log("credentials_modified=false");
}
main();
