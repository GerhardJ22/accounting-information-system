
"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useReport } from "@/services/report-service";
import type { ReportCategory } from "@/types/report";

type ReportType = "profit-loss" | "cash-flow";

function getToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYearStart(): string {
  return `${new Date().getFullYear()}-01-01`;
}

function formatCurrency(value: string, currency: string): string {
  const amount = Number(value);

  if (currency === "SGD") {
    return `S$${new Intl.NumberFormat("en-SG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
  }

  const locale =
    currency === "IDR"
      ? "id-ID"
      : currency === "MYR"
        ? "en-MY"
        : "en-US";

  const isIDR = currency === "IDR";

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "symbol",
    minimumFractionDigits: isIDR ? 0 : 2,
    maximumFractionDigits: isIDR ? 0 : 2,
  }).format(amount);
}

function formatDate(value: string): string {
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatReportingPeriod(startDate: string, endDate: string): string {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);

  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();

  const startMonth = start.getUTCMonth();
  const endMonth = end.getUTCMonth();

  const isFullYear =
    startMonth === 0 &&
    start.getUTCDate() === 1 &&
    endMonth === 11 &&
    end.getUTCDate() === 31 &&
    startYear === endYear;

  if (isFullYear) {
    return String(startYear);
  }

  const monthFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "UTC",
  });

  if (startYear === endYear && startMonth === endMonth) {
    return `${monthFormatter.format(start)} ${startYear}`;
  }

  if (startYear === endYear) {
    return `${monthFormatter.format(start)} – ${monthFormatter.format(end)} ${endYear}`;
  }

  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}


function getPeriodDays(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00.000Z`).getTime();
  const end = new Date(`${endDate}T00:00:00.000Z`).getTime();

  return Math.floor((end - start) / 86400000) + 1;
}

function ReportActions() {
  return (
    <div className="flex gap-2 print:hidden">
      <Button
        variant="secondary"
        onClick={() => window.print()}
      >
        🖨 Print
      </Button>

      <Button
        variant="secondary"
        onClick={() => window.print()}
      >
        📥 Export PDF
      </Button>
    </div>
  );
}

function CategoryList({
  title,
  categories,
  total,
  type,
  currency,
}: {
  title: string;
  categories: ReportCategory[];
  total: string;
  type: "income" | "expense";
  currency: string;
}) {
  const isIncome = type === "income";

  return (
    <div className="min-w-0">
      <div
        className={`border-b border-border px-6 py-3 text-[11px] font-bold uppercase ${
          isIncome
            ? "bg-success-soft text-success"
            : "bg-danger-soft text-danger"
        }`}
      >
        {title}
      </div>

      {categories.length > 0 ? (
        categories.map((item) => (
          <div
            key={item.category}
            className="flex min-h-11 items-center justify-between gap-3 border-b border-border px-6 py-3 text-xs odd:bg-surface even:bg-background"
          >
            <span className="min-w-0 text-muted">{item.category}</span>
            <span className="shrink-0 font-semibold tabular-nums text-foreground">
              {formatCurrency(item.amount, currency)}
            </span>
          </div>
        ))
      ) : (
        <p className="px-6 py-5 text-xs text-muted">
          No {title.toLowerCase()} recorded for this period.
        </p>
      )}

      <div
        className={`flex items-center justify-between gap-3 border-t-2 border-border px-6 py-4 text-xs font-bold ${
          isIncome
            ? "bg-success-soft text-success"
            : "bg-danger-soft text-danger"
        }`}
      >
        <span>Total {title}</span>
        <span className="tabular-nums">{formatCurrency(total, currency)}</span>
      </div>
    </div>
  );
}

