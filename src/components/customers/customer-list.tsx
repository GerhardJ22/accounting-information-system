"use client";

import { useState } from "react";
import {
  useCustomers,
  useCreateCustomer,
} from "@/services/customer-service";

export function CustomerList() {
  const { customers, loading, error, refetch } = useCustomers();
  const {
    createCustomer,
    loading: creating,
    error: createError,
  } = useCreateCustomer();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const customer = await createCustomer({
      name,
      email: email || null,
      contactNumber: contactNumber || null,
    });

    if (customer) {
      setName("");
      setEmail("");
      setContactNumber("");

      await refetch();
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-md border p-4">
        <h2 className="mb-4 text-lg font-semibold">Create Customer</h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Customer name"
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

          {createError && (
            <p className="text-sm text-red-600">{createError}</p>
          )}

          <button
            type="submit"
            disabled={creating}
            className="rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create Customer"}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Customers</h2>

          <button
            onClick={() => void refetch()}
            className="rounded-md border px-3 py-2 text-sm"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading customers...</p>
        ) : error ? (
          <div>
            <p>{error}</p>
            <button onClick={() => void refetch()}>Try again</button>
          </div>
        ) : customers.length === 0 ? (
          <p>No customers found.</p>
        ) : (
          <div className="space-y-2">
            {customers.map((customer) => (
              <div key={customer.id} className="rounded-md border p-3">
                <p className="font-medium">{customer.name}</p>
                <p className="text-sm text-gray-500">
                  {customer.email || "No email"}
                </p>
                <p className="text-sm text-gray-500">
                  {customer.contactNumber || "No contact number"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}