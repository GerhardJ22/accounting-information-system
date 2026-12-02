import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { InvoiceEditForm } from "@/components/invoices/invoice-edit-form";

type InvoiceEditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function InvoiceEditPage({
  params,
}: InvoiceEditPageProps) {
  const { id } = await params;
  const invoiceId = Number(id);

  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    return (
      <AppShell active="/invoices">
        <main className="min-w-0 px-7.5 py-8">
          <div className="rounded-sm border border-danger/20 bg-danger-soft p-5">
            <p className="text-sm text-danger">Invalid invoice ID.</p>
          </div>
        </main>
      </AppShell>
    );
  }

  return (
    <AppShell active="/invoices">
      <main className="min-w-0 px-7.5 py-8">
        <div className="mb-7">
          <div className="mb-2">
            <Link
              href={`/invoices/${invoiceId}`}
              className="text-xs text-muted hover:text-brand"
            >
              ← Back to Invoice
            </Link>
          </div>

          <h1 className="text-[22px] font-bold text-foreground">
            Edit Invoice
          </h1>

          <p className="mt-1 text-xs text-muted">
            Update invoice information, customer details, and items.
          </p>
        </div>

        <InvoiceEditForm invoiceId={invoiceId} />
      </main>
    </AppShell>
  );
}
