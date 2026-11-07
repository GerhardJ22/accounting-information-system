"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  Supplier,
  CreateSupplierInput,
  SupplierApiResponse,
  CreateSupplierApiResponse,
  SupplierApiErrorResponse,
} from "@/types/supplier";

export function useSuppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/supplier");
      const result: SupplierApiResponse | SupplierApiErrorResponse =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.success ? "Failed to fetch suppliers." : result.message,
        );
      }

      setSuppliers(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to fetch suppliers.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    suppliers,
    loading,
    error,
    refetch,
  };
}

export function useCreateSupplier() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSupplier = useCallback(
    async (input: CreateSupplierInput): Promise<Supplier | null> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/supplier", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });

        const result: CreateSupplierApiResponse | SupplierApiErrorResponse =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success ? "Failed to create supplier." : result.message,
          );
        }

        return result.data;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to create supplier.",
        );

        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    createSupplier,
    loading,
    error,
  };
}