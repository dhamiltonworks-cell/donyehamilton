export function Timeline({ items }: { items: Array<{ title: string; detail: string; time: string }> }) {
  return (
    <section className="dashboard-card rounded-[2rem] p-6">
      <h2 className="text-xl font-semibold tracking-[-0.03em]">Activity</h2>
      <div className="mt-6 space-y-5">
        {items.map((item) => (
          <div key={`${item.title}-${item.time}`} className="flex gap-4">
            <div className="mt-1 h-2.5 w-2.5 rounded-full bg-[var(--dashboard-accent)]" />
            <div className="min-w-0 flex-1 border-b border-[var(--dashboard-border)] pb-5 last:border-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{item.title}</p>
                <p className="text-xs text-[var(--dashboard-muted)]">{item.time}</p>
              </div>
              <p className="mt-1 text-sm text-[var(--dashboard-muted)]">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
