"use client";

import { useState } from "react";
import { DashboardSummary } from "@/components/dashboard/dashboard-summary";
import { RecentInvoices } from "@/components/dashboard/recent-invoices";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { AppShell } from "@/components/layout/app-shell";
import type { DashboardPeriod } from "@/types/dashboard";

export default function Home() {
  const [period, setPeriod] = useState<DashboardPeriod>("this-month");

  return (
    <AppShell
      active="/"
      showHeader
      headerShowActions={false}
      headerShowPeriodSelector
      headerPeriod={period}
      onHeaderPeriodChange={setPeriod}
    >
      <main className="flex flex-col gap-3.75 px-7.5 py-4.25">
        <DashboardSummary period={period} />

        <RecentTransactions />
        <RecentInvoices />
      </main>
    </AppShell>
  );
}
