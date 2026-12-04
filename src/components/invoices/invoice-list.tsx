
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useInvoices } from "@/services/invoice-service";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Icon } from "@/components/ui/icon";
import type { Invoice } from "@/types/invoice";

type StatusFilter = "All" | "Unpaid" | "Paid" | "Overdue";

const PAGE_SIZE = 10;

function getInvoiceStatus(invoice: Invoice): StatusFilter {
  if (invoice.status === "Paid") return "Paid";
  if (invoice.status === "Overdue") return "Overdue";

  const today = new Date().toLocaleDateString("en-CA");

  return invoice.dueDate < today ? "Overdue" : "Unpaid";
}

function getStatusTone(status: StatusFilter): Tone {
  switch (status) {
    case "Paid":
      return "success";
    case "Overdue":
      return "danger";
    case "Unpaid":
      return "warning";
    default:
      return "neutral";
  }
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatAmount(amount: string, currency: string) {
  const value = Number(amount);

  if (currency === "SGD") {
    return `S$${new Intl.NumberFormat("en-SG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)}`;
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
    minimumFractionDigits: isIDR ? 0 : 2,
    maximumFractionDigits: isIDR ? 0 : 2,
  }).format(value);
}

export function InvoiceList() {
  const { invoices, currency, loading, error, refetch } = useInvoices();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const status = getInvoiceStatus(invoice);

      const matchesSearch =
        invoice.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        invoice.customer.name.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      const matchesStartDate =
        !startDate || invoice.issueDate >= startDate;

      const matchesEndDate =
        !endDate || invoice.issueDate <= endDate;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [invoices, search, statusFilter, startDate, endDate]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredInvoices.length / PAGE_SIZE),
  );

  const paginatedInvoices = filteredInvoices.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const columns: Column<Invoice>[] = [
    {
      key: "invoiceNumber",
      header: "INVOICE",
      cell: (invoice) => (
        <span className="font-semibold text-foreground">
          {invoice.invoiceNumber}
        </span>
      ),
    },
    {
      key: "customer",
      header: "CUSTOMER",
      cell: (invoice) => (
        <span className="text-muted-foreground">
          {invoice.customer.name}
        </span>
      ),
    },
    {
      key: "amount",
      header: "AMOUNT",
      align: "right",
      cell: (invoice) => (
        <span className="font-semibold tabular-nums text-foreground">
          {formatAmount(invoice.totalAmount, currency)}
        </span>
      ),
    },
    {
      key: "issueDate",
      header: "ISSUE DATE",
      cell: (invoice) => (
        <span className="text-muted">{formatDate(invoice.issueDate)}</span>
      ),
    },
    {
      key: "dueDate",
      header: "DUE DATE",
      cell: (invoice) => (
        <span className="text-muted">{formatDate(invoice.dueDate)}</span>
      ),
    },
    {
      key: "status",
      header: "STATUS",
      cell: (invoice) => {
        const status = getInvoiceStatus(invoice);

        return (
          <Badge tone={getStatusTone(status)}>
            {status}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "ACTIONS",
      cell: (invoice) => (
        <div className="flex items-center gap-3">
          <Link
            href={`/invoices/${invoice.id}`}
            className="text-xs font-semibold text-brand hover:underline"
          >
            View
          </Link>

          {invoice.status !== "Paid" && (
            <Link
              href={`/invoices/${invoice.id}/edit`}
              className="text-xs font-semibold text-muted hover:text-brand hover:underline"
            >
              Edit
            </Link>
          )}
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-muted">
        Loading invoices...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-sm border border-danger/20 bg-danger-soft p-5">
        <p className="text-sm text-danger">{error}</p>
        <Button variant="secondary" className="mt-3" onClick={refetch}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-0 flex-1">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search invoice number or customer..."
            className="w-full rounded-sm border border-border bg-surface px-3 py-2.5 text-xs text-foreground outline-none placeholder:text-muted focus:border-brand"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value as StatusFilter);
              setCurrentPage(1);
            }}
            options={[
              { value: "All", label: "All Status" },
              { value: "Unpaid", label: "Unpaid" },
              { value: "Paid", label: "Paid" },
              { value: "Overdue", label: "Overdue" },
            ]}
          />

          <input
            type="date"
            aria-label="Start issue date"
            value={startDate}
            onChange={(event) => {
              setStartDate(event.target.value);
              setCurrentPage(1);
            }}
            className="rounded-sm border border-border bg-surface px-2 py-2 text-xs text-muted"
          />

          <input
            type="date"
            aria-label="End issue date"
            value={endDate}
            onChange={(event) => {
              setEndDate(event.target.value);
              setCurrentPage(1);
            }}
            className="rounded-sm border border-border bg-surface px-2 py-2 text-xs text-muted"
          />
        </div>
      </div>

      {filteredInvoices.length === 0 ? (
        <div className="rounded-sm border border-border bg-surface px-4 py-12 text-center">
          <Icon name="invoices" className="mx-auto size-8 text-muted" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            No invoices found
          </p>
          <p className="mt-1 text-xs text-muted">
            Create an invoice or adjust your search and filters.
          </p>
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={paginatedInvoices}
            getRowKey={(invoice) => invoice.id}
            gridClassName="grid-cols-[1.1fr_1.4fr_1fr_1fr_1fr_0.9fr_0.7fr]"
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filteredInvoices.length)} of{" "}
              {filteredInvoices.length} invoices
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((page) => page - 1)}
              >
                Previous
              </Button>

              <span className="text-xs text-muted">
                {currentPage} / {totalPages}
              </span>

              <Button
                variant="secondary"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((page) => page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
