import Link from "next/link";
import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function DashboardLayout({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    <div className="dashboard-shell min-h-screen bg-[var(--dashboard-bg)] text-[var(--dashboard-text)]">
      <Sidebar />
      <main className="min-h-screen lg:pl-72">
        <TopBar />
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="flex flex-col gap-3">
            <Link href="/" className="text-xs font-medium text-[var(--dashboard-muted)] transition hover:text-[var(--dashboard-text)]">
              DonyeHamilton.com
            </Link>
            {eyebrow ? <p className="text-sm text-[var(--dashboard-muted)]">{eyebrow}</p> : null}
            <h1 className="max-w-3xl text-4xl font-semibold tracking-[-0.04em] text-[var(--dashboard-text)] sm:text-5xl">
              {title}
            </h1>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
