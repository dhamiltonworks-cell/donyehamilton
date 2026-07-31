import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { getDashboardData } from "@/lib/dashboard";

export default function SeoPage() {
  const data = getDashboardData();
  return (
    <DashboardLayout title="SEO" eyebrow="Simple checklist">
      <section className="dashboard-card rounded-[2rem] p-6">
        <h2 className="text-2xl font-semibold tracking-[-0.04em]">SEO Score</h2>
        <p className="mt-2 text-sm text-[var(--dashboard-muted)]">Checklist: Missing Keywords, Internal Links, Meta Description, Schema.</p>
        <p className="mt-3 text-5xl font-semibold tracking-[-0.05em]">{data.stats[0]?.value ?? "80"}</p>
        <div className="mt-8 space-y-3">
          {data.seoChecklist.map((item) => (
            <div key={item.label} className="flex items-start justify-between gap-5 rounded-2xl bg-[var(--dashboard-surface)] p-4">
              <div>
                <p className="font-medium">{item.label}</p>
                <p className="mt-1 text-sm text-[var(--dashboard-muted)]">{item.detail}</p>
              </div>
              <span className="rounded-full px-3 py-1 text-xs text-[var(--dashboard-muted)] shadow-[inset_0_0_0_1px_var(--dashboard-border)]">{item.status}</span>
            </div>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
}
