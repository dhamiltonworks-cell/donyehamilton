import Link from "next/link";

const navItems = [
  { href: "/dashboard", icon: "🏠", label: "Dashboard" },
  { href: "/dashboard/content", icon: "✍️", label: "Content" },
  { href: "/dashboard/seo", icon: "📈", label: "SEO" },
  { href: "/dashboard/integrations", icon: "🔗", label: "Integrations" },
  { href: "/dashboard/analytics", icon: "📊", label: "Analytics" },
  { href: "/dashboard/approvals", icon: "✅", label: "Approvals" },
  { href: "/dashboard/settings", icon: "⚙️", label: "Settings" },
];

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] px-5 py-6 lg:block">
      <div className="flex h-full flex-col justify-between">
        <div className="space-y-8">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--dashboard-surface)] text-lg shadow-[inset_0_0_0_1px_var(--dashboard-border)]">
              P
            </span>
            <div>
              <p className="text-sm font-semibold tracking-[-0.02em]">PersonaOS</p>
              <p className="text-xs text-[var(--dashboard-muted)]">SEO Operating System</p>
            </div>
          </Link>
          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-[var(--dashboard-muted)] transition hover:bg-[var(--dashboard-surface)] hover:text-[var(--dashboard-text)]"
              >
                <span className="text-base grayscale transition group-hover:grayscale-0">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>
        <div className="dashboard-card rounded-3xl p-4">
          <p className="text-sm font-medium">Founder approval on</p>
          <p className="mt-1 text-xs leading-5 text-[var(--dashboard-muted)]">Publishing, deployment, indexing, and social actions are blocked until approved.</p>
        </div>
      </div>
    </aside>
  );
}
