// <!------ Interfaces ------!>
// Api Response Interface
export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  data: T;
  message?: string;
}

// User Interface
export interface User {
  _id: string;
  username: string;
  email: string;
  firstName: string;
  middleName?: string;
  lastName?: string;
}

export interface UserSession {
  deviceId?: string;
  userAgent?: string;
  ip?: string;
  rememberMe: boolean;
  createdAt: string;
}

// Bank Interface
export interface Bank {
  _id: string;
  ownerId: string;
  name: string;
}

// Account Interface
export interface Account {
  _id: string;
  ownerId: string;
  bankId: string;
  bank?: Bank;
  name: string;
  accountNumber?: string | null;
  accountType?: string | null;
  openingBalance: number;
  currentBalance: number;
}

// Transaction Interface
export interface Transaction {
  _id: string;
  ownerId: string;
  accountId: string;
  account?: Account;
  title: string;
  type: string;
  date: string;
  categoryId?: string | null;
  category?: Category | null;
  amount: number;
  transferId?: string | null;
  reminderId?: string | null;
  note?: string | null;
}

// B2B Transaction Interface
export interface B2BTransfer {
  transferId: string;
  debitTransaction: Transaction;
  creditTransaction: Transaction;
}

// Category Interface
export interface Category {
  _id: string;
  ownerId: string;
  name: string;
}

// Reminder Interface
export interface Reminder {
  _id: string;
  ownerId: string;
  title: string;
  description?: string | null;
  originalDue: number;
  remainingDue: number;
  dueDate: string;
  isPaid?: boolean | null;
  frequency?: string | null;
}

// Filter Interface
export interface Filter {
  value: string;
  label: string;
}

export interface ReminderOption extends Filter {
  remainingDue: number;
}

export interface PaginationData {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedData<T> {
  data: T[];
  pagination: PaginationData;
}

export interface DashboardData {
  period: { start: string; end: string };
  overview: {
    totalBalance: number;
    income: number;
    expenses: number;
    netCashFlow: number;
    previousIncome: number;
    previousExpenses: number;
    previousNetCashFlow: number;
  };
  accountBalances: Array<{
    _id: string;
    name: string;
    currentBalance: number;
    bank: Pick<Bank, "_id" | "name"> | null;
  }>;
  cashFlowByDay: Array<{ date: string; income: number; expenses: number }>;
  spendingByCategory: Array<{ name: string; amount: number }>;
  reminders: {
    pendingCount: number;
    totalOutstanding: number;
    overdueCount: number;
    upcoming: Array<
      Pick<Reminder, "_id" | "title" | "remainingDue" | "dueDate">
    >;
  };
  recentTransactions: Array<
    Pick<Transaction, "_id" | "title" | "type" | "amount" | "date"> & {
      account: Pick<Account, "name"> | null;
      category: Pick<Category, "name"> | null;
    }
  >;
}

export type DashboardParams = {
  startDate?: string;
  endDate?: string;
};

// <!------ Request Payload Types ------!>
export type GoogleAuth = {
  code: string;
  rememberMe?: boolean;
};

export type Register = {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
};

export type Login = {
  userCredential: string;
  password: string;
  rememberMe?: boolean;
};

export type ForgotPassword = {
  email: string;
};

export type VerifyOTP = {
  email: string;
  otp: string;
};

export type ResetPasswordPayload = {
  email: string;
  new_password: string;
  confirm_password: string;
};

export type ChangePasswordPayload = {
  old_password?: string;
  new_password: string;
  confirm_password: string;
};

export type RemoveSessionPayload = {
  deviceId: string;
};

export type BankPayload = {
  name: string;
};

export type AccountPayload = {
  bankId: string;
  name: string;
  accountNumber?: string | null;
  accountType?: string | null;
  openingBalance: number;
};

export type TransactionPayload = {
  accountId: string;
  title: string;
  type: string;
  date: string;
  categoryId?: string | null;
  amount: number;
  reminderId: string | null;
  note?: string | null;
};

export type TransactionUpdatePayload = Partial<
  Pick<TransactionPayload, "title" | "date" | "categoryId" | "note">
>;

export type CategoryPayload = {
  name: string;
};

export type ReminderPayload = {
  title: string;
  description?: string | null;
  originalDue: number;
  dueDate: string;
  frequency?: string | null;
};

export type B2BTransactionPayload = {
  debitAccountId: string;
  creditAccountId: string;
  title: string;
  date: string;
  categoryId?: string | null;
  amount: number;
  note?: string | null;
};

export type B2BTransactionUpdatePayload = Partial<
  Pick<B2BTransactionPayload, "title" | "date" | "categoryId" | "note">
>;

export type PaginationParams = {
  page: number;
  limit: number;
};
