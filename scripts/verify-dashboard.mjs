import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "src/app/dashboard/page.tsx",
  "src/app/dashboard/content/page.tsx",
  "src/app/dashboard/seo/page.tsx",
  "src/app/dashboard/integrations/page.tsx",
  "src/app/dashboard/analytics/page.tsx",
  "src/app/dashboard/approvals/page.tsx",
  "src/app/dashboard/settings/page.tsx",
  "src/components/dashboard/DashboardLayout.tsx",
  "src/components/dashboard/Sidebar.tsx",
  "src/components/dashboard/TopBar.tsx",
  "src/components/dashboard/StatCard.tsx",
  "src/components/dashboard/ProgressCard.tsx",
  "src/components/dashboard/ArticleCard.tsx",
  "src/components/dashboard/Timeline.tsx",
  "src/components/dashboard/ApprovalCard.tsx",
  "src/components/dashboard/IntegrationCard.tsx",
  "src/components/dashboard/PersonaDashboard.tsx",
  "src/lib/dashboard.ts",
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) throw new Error(`Missing dashboard file: ${file}`);
}
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
if (packageJson.scripts?.["dashboard:verify"] !== "node scripts/verify-dashboard.mjs") {
  throw new Error("package.json missing dashboard:verify script");
}
const layout = readFileSync(join(root, "src/components/dashboard/DashboardLayout.tsx"), "utf8");
for (const symbol of ["DashboardLayout", "Sidebar", "TopBar"]) {
  if (!layout.includes(symbol)) throw new Error(`DashboardLayout missing ${symbol}`);
}
const sidebar = readFileSync(join(root, "src/components/dashboard/Sidebar.tsx"), "utf8");
for (const label of ["Dashboard", "Content", "SEO", "Integrations", "Analytics", "Approvals", "Settings"]) {
  if (!sidebar.includes(label)) throw new Error(`Sidebar missing ${label}`);
}
const home = readFileSync(join(root, "src/components/dashboard/PersonaDashboard.tsx"), "utf8");
for (const section of ["Welcome Back", "Good morning, Donye", "Next Action", "Content Progress", "Website Health", "Activity"]) {
  if (!home.includes(section)) throw new Error(`Home dashboard missing ${section}`);
}
if ((home.match(/<StatCard/g) ?? []).length !== 4) throw new Error("Home dashboard must show exactly four Website Health StatCards");
if (!home.includes("primaryAction")) throw new Error("Home dashboard must use one primary next action");
const contentPage = readFileSync(join(root, "src/app/dashboard/content/page.tsx"), "utf8");
if (!contentPage.includes("ArticleCard") || !contentPage.includes("SEO Score") || contentPage.includes("<table")) throw new Error("Content page must use cards, SEO score, and no table");
const seoPage = readFileSync(join(root, "src/app/dashboard/seo/page.tsx"), "utf8");
for (const item of ["SEO Score", "Missing Keywords", "Internal Links", "Meta Description", "Schema"]) {
  if (!seoPage.includes(item)) throw new Error(`SEO page missing ${item}`);
}
const integrationsPage = readFileSync(join(root, "src/app/dashboard/integrations/page.tsx"), "utf8");
for (const item of ["GitHub", "Google", "Analytics", "Search Console", "Vercel", "Facebook", "Instagram", "LinkedIn", "X", "Threads", "YouTube"]) {
  if (!integrationsPage.includes(item)) throw new Error(`Integrations page missing ${item}`);
}
if (!integrationsPage.includes("IntegrationCard")) throw new Error("Integrations page must use IntegrationCard");
const analyticsPage = readFileSync(join(root, "src/app/dashboard/analytics/page.tsx"), "utf8");
for (const item of ["Organic Traffic", "Search Clicks", "Impressions", "CTR", "Average Position", "Top Pages"]) {
  if (!analyticsPage.includes(item)) throw new Error(`Analytics page missing ${item}`);
}
const approvalsPage = readFileSync(join(root, "src/app/dashboard/approvals/page.tsx"), "utf8");
for (const item of ["ApprovalCard", "Approve", "Reject", "Reason", "Impact"]) {
  if (!approvalsPage.includes(item)) throw new Error(`Approvals page missing ${item}`);
}
const settingsPage = readFileSync(join(root, "src/app/dashboard/settings/page.tsx"), "utf8");
for (const item of ["Profile", "Workspace", "Security", "Integrations", "Notifications"]) {
  if (!settingsPage.includes(item)) throw new Error(`Settings page missing ${item}`);
}
const css = readFileSync(join(root, "src/app/globals.css"), "utf8");
for (const token of ["--dashboard-bg", "--dashboard-surface", "--dashboard-border", "--dashboard-accent", ".dashboard-shell", ".dashboard-card"]) {
  if (!css.includes(token)) throw new Error(`Dashboard style missing ${token}`);
}
for (const file of requiredFiles.filter((file) => file.endsWith(".tsx") || file.endsWith(".ts"))) {
  const content = readFileSync(join(root, file), "utf8");
  if (/publish\(|deploy\(|push\(|merge\(|requestIndexing|postToSocial/.test(content)) {
    throw new Error(`Dashboard file contains forbidden production action call: ${file}`);
  }
}
console.log("dashboard verification passed");
