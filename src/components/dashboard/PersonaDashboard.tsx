import Link from "next/link";
import type { DashboardData } from "@/lib/dashboard";
import { ProgressCard } from "./ProgressCard";
import { StatCard } from "./StatCard";
import { Timeline } from "./Timeline";

export function PersonaDashboard({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-8">
      <section className="rounded-[2rem] px-1 py-2">
        <p className="text-sm text-[var(--dashboard-muted)]">Welcome Back</p>
        <h2 className="mt-3 text-5xl font-semibold tracking-[-0.055em] text-[var(--dashboard-text)] sm:text-6xl">Good morning, Donye</h2>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--dashboard-muted)]">{data.summary}</p>
      </section>

      <section className="dashboard-card rounded-[2rem] p-7 sm:p-8">
        <p className="text-sm text-[var(--dashboard-muted)]">Next Action</p>
        <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-4xl font-semibold tracking-[-0.05em]">{data.primaryAction.label}</h2>
            <p className="mt-3 max-w-xl text-base leading-7 text-[var(--dashboard-muted)]">{data.primaryAction.description}</p>
          </div>
          <Link href={data.primaryAction.href} className="inline-flex w-fit rounded-2xl bg-[var(--dashboard-text)] px-5 py-3 text-sm font-medium text-[var(--dashboard-bg)]">
            Open
          </Link>
        </div>
      </section>

      <div aria-label="Content Progress">
        <ProgressCard items={data.contentProgress} />
      </div>

      <section>
        <h2 className="mb-4 text-xl font-semibold tracking-[-0.03em]">Website Health</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard {...data.stats[0]} />
          <StatCard {...data.stats[1]} />
          <StatCard {...data.stats[2]} />
          <StatCard {...data.stats[3]} />
        </div>
      </section>

      <div aria-label="Activity">
        <Timeline items={data.activity} />
      </div>
    </div>
  );
}
