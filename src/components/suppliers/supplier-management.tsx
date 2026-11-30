"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import {
  useSuppliers,
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
} from "@/services/supplier-service";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Supplier } from "@/types/supplier";

const PAGE_SIZE = 10;

export function SupplierManagement() {
  const { suppliers, loading, error, refetch } = useSuppliers();

  const {
    createSupplier,
    loading: creating,
    error: createError,
  } = useCreateSupplier();

  const {
    updateSupplier,
    loading: updating,
    error: updateError,
  } = useUpdateSupplier();

  const {
    deleteSupplier,
    loading: deleting,
    error: deleteError,
  } = useDeleteSupplier();

  const [confirmDelete, setConfirmDelete] =
    useState<Supplier | null>(null);

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingSupplier, setEditingSupplier] =
    useState<Supplier | null>(null);

  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");

  function resetForm() {
    setCompanyName("");
    setEmail("");
    setContactNumber("");
    setAddress("");
    setEditingSupplier(null);
  }

  function openAddForm() {
    resetForm();
    setShowForm(true);
  }

  function openEditForm(supplier: Supplier) {
    setEditingSupplier(supplier);
    setCompanyName(supplier.companyName);
    setEmail(supplier.email ?? "");
    setContactNumber(supplier.contactNumber ?? "");
    setAddress(supplier.address ?? "");
    setShowForm(true);
  }

  async function handleSubmitSupplier(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const input = {
      companyName: companyName.trim(),
      email: email.trim() || null,
      contactNumber: contactNumber.trim() || null,
      address: address.trim() || null,
    };

    if (editingSupplier) {
      const supplier = await updateSupplier(editingSupplier.id, input);

      if (supplier) {
        resetForm();
        setShowForm(false);
        await refetch();
      }

      return;
    }

    const supplier = await createSupplier(input);

    if (supplier) {
      resetForm();
      setShowForm(false);
      await refetch();
    }
  }

  function closeForm() {
    setShowForm(false);
    resetForm();
  }

  async function handleDeleteSupplier() {
    if (!confirmDelete) return;

    const success = await deleteSupplier(confirmDelete.id);

    if (success) {
        setConfirmDelete(null);

        // Keep pagination valid after deleting the last row.
        if (
        paginatedSuppliers.length === 1 &&
        currentPage > 1
        ) {
        setCurrentPage((page) => page - 1);
        }

        await refetch();
    }
    }

  const filteredSuppliers = suppliers.filter((supplier) => {
    const searchValue = search.trim().toLowerCase();

    return (
      supplier.companyName.toLowerCase().includes(searchValue) ||
      (supplier.email ?? "").toLowerCase().includes(searchValue) ||
      (supplier.contactNumber ?? "").toLowerCase().includes(searchValue) ||
      (supplier.address ?? "").toLowerCase().includes(searchValue)
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSuppliers.length / PAGE_SIZE),
  );

  const paginatedSuppliers = filteredSuppliers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const columns: Column<Supplier>[] = [
    {
      key: "companyName",
      header: "COMPANY NAME",
      cell: (supplier) => (
        <span className="font-semibold text-foreground">
          {supplier.companyName}
        </span>
      ),
    },
    {
      key: "email",
      header: "EMAIL",
      cell: (supplier) => (
        <span className="text-muted-foreground">
          {supplier.email || "—"}
        </span>
      ),
    },
    {
      key: "phone",
      header: "PHONE",
      cell: (supplier) => (
        <span className="text-muted-foreground">
          {supplier.contactNumber || "—"}
        </span>
      ),
    },
    {
      key: "address",
      header: "ADDRESS",
      cell: (supplier) => (
        <span className="text-muted-foreground">
          {supplier.address || "—"}
        </span>
      ),
    },
    {
        key: "actions",
        header: "ACTIONS",
        align: "right",
        cell: (supplier) => (
            <div className="flex justify-end gap-2">
                <Button
                    variant="secondary"
                    onClick={() => openEditForm(supplier)}
                >
                    Edit
                </Button>

                <Button
                    variant="secondary"
                    onClick={() => {
                    setConfirmDelete(supplier);
                    }}
                >
                    Delete
                </Button>
            </div>
        ),
    },
  ];

  const formError = editingSupplier ? updateError : createError;
  const saving = creating || updating;

  return (
    <AppShell active="/suppliers">
      <main className="px-7.5 py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-foreground">
              Suppliers
            </h1>
            <p className="mt-1 text-xs text-muted">
              Manage your supplier information and contact details.
            </p>
          </div>

          <Button onClick={openAddForm}>
            <span className="text-base leading-none">+</span>
            Add Supplier
          </Button>
        </div>

        <section className="mt-6">
          <div className="mb-4">
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search suppliers..."
              className="w-full max-w-sm rounded-sm border border-border bg-surface px-3 py-2 text-xs text-foreground outline-none placeholder:text-muted focus:border-brand"
            />
          </div>

          {loading ? (
            <p className="py-8 text-center text-xs text-muted">
              Loading suppliers...
            </p>
          ) : error ? (
            <div className="py-8 text-center">
              <p className="mb-3 text-xs text-danger">{error}</p>
              <Button
                variant="secondary"
                onClick={() => void refetch()}
              >
                Try again
              </Button>
            </div>
          ) : filteredSuppliers.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted">
              No suppliers found.
            </p>
          ) : (
            <>
              <DataTable
                columns={columns}
                rows={paginatedSuppliers}
                getRowKey={(supplier) => supplier.id}
                gridClassName="grid-cols-[1.4fr_1.4fr_1fr_1.5fr_0.6fr]"
              />

              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-muted">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(
                    currentPage * PAGE_SIZE,
                    filteredSuppliers.length,
                  )}{" "}
                  of {filteredSuppliers.length} suppliers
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

          {showForm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <Card className="w-full max-w-lg" padding="md">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-base font-bold text-foreground">
                    {editingSupplier ? "Edit Supplier" : "Add Supplier"}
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

                <form
                  onSubmit={handleSubmitSupplier}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Company Name *
                    </label>
                    <input
                      value={companyName}
                      onChange={(event) =>
                        setCompanyName(event.target.value)
                      }
                      required
                      maxLength={150}
                      placeholder="Enter company name"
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
                      placeholder="supplier@example.com"
                      className="w-full rounded-sm border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-brand"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Contact Number
                    </label>
                    <input
                      value={contactNumber}
                      onChange={(event) =>
                        setContactNumber(event.target.value)
                      }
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
                      placeholder="Enter supplier address"
                      className="w-full rounded-sm border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-brand"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs text-danger">
                      {formError}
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

                    <Button type="submit" disabled={saving}>
                      {saving
                        ? "Saving..."
                        : editingSupplier
                          ? "Save Changes"
                          : "Save Supplier"}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
          {confirmDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                <Card className="w-full max-w-md" padding="md">
                <h2 className="text-base font-bold text-foreground">
                    Delete Supplier
                </h2>

                <p className="mt-3 text-xs leading-5 text-muted">
                    Are you sure you want to delete{" "}
                    <span className="font-semibold text-foreground">
                    {confirmDelete.companyName}
                    </span>
                    ? This action cannot be undone.
                </p>

                {deleteError && (
                    <div className="mt-4 rounded-sm border border-danger bg-danger-soft p-3">
                    <p className="text-xs text-danger">
                        {deleteError}
                    </p>
                    </div>
                )}

                <div className="mt-6 flex justify-end gap-2">
                    <Button
                    type="button"
                    variant="secondary"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(null)}
                    >
                    Cancel
                    </Button>

                    <Button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDeleteSupplier()}
                    >
                    {deleting ? "Deleting..." : "Delete Supplier"}
                    </Button>
                </div>
                </Card>
            </div>
            )}
        </section>
      </main>
    </AppShell>
  );
}