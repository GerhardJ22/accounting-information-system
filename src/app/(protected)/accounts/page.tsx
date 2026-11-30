import { AccountList } from "@/components/accounts/account-list";
import { AppShell } from "@/components/layout/app-shell";

export default function AccountsPage() {
  return (
    <AppShell active="/accounts">
      <main className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Accounts
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            View your available business accounts.
          </p>
        </div>

        <AccountList />
      </main>
    </AppShell>
  );
}
