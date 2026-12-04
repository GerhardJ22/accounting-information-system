"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AppShell } from "@/components/layout/app-shell";
import {
  useTransactions,
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
} from "@/services/transaction-service";
import { useAccounts } from "@/services/account-service";
import { useCustomers } from "@/services/customer-service";
import { useSuppliers } from "@/services/supplier-service";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type {
  Transaction,
  TransactionType,
  CreateTransactionInput,
} from "@/types/transaction";

const PAGE_SIZE = 10;

type TypeFilter = "ALL" | TransactionType;

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

function formatAmount(value: string, currency: string) {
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
    minimumFractionDigits: isIDR ? 0 : 2,
    maximumFractionDigits: isIDR ? 0 : 2,
  }).format(amount);
}

const inputClass =
  "w-full rounded-sm border border-border bg-surface px-3 py-2 text-xs text-foreground outline-none focus:border-brand";

export function TransactionManagement() {
  const {
    transactions,
    currency,
    loading,
    error,
    refetch,
  } = useTransactions();

  const {
    accounts,
    loading: accountsLoading,
  } = useAccounts();

  const {
    customers,
    loading: customersLoading,
  } = useCustomers();

  const {
    suppliers,
    loading: suppliersLoading,
  } = useSuppliers();

  const {
    createTransaction,
    loading: creating,
    error: createError,
  } = useCreateTransaction();

  const {
    updateTransaction,
    loading: updating,
    error: updateError,
  } = useUpdateTransaction();

  const {
    deleteTransaction,
    loading: deleting,
    error: deleteError,
  } = useDeleteTransaction();

  // Table filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [accountFilter, setAccountFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);

  const [type, setType] = useState<TransactionType>("Income");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getToday());
  const [category, setCategory] = useState("");
  const [accountId, setAccountId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [description, setDescription] = useState("");

  const availableAccounts = accounts.filter((account) =>
    account.accountType.toUpperCase() ===
    (type === "Income" ? "INCOME" : "EXPENSE"),
  );

  const paymentMethods = useMemo(
    () =>
      Array.from(
        new Set(
          transactions
            .map((transaction) => transaction.paymentMethod)
            .filter((method): method is string => Boolean(method)),
        ),
      ).sort(),
    [transactions],
  );

  function resetForm() {
    setType("Income");
    setAmount("");
    setDate(getToday());
    setCategory("");
    setAccountId("");
    setCustomerId("");
    setSupplierId("");
    setPaymentMethod("");
    setDescription("");
    setEditingTransaction(null);
  }

  function openAddForm() {
    resetForm();
    setShowForm(true);
  }

  function openEditForm(transaction: Transaction) {
    setEditingTransaction(transaction);
    setType(transaction.type);
    setAmount(transaction.amount);
    setDate(transaction.date.slice(0, 10));
    setCategory(transaction.category);
    setAccountId(String(transaction.accountId));
    setCustomerId(transaction.customerId ? String(transaction.customerId) : "");
    setSupplierId(transaction.supplierId ? String(transaction.supplierId) : "");
    setPaymentMethod(transaction.paymentMethod ?? "");
    setDescription(transaction.description ?? "");
    setShowForm(true);
  }

  function closeForm() {
    resetForm();
    setShowForm(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: CreateTransactionInput = {
      type,
      amount: amount.trim(),
      date,
      category: category.trim(),
      accountId: Number(accountId),
      customerId:
        type === "Income" && customerId
          ? Number(customerId)
          : null,
      supplierId:
        type === "Expense" && supplierId
          ? Number(supplierId)
          : null,
      paymentMethod: paymentMethod.trim() || null,
      description: description.trim() || null,
    };

    const result = editingTransaction
      ? await updateTransaction(editingTransaction.id, input)
      : await createTransaction(input);

    if (result) {
      closeForm();
      await refetch();
    }
  }

  async function handleDelete(transaction: Transaction) {
    const confirmed = window.confirm(
      `Are you sure you want to delete this ${transaction.type.toLowerCase()} transaction?`,
    );

    if (!confirmed) return;

    const deleted = await deleteTransaction(transaction.id);

    if (deleted) {
      await refetch();
    }
  }

  function resetFilters() {
    setSearch("");
    setTypeFilter("ALL");
    setAccountFilter("ALL");
    setMethodFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  }

  const filteredTransactions = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const transactionDate = transaction.date.slice(0, 10);

      const matchesSearch =
        !searchValue ||
        (transaction.description ?? "").toLowerCase().includes(searchValue) ||
        transaction.category.toLowerCase().includes(searchValue) ||
        transaction.account.toLowerCase().includes(searchValue) ||
        (transaction.customer ?? "").toLowerCase().includes(searchValue) ||
        (transaction.supplier ?? "").toLowerCase().includes(searchValue);

      const matchesType =
        typeFilter === "ALL" || transaction.type === typeFilter;

      const matchesAccount =
        accountFilter === "ALL" ||
        String(transaction.accountId) === accountFilter;

      const matchesMethod =
        methodFilter === "ALL" ||
        transaction.paymentMethod === methodFilter;

      const matchesDateFrom =
        !dateFrom || transactionDate >= dateFrom;

      const matchesDateTo =
        !dateTo || transactionDate <= dateTo;

      return (
        matchesSearch &&
        matchesType &&
        matchesAccount &&
        matchesMethod &&
        matchesDateFrom &&
        matchesDateTo
      );
    });
  }, [
    transactions,
    search,
    typeFilter,
    accountFilter,
    methodFilter,
    dateFrom,
    dateTo,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / PAGE_SIZE),
  );

  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const columns: Column<Transaction>[] = [
    {
      key: "date",
      header: "DATE",
      cell: (transaction) => (
        <span className="text-muted-foreground">
          {formatDate(transaction.date)}
        </span>
      ),
    },
    {
      key: "description",
      header: "DESCRIPTION",
      cell: (transaction) => (
        <div>
          <p className="font-semibold text-foreground">
            {transaction.description || transaction.category}
          </p>
          {transaction.description && (
            <p className="mt-1 text-[11px] text-muted">
              {transaction.category}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "type",
      header: "TYPE",
      cell: (transaction) => (
        <Badge
          tone={transaction.type === "Income" ? "success" : "danger"}
        >
          {transaction.type}
        </Badge>
      ),
    },
    {
      key: "account",
      header: "ACCOUNT",
      cell: (transaction) => (
        <span className="text-muted-foreground">
          {transaction.account}
        </span>
      ),
    },
    {
      key: "relatedParty",
      header: "CUSTOMER / SUPPLIER",
      cell: (transaction) => (
        <span className="text-muted-foreground">
          {transaction.customer || transaction.supplier || "—"}
        </span>
      ),
    },
    {
      key: "method",
      header: "METHOD",
      cell: (transaction) => (
        <span className="text-muted-foreground">
          {transaction.paymentMethod || "—"}
        </span>
      ),
    },
    {
      key: "amount",
      header: "AMOUNT",
      align: "right",
      cell: (transaction) => (
        <span
          className={`font-semibold ${
            transaction.type === "Income"
              ? "text-success"
              : "text-danger"
          }`}
        >
          {transaction.type === "Income" ? "+" : "-"}
          {formatAmount(transaction.amount, currency)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "ACTIONS",
      align: "right",
      cell: (transaction) =>
        transaction.invoiceId !== null ? (
          <span className="text-[11px] text-muted">Invoice linked</span>
        ) : (
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => openEditForm(transaction)}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => void handleDelete(transaction)}
              disabled={deleting}
              className="text-xs font-semibold text-danger hover:underline disabled:opacity-50"
            >
              Delete
            </button>
          </div>
        ),
    },
  ];

  const formError = createError || updateError;

  return (
    <AppShell active="/transactions">
      <main className="px-7.5 py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-foreground">
              Transactions
            </h1>
            <p className="mt-1 text-xs text-muted">
              Track and manage your business income and expenses.
            </p>
          </div>

          <Button onClick={openAddForm}>
            <span className="text-base leading-none">+</span>
            New Transaction
          </Button>
        </div>

        <section className="mt-6">
          {/* Filters */}
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <div className="min-w-37.5">
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Date From
              </label>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setCurrentPage(1);
                }}
                className={inputClass}
              />
            </div>

            <div className="min-w-37.5">
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Date To
              </label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setCurrentPage(1);
                }}
                className={inputClass}
              />
            </div>

            <div className="min-w-32.5">
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Type
              </label>
              <Select
                value={typeFilter}
                onChange={(value) => {
                  setTypeFilter(value as TypeFilter);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: "All Types" },
                  { value: "Income", label: "Income" },
                  { value: "Expense", label: "Expense" },
                ]}
              />
            </div>

            <div className="min-w-37.5">
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Account
              </label>
              <Select
                value={accountFilter}
                onChange={(value) => {
                  setAccountFilter(value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: "All Accounts" },
                  ...accounts.map((account) => ({
                    value: String(account.id),
                    label: account.accountName,
                  })),
                ]}
              />
            </div>

            <div className="min-w-32.5">
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Method
              </label>
              <Select
                value={methodFilter}
                onChange={(value) => {
                  setMethodFilter(value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: "All Methods" },
                  ...paymentMethods.map((method) => ({
                    value: method,
                    label: method,
                  })),
                ]}
              />
            </div>

            <div className="min-w-45 flex-1">
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Search
              </label>
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search transactions..."
                className={inputClass}
              />
            </div>

            <Button variant="secondary" onClick={resetFilters}>
              Reset
            </Button>
          </div>

          {deleteError && (
            <div className="mb-4 rounded-sm border border-danger/30 bg-danger-soft p-3">
              <p className="text-xs text-danger">{deleteError}</p>
            </div>
          )}

          {loading ? (
            <p className="py-8 text-center text-xs text-muted">
              Loading transactions...
            </p>
          ) : error ? (
            <div className="py-8 text-center">
              <p className="mb-3 text-xs text-danger">{error}</p>
              <Button variant="secondary" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted">
              No transactions found.
            </p>
          ) : (
            <>
              <DataTable
                columns={columns}
                rows={paginatedTransactions}
                getRowKey={(transaction) => transaction.id}
                gridClassName="grid-cols-[0.9fr_1.5fr_0.8fr_1fr_1.2fr_0.9fr_0.9fr_0.8fr]"
              />

              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-muted">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(
                    currentPage * PAGE_SIZE,
                    filteredTransactions.length,
                  )}{" "}
                  of {filteredTransactions.length} transactions
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((page) => page - 1)
                    }
                  >
                    Previous
                  </Button>

                  <span className="text-xs text-muted">
                    {currentPage} / {totalPages}
                  </span>

                  <Button
                    variant="secondary"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setCurrentPage((page) => page + 1)
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Create / Edit Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <Card className="my-4 w-full max-w-2xl" padding="md">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground">
                  {editingTransaction
                    ? "Edit Transaction"
                    : "New Transaction"}
                </h2>

                <button
                  type="button"
                  onClick={closeForm}
                  className="text-sm text-muted hover:text-foreground"
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Transaction Type *
                    </label>
                    <Select
                      value={type}
                      onChange={(value) => {
                        setType(value as TransactionType);
                        setAccountId("");
                        setCustomerId("");
                        setSupplierId("");
                      }}
                      options={[
                        { value: "Income", label: "Income" },
                        { value: "Expense", label: "Expense" },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Amount *
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      required
                      placeholder="0.00"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Date *
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(event) => setDate(event.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Category *
                    </label>
                    <input
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      required
                      maxLength={100}
                      placeholder="e.g. Sales Revenue"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Account *
                    </label>
                    <Select
                      value={accountId}
                      onChange={setAccountId}
                      options={[
                        { value: "", label: "Select account" },
                        ...availableAccounts.map((account) => ({
                          value: String(account.id),
                          label: account.accountName,
                        })),
                      ]}
                    />
                    {availableAccounts.length === 0 && !accountsLoading && (
                      <p className="mt-1 text-[11px] text-danger">
                        No {type.toLowerCase()} accounts are available.
                      </p>
                    )}
                  </div>

                  {type === "Income" ? (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-foreground">
                        Customer
                      </label>
                      <Select
                        value={customerId}
                        onChange={setCustomerId}
                        options={[
                          { value: "", label: "No customer selected" },
                          ...customers.map((customer) => ({
                            value: String(customer.id),
                            label: customer.name,
                          })),
                        ]}
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-foreground">
                        Supplier
                      </label>
                      <Select
                        value={supplierId}
                        onChange={setSupplierId}
                        options={[
                          { value: "", label: "No supplier selected" },
                          ...suppliers.map((supplier) => ({
                            value: String(supplier.id),
                            label: supplier.companyName,
                          })),
                        ]}
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Payment Method
                    </label>
                    <input
                      value={paymentMethod}
                      onChange={(event) =>
                        setPaymentMethod(event.target.value)
                      }
                      maxLength={50}
                      placeholder="e.g. Cash, Bank Transfer"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Description
                    </label>
                    <input
                      value={description}
                      onChange={(event) =>
                        setDescription(event.target.value)
                      }
                      maxLength={255}
                      placeholder="Add transaction details"
                      className={inputClass}
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs text-danger">{formError}</p>
                )}

                {(accountsLoading ||
                  customersLoading ||
                  suppliersLoading) && (
                  <p className="text-xs text-muted">
                    Loading dropdown data...
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={closeForm}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="submit"
                    disabled={
                      creating ||
                      updating ||
                      !accountId ||
                      availableAccounts.length === 0
                    }
                  >
                    {creating || updating
                      ? "Saving..."
                      : editingTransaction
                        ? "Save Changes"
                        : "Save Transaction"}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}
      </main>
    </AppShell>
  );
}
