export interface Account {
  id: number;
  userId: number;
  accountName: string;
  accountType: string;
}

export interface AccountApiResponse {
  success: true;
  data: Account[];
}

export interface AccountApiErrorResponse {
  success: false;
  message: string;
}
