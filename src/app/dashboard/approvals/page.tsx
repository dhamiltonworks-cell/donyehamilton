import { ApprovalCard } from "@/components/dashboard/ApprovalCard";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { getDashboardData } from "@/lib/dashboard";

export default function ApprovalsPage() {
  const data = getDashboardData();
  return (
    <DashboardLayout title="Approvals" eyebrow="Founder review queue">
      <p className="text-sm text-[var(--dashboard-muted)]">Each card shows Article title, Reason, Impact, Approve, and Reject.</p>
      <section className="grid gap-4 lg:grid-cols-2">
        {data.approvals.map((approval) => <ApprovalCard key={approval.title} {...approval} />)}
      </section>
    </DashboardLayout>
  );
}
