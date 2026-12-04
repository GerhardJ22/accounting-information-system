
import { AppShell } from "@/components/layout/app-shell";
import { ReportContent } from "@/components/reports/report-content";

export default function ReportsPage() {
  return (
    <AppShell active="/reports" >
      <main className="min-w-0 px-7.5 py-8">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-[22px] font-bold text-foreground">
                Financial Reports
              </h1>
              <p className="mt-1 text-xs text-muted">
                View detailed profit & loss and cash flow analysis.
              </p>
            </div>
        </div>

        <ReportContent />
      </main>
    </AppShell>
  );
}
