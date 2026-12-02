
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCustomers } from "@/services/customer-service";
import { useInvoices } from "@/services/invoice-service";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type {
  CreateInvoiceItemInput,
  Invoice,
} from "@/types/invoice";


type InvoiceItemForm = CreateInvoiceItemInput;
type InvoiceFormProps = {
  invoiceId?: number;
  initialInvoice?: Invoice;
};

const createEmptyItem = (): InvoiceItemForm => ({
  description: "",
  quantity: 1,
  unitPrice: "",
});

function getTodayDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const inputClass =
  "w-full rounded-sm border border-border bg-surface px-3 py-2.5 text-xs text-foreground outline-none focus:border-brand";

const labelClass = "mb-1.5 block text-xs font-semibold text-foreground";

export function InvoiceForm({
  invoiceId,
  initialInvoice,
}: InvoiceFormProps) {
  const router = useRouter();
  const { customers, loading: customersLoading } = useCustomers();
  const { createInvoice, updateInvoice } = useInvoices();

  const [invoiceNumber, setInvoiceNumber] = useState(
    initialInvoice?.invoiceNumber ?? "",
  );

  const [customerId, setCustomerId] = useState(
    initialInvoice ? String(initialInvoice.customerId) : "",
  );

  const [issueDate, setIssueDate] = useState(
    initialInvoice?.issueDate ?? getTodayDate(),
  );

  const [dueDate, setDueDate] = useState(
    initialInvoice?.dueDate ?? "",
  );

  const [items, setItems] = useState<InvoiceItemForm[]>(
    initialInvoice
      ? initialInvoice.items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        }))
      : [createEmptyItem()],
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = items.reduce((total, item) => {
    return total + item.quantity * (Number(item.unitPrice) || 0);
  }, 0);

  const tax = 0;
  const total = subtotal + tax;

  function updateItem(
    index: number,
    field: keyof InvoiceItemForm,
    value: string | number,
  ) {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item,
      ),
    );
  }

  function addItem() {
    setItems((currentItems) => [
      ...currentItems,
      createEmptyItem(),
    ]);
  }

  function removeItem(index: number) {
    setItems((currentItems) =>
      currentItems.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!customerId) {
      setError("Please select a customer.");
      return;
    }

    if (!invoiceNumber.trim()) {
      setError("Please enter an invoice number.");
      return;
    }

    if (dueDate < issueDate) {
      setError("Due date cannot be earlier than issue date.");
      return;
    }

    if (
      items.some(
        (item) =>
          !item.description.trim() ||
          item.quantity <= 0 ||
          !Number.isFinite(Number(item.unitPrice)) ||
          Number(item.unitPrice) <= 0,
      )
    ) {
      setError(
        "Please provide a description, valid quantity, and unit price for every item.",
      );
      return;
    }

    try {
      setSaving(true);

      const invoiceInput = {
  customerId: Number(customerId),
  invoiceNumber: invoiceNumber.trim(),
  issueDate,
  dueDate,
  items: items.map((item) => ({
    description: item.description.trim(),
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  })),
        };

        if (invoiceId) {
          await updateInvoice(invoiceId, invoiceInput);
        } else {
          await createInvoice(invoiceInput);
        }

      router.push("/invoices");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create invoice.",
      );
    } finally {
      setSaving(false);
    }
  }

  function formatAmount(amount: number) {
    return amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card padding="md">
        <h2 className="mb-5 text-sm font-bold text-foreground">
          Invoice Information
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Invoice Number</label>
            <input
              required
              value={invoiceNumber}
              onChange={(event) => setInvoiceNumber(event.target.value)}
              placeholder="e.g. INV-2026-001"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Customer</label>
            <select
              required
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              disabled={customersLoading}
              className={inputClass}
            >
              <option value="">
                {customersLoading
                  ? "Loading customers..."
                  : "Select a customer"}
              </option>

              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>

            {!customersLoading && customers.length === 0 && (
              <p className="mt-1.5 text-[11px] text-warning">
                No customers available. Add a customer first.
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Issue Date</label>
            <input
              required
              type="date"
              value={issueDate}
              onChange={(event) => setIssueDate(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Due Date</label>
            <input
              required
              type="date"
              min={issueDate}
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </Card>

      <Card padding="md">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-foreground">
            Invoice Items
          </h2>

          <Button type="button" variant="secondary" onClick={addItem}>
            + Add Item
          </Button>
        </div>

        <div className="space-y-4">
          {items.map((item, index) => (
            <div
              key={index}
              className="grid gap-3 border-b border-border pb-4 last:border-0 last:pb-0 sm:grid-cols-[minmax(0,2fr)_100px_minmax(120px,1fr)_minmax(120px,1fr)_auto] sm:items-end"
            >
              <div>
                <label className={labelClass}>Description</label>
                <input
                  required
                  value={item.description}
                  onChange={(event) =>
                    updateItem(index, "description", event.target.value)
                  }
                  placeholder="Item description"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Quantity</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(
                      index,
                      "quantity",
                      Number(event.target.value),
                    )
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Unit Price</label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(event) =>
                    updateItem(index, "unitPrice", event.target.value)
                  }
                  placeholder="0.00"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Subtotal</label>
                <div className={`${inputClass} bg-background tabular-nums`}>
                  {formatAmount(
                    item.quantity * (Number(item.unitPrice) || 0),
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={items.length === 1}
                  onClick={() => removeItem(index)}
                  className="px-3"
                  aria-label={`Remove item ${index + 1}`}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card padding="md">
        <div className="ml-auto max-w-sm space-y-3">
          <div className="flex justify-between text-xs text-muted">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatAmount(subtotal)}</span>
          </div>

          <div className="flex justify-between text-xs text-muted">
            <span>Tax (0%)</span>
            <span className="tabular-nums">{formatAmount(tax)}</span>
          </div>

          <div className="flex justify-between border-t border-border pt-3 text-sm font-bold text-foreground">
            <span>Total</span>
            <span className="tabular-nums">{formatAmount(total)}</span>
          </div>
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="rounded-sm border border-danger/20 bg-danger-soft p-3 text-xs text-danger"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push("/invoices")}
          disabled={saving}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          disabled={saving || customersLoading || customers.length === 0}
        >
          {saving
            ? "Saving..."
            : invoiceId
              ? "Update Invoice"
              : "Save Invoice"}
        </Button>
      </div>
    </form>
  );
}
