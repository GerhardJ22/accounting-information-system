"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  Account,
  AccountApiResponse,
  AccountApiErrorResponse,
} from "@/types/account";

export function useAccounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/account");
      const result: AccountApiResponse | AccountApiErrorResponse =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.success ? "Failed to fetch accounts." : result.message,
        );
      }

      setAccounts(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to fetch accounts.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    accounts,
    loading,
    error,
    refetch,
  };
}