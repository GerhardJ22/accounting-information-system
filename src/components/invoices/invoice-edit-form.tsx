
"use client";

import { useInvoice } from "@/services/invoice-service";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import { Button } from "@/components/ui/button";

type InvoiceEditFormProps = {
  invoiceId: number;
};

export function InvoiceEditForm({ invoiceId }: InvoiceEditFormProps) {
  const { invoice, loading, error, refetch } = useInvoice(invoiceId);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted">
        Loading invoice for editing...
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

          <Button
            variant="secondary"
            onClick={() => window.location.assign("/invoices")}
          >
            Back to invoices
          </Button>
        </div>
      </div>
    );
  }

  if (invoice.status === "Paid") {
    return (
      <div className="rounded-sm border border-warning/20 bg-warning-soft p-5">
        <p className="text-sm font-semibold text-foreground">
          This invoice cannot be edited.
        </p>
        <p className="mt-1 text-xs text-muted">
          Paid invoices are locked from further editing.
        </p>

        <div className="mt-3">
          <Button
            variant="secondary"
            onClick={() => window.location.assign(`/invoices/${invoiceId}`)}
          >
            Back to invoice
          </Button>
        </div>
      </div>
    );
  }

  return (
    <InvoiceForm
      invoiceId={invoice.id}
      initialInvoice={invoice}
    />
  );
}
