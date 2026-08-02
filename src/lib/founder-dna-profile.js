import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const FOUNDER_DNA_FIELDS = Object.freeze([
  "founderName",
  "publicBiography",
  "mission",
  "vision",
  "coreValues",
  "writingStyle",
  "communicationStyle",
  "brandVoice",
  "publicPositioning",
  "topicsToOwn",
  "topicsToAvoid",
  "preferredTerminology",
  "products",
  "companies",
  "longTermGoals",
  "areasOfExpertise",
  "founderPhilosophy",
  "preferredArticleTone",
  "preferredArticleLength",
  "preferredReadingLevel",
]);

export const RECOMMENDED_FOUNDER_DNA_FIELDS = Object.freeze([...FOUNDER_DNA_FIELDS]);

const ARRAY_FIELDS = new Set([
  "coreValues",
  "topicsToOwn",
  "topicsToAvoid",
  "preferredTerminology",
  "products",
  "companies",
  "longTermGoals",
  "areasOfExpertise",
]);

const DEFAULT_PROFILE = Object.freeze({
  id: "fdna_default",
  version: "1.0.0",
  createdAt: null,
  updatedAt: null,
  visibility: "private",
  safety: {
    privateByDefault: true,
    publicUseRequiresFounderApproval: true,
    publishingIntegrationEnabled: false,
    conversationCaptureEnabled: false,
  },
  founderName: "",
  publicBiography: "",
  mission: "",
  vision: "",
  coreValues: [],
  writingStyle: "",
  communicationStyle: "",
  brandVoice: "",
  publicPositioning: "",
  topicsToOwn: [],
  topicsToAvoid: [],
  preferredTerminology: [],
  products: [],
  companies: [],
  longTermGoals: [],
  areasOfExpertise: [],
  founderPhilosophy: "",
  preferredArticleTone: "",
  preferredArticleLength: "",
  preferredReadingLevel: "",
});

function profilePath() {
  return process.env.PERSONAOS_FOUNDER_DNA_PATH || path.join(process.cwd(), "content", "founder-intelligence", "founder-dna.json");
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function normalizeString(value) {
  return String(value ?? "").trim();
}

function normalizeProfile(input = {}) {
  const createdAt = input.createdAt || nowIso();
  const normalized = {
    ...DEFAULT_PROFILE,
    ...input,
    id: input.id || `fdna_${crypto.randomUUID()}`,
    version: input.version || DEFAULT_PROFILE.version,
    createdAt,
    updatedAt: input.updatedAt || createdAt,
    visibility: "private",
    safety: {
      ...DEFAULT_PROFILE.safety,
      ...(input.safety || {}),
      privateByDefault: true,
      publicUseRequiresFounderApproval: true,
      publishingIntegrationEnabled: false,
      conversationCaptureEnabled: false,
    },
  };

  for (const field of FOUNDER_DNA_FIELDS) {
    normalized[field] = ARRAY_FIELDS.has(field) ? normalizeArray(input[field]) : normalizeString(input[field]);
  }

  return normalized;
}

function ensureProfileFile() {
  const filePath = profilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(filePath)) {
    const profile = normalizeProfile({ id: "fdna_default", createdAt: nowIso(), updatedAt: nowIso() });
    fs.writeFileSync(filePath, `${JSON.stringify(profile, null, 2)}\n`, "utf8");
  }
}

function writeProfile(profile) {
  ensureProfileFile();
  const safeProfile = normalizeProfile({ ...profile, visibility: "private" });
  fs.writeFileSync(profilePath(), `${JSON.stringify(safeProfile, null, 2)}\n`, "utf8");
  return safeProfile;
}

export function getFounderDNA() {
  ensureProfileFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(profilePath(), "utf8"));
    return normalizeProfile(parsed);
  } catch (error) {
    throw new Error(`Unable to read Founder DNA Profile: ${error.message}`);
  }
}

