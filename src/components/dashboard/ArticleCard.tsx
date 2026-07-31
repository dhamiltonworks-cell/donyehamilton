import Link from "next/link";
import type { DashboardArticle } from "@/lib/dashboard";

export function ArticleCard({ article }: { article: DashboardArticle }) {
  return (
    <article className="dashboard-card rounded-[2rem] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--dashboard-muted)]">{article.status}</p>
          <h2 className="mt-3 text-xl font-semibold tracking-[-0.03em]">{article.title}</h2>
        </div>
        <span className="rounded-full bg-[var(--dashboard-surface)] px-3 py-1 text-xs text-[var(--dashboard-muted)]">SEO Score {article.seoScore}</span>
      </div>
      <p className="mt-6 text-sm text-[var(--dashboard-muted)]">Last Updated {article.lastUpdated}</p>
      <Link href="/dashboard/approvals" className="mt-5 inline-flex rounded-2xl bg-[var(--dashboard-text)] px-4 py-2 text-sm font-medium text-[var(--dashboard-bg)]">
        {article.action}
      </Link>
    </article>
  );
}
