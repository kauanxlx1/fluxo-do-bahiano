export type PaymentMethod = 'PIX' | 'DEBIT' | 'CREDIT_CASH' | 'CREDIT_PARCEL';

export interface Transaction {
  id: string;
  name: string;
  category: string;
  paymentMethod: PaymentMethod;
  totalValue: number;
  installmentsCount: number; // 1 for non-parcelled
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
}

export interface BillingItem {
  id: string; // Unique ID for this specific monthly item/installment
  originalId: string; // Refers to the main Transaction ID
  date: string; // Original transaction date YYYY-MM-DD
  time?: string; // HH:MM
  name: string;
  category: string;
  paymentMethod: PaymentMethod;
  totalValue: number; // Total amount of the original expense
  installmentValue: number; // For a 3x parcel of 300, this is 100
  installmentIndex: number; // 1-based, e.g., 1, 2, 3
  installmentsCount: number; // Total installments, e.g., 1 for single, 3 for parcelled
  billingMonth: string; // Competence month, formatted as "YYYY-MM"
}

export interface CategorySummary {
  category: string;
  value: number;
  color: string;
}

export interface PaymentMethodSummary {
  method: string;
  value: number;
}

export interface DashboardStats {
  totalSpent: number;
  dailyAverage: number;
  topCategory: string;
}

export interface GeminiInsight {
  type: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  message: string;
  suggestedAction?: string;
}
