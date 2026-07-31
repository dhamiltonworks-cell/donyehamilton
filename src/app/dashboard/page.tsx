import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { PersonaDashboard } from "@/components/dashboard/PersonaDashboard";
import { getDashboardData } from "@/lib/dashboard";

export default function DashboardPage() {
  const data = getDashboardData();
  return (
    <DashboardLayout title="Dashboard" eyebrow="Simple first version">
      <PersonaDashboard data={data} />
    </DashboardLayout>
  );
}
