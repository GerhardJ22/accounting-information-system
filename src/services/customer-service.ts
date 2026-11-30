"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  Customer,
  CustomerStatusFilter,
  CreateCustomerInput,
  CustomerApiResponse,
  CreateCustomerApiResponse,
  ApiErrorResponse,
} from "@/types/customer";

export function useCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(
    async (status: CustomerStatusFilter = "ALL") => {
      try {
        setLoading(true);
        setError(null);

        const query =
          status === "ALL"
            ? ""
            : `?status=${encodeURIComponent(status)}`;

        const response = await fetch(`/api/customer${query}`, {
          cache: "no-store",
        });

        const result: CustomerApiResponse | ApiErrorResponse =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success ? "Failed to fetch customers." : result.message,
          );
        }

        setCustomers(result.data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to fetch customers.",
        );
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    customers,
    loading,
    error,
    refetch,
  };
}

export function useCreateCustomer() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createCustomer = useCallback(
    async (input: CreateCustomerInput): Promise<Customer | null> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/customer", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });

        const result: CreateCustomerApiResponse | ApiErrorResponse =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success ? "Failed to create customer." : result.message,
          );
        }

        return result.data;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to create customer.",
        );

        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    createCustomer,
    loading,
    error,
  };
}


export function useUpdateCustomer() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateCustomer = useCallback(
    async (
      id: number,
      input: CreateCustomerInput,
    ): Promise<Customer | null> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/customer/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });

        const result:
          | CreateCustomerApiResponse
          | ApiErrorResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success
              ? "Failed to update customer."
              : result.message,
          );
        }

        return result.data;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to update customer.",
        );
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { updateCustomer, loading, error };
}

export function useDeleteCustomer() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteCustomer = useCallback(
    async (id: number): Promise<boolean> => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/customer/${id}`, {
          method: "DELETE",
        });

        const result: ApiErrorResponse | {
          success: true;
          message: string;
        } = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.success
              ? "Failed to delete customer."
              : result.message,
          );
        }

        return true;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to delete customer.",
        );
        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { deleteCustomer, loading, error };
}