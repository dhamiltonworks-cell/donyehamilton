import { ArticleCard } from "@/components/dashboard/ArticleCard";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { getDashboardData } from "@/lib/dashboard";

export default function ContentPage() {
  const data = getDashboardData();
  return (
    <DashboardLayout title="Content" eyebrow="Clean article cards, no tables">
      <p className="text-sm text-[var(--dashboard-muted)]">Each card includes Title, Status, SEO Score, Last Updated, and one action button.</p>
      <section className="grid gap-4 lg:grid-cols-2">
        {data.articles.map((article) => <ArticleCard key={article.slug} article={article} />)}
      </section>
    </DashboardLayout>
  );
}
