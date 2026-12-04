"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  Transaction,
  CreateTransactionInput,
  UpdateTransactionInput,
  TransactionApiResponse,
  SingleTransactionApiResponse,
  TransactionApiErrorResponse,
} from "@/types/transaction";

export function useTransactions() {
  const [currency, setCurrency] = useState("USD");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/transactions", {
        cache: "no-store",
      });

      const result: TransactionApiResponse | TransactionApiErrorResponse =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.success ? "Failed to fetch transactions." : result.message,
        );
      }

      setTransactions(result.data);
      setCurrency(result.currency);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to fetch transactions.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    transactions,
    currency,
    loading,
    error,
    refetch,
  };
}

export function useCreateTransaction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createTransaction = useCallback(
    async (
      input: CreateTransactionInput,
    ): Promise<Transaction | null> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/transactions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });

        const result:
          | SingleTransactionApiResponse
          | TransactionApiErrorResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success
              ? "Failed to create transaction."
              : result.message,
          );
        }

        return result.data;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to create transaction.",
        );

        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    createTransaction,
    loading,
    error,
  };
}

export function useUpdateTransaction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateTransaction = useCallback(
    async (
      id: number,
      input: UpdateTransactionInput,
    ): Promise<Transaction | null> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/transactions/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });

        const result:
          | SingleTransactionApiResponse
          | TransactionApiErrorResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success
              ? "Failed to update transaction."
              : result.message,
          );
        }

        return result.data;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to update transaction.",
        );

        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    updateTransaction,
    loading,
    error,
  };
}

export function useDeleteTransaction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteTransaction = useCallback(
    async (id: number): Promise<boolean> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/transactions/${id}`, {
          method: "DELETE",
        });

        const result:
          | { success: true; message: string }
          | TransactionApiErrorResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success
              ? "Failed to delete transaction."
              : result.message,
          );
        }

        return true;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to delete transaction.",
        );

        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    deleteTransaction,
    loading,
    error,
  };
}
