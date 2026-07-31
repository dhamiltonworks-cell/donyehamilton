import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { IntegrationCard } from "@/components/dashboard/IntegrationCard";
import { getDashboardData } from "@/lib/dashboard";

export default function IntegrationsPage() {
  const data = getDashboardData();
  return (
    <DashboardLayout title="Integrations" eyebrow="Read-only connections">
      <p className="text-sm text-[var(--dashboard-muted)]">GitHub, Google, Analytics, Search Console, Vercel, Facebook, Instagram, LinkedIn, X, Threads, YouTube.</p>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.integrations.map((integration) => <IntegrationCard key={integration.name} {...integration} />)}
      </section>
    </DashboardLayout>
  );
}
