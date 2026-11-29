
import { AppShell } from "@/components/layout/app-shell";
import { ReportContent } from "@/components/reports/report-content";

export default function ReportsPage() {
  return (
    <AppShell
      active="/reports"
      showHeader
      headerTitle="Financial Reports"
      headerSubtitle="View detailed profit & loss and cash flow analysis"
      headerShowActions={false}
    >
      <ReportContent />
    </AppShell>
  );
}
