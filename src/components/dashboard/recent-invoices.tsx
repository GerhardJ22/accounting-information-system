"use client";

import { useEffect, useState } from "react";
import { Badge, type Tone } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Panel } from "@/components/dashboard/panel";

type InvoiceStatus = "Paid" | "Pending" | "Overdue";

type Invoice = {
  id: number;
  invoiceNumber: string;
  totalAmount: string;
  status: string;
  issueDate: string;
  dueDate: string;
  customer: {
    id: number;
    name: string;
    email: string | null;
  };
};

type InvoiceApiResponse = {
  success: boolean;
  data?: Invoice[];
  message?: string;
};

type DashboardApiResponse = {
  success: boolean;
  data?: {
    currency: string;
  };
};

type InvoiceRow = {
  id: number;
  invoiceNumber: string;
  customer: string;
  issued: string;
  due: string;
  status: InvoiceStatus;
  amount: string;
};

const statusTone: Record<InvoiceStatus, Tone> = {
  Paid: "success",
  Pending: "warning",
  Overdue: "danger",
};

function formatDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatAmount(amount: string, currency: string) {
  if (currency === "SGD") {
    return `S$${new Intl.NumberFormat("en-SG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount))}`;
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

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: isIDR ? 0 : 2,
    maximumFractionDigits: isIDR ? 0 : 2,
  }).format(Number(amount));
}

function getDisplayStatus(
  status: string,
  dueDate: string,
): InvoiceStatus {
  if (status === "Paid") {
    return "Paid";
  }

  const today = new Date().toISOString().slice(0, 10);
  const due = dueDate.slice(0, 10);

  return due < today ? "Overdue" : "Pending";
}

export function RecentInvoices() {
  const [rows, setRows] = useState<InvoiceRow[]>([]);
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const columns: Column<InvoiceRow>[] = [
    {
      key: "invoiceNumber",
      header: "Invoice",
      cell: (row) => (
        <a
          href={`/invoices/${row.id}`}
          className="font-semibold text-brand hover:underline"
        >
          {row.invoiceNumber}
        </a>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row) => (
        <span className="font-medium text-foreground">
          {row.customer}
        </span>
      ),
    },
    {
      key: "issued",
      header: "Issued",
      cell: (row) => (
        <span className="text-muted-foreground">{row.issued}</span>
      ),
    },
    {
      key: "due",
      header: "Due",
      cell: (row) => (
        <span className="text-muted-foreground">{row.due}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <Badge tone={statusTone[row.status]}>{row.status}</Badge>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (row) => (
        <span className="font-semibold text-foreground">
          {row.amount}
        </span>
      ),
    },
  ];

  useEffect(() => {
    async function fetchRecentInvoices() {
      try {
        setLoading(true);
        setError(null);

        const [invoiceResponse, dashboardResponse] = await Promise.all([
          fetch("/api/invoices"),
          fetch("/api/dashboard"),
        ]);

        const [invoiceResult, dashboardResult]: [
          InvoiceApiResponse,
          DashboardApiResponse,
        ] = await Promise.all([
          invoiceResponse.json(),
          dashboardResponse.json(),
        ]);

        if (!invoiceResponse.ok || !invoiceResult.success) {
          throw new Error(
            invoiceResult.message ?? "Failed to load invoices.",
          );
        }

        if (dashboardResult.success && dashboardResult.data?.currency) {
          setCurrency(dashboardResult.data.currency);
        }

        const invoiceRows = (invoiceResult.data ?? [])
          .slice(0, 5)
          .map((invoice) => ({
            id: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            customer: invoice.customer.name,
            issued: formatDate(invoice.issueDate),
            due: formatDate(invoice.dueDate),
            status: getDisplayStatus(invoice.status, invoice.dueDate),
            amount: formatAmount(
              invoice.totalAmount,
              dashboardResult.data?.currency ?? "USD",
            ),
          }));

        setRows(invoiceRows);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading invoices.",
        );
      } finally {
        setLoading(false);
      }
    }

    fetchRecentInvoices();
  }, []);

  return (
    <Panel title="Recent Invoices" href="/invoices" className="pb-0">
      {loading ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Loading invoices...
        </p>
      ) : error ? (
        <p className="py-6 text-center text-sm text-danger">{error}</p>
      ) : rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No invoices found.
        </p>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          gridClassName="grid-cols-[1.2fr_1.8fr_1.2fr_1.2fr_1fr_1fr]"
        />
      )}
    </Panel>
  );
}
