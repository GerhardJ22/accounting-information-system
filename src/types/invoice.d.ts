export type InvoiceStatus = "Pending" | "Paid" | "Overdue";

export interface InvoiceItem {
  id: number;
  invoiceId: number;
  description: string;
  quantity: number;
  unitPrice: string;
  subtotal: string;
}

export interface Invoice {
  id: number;
  userId: number;
  customerId: number;
  invoiceNumber: string;
  totalAmount: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  customer: {
    id: number;
    name: string;
    email: string | null;
  };
  items: InvoiceItem[];
}

export interface CreateInvoiceItemInput {
  description: string;
  quantity: number;
  unitPrice: string;
}

export interface CreateInvoiceInput {
  customerId: number;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  items: CreateInvoiceItemInput[];
}

export interface InvoiceApiResponse {
  success: true;
  currency: string;
  data: Invoice[];
}

export interface InvoiceDetailApiResponse {
  success: true;
  data: Invoice;
}

export interface CreateInvoiceApiResponse {
  success: true;
  data: Invoice;
}

export interface InvoiceApiErrorResponse {
  success: false;
  message: string;
}