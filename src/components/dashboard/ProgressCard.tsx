export function ProgressCard({ items }: { items: Array<{ label: string; value: number }> }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <section className="dashboard-card rounded-[2rem] p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.03em]">Content Progress</h2>
          <p className="mt-1 text-sm text-[var(--dashboard-muted)]">Ideas to published, kept approval-first.</p>
        </div>
        <span className="rounded-full bg-[var(--dashboard-surface)] px-3 py-1 text-xs text-[var(--dashboard-muted)]">Simple pipeline</span>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <div key={item.label} className="space-y-3">
            <div className="h-2 overflow-hidden rounded-full bg-[var(--dashboard-surface)]">
              <div className="h-full rounded-full bg-[var(--dashboard-accent)]" style={{ width: `${Math.max(8, (item.value / max) * 100)}%` }} />
            </div>
            <div>
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-xs text-[var(--dashboard-muted)]">{item.value} item{item.value === 1 ? "" : "s"}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
