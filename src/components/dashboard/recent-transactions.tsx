"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Panel } from "@/components/dashboard/panel";
import { cn } from "@/lib/cn";

type Transaction = {
  id: number;
  date: string;
  description: string | null;
  type: "Income" | "Expense";
  account: string;
  amount: string;
};

type ApiResponse = {
  success: boolean;
  data?: Transaction[];
  message?: string;
};

type DashboardApiResponse = {
  success: boolean;
  data?: {
    currency: string;
  };
  message?: string;
};

const formatDate = (date: string) => {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(date));
};

const formatAmount = (
  amount: string,
  type: Transaction["type"],
  currency: string,
) => {
  if (currency === "SGD") {
    const value = `S$${new Intl.NumberFormat("en-SG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.abs(Number(amount)))}`;

    return type === "Income" ? `+${value}` : `-${value}`;
  }
  
  const locale =
    currency === "IDR"
      ? "id-ID"
      : currency === "SGD"
        ? "en-SG"
        : currency === "MYR"
          ? "en-MY"
          : "en-US";

  const isIDR = currency === "IDR";

  const value = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: isIDR ? 0 : 2,
    maximumFractionDigits: isIDR ? 0 : 2,
  }).format(Math.abs(Number(amount)));

  return type === "Income" ? `+${value}` : `-${value}`;
};

export function RecentTransactions() {
  const [rows, setRows] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currency, setCurrency] = useState("USD");

  const columns: Column<Transaction>[] = [
    {
      key: "date",
      header: "Date",
      cell: (row) => (
        <span className="text-muted-foreground">
          {formatDate(row.date)}
        </span>
      ),
    },
    {
      key: "description",
      header: "Description",
      cell: (row) => (
        <span className="font-medium text-foreground">
          {row.description || "No description"}
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      cell: (row) => (
        <Badge tone={row.type === "Income" ? "success" : "danger"}>
          {row.type}
        </Badge>
      ),
    },
    {
      key: "account",
      header: "Account",
      cell: (row) => (
        <span className="text-muted-foreground">{row.account}</span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (row) => (
        <span
          className={cn(
            "font-semibold",
            row.type === "Income" ? "text-success" : "text-danger",
          )}
        >
          {formatAmount(row.amount, row.type, currency)}
        </span>
      ),
    },
  ];

  useEffect(() => {
    async function fetchTransactions() {
      try {
        const [transactionResponse, dashboardResponse] =
          await Promise.all([
            fetch("/api/transactions"),
            fetch("/api/dashboard"),
          ]);

        const [transactionResult, dashboardResult]: [
          ApiResponse,
          DashboardApiResponse,
        ] = await Promise.all([
          transactionResponse.json(),
          dashboardResponse.json(),
        ]);

        if (!transactionResponse.ok || !transactionResult.success) {
          throw new Error(
            transactionResult.message || "Failed to fetch transactions.",
          );
        }

        if (!dashboardResponse.ok || !dashboardResult.success) {
          throw new Error(
            dashboardResult.message || "Failed to fetch currency.",
          );
        }

        setCurrency(dashboardResult.data?.currency ?? "USD");

        // API returns newest transactions first.
        setRows((transactionResult.data ?? []).slice(0, 5));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load transactions.",
        );
      } finally {
        setLoading(false);
      }
    }

    fetchTransactions();
  }, []);

  return (
    <Panel title="Recent Transactions" href="/transactions">
      {loading ? (
        <div className="px-6 py-8 text-center text-sm text-muted-foreground">
          Loading transactions...
        </div>
      ) : error ? (
        <div className="px-6 py-8 text-center text-sm text-danger">
          {error}
        </div>
      ) : rows.length === 0 ? (
        <div className="px-6 py-8 text-center text-sm text-muted-foreground">
          No transactions found.
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          gridClassName="grid-cols-[1.15fr_1.9fr_0.95fr_1.3fr_1fr]"
        />
      )}
    </Panel>
  );
}
