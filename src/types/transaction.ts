export type TransactionType = "Income" | "Expense";

export interface Transaction {
  id: number;
  accountId: number;
  customerId: number | null;
  supplierId: number | null;
  invoiceId: number | null;
  type: TransactionType;
  amount: string;
  paymentMethod: string | null;
  date: string;
  category: string;
  description: string | null;
  account: string;
  customer: string | null;
  supplier: string | null;
}

export interface CreateTransactionInput {
  accountId: number;
  customerId?: number | null;
  supplierId?: number | null;
  type: TransactionType;
  amount: string;
  paymentMethod?: string | null;
  date: string;
  category: string;
  description?: string | null;
}

export type UpdateTransactionInput = CreateTransactionInput;

export interface TransactionApiResponse {
  success: true;
  currency: string;
  data: Transaction[];
}

export interface SingleTransactionApiResponse {
  success: true;
  data: Transaction;
}

export interface TransactionApiErrorResponse {
  success: false;
  message: string;
}
