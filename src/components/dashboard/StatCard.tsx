export function StatCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="dashboard-card rounded-3xl p-5">
      <p className="text-sm text-[var(--dashboard-muted)]">{label}</p>
      <p className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-[var(--dashboard-text)]">{value}</p>
      <p className="mt-2 text-sm text-[var(--dashboard-soft)]">{note}</p>
    </div>
  );
}
