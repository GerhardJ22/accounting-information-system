
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { InvoiceForm } from "@/components/invoices/invoice-form";

export default function NewInvoicePage() {
  return (
    <AppShell active="/invoices">
      <main className="min-w-0 px-7.5 py-8">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2">
              <Link
                href="/invoices"
                className="text-xs text-muted hover:text-brand"
              >
                ← Back to Invoices
              </Link>
            </div>

            <h1 className="text-[22px] font-bold text-foreground">
              Create Invoice
            </h1>

            <p className="mt-1 text-xs text-muted">
              Create a new invoice for your customer.
            </p>
          </div>
        </div>

        <InvoiceForm />
      </main>
    </AppShell>
  );
}