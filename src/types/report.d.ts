
export interface ReportPeriod {
  startDate: string;
  endDate: string;
}

export interface ReportSummary {
  totalIncome: string;
  totalExpenses: string;
  netProfit: string;
  transactionCount: number;
}

export interface ReportCategory {
  category: string;
  amount: string;
}

export interface ReportData {
  currency: string;
  period: ReportPeriod;
  summary: ReportSummary;
  incomeByCategory: ReportCategory[];
  expensesByCategory: ReportCategory[];
}

export interface ReportApiResponse {
  success: true;
  data: ReportData;
}

export interface ReportApiErrorResponse {
  success: false;
  message: string;
}
