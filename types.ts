export enum LoanStatus {
  ACTIVE = 'Ativo',
  PAID = 'Quitado',
  LATE = 'Atrasado',
  DEFAULTED = 'Inadimplente',
  PENDING = 'Pendente'
}

export interface Client {
  id: string;
  name: string;
  cpf: string;
  phone: string;
  email: string;
  score: number; // 0-1000
  notes?: string;
  createdAt: string;
}

export interface Installment {
  id: string;
  number: number;
  dueDate: string; // ISO Date
  amount: number;
  status: 'pending' | 'paid' | 'late';
  paidDate?: string;
}

export interface Loan {
  id: string;
  clientId: string;
  amount: number;
  totalAmount: number; // Amount + Interest
  interestRate: number; // Monthly %
  installmentsCount: number;
  startDate: string;
  status: LoanStatus;
  installments: Installment[];
}

export interface Transaction {
  id: string;
  date: string;
  type: 'inflow' | 'outflow';
  amount: number;
  description: string;
  category: string;
  relatedLoanId?: string;
}

export interface AppSettings {
  companyName: string;
  companyCnpj: string;
  defaultInterestRate: number;
  lateFee: number;
  dailyPenalty: number;
}

export type PageView = 'dashboard' | 'customers' | 'calculator' | 'collections' | 'settings';