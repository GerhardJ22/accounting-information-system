
import { useCallback, useEffect, useState } from "react";
import type {
  Invoice,
  InvoiceApiResponse,
  InvoiceDetailApiResponse,
  CreateInvoiceInput,
  CreateInvoiceApiResponse,
  InvoiceApiErrorResponse,
} from "@/types/invoice";

export function useInvoices() {
  const [currency, setCurrency] = useState("USD");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/invoices");

      if (!response.ok) {
        throw new Error("Failed to fetch invoices.");
      }

      const result: InvoiceApiResponse = await response.json();
      setCurrency(result.currency);

      setInvoices(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);


  const createInvoice = async (input: CreateInvoiceInput) => {
    try {
      setError(null);

      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      });

      const result = await response.json();

      if (!response.ok) {
        const apiError = result as InvoiceApiErrorResponse;
        throw new Error(apiError.message || "Failed to create invoice.");
      }

      const createdInvoice = (result as CreateInvoiceApiResponse).data;

      await fetchInvoices();

      return createdInvoice;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred.";

      setError(message);
      throw err;
    }
  };

    const updateInvoice = async (
    invoiceId: number,
    input: CreateInvoiceInput,
    ) => {
    try {
        setError(null);

        const response = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
        });

        const result = await response.json();

        if (!response.ok) {
        const apiError = result as InvoiceApiErrorResponse;
        throw new Error(apiError.message || "Failed to update invoice.");
        }

        const updatedInvoice = (result as CreateInvoiceApiResponse).data;

        await fetchInvoices();

        return updatedInvoice;
    } catch (err) {
        const message =
        err instanceof Error
            ? err.message
            : "An unexpected error occurred.";

        setError(message);
        throw err;
    }
    };


    const deleteInvoice = async (invoiceId: number) => {
    try {
        setError(null);

        const response = await fetch(`/api/invoices/${invoiceId}`, {
        method: "DELETE",
        });

        const result = await response.json();

        if (!response.ok) {
        const apiError = result as InvoiceApiErrorResponse;
        throw new Error(apiError.message || "Failed to delete invoice.");
        }

        await fetchInvoices();

        return result;
    } catch (err) {
        const message =
        err instanceof Error
            ? err.message
            : "An unexpected error occurred.";

        setError(message);
        throw err;
    }
    };
    
    const recordPayment = async (
    invoiceId: number,
    payment: {
        accountId: number;
        paymentMethod: string;
        transactionDate: string;
    },
    ) => {
    try {
        setError(null);

        const response = await fetch(
        `/api/invoices/${invoiceId}/payment`,
        {
            method: "POST",
            headers: {
            "Content-Type": "application/json",
            },
            body: JSON.stringify(payment),
        },
        );

        const result = await response.json();

        if (!response.ok) {
        const apiError = result as InvoiceApiErrorResponse;
        throw new Error(apiError.message || "Failed to record payment.");
        }

        await fetchInvoices();

        return result;
    } catch (err) {
        const message =
        err instanceof Error
            ? err.message
            : "An unexpected error occurred.";

        setError(message);
        throw err;
    }
    };

    return {
    invoices,
    currency,
    loading,
    error,
    refetch: fetchInvoices,
    createInvoice,
    updateInvoice,
    deleteInvoice,
    recordPayment,
    };
}

export function useInvoice(invoiceId: number) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInvoice = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/invoices/${invoiceId}`);

      const result = await response.json();

      if (!response.ok) {
        const apiError = result as InvoiceApiErrorResponse;
        throw new Error(apiError.message || "Failed to fetch invoice.");
      }

      const data = result as InvoiceDetailApiResponse;
      setInvoice(data.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    fetchInvoice();
  }, [fetchInvoice]);

  return {
    invoice,
    loading,
    error,
    refetch: fetchInvoice,
  };
}