export function updateFounderDNA(updates = {}) {
  const current = getFounderDNA();
  const allowedUpdates = {};
  for (const field of FOUNDER_DNA_FIELDS) {
    if (Object.hasOwn(updates, field)) allowedUpdates[field] = updates[field];
  }
  const next = normalizeProfile({
    ...current,
    ...allowedUpdates,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
    visibility: "private",
  });
  return writeProfile(next);
}

export function resetFounderDNA(options = {}) {
  if (options.development !== true) {
    throw new Error("Founder DNA reset is development only. Pass { development: true } to confirm.");
  }
  const reset = normalizeProfile({ id: "fdna_default", createdAt: nowIso(), updatedAt: nowIso() });
  return writeProfile(reset);
}

function hasValue(profile, field) {
  const value = profile[field];
  return Array.isArray(value) ? value.length > 0 : Boolean(String(value || "").trim());
}

export function validateFounderDNA(profile = getFounderDNA()) {
  const missingRecommendedFields = RECOMMENDED_FOUNDER_DNA_FIELDS.filter((field) => !hasValue(profile, field));
  const completed = RECOMMENDED_FOUNDER_DNA_FIELDS.length - missingRecommendedFields.length;
  const completionPercentage = Math.round((completed / RECOMMENDED_FOUNDER_DNA_FIELDS.length) * 100);
  const safetyIssues = [];
  if (profile.visibility !== "private") safetyIssues.push("Founder DNA visibility must remain private");
  if (profile.safety?.publicUseRequiresFounderApproval !== true) safetyIssues.push("Founder approval must be required before public use");
  if (profile.safety?.publishingIntegrationEnabled !== false) safetyIssues.push("Publishing integration must remain disabled in Step 20");
  if (profile.safety?.conversationCaptureEnabled !== false) safetyIssues.push("Conversation capture must remain disabled in Step 20");

  return {
    valid: missingRecommendedFields.length === 0 && safetyIssues.length === 0,
    completionPercentage,
    missingRecommendedFields,
    safetyIssues,
    lastUpdated: profile.updatedAt,
    privateByDefault: true,
    publicUseRequiresFounderApproval: true,
  };
}

export function getFounderDNASummary() {
  const profile = getFounderDNA();
  const validation = validateFounderDNA(profile);
  return {
    profileCompletionPercentage: validation.completionPercentage,
    lastUpdated: profile.updatedAt,
    missingRecommendedFields: validation.missingRecommendedFields,
    activeTopics: profile.topicsToOwn,
    activeProducts: profile.products,
    activeCompanies: profile.companies,
    privateByDefault: true,
    publicUseRequiresFounderApproval: true,
    publishingIntegrationEnabled: false,
    conversationCaptureEnabled: false,
    valid: validation.valid,
  };
}

export function getPublishingProfile() {
  const profile = getFounderDNA();
  return {
    writingStyle: profile.writingStyle,
    founderTone: profile.brandVoice,
    positioning: profile.publicPositioning,
    preferredArticleTone: profile.preferredArticleTone,
    preferredArticleLength: profile.preferredArticleLength,
    preferredReadingLevel: profile.preferredReadingLevel,
    topicsToOwn: profile.topicsToOwn,
    topicsToAvoid: profile.topicsToAvoid,
    preferredTerminology: profile.preferredTerminology,
    publicUseRequiresFounderApproval: true,
    publishingIntegrationEnabled: false,
  };
}

export function getConversationProfile() {
  const profile = getFounderDNA();
  return {
    founderName: profile.founderName,
    communicationStyle: profile.communicationStyle,
    brandVoice: profile.brandVoice,
    preferredTerminology: profile.preferredTerminology,
    topicsToAvoid: profile.topicsToAvoid,
    founderPhilosophy: profile.founderPhilosophy,
    mission: profile.mission,
    vision: profile.vision,
    conversationCaptureEnabled: false,
    publicUseRequiresFounderApproval: true,
  };
}
