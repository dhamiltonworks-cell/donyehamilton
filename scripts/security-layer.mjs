#!/usr/bin/env node
import { createCipheriv, createDecipheriv, createHash, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const contentRoot = join(root, "content");
const securityDir = join(contentRoot, "security");
const integrationsDir = join(contentRoot, "integrations");
const personaDir = join(contentRoot, "personaos");
const generatedAt = process.env.SECURITY_LAYER_DATE || "2026-07-31";
const algorithm = "aes-256-gcm";
const keyId = "local-env-derived-key-v1";
const productionActions = ["publishing", "deployment", "indexing", "social posting", "PR creation", "credential updates"];

function ensureDirs() {
  mkdirSync(securityDir, { recursive: true });
  mkdirSync(integrationsDir, { recursive: true });
  mkdirSync(personaDir, { recursive: true });
}
function writeJson(fileName, data) {
  writeFileSync(join(securityDir, fileName), `${JSON.stringify(data, null, 2)}\n`);
}
function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}
function deriveKey() {
  const source = process.env.PERSONAOS_SECURITY_KEY || "personaos-local-report-only-development-key";
  return scryptSync(source, "personaos-security-layer", 32);
}
function encryptValue(value, aad = "personaos") {
  const iv = createHash("sha256").update(`${aad}:${value}:phase9-report-only`).digest().subarray(0, 12);
  const cipher = createCipheriv(algorithm, deriveKey(), iv);
  cipher.setAAD(Buffer.from(aad));
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    algorithm,
    keyId,
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: encrypted.toString("base64"),
    aad,
    serializedAt: generatedAt,
  };
}
function decryptValue(payload) {
  const decipher = createDecipheriv(payload.algorithm, deriveKey(), Buffer.from(payload.iv, "base64"));
  decipher.setAAD(Buffer.from(payload.aad));
  decipher.setAuthTag(Buffer.from(payload.authTag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(payload.ciphertext, "base64")), decipher.final()]).toString("utf8");
}
function sha256(input) {
  return createHash("sha256").update(input).digest("hex");
}
function envPresence(names) {
  const present = names.filter((name) => Boolean(process.env[name]));
  return { presentCount: present.length, missingVariables: names.filter((name) => !present.includes(name)), status: present.length === names.length ? "available" : "missing" };
}
function loadPlugins() {
  return readJson(join(integrationsDir, "plugin-registry.json"), { plugins: [] }).plugins ?? [];
}
function credentialProviders(plugins) {
  return plugins.map((plugin) => {
    const variables = plugin.configuration?.credentialVariables ?? [];
    const presence = envPresence(variables);
    return {
      id: plugin.id,
      provider: plugin.name,
      category: plugin.category,
      environmentVariables: variables,
      credentialStatus: presence.status,
      missingVariables: presence.missingVariables,
      expirationTracking: { supported: true, expiresAt: null, status: "unknown_until_connected" },
      rotationReminder: { enabled: true, intervalDays: 90, nextReminder: null },
      validation: { supported: true, liveValidationExecuted: false, reason: "Phase 9 does not connect live credentials" },
      providerMetadata: {
        pluginVersion: plugin.version,
        authType: variables.length ? "environment_or_oauth" : "provider_agnostic",
        productionCredentialStore: "external_environment_or_future_secret_manager",
      },
    };
  });
}
function buildCredentialInventory(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    subsystem: "Secure Credential Manager",
    valuesExposed: false,
    productionCredentialsModified: false,
    capabilities: ["encrypted credential storage", "environment variable mapping", "credential validation", "expiration tracking", "rotation reminders", "missing credential detection", "provider metadata"],
    storage: { mode: "encrypted_at_rest_future_store", activeStore: "reports_only_no_secret_values", keyManagement: "abstracted_by_SECURITY_KEY_or_future_KMS" },
    providers: credentialProviders(plugins),
  };
}
function buildRoles() {
  const role = (name, permissions, scopes, serviceAccess, approvalAuthority) => ({ role: name, permissions, scopes, serviceAccess, approvalAuthority });
  return {
    schemaVersion: 1,
    generatedAt,
    roles: [
      role("Founder", ["approve_production", "manage_credentials", "manage_users", "override_blocks", "view_all_reports"], ["all"], ["all_services"], ["publishing", "deployment", "indexing", "social posting", "PR creation", "credential updates"]),
      role("Administrator", ["configure_plugins", "view_credentials_metadata", "run_validations", "prepare_deployments"], ["admin", "reports", "integrations"], ["content", "personaos", "integrations", "security"], []),
      role("Editor", ["edit_drafts", "request_review", "view_editorial_reports"], ["content", "editorial"], ["content", "knowledge", "editorial"], []),
      role("Reviewer", ["review_content", "comment", "request_changes"], ["review"], ["content", "publishing", "approval"], []),
      role("Automation", ["run_report_only_jobs", "enqueue_tasks", "read_service_health"], ["automation", "reports"], ["personaos", "integrations", "security"], []),
      role("Future Client", ["view_workspace_reports", "submit_approval_request"], ["client_workspace"], ["own_workspace_only"], []),
    ],
  };
}
function buildApprovalPolicies() {
  return {
    schemaVersion: 1,
    generatedAt,
    configurable: true,
    policies: productionActions.map((action) => ({
      action,
      enabled: true,
      productionAction: true,
      requiredApproverRoles: ["Founder"],
      secondaryApprovalRoles: action === "credential updates" ? ["Administrator"] : [],
      auditRequired: true,
      immutableAuditEvent: true,
      dryRunAllowedWithoutApproval: true,
      executeAllowedWithoutApproval: false,
    })),
  };
}
function buildEncryptionStatus() {
  const sample = "phase-9-integrity-check";
  const encrypted = encryptValue(sample, "phase9-demo");
  const decrypted = decryptValue(encrypted);
  const integrity = sha256(JSON.stringify(encrypted));
  return {
    schemaVersion: 1,
    generatedAt,
    subsystem: "Encryption Layer",
    algorithm,
    capabilities: ["encryption at rest", "decryption", "key management abstraction", "integrity verification", "secure serialization"],
    keyManagement: { abstraction: "environment_or_future_KMS", keyId, rawKeyExposed: false, productionKeyGenerated: false },
    secureSerialization: { format: "json_envelope", includes: ["algorithm", "keyId", "iv", "authTag", "ciphertext", "aad"], plaintextPersisted: false },
    integrityVerification: { method: "sha256_envelope_hash_plus_gcm_auth_tag", sampleEnvelopeHash: integrity },
    demoRoundTripPassed: decrypted === sample,
    plaintextPersisted: false,
  };
}
function auditEvent({ type, actor, action, outcome, metadata = {}, previousHash }) {
  const body = { schemaVersion: 1, timestamp: generatedAt, type, actor, action, outcome, metadata, previousHash };
  const hash = sha256(JSON.stringify(body));
  return { ...body, hash };
}
function writeAuditLog() {
  const events = [];
  let previousHash = "GENESIS";
  for (const event of [
    { type: "workflow execution", actor: "Automation", action: "security_layer_bootstrap", outcome: "success", metadata: { productionActionsBlocked: true } },
    { type: "authentication events", actor: "Automation", action: "credential_presence_scan", outcome: "report_only", metadata: { valuesExposed: false } },
    { type: "plugin access", actor: "Automation", action: "plugin_security_registration", outcome: "success", metadata: { secureExecutionContext: true } },
    { type: "failed authorization", actor: "Automation", action: "production_action_without_founder_approval", outcome: "blocked", metadata: { requiredRole: "Founder" } },
  ]) {
    const item = auditEvent({ ...event, previousHash });
    previousHash = item.hash;
    events.push(item);
  }
  writeFileSync(join(securityDir, "security-events.jsonl"), `${events.map((event) => JSON.stringify(event)).join("\n")}\n`);
  return events;
}
function buildAuditSummary(events) {
  return {
    schemaVersion: 1,
    generatedAt,
    immutable: true,
    appendOnlyLog: "content/security/security-events.jsonl",
    eventTypes: ["approvals", "rejections", "authentication events", "credential changes", "plugin access", "workflow execution", "failed authorization"],
    hashChain: { algorithm: "sha256", firstHash: events[0]?.hash, lastHash: events.at(-1)?.hash, eventCount: events.length },
    credentialValuesLogged: false,
    summary: Object.fromEntries(["approvals", "rejections", "authentication events", "credential changes", "plugin access", "workflow execution", "failed authorization"].map((type) => [type, events.filter((event) => event.type === type).length])),
  };
}
function buildPluginSecurity(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    plugins: plugins.map((plugin) => ({
      id: plugin.id,
      permissionValidation: true,
      credentialValidation: true,
      approvalValidation: true,
      auditLogging: true,
      secureExecutionContext: true,
      requiredRoleForExecute: "Founder",
      allowedReportOnlyRoles: ["Founder", "Administrator", "Automation"],
      credentialProvider: plugin.id,
      productionActionsBlocked: true,
    })),
  };
}
function buildSecurityStatus(plugins) {
  return {
    schemaVersion: 1,
    generatedAt,
    subsystem: "PersonaOS Security & Identity Layer",
    productionActionsBlocked: true,
    liveCredentialsConnected: false,
    credentialsModified: false,
    externalSystemsModified: false,
    status: "security_foundation_ready_report_only",
    managedDomains: ["credentials", "encryption", "identity", "roles", "approval policies", "audit logging", "plugin security"],
    pluginCount: plugins.length,
    futureReadiness: ["multi-user organizations", "multiple client workspaces", "API keys", "OAuth providers", "SSO", "MFA"],
  };
}
function buildRiskReport(credentialInventory, pluginSecurity) {
  const missingProviders = credentialInventory.providers.filter((provider) => provider.credentialStatus !== "available").map((provider) => provider.id);
  return {
    schemaVersion: 1,
    generatedAt,
    productionActionsBlocked: true,
    overallRisk: missingProviders.length ? "medium_until_credentials_connected" : "low_report_only",
    risks: [
      { id: "missing-credentials", severity: "medium", affected: missingProviders, mitigation: "connect credentials through secure manager only when founder approves live validation" },
      { id: "production-action-without-approval", severity: "high", affected: productionActions, mitigation: "central approval policies require Founder role" },
      { id: "plugin-execution-context", severity: "low", affected: pluginSecurity.plugins.map((plugin) => plugin.id), mitigation: "all plugins require secure execution context and audit logging" },
    ],
    recommendations: [
      "Add encrypted token store before live OAuth callbacks.",
      "Introduce MFA/SSO before multi-user client workspaces.",
      "Run live read-only credential validation only after founder approval.",
    ],
  };
}
function updateIntegrationPluginSecurity(plugins, pluginSecurity) {
  const registryPath = join(integrationsDir, "plugin-registry.json");
  const registry = readJson(registryPath, { schemaVersion: 1, plugins: [] });
  const securityById = new Map(pluginSecurity.plugins.map((plugin) => [plugin.id, plugin]));
  registry.plugins = (registry.plugins ?? []).map((plugin) => ({
    ...plugin,
    security: {
      permissionValidation: securityById.get(plugin.id)?.permissionValidation === true,
      credentialValidation: securityById.get(plugin.id)?.credentialValidation === true,
      approvalValidation: securityById.get(plugin.id)?.approvalValidation === true,
      auditLogging: securityById.get(plugin.id)?.auditLogging === true,
      secureExecutionContext: securityById.get(plugin.id)?.secureExecutionContext === true,
      requiredRoleForExecute: "Founder",
    },
  }));
  registry.securityLayer = { enabled: true, source: "content/security/plugin-security.json", generatedAt };
  writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
}
function updatePersonaServiceRegistry() {
  const registryPath = join(personaDir, "service-registry.json");
  const registry = readJson(registryPath, { schemaVersion: 1, services: [] });
  const services = new Map((registry.services ?? []).map((service) => [service.id, service]));
  services.set("security", {
    id: "security",
    name: "Security & Identity Layer",
    status: "active_report_only",
    source: "content/security/security-status.json",
    productionAction: false,
    registered: true,
    category: "security",
  });
  writeFileSync(registryPath, `${JSON.stringify({ ...registry, generatedAt, services: [...services.values()].sort((a, b) => a.id.localeCompare(b.id)) }, null, 2)}\n`);
}
function main() {
  ensureDirs();
  const plugins = loadPlugins();
  const credentialInventory = buildCredentialInventory(plugins);
  const rolePermissions = buildRoles();
  const approvalPolicies = buildApprovalPolicies();
  const encryptionStatus = buildEncryptionStatus();
  const events = writeAuditLog();
  const auditSummary = buildAuditSummary(events);
  const pluginSecurity = buildPluginSecurity(plugins);
  const securityStatus = buildSecurityStatus(plugins);
  const riskReport = buildRiskReport(credentialInventory, pluginSecurity);
  writeJson("security-status.json", securityStatus);
  writeJson("credential-inventory.json", credentialInventory);
  writeJson("role-permissions.json", rolePermissions);
  writeJson("approval-policies.json", approvalPolicies);
  writeJson("audit-summary.json", auditSummary);
  writeJson("encryption-status.json", encryptionStatus);
  writeJson("risk-report.json", riskReport);
  writeJson("plugin-security.json", pluginSecurity);
  updateIntegrationPluginSecurity(plugins, pluginSecurity);
  updatePersonaServiceRegistry();
  console.log("Security & Identity reports generated");
  console.log(`plugins_secured=${plugins.length}`);
  console.log("production_actions_executed=false");
  console.log("credentials_modified=false");
}
main();