function ProfitLossSection({
  report,
  startDate,
  endDate,
}: {
  report: NonNullable<ReturnType<typeof useReport>["report"]>;
  startDate: string;
  endDate: string;
}) {
  const { summary } = report;
  const currency = report.currency;
  const isNetIncomePositive = Number(summary.netProfit) >= 0;
  
  const netIncomeColor = isNetIncomePositive
  ? "bg-success-soft text-success"
  : "bg-danger-soft text-danger";

  return (
    <Card padding="none" className="mt-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-slate-100 px-6 py-4">
        <div>
          <h2 className="text-sm font-bold text-foreground">
            Profit & Loss Summary
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            Period: {formatDate(startDate)} → {formatDate(endDate)}
          </p>
        </div>
        <ReportActions />
      </div>

      <div className="grid grid-cols-2 border-b border-border md:grid-cols-4">
        <div className="flex min-h-27 flex-col items-center justify-center border-b border-border bg-success-soft px-3 py-5 text-center md:border-r">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Total Income
          </p>
          <p className="mt-2 text-xl font-bold text-success">
            {formatCurrency(summary.totalIncome, currency)}
          </p>
        </div>

        <div className="flex min-h-27 flex-col items-center justify-center border-b border-border bg-danger-soft px-3 py-5 text-center md:border-r">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Total Expenses
          </p>
          <p className="mt-2 text-xl font-bold text-danger">
            {formatCurrency(summary.totalExpenses, currency)}
          </p>
        </div>

        <div className={`flex min-h-27 flex-col items-center justify-center border-b border-border px-3 py-5 text-center md:border-r ${netIncomeColor.split(" ")[0]}`}>
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Net Income
          </p>
          <p
            className={`mt-2 text-xl font-bold ${
              Number(summary.netProfit) >= 0 ? "text-success" : "text-danger"
            }`}
          >
            {formatCurrency(summary.netProfit, currency)}
          </p>
        </div>

        <div className="flex min-h-27 flex-col items-center justify-center border-b border-border px-3 py-5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Reporting Period
          </p>
          <p className="mt-2 text-base font-bold text-foreground">
            {formatReportingPeriod(startDate, endDate)}
          </p>
          <p className="text-[11px] text-muted">
            {getPeriodDays(startDate, endDate)} days
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2">
        <CategoryList
          title="Income"
          categories={report.incomeByCategory}
          total={summary.totalIncome}
          type="income"
          currency={currency}
        />

        <CategoryList
          title="Expenses"
          categories={report.expensesByCategory}
          total={summary.totalExpenses}
          type="expense"
          currency={currency}
        />
      </div>

      <div className={`flex items-center justify-between gap-3 border-t border-border px-6 py-5 text-xs font-bold ${netIncomeColor}`}>
        <span>Net Income (Income - Expenses)</span>
        <span className="text-base tabular-nums">
          {formatCurrency(summary.netProfit, currency)}
        </span>
      </div>
    </Card>
  );
}

function CashFlowSection({
  report,
  startDate,
  endDate,
}: {
  report: NonNullable<ReturnType<typeof useReport>["report"]>;
  startDate: string;
  endDate: string;
}) {
  const currency = report.currency;
    const isNetCashFlowPositive =
        Number(report.summary.netProfit) >= 0;
        
  return (
    <Card padding="none" className="mt-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-slate-100 px-6 py-4">
        <div>
          <h2 className="text-sm font-bold text-foreground">
            Cash Flow Summary
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            Period: {formatDate(startDate)} → {formatDate(endDate)}
          </p>
        </div>
        <ReportActions />
      </div>

      <div className="divide-y divide-border text-xs">
        <div className="flex items-center justify-between px-6 py-4">
          <span className="text-muted">Cash Received</span>
          <span className="font-bold tabular-nums text-success">
            {formatCurrency(report.summary.totalIncome, currency)}
          </span>
        </div>

        <div className="flex items-center justify-between bg-background px-6 py-4">
          <span className="text-muted">Cash Paid Out</span>
          <span className="font-bold tabular-nums text-danger">
            {formatCurrency(report.summary.totalExpenses, currency)}
          </span>
        </div>

        <div className="flex items-center justify-between bg-slate-100 px-6 py-4 font-bold">
          <span>Net Cash Flow</span>
          <span
            className={`tabular-nums ${
                isNetCashFlowPositive ? "text-success" : "text-danger"
            }`}
            >
            {formatCurrency(report.summary.netProfit, currency)}
          </span>
        </div>
      </div>

      <p className="border-t border-border px-6 py-3 text-[10px] text-muted">
        Based on recorded income and expense transactions. Opening and closing
        account balances are not included.
      </p>
    </Card>
  );
}

