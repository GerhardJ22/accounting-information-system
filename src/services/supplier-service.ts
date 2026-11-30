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

export function useUpdateSupplier() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateSupplier = useCallback(
    async (
      id: number,
      input: CreateSupplierInput,
    ): Promise<Supplier | null> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/supplier/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });

        const result:
          | CreateSupplierApiResponse
          | SupplierApiErrorResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success
              ? "Failed to update supplier."
              : result.message,
          );
        }

        return result.data;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to update supplier.",
        );

        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    updateSupplier,
    loading,
    error,
  };
}

export function useDeleteSupplier() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteSupplier = useCallback(async (id: number): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/supplier/${id}`, {
        method: "DELETE",
      });

      const result:
        | { success: true; message: string }
        | SupplierApiErrorResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.success
            ? "Failed to delete supplier."
            : result.message,
        );
      }

      return true;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete supplier.",
      );

      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    deleteSupplier,
    loading,
    error,
  };
}
