
import { useCallback, useState } from "react";
import type {
  ReportData,
  ReportApiResponse,
  ReportApiErrorResponse,
} from "@/types/report";

export function useReport() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateReport = useCallback(
    async (startDate: string, endDate: string) => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams({
          startDate,
          endDate,
        });

        const response = await fetch(`/api/reports?${params.toString()}`);
        const result = await response.json();

        if (!response.ok) {
          const apiError = result as ReportApiErrorResponse;
          throw new Error(apiError.message || "Failed to generate report.");
        }

        const data = result as ReportApiResponse;
        setReport(data.data);

        return data.data;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "An unexpected error occurred.";

        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    report,
    loading,
    error,
    generateReport,
  };
}
