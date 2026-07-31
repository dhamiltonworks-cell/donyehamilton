import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { getDashboardData } from "@/lib/dashboard";

export default function SettingsPage() {
  const data = getDashboardData();
  return (
    <DashboardLayout title="Settings" eyebrow="Workspace controls">
      <p className="text-sm text-[var(--dashboard-muted)]">Profile, Workspace, Security, Integrations, Notifications.</p>
      <section className="grid gap-4 lg:grid-cols-2">
        {data.settings.map((item) => (
          <article key={item.title} className="dashboard-card rounded-[2rem] p-6">
            <h2 className="text-2xl font-semibold tracking-[-0.04em]">{item.title}</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--dashboard-muted)]">{item.description}</p>
          </article>
        ))}
      </section>
    </DashboardLayout>
  );
}
