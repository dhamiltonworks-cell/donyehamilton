import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const securityDir = join(root, "content", "security");
const requiredFiles = [
  "scripts/security-layer.mjs",
  "scripts/verify-security-layer.mjs",
  "content/security/security-status.json",
  "content/security/credential-inventory.json",
  "content/security/role-permissions.json",
  "content/security/approval-policies.json",
  "content/security/audit-summary.json",
  "content/security/encryption-status.json",
  "content/security/risk-report.json",
  "content/security/plugin-security.json",
  "content/security/security-events.jsonl",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing Phase 9 file: ${file}`);
}
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const script of ["security:prepare", "security:verify", "test:security-layer"]) {
  if (!packageJson.scripts?.[script]) throw new Error(`package.json missing script ${script}`);
}
const readJson = (file) => JSON.parse(readFileSync(join(securityDir, file), "utf8"));
const status = readJson("security-status.json");
const credentials = readJson("credential-inventory.json");
const roles = readJson("role-permissions.json");
const policies = readJson("approval-policies.json");
const audit = readJson("audit-summary.json");
const encryption = readJson("encryption-status.json");
const risk = readJson("risk-report.json");
const pluginSecurity = readJson("plugin-security.json");

const requiredRoles = ["Founder", "Administrator", "Editor", "Reviewer", "Automation", "Future Client"];
const requiredReports = ["security-status.json", "credential-inventory.json", "role-permissions.json", "approval-policies.json", "audit-summary.json", "encryption-status.json", "risk-report.json"];
for (const file of requiredReports) {
  if (!readdirSync(securityDir).includes(file)) throw new Error(`missing security dashboard report ${file}`);
}
if (status.schemaVersion !== 1 || status.productionActionsBlocked !== true) throw new Error("security status must be schema v1 and block production actions");
if (status.liveCredentialsConnected !== false || status.credentialsModified !== false) throw new Error("security layer must not connect or modify credentials");
if (!status.futureReadiness?.includes("multi-user organizations") || !status.futureReadiness?.includes("MFA")) throw new Error("future readiness missing multi-user/MFA support");
for (const capability of ["encrypted credential storage", "environment variable mapping", "credential validation", "expiration tracking", "rotation reminders", "missing credential detection", "provider metadata"]) {
  if (!credentials.capabilities?.includes(capability)) throw new Error(`credential manager missing ${capability}`);
}
if (credentials.valuesExposed !== false || credentials.productionCredentialsModified !== false) throw new Error("credential inventory must not expose/modify values");
if (!credentials.providers?.length) throw new Error("credential providers missing");
for (const provider of credentials.providers) {
  if (!provider.providerMetadata || !Array.isArray(provider.environmentVariables)) throw new Error(`${provider.id} missing metadata/env mapping`);
  if (provider.valuePresent !== undefined) throw new Error(`${provider.id} must not expose value-level presence field`);
}
for (const capability of ["encryption at rest", "decryption", "key management abstraction", "integrity verification", "secure serialization"]) {
  if (!encryption.capabilities?.includes(capability)) throw new Error(`encryption layer missing ${capability}`);
}
if (!encryption.algorithm?.includes("aes-256-gcm")) throw new Error("encryption must use AES-256-GCM");
if (encryption.demoRoundTripPassed !== true || encryption.plaintextPersisted !== false) throw new Error("encryption round trip/integrity status invalid");
for (const role of requiredRoles) {
  const found = roles.roles?.find((item) => item.role === role);
  if (!found) throw new Error(`missing role ${role}`);
  for (const field of ["permissions", "scopes", "serviceAccess", "approvalAuthority"]) {
    if (found[field] === undefined) throw new Error(`${role} missing ${field}`);
  }
}
for (const action of ["publishing", "deployment", "indexing", "social posting", "PR creation", "credential updates"]) {
  const policy = policies.policies?.find((item) => item.action === action);
  if (!policy) throw new Error(`missing approval policy for ${action}`);
  if (!policy.requiredApproverRoles?.includes("Founder")) throw new Error(`${action} must require Founder approval`);
  if (policy.productionAction !== true) throw new Error(`${action} should be marked production action`);
}
for (const eventType of ["approvals", "rejections", "authentication events", "credential changes", "plugin access", "workflow execution", "failed authorization"]) {
  if (!audit.eventTypes?.includes(eventType)) throw new Error(`audit missing event type ${eventType}`);
}
if (audit.immutable !== true || audit.appendOnlyLog !== "content/security/security-events.jsonl") throw new Error("audit log must be immutable append-only JSONL");
const auditLines = readFileSync(join(securityDir, "security-events.jsonl"), "utf8").trim().split("\n").filter(Boolean);
if (auditLines.length < 3) throw new Error("audit log should include bootstrap events");
for (const line of auditLines) {
  const event = JSON.parse(line);
  if (!event.hash || !event.previousHash || event.credentialValue) throw new Error("audit event missing hash chain or exposed secret");
}
for (const plugin of pluginSecurity.plugins ?? []) {
  for (const field of ["permissionValidation", "credentialValidation", "approvalValidation", "auditLogging", "secureExecutionContext"]) {
    if (plugin[field] !== true) throw new Error(`${plugin.id} missing plugin security field ${field}`);
  }
}
if (!risk.risks?.some((item) => item.id === "missing-credentials")) throw new Error("risk report must include missing credentials risk");
if (risk.productionActionsBlocked !== true) throw new Error("risk report must block production actions");
const integrationRegistry = JSON.parse(readFileSync(join(root, "content", "integrations", "plugin-registry.json"), "utf8"));
for (const plugin of integrationRegistry.plugins ?? []) {
  if (!plugin.security || plugin.security.approvalValidation !== true || plugin.security.secureExecutionContext !== true) {
    throw new Error(`integration plugin ${plugin.id} missing security registration`);
  }
}
console.log("security-layer verification passed");
