import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "scripts/knowledge-engine.mjs",
  "content/knowledge/knowledge-base.json",
  "content/knowledge/founder-profile.json",
  "content/knowledge/entity-graph.json",
  "content/knowledge/source-library.json",
  "content/knowledge/research-queue.json",
  "content/knowledge/verification-report.json",
  "content/knowledge/knowledge-summary.json",
];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing Knowledge Engine file: ${file}`);
}

const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const script of ["knowledge:build", "knowledge:verify", "test:knowledge-engine"]) {
  if (!packageJson.scripts?.[script]) throw new Error(`package.json missing script ${script}`);
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(join(root, relativePath), "utf8"));
}

const knowledge = readJson("content/knowledge/knowledge-base.json");
const founder = readJson("content/knowledge/founder-profile.json");
const graph = readJson("content/knowledge/entity-graph.json");
const sources = readJson("content/knowledge/source-library.json");
const queue = readJson("content/knowledge/research-queue.json");
const verification = readJson("content/knowledge/verification-report.json");
const summary = readJson("content/knowledge/knowledge-summary.json");

const categories = ["Donye Hamilton", "4SCRN", "Hermes", "PersonaOS", "AI", "SEO", "Entrepreneurship", "Marketing", "Technology", "Personal Branding"];
if (knowledge.schemaVersion !== 1) throw new Error("knowledge-base schemaVersion must be 1");
for (const category of categories) {
  if (!knowledge.entries.some((entry) => entry.category === category)) throw new Error(`Knowledge base missing category: ${category}`);
}
for (const entry of knowledge.entries) {
  for (const field of ["title", "summary", "detailedDescription", "category", "tags", "relatedEntities", "confidenceLevel", "verificationStatus", "sourceReferences", "lastUpdated"]) {
    if (entry[field] === undefined) throw new Error(`Knowledge entry ${entry.id ?? entry.title} missing ${field}`);
  }
}

for (const field of ["biography", "timeline", "companies", "products", "projects", "skills", "mission", "writingStyle", "coreBeliefs", "frequentlyDiscussedTopics", "preferredTerminology", "achievements", "milestones", "futureGoals", "writingPreferences"]) {
  if (founder[field] === undefined) throw new Error(`Founder profile missing ${field}`);
}

if (!graph.relationships.some((edge) => edge.subject === "Donye Hamilton" && edge.predicate === "founded" && edge.object === "4SCRN")) {
  throw new Error("Entity graph missing Donye Hamilton -> founded -> 4SCRN");
}
if (!graph.relationships.some((edge) => edge.subject === "Hermes" && edge.predicate === "powers" && edge.object === "PersonaOS")) {
  throw new Error("Entity graph missing Hermes -> powers -> PersonaOS");
}

for (const source of sources.sources) {
  for (const field of ["title", "organization", "url", "publicationDate", "lastVerified", "topics", "reliabilityRating", "sourceType"]) {
    if (source[field] === undefined) throw new Error(`Source ${source.id ?? source.title} missing ${field}`);
  }
}

if (!queue.questions?.length) throw new Error("Research queue must include unanswered research questions");
if (!verification.claims?.length) throw new Error("Verification report must include claim classifications");
if (summary.entryCount !== knowledge.entries.length) throw new Error("Knowledge summary entryCount does not match knowledge base");

const reports = readdirSync(join(root, "content/knowledge")).filter((file) => file.endsWith(".json")).sort();
for (const file of ["knowledge-base.json", "founder-profile.json", "entity-graph.json", "source-library.json", "research-queue.json", "verification-report.json", "knowledge-summary.json"]) {
  if (!reports.includes(file)) throw new Error(`Missing deterministic report ${file}`);
}

const contentEngine = readFileSync(join(root, "scripts/content-engine.mjs"), "utf8");
if (!contentEngine.includes("content/knowledge") || !contentEngine.includes("Knowledge Engine")) {
  throw new Error("Content Engine must reference Knowledge Engine integration context");
}

const readme = readFileSync(join(root, "content/README.md"), "utf8");
for (const marker of ["Knowledge Engine", "Founder Profile", "verified facts", "research queue", "verification report"]) {
  if (!readme.includes(marker)) throw new Error(`content/README.md missing Knowledge Engine marker: ${marker}`);
}

console.log("knowledge-engine verification passed");
