import React, { useState } from 'react';
import { Search, UserPlus, Filter, MoreHorizontal, Phone, Mail, X, Check, AlertCircle, Trash2, FileText, Calendar, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { Client, Transaction } from '../types';
import { useData } from '../contexts/DataContext';

// Funções Utilitárias de CPF
const formatCPF = (value: string) => {
  return value
    .replace(/\D/g, '')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1');
};

const validateCPF = (cpf: string) => {
  cpf = cpf.replace(/[^\d]+/g, '');
  if (cpf === '') return false;
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;

  let add = 0;
  for (let i = 0; i < 9; i++) add += parseInt(cpf.charAt(i)) * (10 - i);
  let rev = 11 - (add % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cpf.charAt(9))) return false;

  add = 0;
  for (let i = 0; i < 10; i++) add += parseInt(cpf.charAt(i)) * (11 - i);
  rev = 11 - (add % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cpf.charAt(10))) return false;

  return true;
};

// Funções Utilitárias de Telefone
const formatPhone = (value: string) => {
  const numbers = value.replace(/\D/g, '');
  if (numbers.length === 0) return '';
  if (numbers.length <= 10) {
    return numbers.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  } else {
    return numbers.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1');
  }
};

const validatePhone = (phone: string) => {
  const numbers = phone.replace(/\D/g, '');
  return numbers.length >= 10 && numbers.length <= 11;
};

