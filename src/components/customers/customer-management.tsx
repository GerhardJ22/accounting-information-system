"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import {
  useCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
} from "@/services/customer-service";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type {
  Customer,
  CustomerStatusFilter,
} from "@/types/customer";

const PAGE_SIZE = 10;

export function CustomerManagement() {
  const { customers, loading, error, refetch } = useCustomers();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CustomerStatusFilter>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const { createCustomer, loading: creating, error: createError } =
    useCreateCustomer();

  const { updateCustomer, loading: updating, error: updateError } =
    useUpdateCustomer();

  const [editingCustomer, setEditingCustomer] =
    useState<Customer | null>(null);

  const {
    deleteCustomer,
    loading: deleting,
    error: deleteError,
  } = useDeleteCustomer();

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [customerStatus, setCustomerStatus] =
    useState<Customer["status"]>("ACTIVE");

    function resetForm() {
    setName("");
    setEmail("");
    setContactNumber("");
    setAddress("");
    setCustomerStatus("ACTIVE");
    setEditingCustomer(null);
    }

    function openAddCustomer() {
    resetForm();
    setShowForm(true);
    }

    function openEditCustomer(customer: Customer) {
    setEditingCustomer(customer);
    setName(customer.name);
    setEmail(customer.email ?? "");
    setContactNumber(customer.contactNumber ?? "");
    setAddress(customer.address ?? "");
    setCustomerStatus(customer.status);
    setShowForm(true);
    }

    async function handleSubmitCustomer(
    event: React.FormEvent<HTMLFormElement>,
    ) {
    event.preventDefault();

    const input = {
        name: name.trim(),
        email: email.trim() || null,
        contactNumber: contactNumber.trim() || null,
        address: address.trim() || null,
        status: customerStatus,
    };

    if (editingCustomer) {
        const updatedCustomer = await updateCustomer(
        editingCustomer.id,
        input,
        );

        if (updatedCustomer) {
        resetForm();
        setShowForm(false);
        await refetch(status);
        }

        return;
    }

    const customer = await createCustomer(input);

    if (customer) {
        resetForm();
        setShowForm(false);
        await refetch(status);
    }
    }

  function handleStatusChange(value: string) {
    const nextStatus = value as CustomerStatusFilter;

    setStatus(nextStatus);
    setCurrentPage(1);
    void refetch(nextStatus);
  }

  async function handleDeleteCustomer(customer: Customer) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${customer.name}"?`,
  );

  if (!confirmed) return;

  const deleted = await deleteCustomer(customer.id);

  if (deleted) {
    await refetch(status);
  }
}

  const filteredCustomers = customers.filter((customer) => {
    const searchValue = search.trim().toLowerCase();

    return (
      customer.name.toLowerCase().includes(searchValue) ||
      (customer.email ?? "").toLowerCase().includes(searchValue) ||
      (customer.contactNumber ?? "").toLowerCase().includes(searchValue) ||
      (customer.address ?? "").toLowerCase().includes(searchValue)
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / PAGE_SIZE),
  );

  const paginatedCustomers = filteredCustomers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const columns: Column<Customer>[] = [
    {
      key: "name",
      header: "NAME",
      cell: (customer) => (
        <span className="font-semibold text-foreground">
          {customer.name}
        </span>
      ),
    },
    {
      key: "email",
      header: "EMAIL",
      cell: (customer) => (
        <span className="text-muted-foreground">
          {customer.email || "—"}
        </span>
      ),
    },
    {
      key: "phone",
      header: "PHONE",
      cell: (customer) => (
        <span className="text-muted-foreground">
          {customer.contactNumber || "—"}
        </span>
      ),
    },
    {
      key: "address",
      header: "ADDRESS",
      cell: (customer) => (
        <span className="text-muted-foreground">
          {customer.address || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "STATUS",
      cell: (customer) => (
        <Badge tone={customer.status === "ACTIVE" ? "success" : "neutral"}>
          {customer.status}
        </Badge>
      ),
    },
    {
        key: "actions",
        header: "ACTIONS",
        align: "right",
        cell: (customer) => (
            <div className="flex items-center justify-end gap-3">
            <button
                type="button"
                onClick={() => openEditCustomer(customer)}
                className="text-xs font-semibold text-brand hover:underline"
            >
                Edit
            </button>

            <button
                type="button"
                onClick={() => void handleDeleteCustomer(customer)}
                disabled={deleting}
                className="text-xs font-semibold text-danger hover:underline disabled:opacity-50"
            >
                Delete
            </button>
            </div>
        ),
    },
  ];

  return (
    <AppShell active="/customers">
      <main className="px-7.5 py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-foreground">
              Customers
            </h1>
            <p className="mt-1 text-xs text-muted">
              Manage your customer information and contact details.
            </p>
          </div>

          <Button onClick={openAddCustomer}>
            <span className="text-base leading-none">+</span>
            Add Customer
          </Button>
        </div>

        <section className="mt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search customers..."
              className="w-full max-w-sm rounded-sm border border-border bg-surface px-3 py-2 text-xs text-foreground outline-none placeholder:text-muted focus:border-brand"
            />

            <Select
              value={status}
              onChange={handleStatusChange}
              aria-label="Filter customers by status"
              options={[
                { value: "ALL", label: "All Customers" },
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
              ]}
            />
          </div>

          {deleteError && (
            <div className="mb-4 rounded-sm border border-danger/30 bg-danger-soft p-3">
                <p className="text-xs text-danger">{deleteError}</p>
            </div>
          )}
          
          {loading ? (
            <p className="py-8 text-center text-xs text-muted">
              Loading customers...
            </p>
          ) : error ? (
            <div className="py-8 text-center">
              <p className="mb-3 text-xs text-danger">{error}</p>
              <Button
                variant="secondary"
                onClick={() => void refetch(status)}
              >
                Try again
              </Button>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted">
              No customers found.
            </p>
          ) : (
            <>
              <DataTable
                columns={columns}
                rows={paginatedCustomers}
                getRowKey={(customer) => customer.id}
                gridClassName="grid-cols-[1.3fr_1.4fr_1fr_1.5fr_0.8fr_0.6fr]"
              />

              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-muted">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(
                    currentPage * PAGE_SIZE,
                    filteredCustomers.length,
                  )}{" "}
                  of {filteredCustomers.length} customers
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
          {showForm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                <Card className="w-full max-w-lg" padding="md">
                <div className="mb-5 flex items-center justify-between">
                    <h2 className="text-base font-bold text-foreground">
                    {editingCustomer ? "Edit Customer" : "Add Customer"}
                    </h2>

                    <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="text-sm text-muted hover:text-foreground"
                    aria-label="Close form"
                    >
                    ✕
                    </button>
                </div>

                <form onSubmit={handleSubmitCustomer} className="space-y-4">
                    <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                        Customer Name *
                    </label>
                    <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        maxLength={150}
                        placeholder="Enter customer name"
                        className="w-full rounded-sm border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-brand"
                    />
                    </div>

                    <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                        Email Address
                    </label>
                    <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        maxLength={255}
                        placeholder="customer@example.com"
                        className="w-full rounded-sm border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-brand"
                    />
                    </div>

                    <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                        Contact Number
                    </label>
                    <input
                        value={contactNumber}
                        onChange={(event) => setContactNumber(event.target.value)}
                        maxLength={30}
                        placeholder="Enter contact number"
                        className="w-full rounded-sm border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-brand"
                    />
                    </div>

                    <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                        Address
                    </label>
                    <textarea
                        value={address}
                        onChange={(event) => setAddress(event.target.value)}
                        rows={3}
                        placeholder="Enter customer address"
                        className="w-full rounded-sm border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-brand"
                    />
                    </div>

                    <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                        Status
                    </label>
                    <Select
                        value={customerStatus}
                        onChange={(value) =>
                        setCustomerStatus(value as Customer["status"])
                        }
                        options={[
                        { value: "ACTIVE", label: "Active" },
                        { value: "INACTIVE", label: "Inactive" },
                        ]}
                    />
                    </div>

                    {(createError || updateError) && (
                        <p className="text-xs text-danger">
                            {createError || updateError}
                        </p>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setShowForm(false)}
                    >
                        Cancel
                    </Button>

                    <Button type="submit" disabled={creating || updating}>
                        {creating || updating
                            ? "Saving..."
                            : editingCustomer
                            ? "Save Changes"
                            : "Save Customer"}
                    </Button>
                    </div>
                </form>
                </Card>
            </div>
            )}
        </section>
      </main>
    </AppShell>
  );
}