export function ReportContent() {
  const { report, loading, error, generateReport } = useReport();

  const [reportType, setReportType] = useState<ReportType>("profit-loss");
  const [startDate, setStartDate] = useState(getYearStart);
  const [endDate, setEndDate] = useState(getToday);

  useEffect(() => {
    generateReport(startDate, endDate).catch(() => {
      // The hook stores the error for display.
    });
  }, [generateReport]);

  const handleGenerateReport = async () => {
    if (!startDate || !endDate) return;

    if (startDate > endDate) return;

    try {
      await generateReport(startDate, endDate);
    } catch {
      // The hook stores the error for display.
    }
  };

  return (
    <main className="px-7.5 py-8">
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-border bg-slate-100 px-6 py-4">
          <h2 className="text-xs font-bold uppercase tracking-wide text-foreground">
            Report Settings
          </h2>
        </div>

        <div className="flex flex-wrap items-end gap-4 px-6 py-5">
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-bold uppercase tracking-wide text-muted">
              Report Type
            </label>
            <div className="flex rounded-sm border border-border p-1">
              <button
                type="button"
                onClick={() => setReportType("profit-loss")}
                className={`px-3 py-2 text-xs font-semibold transition-colors ${
                  reportType === "profit-loss"
                    ? "rounded-sm bg-brand text-white"
                    : "text-muted hover:bg-background"
                }`}
              >
                Profit & Loss
              </button>
              <button
                type="button"
                onClick={() => setReportType("cash-flow")}
                className={`px-3 py-2 text-xs font-semibold transition-colors ${
                  reportType === "cash-flow"
                    ? "rounded-sm bg-brand text-white"
                    : "text-muted hover:bg-background"
                }`}
              >
                Cash Flow
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="report-start-date"
              className="text-[10px] font-bold uppercase tracking-wide text-muted"
            >
              Start Date
            </label>
            <input
              id="report-start-date"
              type="date"
              value={startDate}
              max={endDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="h-10 rounded-sm border border-border bg-surface px-3 text-xs text-foreground outline-none focus:border-brand"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="report-end-date"
              className="text-[10px] font-bold uppercase tracking-wide text-muted"
            >
              End Date
            </label>
            <input
              id="report-end-date"
              type="date"
              value={endDate}
              min={startDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="h-10 rounded-sm border border-border bg-surface px-3 text-xs text-foreground outline-none focus:border-brand"
            />
          </div>

          <Button
            onClick={handleGenerateReport}
            disabled={loading || !startDate || !endDate || startDate > endDate}
            className="h-10"
          >
            📊 {loading ? "Generating..." : "Generate Report"}
          </Button>
        </div>
      </Card>

      {error ? (
        <Card className="mt-6 border-danger/30">
          <p className="text-xs text-danger">{error}</p>
        </Card>
      ) : null}

      {loading && !report ? (
        <Card className="mt-6">
          <p className="text-xs text-muted">Loading financial report...</p>
        </Card>
      ) : null}

      {!loading && !report && !error ? (
        <Card className="mt-6">
          <p className="text-xs text-muted">
            Select a reporting period and generate your first report.
          </p>
        </Card>
      ) : null}

      {report ? (
        <>
          {reportType === "profit-loss" ? (
            <>
              <ProfitLossSection
                report={report}
                startDate={report.period.startDate}
                endDate={report.period.endDate}
              />
              <CashFlowSection
                report={report}
                startDate={report.period.startDate}
                endDate={report.period.endDate}
              />
            </>
          ) : (
            <>
              <CashFlowSection
                report={report}
                startDate={report.period.startDate}
                endDate={report.period.endDate}
              />
              <ProfitLossSection
                report={report}
                startDate={report.period.startDate}
                endDate={report.period.endDate}
              />
            </>
          )}
        </>
      ) : null}
    </main>
  );
}
