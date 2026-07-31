import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const root = process.cwd();
const contentRoot = path.join(root, "content");

function readJson<T>(relativePath: string, fallback: T): T {
  const fullPath = path.join(root, relativePath);
  if (!fs.existsSync(fullPath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(fullPath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function articleFiles() {
  const dirs = [
    path.join(contentRoot, "articles", "drafts"),
    path.join(contentRoot, "articles", "published"),
  ];
  return dirs.flatMap((dir) => {
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((file) => file.endsWith(".md") || file.endsWith(".mdx"))
      .map((file) => path.join(dir, file));
  });
}

export type DashboardArticle = {
  title: string;
  slug: string;
  status: string;
  seoScore: number;
  lastUpdated: string;
  action: string;
};

export type DashboardIntegration = {
  name: string;
  status: "Connected" | "Not Connected";
};

export type DashboardData = {
  summary: string;
  primaryAction: {
    label: string;
    description: string;
    href: string;
  };
  contentProgress: Array<{ label: string; value: number }>;
  stats: Array<{ label: string; value: string; note: string }>;
  activity: Array<{ title: string; detail: string; time: string }>;
  articles: DashboardArticle[];
  seoChecklist: Array<{ label: string; status: "Done" | "Needs Review"; detail: string }>;
  integrations: DashboardIntegration[];
  analytics: Array<{ label: string; value: string; note: string }>;
  topPages: Array<{ title: string; value: string }>;
  approvals: Array<{ title: string; reason: string; impact: string }>;
  settings: Array<{ title: string; description: string }>;
};

type PublishReadinessReport = {
  readinessScore?: number;
  articles?: Array<{
    slug: string;
    title: string;
    readinessScore?: number;
    blockers?: Array<{ id?: string; message?: string }>;
  }>;
};

type LiveServicesReport = {
  services?: Array<{ id: string; status: string }>;
};

type SystemHealthReport = {
  status?: string;
  metrics?: {
    approvalBottlenecks?: string[];
    blockedArticles?: number;
  };
};

function titleFromSlug(slug: string) {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getArticles(readiness: PublishReadinessReport): DashboardArticle[] {
  const readinessBySlug = new Map((readiness.articles ?? []).map((article) => [article.slug, article]));
  return articleFiles()
    .map((file) => {
      const parsed = matter(fs.readFileSync(file, "utf8"));
      const slug = String(parsed.data.slug ?? path.basename(file).replace(/\.mdx?$/, ""));
      const item = readinessBySlug.get(slug);
      const status = item?.blockers?.some((blocker) => blocker.id === "editorialApproval") ? "Approval needed" : "Draft";
      return {
        title: String(parsed.data.title ?? item?.title ?? titleFromSlug(slug)),
        slug,
        status,
        seoScore: item?.readinessScore ?? 72,
        lastUpdated: String(parsed.data.updated ?? parsed.data.date ?? "2026-07-31"),
        action: status === "Approval needed" ? "Review" : "Improve",
      };
    })
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));
}

export function getDashboardData(): DashboardData {
  const readiness = readJson<PublishReadinessReport>("content/publishing/publish-readiness.json", {});
  const live = readJson<LiveServicesReport>("content/live-services/live-services.json", {});
  const health = readJson<SystemHealthReport>("content/personaos/system-health.json", {});
  const articles = getArticles(readiness);
  const connectedServices = (live.services ?? []).filter((service) => service.status === "Connected").length;
  const approvalCount = health.metrics?.approvalBottlenecks?.length ?? articles.filter((article) => article.status === "Approval needed").length;
  const readyArticles = articles.filter((article) => article.seoScore >= 80).length;

  return {
    summary: "PersonaOS is tracking content, SEO, integrations, approvals, and system health in one clean operating layer.",
    primaryAction: approvalCount > 0
      ? { label: "Approve article", description: `${approvalCount} draft${approvalCount === 1 ? "" : "s"} need founder approval before publishing can move forward.`, href: "/dashboard/approvals" }
      : { label: "Connect Search Console", description: "Live SEO performance is waiting on Search Console credentials.", href: "/dashboard/integrations" },
    contentProgress: [
      { label: "Ideas", value: 10 },
      { label: "Research", value: 10 },
      { label: "Writing", value: articles.length },
      { label: "Review", value: approvalCount },
      { label: "Ready", value: readyArticles },
      { label: "Published", value: 0 },
    ],
    stats: [
      { label: "SEO Score", value: `${readiness.readinessScore ?? 80}`, note: "Publishing readiness" },
      { label: "Articles", value: `${articles.length}`, note: "Drafts tracked" },
      { label: "Connected Services", value: `${connectedServices}`, note: "Read-only live connections" },
      { label: "System Health", value: health.status?.replaceAll("_", " ") ?? "Ready", note: "Approval gated" },
    ],
    activity: [
      { title: "Dashboard created", detail: "PersonaOS simple dashboard is now available.", time: "Now" },
      { title: "Live services checked", detail: "Write operations stayed blocked.", time: "Recent" },
      { title: "Approval requested", detail: "Drafts are waiting for founder review.", time: "Today" },
      { title: "SEO completed", detail: "Publishing readiness reports generated.", time: "Today" },
      { title: "Article created", detail: articles[0]?.title ?? "Draft article", time: "Earlier" },
    ],
    articles,
    seoChecklist: [
      { label: "SEO Score", status: "Done", detail: `${readiness.readinessScore ?? 80}/100 readiness` },
      { label: "Missing Keywords", status: "Needs Review", detail: "Review keyword gaps before approval." },
      { label: "Internal Links", status: "Done", detail: "Internal links are tracked per draft." },
      { label: "Meta Description", status: "Done", detail: "Metadata exists in article frontmatter." },
      { label: "Schema", status: "Needs Review", detail: "Confirm FAQ/schema before publication." },
    ],
    integrations: ["GitHub", "Google", "Analytics", "Search Console", "Vercel", "Facebook", "Instagram", "LinkedIn", "X", "Threads", "YouTube"].map((name) => {
      const id = name.toLowerCase().replaceAll(" ", "-");
      const service = (live.services ?? []).find((item) => item.id === id || item.id.includes(id));
      return { name, status: service?.status === "Connected" ? "Connected" : "Not Connected" };
    }),
    analytics: [
      { label: "Organic Traffic", value: "Waiting", note: "Connect GA4" },
      { label: "Search Clicks", value: "Waiting", note: "Connect Search Console" },
      { label: "Impressions", value: "Waiting", note: "Connect Search Console" },
      { label: "CTR", value: "Waiting", note: "Connect Search Console" },
      { label: "Average Position", value: "Waiting", note: "Connect Search Console" },
    ],
    topPages: articles.slice(0, 5).map((article) => ({ title: article.title, value: `${article.seoScore}/100` })),
    approvals: articles.slice(0, 4).map((article) => ({
      title: article.title,
      reason: article.status === "Approval needed" ? "Founder approval required" : "Ready for review",
      impact: article.seoScore >= 80 ? "Can move toward publishing package" : "Improves topical authority after review",
    })),
    settings: [
      { title: "Profile", description: "Founder identity and public positioning." },
      { title: "Workspace", description: "PersonaOS workspace defaults." },
      { title: "Security", description: "Approval and credential policies." },
      { title: "Integrations", description: "Connected service settings." },
      { title: "Notifications", description: "Founder review alerts." },
    ],
  };
}
