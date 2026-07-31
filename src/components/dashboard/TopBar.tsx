import Link from "next/link";

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--dashboard-border)] bg-[rgba(10,11,15,0.82)] backdrop-blur-xl lg:hidden">
      <div className="flex items-center justify-between px-5 py-4">
        <Link href="/dashboard" className="text-sm font-semibold tracking-[-0.02em]">PersonaOS</Link>
        <nav className="flex gap-3 text-xs text-[var(--dashboard-muted)]">
          <Link href="/dashboard/content">Content</Link>
          <Link href="/dashboard/approvals">Approvals</Link>
        </nav>
      </div>
    </header>
  );
}
