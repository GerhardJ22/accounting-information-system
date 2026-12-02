import type { ReactNode } from "react";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import type { DashboardPeriod } from "@/types/dashboard";

type AppShellProps = {
  active: string;
  children: ReactNode;
  showHeader?: boolean;
  headerTitle?: string;
  headerSubtitle?: string;
  headerShowActions?: boolean;
  headerShowPeriodSelector?: boolean;
  headerPeriod?: DashboardPeriod;
  onHeaderPeriodChange?: (period: DashboardPeriod) => void;
};

export function AppShell({
  active,
  children,
  showHeader = false,
  headerTitle,
  headerSubtitle,
  headerShowActions,
  headerShowPeriodSelector = true,
  headerPeriod,
  onHeaderPeriodChange,
}: AppShellProps) {
  return (
    <div className="flex h-screen items-stretch overflow-hidden bg-background">
      <Sidebar active={active} />
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        {showHeader ? (
          <Header
            title={headerTitle}
            subtitle={headerSubtitle}
            showActions={headerShowActions}
            showPeriodSelector={headerShowPeriodSelector}
            period={headerPeriod}
            onPeriodChange={onHeaderPeriodChange}
          />
        ) : null}
        {children}
      </div>
    </div>
  );
}
