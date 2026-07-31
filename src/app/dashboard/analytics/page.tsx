import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { getDashboardData } from "@/lib/dashboard";

export default function AnalyticsPage() {
  const data = getDashboardData();
  return (
    <DashboardLayout title="Analytics" eyebrow="Only the numbers that matter">
      <p className="text-sm text-[var(--dashboard-muted)]">Organic Traffic, Search Clicks, Impressions, CTR, Average Position, and Top Pages.</p>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {data.analytics.map((item) => <StatCard key={item.label} {...item} />)}
      </section>
      <section className="dashboard-card mt-6 rounded-[2rem] p-6">
        <h2 className="text-xl font-semibold tracking-[-0.03em]">Top Pages</h2>
        <div className="mt-5 space-y-3">
          {data.topPages.map((page) => (
            <div key={page.title} className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--dashboard-surface)] p-4">
              <p className="text-sm">{page.title}</p>
              <p className="text-sm text-[var(--dashboard-muted)]">{page.value}</p>
            </div>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
}
