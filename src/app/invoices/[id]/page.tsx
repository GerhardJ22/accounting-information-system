
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { InvoiceDetails } from "@/components/invoices/invoice-details";

type InvoicePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function InvoicePage({
  params,
}: InvoicePageProps) {
  const { id } = await params;
  const invoiceId = Number(id);

  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    notFound();
  }

  return (
    <AppShell active="/invoices">
      <main className="min-w-0 px-7.5 py-8">
        <div className="mb-7">
          <h1 className="text-[22px] font-bold text-foreground">
            Invoice Details
          </h1>

          <p className="mt-1 text-xs text-muted">
            View invoice information and manage customer payments.
          </p>
        </div>

        <InvoiceDetails invoiceId={invoiceId} />
      </main>
    </AppShell>
  );
}
