
"use client";

import { useEffect, useState } from "react";
import { CountCard } from "@/components/dashboard/count-card";
import { StatCard } from "@/components/dashboard/stat-card";
import type { DashboardPeriod } from "@/types/dashboard";

type DashboardData = {
  currency: string;
  summary: {
    totalIncome: string;
    totalExpenses: string;
    netIncome: string;
    outstandingInvoices: string;
    paidInvoiceCount: number;
    pendingInvoiceCount: number;
    overdueInvoiceCount: number;
    activeCustomerCount: number;
  };
};

type DashboardSummaryProps = {
  period: DashboardPeriod;
};

export function DashboardSummary({period}: DashboardSummaryProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

    useEffect(() => {
      const controller = new AbortController();

      async function fetchDashboard() {
        setLoading(true);
        setError(null);

        try {
          const response = await fetch(
            `/api/dashboard?period=${period}`,
            { signal: controller.signal },
          );

          const result = await response.json();

          if (!response.ok || !result.success) {
            throw new Error(
              result.message || "Failed to load dashboard data.",
            );
          }

          setData(result.data);
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") {
            return;
          }

          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong.",
          );
        } finally {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        }
      }

      fetchDashboard();

      return () => {
        controller.abort();
      };
    }, [period]);

  if (loading) {
    return (
      <div className="py-8 text-sm text-muted">
        Loading dashboard summary...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-md border border-danger/20 bg-danger-soft p-4 text-sm text-danger">
        {error || "Dashboard data is unavailable."}
      </div>
    );
  }

  const formatCurrency = (amount: string) => {
    try {
      if (data.currency === "SGD") {
        return `S$${new Intl.NumberFormat("en-SG", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(Number(amount))}`;
      }
      const locale =
        data.currency === "IDR"
          ? "id-ID"
          : data.currency === "SGD"
            ? "en-SG"
            : data.currency === "MYR"
              ? "en-MY"
              : "en-US";

      const isIDR = data.currency === "IDR";

      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: data.currency,
        currencyDisplay: "symbol",
        minimumFractionDigits: isIDR ? 0 : 2,
        maximumFractionDigits: isIDR ? 0 : 2,
      }).format(Number(amount));
    } catch {
      return `${data.currency} ${amount}`;
    }
  };

  return (
    <>
      <section className="flex gap-4">
        <StatCard
          label="Total Income"
          value={formatCurrency(data.summary.totalIncome)}
        />

        <StatCard
          label="Total Expenses"
          value={formatCurrency(data.summary.totalExpenses)}
        />

        <StatCard
          label="Net Income"
          value={formatCurrency(data.summary.netIncome)}
        />

        <StatCard
          label="Outstanding Invoices"
          value={formatCurrency(data.summary.outstandingInvoices)}
        />
      </section>

      <section className="flex gap-4">
        <CountCard
          label="Paid Invoices"
          value={String(data.summary.paidInvoiceCount)}
          iconSrc="/icons/paid-check.svg"
        />

        <CountCard
          label="Pending Invoices"
          value={String(data.summary.pendingInvoiceCount)}
          icon="clock"
          iconClassName="text-warning"
        />

        <CountCard
          label="Overdue Invoices"
          value={String(data.summary.overdueInvoiceCount)}
          icon="alert"
          iconClassName="text-danger"
        />

        <CountCard
          label="Active Customers"
          value={String(data.summary.activeCustomerCount)}
          icon="users"
          iconClassName="text-info"
        />
      </section>
    </>
  );
}
