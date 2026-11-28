import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { InvoiceList } from "@/components/invoices/invoice-list";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export default function InvoicesPage() {
  return (
    <AppShell active="/invoices">
      <main className="min-w-0 px-7.5 py-8">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[22px] font-bold text-foreground">
              Invoices
            </h1>
            <p className="mt-1 text-xs text-muted">
              Manage your customer invoices and payments.
            </p>
          </div>

          <Link href="/invoices/new">
            <Button>
              <Icon name="plus" className="size-3.5" />
              Create Invoice
            </Button>
          </Link>
        </div>

        <InvoiceList />
      </main>
    </AppShell>
  );
}
