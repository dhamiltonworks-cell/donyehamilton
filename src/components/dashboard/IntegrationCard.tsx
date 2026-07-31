export function IntegrationCard({ name, status }: { name: string; status: "Connected" | "Not Connected" }) {
  const connected = status === "Connected";
  return (
    <article className="dashboard-card rounded-[2rem] p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-[-0.03em]">{name}</h2>
        <span className={`h-2.5 w-2.5 rounded-full ${connected ? "bg-emerald-400" : "bg-zinc-600"}`} />
      </div>
      <p className="mt-6 text-sm text-[var(--dashboard-muted)]">{status}</p>
      <button type="button" className="mt-4 rounded-2xl bg-[var(--dashboard-surface)] px-4 py-2 text-sm text-[var(--dashboard-text)] shadow-[inset_0_0_0_1px_var(--dashboard-border)]">
        Connect Button
      </button>
    </article>
  );
}
