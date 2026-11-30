"use client";

import { useAccounts } from "@/services/account-service";

export function AccountList() {
  const { accounts, loading, error, refetch } = useAccounts();

  if (loading) {
    return <p className="text-sm text-gray-500">Loading accounts...</p>;
  }

  if (error) {
    return (
      <div>
        <p className="text-sm text-red-500">{error}</p>
        <button onClick={refetch}>Try again</button>
      </div>
    );
  }

  if (accounts.length === 0) {
    return <p className="text-sm text-gray-500">No accounts found.</p>;
  }

  const getAccountIcon = (type: string) => {
    switch (type.toUpperCase()) {
      case "ASSET":
        return "💼";
      case "LIABILITY":
        return "📑";
      case "EQUITY":
        return "🏛️";
      case "INCOME":
        return "💰";
      case "EXPENSE":
        return "💸";
      default:
        return "📁";
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {accounts.map((account) => (
        <div
          key={account.id}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-gray-100 text-xl">
            {getAccountIcon(account.accountType)}
          </div>

          <h3 className="font-semibold text-gray-900">
            {account.accountName}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {account.accountType}
          </p>
        </div>
      ))}
    </div>
  );
}