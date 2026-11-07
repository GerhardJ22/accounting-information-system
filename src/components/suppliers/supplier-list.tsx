"use client";

import { useState } from "react";
import {
  useSuppliers,
  useCreateSupplier,
} from "@/services/supplier-service";

export function SupplierList() {
  const { suppliers, loading, error, refetch } = useSuppliers();
  const {
    createSupplier,
    loading: creating,
    error: createError,
  } = useCreateSupplier();

  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const supplier = await createSupplier({
      companyName,
      email: email || null,
      contactNumber: contactNumber || null,
      address: address || null,
    });

    if (supplier) {
      setCompanyName("");
      setEmail("");
      setContactNumber("");
      setAddress("");

      await refetch();
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-md border p-4">
        <h2 className="mb-4 text-lg font-semibold">Create Supplier</h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            value={companyName}
            onChange={(event) => setCompanyName(event.target.value)}
            placeholder="Company name"
            required
            className="w-full rounded-md border p-2"
          />

          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email address"
            className="w-full rounded-md border p-2"
          />

          <input
            value={contactNumber}
            onChange={(event) => setContactNumber(event.target.value)}
            placeholder="Contact number"
            className="w-full rounded-md border p-2"
          />

          <textarea
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Supplier address"
            className="w-full rounded-md border p-2"
          />

          {createError && (
            <p className="text-sm text-red-600">{createError}</p>
          )}

          <button
            type="submit"
            disabled={creating}
            className="rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create Supplier"}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Suppliers</h2>

          <button
            onClick={refetch}
            className="rounded-md border px-3 py-2 text-sm"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading suppliers...</p>
        ) : error ? (
          <div>
            <p>{error}</p>
            <button onClick={refetch}>Try again</button>
          </div>
        ) : suppliers.length === 0 ? (
          <p>No suppliers found.</p>
        ) : (
          <div className="space-y-2">
            {suppliers.map((supplier) => (
              <div key={supplier.id} className="rounded-md border p-3">
                <p className="font-medium">{supplier.companyName}</p>
                <p className="text-sm text-gray-500">
                  {supplier.email || "No email"}
                </p>
                <p className="text-sm text-gray-500">
                  {supplier.contactNumber || "No contact number"}
                </p>
                <p className="text-sm text-gray-500">
                  {supplier.address || "No address"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
