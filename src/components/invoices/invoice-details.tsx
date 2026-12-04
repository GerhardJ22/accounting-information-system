
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { useInvoice, useInvoices } from "@/services/invoice-service";
import { useAccounts } from "@/services/account-service";

import { Card } from "@/components/ui/card";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Icon } from "@/components/ui/icon";

type InvoiceDetailsProps = {
  invoiceId: number;
};

type DisplayStatus = "Paid" | "Overdue" | "Unpaid";

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getInvoiceStatus(
  status: string,
  dueDate: string,
): DisplayStatus {
  if (status === "Paid") return "Paid";

  return dueDate < getToday() ? "Overdue" : "Unpaid";
}

function getStatusTone(status: DisplayStatus): Tone {
  switch (status) {
    case "Paid":
      return "success";
    case "Overdue":
      return "danger";
    default:
      return "warning";
  }
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatAmount(amount: string) {
  return Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function InvoiceDetails({ invoiceId }: InvoiceDetailsProps) {
  const router = useRouter();

  const {
    invoice,
    loading,
    error,
    refetch,
  } = useInvoice(invoiceId);

  const {
    recordPayment,
    deleteInvoice,
  } = useInvoices();

  const {
    accounts,
    loading: accountsLoading,
    error: accountsError,
  } = useAccounts();

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [accountId, setAccountId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [transactionDate, setTransactionDate] = useState(getToday());

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handlePayment = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!accountId) {
      setActionError("Please select an account.");
      return;
    }

    try {
      setPaymentLoading(true);
      setActionError(null);

      await recordPayment(invoiceId, {
        accountId: Number(accountId),
        paymentMethod,
        transactionDate,
      });

      await refetch();

      setShowPaymentForm(false);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to record invoice payment.",
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this invoice? This action cannot be undone.",
    );

    if (!confirmed) return;

    try {
      setDeleteLoading(true);
      setActionError(null);

      await deleteInvoice(invoiceId);

      router.push("/invoices");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to delete invoice.",
      );

      setDeleteLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted">
        Loading invoice details...
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="rounded-sm border border-danger/20 bg-danger-soft p-5">
        <p className="text-sm text-danger">
          {error || "Invoice not found."}
        </p>

        <div className="mt-3 flex gap-2">
          <Button variant="secondary" onClick={refetch}>
            Try again
          </Button>

          <Link href="/invoices">
            <Button variant="secondary">
              Back to invoices
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const status = getInvoiceStatus(invoice.status, invoice.dueDate);
  const isUnpaid = status !== "Paid";

  return (
    <div className="space-y-5">
      {/* Invoice heading and actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold text-foreground">
              {invoice.invoiceNumber}
            </h2>

            <Badge tone={getStatusTone(status)}>
              {status}
            </Badge>
          </div>

          <p className="mt-1 text-xs text-muted">
            Invoice details and payment information.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isUnpaid && (
            <>
              <Link
                href={`/invoices/${invoice.id}/edit`}
                className="inline-flex items-center justify-center rounded-sm border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground hover:border-brand hover:text-brand"
              >
                Edit Invoice
              </Link>

              <Button
                variant="primary"
                onClick={() => {
                  setActionError(null);
                  setShowPaymentForm(!showPaymentForm);
                }}
              >
                Record Payment
              </Button>

              <Button
                variant="secondary"
                onClick={handleDelete}
                disabled={deleteLoading}
              >
                {deleteLoading ? "Deleting..." : "Delete"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Action feedback */}
      {actionError && (
        <div className="rounded-sm border border-danger/20 bg-danger-soft p-3">
          <p className="text-xs text-danger">{actionError}</p>
        </div>
      )}

      {/* Payment form */}
      {showPaymentForm && isUnpaid && (
        <Card>
          <div className="mb-4">
            <h3 className="text-sm font-bold text-foreground">
              Record Invoice Payment
            </h3>

            <p className="mt-1 text-xs text-muted">
              Record the full invoice amount as an income transaction.
            </p>
          </div>

          <form onSubmit={handlePayment} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Deposit Account
                </label>

                <Select
                  value={accountId}
                  onChange={setAccountId}
                  aria-label="Deposit account"
                  className="w-full"
                  options={[
                    { value: "", label: "Select an account" },
                    ...accounts.map((account) => ({
                      value: String(account.id),
                      label: account.accountName,
                    })),
                  ]}
                />

                {accountsLoading && (
                  <p className="text-xs text-muted">
                    Loading accounts...
                  </p>
                )}

                {accountsError && (
                  <p className="text-xs text-danger">
                    {accountsError}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Payment Method
                </label>

                <Select
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  aria-label="Payment method"
                  className="w-full"
                  options={[
                    { value: "Cash", label: "Cash" },
                    { value: "Bank Transfer", label: "Bank Transfer" },
                    { value: "Credit Card", label: "Credit Card" },
                    { value: "Debit Card", label: "Debit Card" },
                    { value: "E-Wallet", label: "E-Wallet" },
                  ]}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="transactionDate"
                  className="text-xs font-semibold text-foreground"
                >
                  Transaction Date
                </label>

                <input
                  id="transactionDate"
                  type="date"
                  required
                  value={transactionDate}
                  onChange={(event) =>
                    setTransactionDate(event.target.value)
                  }
                  className="w-full rounded-sm border border-border bg-surface px-3 py-2.5 text-xs text-foreground outline-none focus:border-brand"
                />
              </div>
            </div>

            <div className="rounded-sm bg-background p-3">
              <p className="text-xs text-muted">
                Amount to receive
              </p>

              <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                {formatAmount(invoice.totalAmount)}
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowPaymentForm(false)}
                disabled={paymentLoading}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={
                  paymentLoading ||
                  accountsLoading ||
                  accounts.length === 0 ||
                  !accountId
                }
              >
                {paymentLoading ? "Recording..." : "Confirm Payment"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Customer and invoice information */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h3 className="mb-4 text-xs font-bold tracking-wide text-muted uppercase">
            Customer Information
          </h3>

          <p className="text-sm font-semibold text-foreground">
            {invoice.customer.name}
          </p>

          <p className="mt-1 text-xs text-muted">
            {invoice.customer.email || "No email provided"}
          </p>
        </Card>

        <Card>
          <h3 className="mb-4 text-xs font-bold tracking-wide text-muted uppercase">
            Invoice Information
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted">Issue Date</p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {formatDate(invoice.issueDate)}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted">Due Date</p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {formatDate(invoice.dueDate)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Invoice items */}
      <Card padding="none">
        <div className="border-b border-border px-5 py-4">
          <h3 className="text-sm font-bold text-foreground">
            Invoice Items
          </h3>

          <p className="mt-1 text-xs text-muted">
            Products and services included in this invoice.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-140 text-left">
            <thead className="bg-table-head">
              <tr>
                <th className="px-5 py-3 text-[11px] font-bold text-muted uppercase">
                  Description
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-bold text-muted uppercase">
                  Quantity
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-bold text-muted uppercase">
                  Unit Price
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-bold text-muted uppercase">
                  Subtotal
                </th>
              </tr>
            </thead>

            <tbody>
              {invoice.items.map((item) => (
                <tr
                  key={item.id}
                  className="border-t border-border even:bg-background"
                >
                  <td className="px-5 py-3 text-xs font-medium text-foreground">
                    {item.description}
                  </td>

                  <td className="px-5 py-3 text-right text-xs tabular-nums text-muted">
                    {item.quantity}
                  </td>

                  <td className="px-5 py-3 text-right text-xs tabular-nums text-muted">
                    {formatAmount(item.unitPrice)}
                  </td>

                  <td className="px-5 py-3 text-right text-xs font-semibold tabular-nums text-foreground">
                    {formatAmount(item.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end border-t border-border px-5 py-5">
          <div className="w-full max-w-60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted">
                Total Amount
              </span>

              <span className="text-lg font-bold tabular-nums text-foreground">
                {formatAmount(invoice.totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </Card>

      <div className="flex justify-start">
        <Link
          href="/invoices"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-brand"
        >
          <Icon name="invoices" className="size-3.5" />
          Back to invoices
        </Link>
      </div>
    </div>
  );
}
