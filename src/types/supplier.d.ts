export interface Supplier {
  id: number;
  userId: number;
  companyName: string;
  email: string | null;
  contactNumber: string | null;
  address: string | null;
}

export interface CreateSupplierInput {
  companyName: string;
  email?: string | null;
  contactNumber?: string | null;
  address?: string | null;
}

export interface SupplierApiResponse {
  success: true;
  data: Supplier[];
}

export interface CreateSupplierApiResponse {
  success: true;
  data: Supplier;
}

export interface SupplierApiErrorResponse {
  success: false;
  message: string;
}