export const Customers = () => {
  const { clients, addClient, deleteClient, loans, transactions } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State - New Client
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', cpf: '', phone: '', email: '' });
  const [formErrors, setFormErrors] = useState<{cpf?: string; phone?: string}>({});

  // Modal State - History
  const [historyClient, setHistoryClient] = useState<Client | null>(null);
  const [historyFilterType, setHistoryFilterType] = useState<'all' | 'inflow' | 'outflow'>('all');
  const [historyStartDate, setHistoryStartDate] = useState('');
  const [historyEndDate, setHistoryEndDate] = useState('');

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.cpf.includes(searchTerm)
  );

  const getScoreColor = (score: number) => {
    if (score >= 800) return 'text-emerald-600 bg-emerald-50';
    if (score >= 600) return 'text-amber-600 bg-amber-50';
    return 'text-rose-600 bg-rose-50';
  };

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCPF(e.target.value);
    setNewClient({ ...newClient, cpf: formatted });
    if (validateCPF(formatted) || formatted.length === 0) {
        setFormErrors(prev => ({ ...prev, cpf: undefined }));
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhone(e.target.value);
    setNewClient({ ...newClient, phone: formatted });
    if (validatePhone(formatted) || formatted.length === 0) {
        setFormErrors(prev => ({ ...prev, phone: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: {cpf?: string; phone?: string} = {};
    let hasError = false;
    
    if (!validateCPF(newClient.cpf)) {
        errors.cpf = 'CPF inválido.';
        hasError = true;
    }

    if (!validatePhone(newClient.phone)) {
        errors.phone = 'Telefone inválido (Mínimo 10 dígitos).';
        hasError = true;
    }

    if (hasError) {
        setFormErrors(errors);
        return;
    }

    const client: Client = {
        id: Date.now().toString(),
        name: newClient.name,
        cpf: newClient.cpf,
        phone: newClient.phone,
        email: newClient.email,
        score: Math.floor(Math.random() * (950 - 400) + 400),
        notes: 'Novo cadastro',
        createdAt: new Date().toISOString()
    };

    addClient(client);
    setNewClient({ name: '', cpf: '', phone: '', email: '' });
    setFormErrors({});
    setIsModalOpen(false);
  };

  // --- Logic for History Modal ---
  const getClientTransactions = () => {
    if (!historyClient) return [];
    
    // 1. Identify all loans belonging to this client
    const clientLoanIds = loans
        .filter(l => l.clientId === historyClient.id)
        .map(l => l.id);

    // 2. Filter transactions linked to those loans
    return transactions.filter(t => {
        const belongsToClient = t.relatedLoanId && clientLoanIds.includes(t.relatedLoanId);
        
        // If not linked to a loan, we could technically check if description contains name, 
        // but sticking to ID reference is safer for this architecture.
        if (!belongsToClient) return false;

        // Apply Filters
        if (historyFilterType !== 'all' && t.type !== historyFilterType) return false;
        
        if (historyStartDate) {
            const txDate = new Date(t.date).setHours(0,0,0,0);
            const filterDate = new Date(historyStartDate).setHours(0,0,0,0);
            if (txDate < filterDate) return false;
        }
        
        if (historyEndDate) {
            const txDate = new Date(t.date).setHours(0,0,0,0);
            const filterDate = new Date(historyEndDate).setHours(0,0,0,0);
            if (txDate > filterDate) return false;
        }

        return true;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const formatMoney = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const clientTransactions = getClientTransactions();
  const historyTotals = clientTransactions.reduce((acc, curr) => {
    if (curr.type === 'outflow') acc.lent += curr.amount;
    else acc.paid += curr.amount;
    return acc;
  }, { lent: 0, paid: 0 });

  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Clientes</h1>
          <p className="text-slate-500 mt-1">Gerencie sua base de contatos e histórico.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2.5 rounded-lg font-medium flex items-center shadow-lg shadow-brand-200 transition-all transform hover:-translate-y-0.5"
        >
          <UserPlus size={20} className="mr-2" />
          Novo Cliente
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-50/50">
          <div className="relative w-full sm:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={18} className="text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Buscar por nome ou CPF..."
              className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 bg-white text-slate-900"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="flex items-center text-slate-600 hover:bg-white hover:shadow-sm px-3 py-2 rounded-lg transition-all border border-transparent hover:border-slate-200">
            <Filter size={18} className="mr-2" />
            Filtros
          </button>
        </div>

        {/* Table Container */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-sm text-left min-w-[800px]">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 font-semibold">Nome / CPF</th>
                <th className="px-6 py-4 font-semibold">Contato</th>
                <th className="px-6 py-4 font-semibold">Score</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{client.name}</div>
                    <div className="text-slate-500 text-xs font-mono mt-0.5">{client.cpf}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center text-slate-600">
                        <Phone size={14} className="mr-2 opacity-50" />
                        {client.phone}
                      </div>
                      <div className="flex items-center text-slate-500 text-xs">
                        <Mail size={14} className="mr-2 opacity-50" />
                        {client.email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${getScoreColor(client.score)}`}>
                      {client.score}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                     <span className="inline-flex items-center text-xs font-medium text-slate-600">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></span>
                        Ativo
                     </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                       <button 
                        onClick={() => setHistoryClient(client)}
                        className="text-slate-400 hover:text-blue-600 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                        title="Ver Histórico Financeiro"
                      >
                        <FileText size={18} />
                      </button>
                      <button 
                        onClick={() => deleteClient(client.id)}
                        className="text-slate-400 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-50 transition-colors"
                        title="Excluir"
                      >
                        <Trash2 size={18} />
                      </button>
                      <button className="text-slate-400 hover:text-brand-600 p-2 rounded-lg hover:bg-brand-50 transition-colors">
                        <MoreHorizontal size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredClients.length === 0 && (
            <div className="p-12 text-center text-slate-400">
              <div className="mx-auto w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                <Search size={24} className="opacity-50" />
              </div>
              <p>Nenhum cliente encontrado.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Novo Cliente */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden transform transition-all">
                <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
                    <h3 className="text-lg font-bold text-slate-800">Cadastrar Cliente</h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                        <X size={20} />
                    </button>
                </div>
                
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nome Completo</label>
                        <input 
                            type="text" 
                            required
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all bg-white text-slate-900"
                            value={newClient.name}
                            onChange={e => setNewClient({...newClient, name: e.target.value})}
                        />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">CPF</label>
                        <div className="relative">
                            <input 
                                type="text" 
                                required
                                placeholder="000.000.000-00"
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 outline-none transition-all bg-white text-slate-900 ${formErrors.cpf ? 'border-rose-300 focus:ring-rose-200 focus:border-rose-500' : 'border-slate-300 focus:ring-brand-500 focus:border-brand-500'}`}
                                value={newClient.cpf}
                                onChange={handleCpfChange}
                                maxLength={14}
                            />
                            {validateCPF(newClient.cpf) && !formErrors.cpf && (
                                <Check size={16} className="absolute right-3 top-3 text-emerald-500" />
                            )}
                        </div>
                        {formErrors.cpf && (
                            <p className="text-xs text-rose-500 mt-1 flex items-center">
                                <AlertCircle size={12} className="mr-1" />
                                {formErrors.cpf}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
                            <div className="relative">
                                <input 
                                    type="tel" 
                                    required
                                    placeholder="(00) 00000-0000"
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 outline-none transition-all bg-white text-slate-900 ${formErrors.phone ? 'border-rose-300 focus:ring-rose-200 focus:border-rose-500' : 'border-slate-300 focus:ring-brand-500 focus:border-brand-500'}`}
                                    value={newClient.phone}
                                    onChange={handlePhoneChange}
                                    maxLength={15}
                                />
                                {validatePhone(newClient.phone) && !formErrors.phone && (
                                    <Check size={16} className="absolute right-3 top-3 text-emerald-500" />
                                )}
                            </div>
                            {formErrors.phone && (
                                <p className="text-xs text-rose-500 mt-1 flex items-center">
                                    <AlertCircle size={12} className="mr-1" />
                                    {formErrors.phone}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                            <input 
                                type="email" 
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all bg-white text-slate-900"
                                value={newClient.email}
                                onChange={e => setNewClient({...newClient, email: e.target.value})}
                            />
                        </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button 
                            type="button" 
                            onClick={() => setIsModalOpen(false)}
                            className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition-colors"
                        >
                            Cancelar
                        </button>
                        <button 
                            type="submit" 
                            className="flex-1 px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 font-medium shadow-md shadow-brand-200 transition-colors"
                        >
                            Salvar Cliente
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Modal de Histórico Financeiro */}
      {historyClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
           <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
              {/* Header */}
              <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <FileText size={20} className="text-brand-600"/>
                        Histórico Financeiro
                    </h3>
                    <p className="text-slate-500 text-sm mt-0.5">Transações de <span className="font-semibold text-slate-700">{historyClient.name}</span></p>
                  </div>
                  <button onClick={() => setHistoryClient(null)} className="text-slate-400 hover:text-slate-600 transition-colors bg-white p-2 rounded-full hover:shadow-sm">
                      <X size={20} />
                  </button>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-2 gap-4 p-6 bg-white border-b border-slate-100">
                  <div className="bg-rose-50 p-4 rounded-xl border border-rose-100 flex items-center justify-between">
                     <div>
                        <p className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-1">Total Emprestado</p>
                        <p className="text-2xl font-bold text-rose-700">{formatMoney(historyTotals.lent)}</p>
                     </div>
                     <ArrowDownCircle className="text-rose-400 w-10 h-10 opacity-50" />
                  </div>
                  <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex items-center justify-between">
                     <div>
                        <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">Total Pago</p>
                        <p className="text-2xl font-bold text-emerald-700">{formatMoney(historyTotals.paid)}</p>
                     </div>
                     <ArrowUpCircle className="text-emerald-400 w-10 h-10 opacity-50" />
                  </div>
              </div>

              {/* Filters */}
              <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex flex-wrap gap-4 items-center">
                 <div className="flex items-center gap-2">
                    <Filter size={16} className="text-slate-400" />
                    <span className="text-sm font-medium text-slate-600">Filtrar:</span>
                 </div>
                 
                 <select 
                    value={historyFilterType}
                    onChange={(e) => setHistoryFilterType(e.target.value as any)}
                    className="text-sm border-slate-300 rounded-lg p-2 border bg-white text-slate-700 focus:ring-brand-500 focus:border-brand-500"
                 >
                    <option value="all">Todas as Transações</option>
                    <option value="outflow">Saídas (Empréstimos)</option>
                    <option value="inflow">Entradas (Pagamentos)</option>
                 </select>

                 <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-slate-400" />
                    <input 
                        type="date" 
                        value={historyStartDate}
                        onChange={(e) => setHistoryStartDate(e.target.value)}
                        className="text-sm border-slate-300 rounded-lg p-2 border bg-white text-slate-700"
                    />
                    <span className="text-slate-400">-</span>
                    <input 
                        type="date" 
                        value={historyEndDate}
                        onChange={(e) => setHistoryEndDate(e.target.value)}
                        className="text-sm border-slate-300 rounded-lg p-2 border bg-white text-slate-700"
                    />
                 </div>
                 
                 {(historyStartDate || historyEndDate || historyFilterType !== 'all') && (
                     <button 
                        onClick={() => {
                            setHistoryStartDate('');
                            setHistoryEndDate('');
                            setHistoryFilterType('all');
                        }}
                        className="text-xs text-brand-600 font-medium hover:underline ml-auto"
                     >
                        Limpar Filtros
                     </button>
                 )}
              </div>

              {/* Table List */}
              <div className="flex-1 overflow-y-auto p-0">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0 shadow-sm z-10">
                        <tr>
                            <th className="px-6 py-3 font-semibold">Data</th>
                            <th className="px-6 py-3 font-semibold">Descrição</th>
                            <th className="px-6 py-3 font-semibold">Categoria</th>
                            <th className="px-6 py-3 font-semibold text-right">Valor</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {clientTransactions.length > 0 ? (
                            clientTransactions.map((tx) => (
                                <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                                        {new Date(tx.date).toLocaleDateString('pt-BR')} <span className="text-xs text-slate-400 ml-1">{new Date(tx.date).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-slate-800">{tx.description}</div>
                                        {tx.relatedLoanId && <div className="text-xs text-slate-400 font-mono">Ref: {tx.relatedLoanId.slice(-6)}</div>}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                                            tx.type === 'inflow' 
                                            ? 'bg-emerald-50 text-emerald-700' 
                                            : 'bg-rose-50 text-rose-700'
                                        }`}>
                                            {tx.category}
                                        </span>
                                    </td>
                                    <td className={`px-6 py-4 text-right font-bold ${
                                        tx.type === 'inflow' ? 'text-emerald-600' : 'text-rose-600'
                                    }`}>
                                        {tx.type === 'inflow' ? '+' : '-'}{formatMoney(tx.amount)}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4} className="p-12 text-center text-slate-400">
                                    <div className="mx-auto w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                                        <FileText size={24} className="opacity-50" />
                                    </div>
                                    <p>Nenhuma transação encontrada para este período.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                  </table>
              </div>
              
              <div className="p-4 border-t border-slate-100 bg-slate-50 text-right">
                  <button 
                    onClick={() => setHistoryClient(null)}
                    className="px-6 py-2 bg-white border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors shadow-sm"
                  >
                      Fechar
                  </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
