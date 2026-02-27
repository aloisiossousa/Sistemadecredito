import React, { useState, useEffect } from 'react';
import { Calculator, DollarSign, Calendar, Percent, CheckCircle, Share2, Save, User, CalendarDays } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Installment, Loan, LoanStatus } from '../types';

export const LoanCalculator = () => {
  const { clients, addLoan, settings } = useData();
  
  // Campos iniciados zerados conforme solicitado, exceto taxa que vem das configs
  const [amount, setAmount] = useState<number | ''>(''); 
  const [months, setMonths] = useState<number | ''>('');
  const [rate, setRate] = useState<number>(settings.defaultInterestRate);
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [totalPayment, setTotalPayment] = useState<number>(0);
  const [monthlyPayment, setMonthlyPayment] = useState<number>(0);
  
  // State for saving loan
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [isSaved, setIsSaved] = useState(false);

  // Atualizar taxa quando as configurações globais mudarem
  useEffect(() => {
    setRate(settings.defaultInterestRate);
  }, [settings.defaultInterestRate]);

  const calculateLoan = () => {
    const principal = Number(amount);
    const numMonths = Number(months);

    if (!principal || !numMonths) {
        setMonthlyPayment(0);
        setTotalPayment(0);
        setInstallments([]);
        return;
    }

    const i = rate / 100;
    
    let pmt = 0;
    if (i === 0) {
        pmt = principal / numMonths;
    } else {
        pmt = principal * (i * Math.pow(1 + i, numMonths)) / (Math.pow(1 + i, numMonths) - 1);
    }
    
    setMonthlyPayment(pmt);
    setTotalPayment(pmt * numMonths);

    const newInstallments: Installment[] = [];
    // Usar a data de início selecionada como base
    let currentDate = new Date(startDate);
    
    // Ajuste para evitar problemas de fuso horário ao manipular datas
    currentDate.setHours(12, 0, 0, 0);

    for (let j = 1; j <= numMonths; j++) {
      // Avança 1 mês a partir da data atual do loop
      currentDate.setMonth(currentDate.getMonth() + 1);
      
      newInstallments.push({
        id: `${Date.now()}-${j}`,
        number: j,
        dueDate: currentDate.toISOString(),
        amount: pmt,
        status: 'pending'
      });
    }
    setInstallments(newInstallments);
  };

  useEffect(() => {
    calculateLoan();
    setIsSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, months, rate, startDate]);

  const handleSaveLoan = () => {
    if (!selectedClientId || !amount || !months) return;

    const newLoan: Loan = {
      id: Date.now().toString(),
      clientId: selectedClientId,
      amount: Number(amount),
      totalAmount: totalPayment,
      interestRate: rate,
      installmentsCount: Number(months),
      startDate: new Date(startDate).toISOString(),
      status: LoanStatus.ACTIVE,
      installments: installments
    };

    addLoan(newLoan);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
    
    // Resetar campos para zerado após salvar
    setAmount('');
    setMonths('');
    setSelectedClientId('');
  };

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
          <Calculator className="text-brand-600" />
          Simulador de Crédito
        </h1>
        <p className="text-slate-500 mt-1">Calcule parcelas e juros para novos contratos.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Section */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Parâmetros</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor do Empréstimo</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <DollarSign size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="number"
                    value={amount}
                    placeholder="0,00"
                    onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 transition-colors bg-white text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Parcelas (Meses)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="number"
                    value={months}
                    placeholder="0"
                    onChange={(e) => setMonths(e.target.value === '' ? '' : Number(e.target.value))}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 transition-colors bg-white text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Taxa de Juros Mensal (%)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Percent size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="number"
                    value={rate}
                    step="0.1"
                    onChange={(e) => setRate(Number(e.target.value))}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 transition-colors bg-white text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data de Início</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <CalendarDays size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 transition-colors bg-white text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-brand-600 text-white p-6 rounded-2xl shadow-lg shadow-brand-200">
            <h3 className="text-lg font-semibold opacity-90">Parcela Estimada</h3>
            <p className="text-4xl font-bold mt-2">{formatCurrency(monthlyPayment)}</p>
            {totalPayment > 0 && (
                <>
                    <div className="mt-4 pt-4 border-t border-brand-500 flex justify-between text-sm opacity-90">
                    <span>Total a Pagar:</span>
                    <span className="font-bold">{formatCurrency(totalPayment)}</span>
                    </div>
                    <div className="flex justify-between text-sm opacity-90 mt-1">
                    <span>Total Juros:</span>
                    <span className="font-bold">{formatCurrency(totalPayment - (Number(amount) || 0))}</span>
                    </div>
                </>
            )}
          </div>

          {/* Action Section */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 mb-3 uppercase tracking-wider">Formalizar Proposta</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Vincular Cliente</label>
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User size={18} className="text-slate-400" />
                    </div>
                    <select 
                        className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 bg-white text-slate-900"
                        value={selectedClientId}
                        onChange={(e) => setSelectedClientId(e.target.value)}
                    >
                        <option value="">Selecione um cliente...</option>
                        {clients.map(c => (
                            <option key={c.id} value={c.id}>{c.name} - {c.cpf}</option>
                        ))}
                    </select>
                </div>
              </div>

              <button 
                onClick={handleSaveLoan}
                disabled={!selectedClientId || !amount || !months || isSaved}
                className={`w-full flex items-center justify-center py-2.5 px-4 rounded-lg font-medium transition-all shadow-md ${
                    isSaved 
                    ? 'bg-emerald-600 text-white shadow-emerald-200' 
                    : (!selectedClientId || !amount || !months)
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-brand-600 text-white hover:bg-brand-700 shadow-brand-200'
                }`}
              >
                {isSaved ? (
                    <>
                        <CheckCircle className="mr-2" size={20} />
                        Salvo com Sucesso!
                    </>
                ) : (
                    <>
                        <Save className="mr-2" size={20} />
                        Salvar Empréstimo
                    </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Results Table */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
             <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-800">Cronograma de Pagamentos</h3>
                <button className="flex items-center space-x-2 text-sm text-brand-600 hover:text-brand-700 font-medium bg-brand-50 px-3 py-1.5 rounded-lg transition-colors">
                  <Share2 size={16} />
                  <span>Compartilhar</span>
                </button>
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                    <tr>
                      <th className="px-6 py-3">#</th>
                      <th className="px-6 py-3">Vencimento</th>
                      <th className="px-6 py-3 text-right">Valor Parcela</th>
                      <th className="px-6 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {installments.length > 0 ? installments.map((inst) => (
                      <tr key={inst.number} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-medium text-slate-900">{inst.number}ª</td>
                        <td className="px-6 py-4 text-slate-600">
                          {new Date(inst.dueDate).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="px-6 py-4 text-slate-900 font-bold text-right">
                          {formatCurrency(inst.amount)}
                        </td>
                        <td className="px-6 py-4 text-center">
                           <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                            Pendente
                           </span>
                        </td>
                      </tr>
                    )) : (
                        <tr>
                            <td colSpan={4} className="p-8 text-center text-slate-400">
                                Preencha os parâmetros para gerar o cronograma.
                            </td>
                        </tr>
                    )}
                  </tbody>
                </table>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};