export function ApprovalCard({ title, reason, impact }: { title: string; reason: string; impact: string }) {
  return (
    <article className="dashboard-card rounded-[2rem] p-6">
      <p className="text-xs uppercase tracking-[0.18em] text-[var(--dashboard-muted)]">Reason</p>
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em]">{title}</h2>
      <p className="mt-3 text-sm text-[var(--dashboard-muted)]">{reason}</p>
      <div className="mt-5 rounded-2xl bg-[var(--dashboard-surface)] p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--dashboard-muted)]">Impact</p>
        <p className="mt-2 text-sm text-[var(--dashboard-text)]">{impact}</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="rounded-2xl bg-[var(--dashboard-text)] px-4 py-2 text-sm font-medium text-[var(--dashboard-bg)]">Approve</button>
        <button type="button" className="rounded-2xl bg-[var(--dashboard-surface)] px-4 py-2 text-sm text-[var(--dashboard-text)] shadow-[inset_0_0_0_1px_var(--dashboard-border)]">Reject</button>
      </div>
    </article>
  );
}
