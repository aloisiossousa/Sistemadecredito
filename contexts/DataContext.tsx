import React, { createContext, useContext, useState, useEffect } from 'react';
import { Client, Loan, Transaction, LoanStatus, AppSettings } from '../types';

interface DataContextType {
  clients: Client[];
  loans: Loan[];
  transactions: Transaction[];
  settings: AppSettings;
  addClient: (client: Client) => void;
  deleteClient: (id: string) => void;
  addLoan: (loan: Loan) => void;
  updateLoan: (loan: Loan) => void;
  addTransaction: (transaction: Transaction) => void;
  updateLoanStatus: (id: string, status: LoanStatus) => void;
  updateSettings: (settings: AppSettings) => void;
  payInstallment: (id: string) => void;
  settleLoan: (id: string) => void;
  clearAllData: () => void;
  getFinancialSummary: () => {
    activePortfolio: number;
    monthlyReceived: number;
    totalClients: number;
    defaultedAmount: number;
  };
}

const DataContext = createContext<DataContextType>({} as DataContextType);

// Dados iniciais vazios
const MOCK_CLIENTS: Client[] = [];

const DEFAULT_SETTINGS: AppSettings = {
  companyName: 'CrediFácil LTDA',
  companyCnpj: '00.000.000/0001-00',
  defaultInterestRate: 3.5,
  lateFee: 2.0,
  dailyPenalty: 0.1
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Load from LocalStorage on mount
  useEffect(() => {
    const savedClients = localStorage.getItem('cf_clients');
    const savedLoans = localStorage.getItem('cf_loans');
    const savedTransactions = localStorage.getItem('cf_transactions');
    const savedSettings = localStorage.getItem('cf_settings');

    if (savedClients) {
      setClients(JSON.parse(savedClients));
    } else {
      setClients(MOCK_CLIENTS);
    }

    if (savedLoans) setLoans(JSON.parse(savedLoans));
    if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
    if (savedSettings) setSettings(JSON.parse(savedSettings));
  }, []);

  // Save to LocalStorage whenever state changes
  useEffect(() => {
    if (clients.length > 0) localStorage.setItem('cf_clients', JSON.stringify(clients));
    else if (localStorage.getItem('cf_clients')) localStorage.removeItem('cf_clients');

    if (loans.length > 0) localStorage.setItem('cf_loans', JSON.stringify(loans));
    else if (localStorage.getItem('cf_loans')) localStorage.removeItem('cf_loans');

    if (transactions.length > 0) localStorage.setItem('cf_transactions', JSON.stringify(transactions));
    else if (localStorage.getItem('cf_transactions')) localStorage.removeItem('cf_transactions');

    localStorage.setItem('cf_settings', JSON.stringify(settings));
  }, [clients, loans, transactions, settings]);

  const addClient = (client: Client) => {
    setClients(prev => [client, ...prev]);
  };

  const deleteClient = (id: string) => {
    setClients(prev => prev.filter(c => c.id !== id));
  };

  const addLoan = (loan: Loan) => {
    setLoans(prev => [loan, ...prev]);
    // Create outflow transaction automatically
    const transaction: Transaction = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      type: 'outflow',
      amount: loan.amount,
      description: `Empréstimo concedido #${loan.id.slice(-4)}`,
      category: 'Empréstimo',
      relatedLoanId: loan.id
    };
    addTransaction(transaction);
  };

  const updateLoan = (updatedLoan: Loan) => {
    setLoans(prev => prev.map(l => l.id === updatedLoan.id ? updatedLoan : l));
  };

  const updateLoanStatus = (id: string, status: LoanStatus) => {
    setLoans(prev => prev.map(l => l.id === id ? { ...l, status } : l));
  };

  const updateSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
  };

  // Pagar uma única parcela
  const payInstallment = (loanId: string) => {
    const loan = loans.find(l => l.id === loanId);
    if (!loan) return;

    const pendingInstallments = loan.installments.filter(i => i.status === 'pending');
    if (pendingInstallments.length === 0) return;

    // Ordenar para pegar a parcela mais antiga (menor número ou data)
    const installmentToPay = pendingInstallments.sort((a, b) => a.number - b.number)[0];
    
    // Atualizar status da parcela
    const updatedInstallments = loan.installments.map(i => 
        i.id === installmentToPay.id 
        ? { ...i, status: 'paid', paidDate: new Date().toISOString() } 
        : i
    );

    // Verificar se todas foram pagas
    const allPaid = updatedInstallments.every(i => i.status === 'paid');
    const newStatus = allPaid ? LoanStatus.PAID : loan.status;

    // Atualizar Empréstimo
    const updatedLoan: Loan = { ...loan, installments: updatedInstallments as any, status: newStatus };
    updateLoan(updatedLoan);

    // Gerar Transação
    addTransaction({
        id: Date.now().toString(),
        date: new Date().toISOString(),
        type: 'inflow',
        amount: installmentToPay.amount,
        description: `Pagamento Parcela ${installmentToPay.number}/${loan.installmentsCount} #${loan.id.slice(-4)}`,
        category: 'Pagamento Parcela',
        relatedLoanId: loan.id
    });
  };

  // Quitar empréstimo (Pagar restante)
  const settleLoan = (id: string) => {
    const loan = loans.find(l => l.id === id);
    if (!loan) return;

    // Calcular valor restante (soma das parcelas pendentes)
    const remainingAmount = loan.installments
        .filter(i => i.status === 'pending')
        .reduce((acc, curr) => acc + curr.amount, 0);

    if (remainingAmount <= 0) {
        // Se já estava tudo pago mas status errado, apenas corrige status
        updateLoanStatus(id, LoanStatus.PAID);
        return;
    }

    // Marcar todas as pendentes como pagas
    const updatedInstallments = loan.installments.map(i => 
        i.status === 'pending' 
        ? { ...i, status: 'paid', paidDate: new Date().toISOString() } 
        : i
    );

    // Atualiza empréstimo
    updateLoan({ ...loan, installments: updatedInstallments as any, status: LoanStatus.PAID });

    // Gera transação de entrada do valor restante
    addTransaction({
        id: Date.now().toString(),
        date: new Date().toISOString(),
        type: 'inflow',
        amount: remainingAmount,
        description: `Quitação Total #${loan.id.slice(-4)}`,
        category: 'Quitação',
        relatedLoanId: loan.id
    });
  };

  const addTransaction = (transaction: Transaction) => {
    setTransactions(prev => [transaction, ...prev]);
  };

  const clearAllData = () => {
    setClients([]);
    setLoans([]);
    setTransactions([]);
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem('cf_clients');
    localStorage.removeItem('cf_loans');
    localStorage.removeItem('cf_transactions');
    localStorage.removeItem('cf_settings');
  };

  const getFinancialSummary = () => {
    const activePortfolio = loans
      .filter(l => l.status === LoanStatus.ACTIVE || l.status === LoanStatus.LATE)
      .reduce((acc, curr) => acc + curr.totalAmount, 0);

    const currentMonth = new Date().getMonth();
    const monthlyReceived = transactions
      .filter(t => t.type === 'inflow' && new Date(t.date).getMonth() === currentMonth)
      .reduce((acc, curr) => acc + curr.amount, 0);

    const defaultedAmount = loans
      .filter(l => l.status === LoanStatus.DEFAULTED || l.status === LoanStatus.LATE)
      .reduce((acc, curr) => acc + curr.totalAmount, 0); 

    return {
      activePortfolio,
      monthlyReceived,
      totalClients: clients.length,
      defaultedAmount
    };
  };

  return (
    <DataContext.Provider value={{ 
      clients, 
      loans, 
      transactions,
      settings,
      addClient, 
      deleteClient,
      addLoan, 
      updateLoan,
      addTransaction,
      updateLoanStatus,
      updateSettings,
      payInstallment,
      settleLoan,
      clearAllData,
      getFinancialSummary 
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);