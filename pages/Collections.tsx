import React, { useState, useEffect } from 'react';
import { AlertTriangle, MessageCircle, RefreshCw, CheckCheck, Loader2, Send, X, Calendar, DollarSign, Save, Banknote, Sparkles, Percent, ArrowRight } from 'lucide-react';
import { generateCommunication } from '../services/geminiService';
import { useData } from '../contexts/DataContext';
import { LoanStatus, Loan, Installment } from '../types';

export const Collections = () => {
  const { loans, clients, settleLoan, payInstallment, updateLoan } = useData();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [generatedMessage, setGeneratedMessage] = useState<{id: string, text: string} | null>(null);
  const [debtors, setDebtors] = useState<any[]>([]);
  
  const [viewFilter, setViewFilter] = useState<'overdue' | 'upcoming' | 'settled'>('overdue');

  // State para o Modal de Renegociação
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  // amount agora é o saldo devedor BASE, adjustment é a % de multa/juros
  const [editForm, setEditForm] = useState({ baseAmount: 0, adjustment: 5, nextDueDate: '' });

  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const list = loans
        .filter(l => {
            if (viewFilter === 'settled') return l.status === LoanStatus.PAID;
            return l.status !== LoanStatus.PAID;
        })
        .map(loan => {
            const client = clients.find(c => c.id === loan.clientId);
            
            const oldestPendingInstallment = loan.installments
                .filter(i => i.status === 'pending')
                .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];

            let daysDiff = 0;
            let status = 'EM DIA';
            let category = 'none';

            if (loan.status === LoanStatus.PAID) {
                 status = 'QUITADO';
                 category = 'settled';
            } else if (oldestPendingInstallment) {
                const dueDate = new Date(oldestPendingInstallment.dueDate);
                dueDate.setHours(0,0,0,0);
                const diffTime = today.getTime() - dueDate.getTime();
                daysDiff = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                
                if (daysDiff > 0) {
                    status = daysDiff > 30 ? 'CRÍTICO' : 'ATRASO';
                    category = 'overdue';
                } else {
                    status = 'A VENCER';
                    category = 'upcoming';
                }
            } else {
                 status = 'QUITADO'; 
                 category = 'settled';
            }
            
            const displayAmount = loan.status === LoanStatus.PAID 
                ? loan.totalAmount 
                : loan.installments
                    .filter(i => i.status === 'pending')
                    .reduce((acc, curr) => acc + curr.amount, 0);

            return {
                ...loan, 
                clientName: client?.name || 'Cliente Desconhecido',
                clientPhone: client?.phone || '',
                daysDiff: Math.abs(daysDiff), 
                isOverdue: daysDiff > 0,
                category,
                displayStatus: status,
                displayAmount: displayAmount,
                nextDueDate: oldestPendingInstallment ? oldestPendingInstallment.dueDate : null,
                installmentsPaid: loan.installments.filter(i => i.status === 'paid' || i.status === 'late').length,
            };
        })
        .filter(d => d.category === viewFilter); 

    setDebtors(list);
  }, [loans, clients, viewFilter]);

  const handleGenerateMessage = async (debtor: any) => {
    setLoadingId(debtor.id);
    setGeneratedMessage(null);
    try {
      const type = debtor.category === 'overdue' ? 'overdue' : (debtor.category === 'settled' ? 'renewal' : 'reminder');
      const msg = await generateCommunication(
        debtor.clientName, 
        type, 
        { 
          daysLate: debtor.isOverdue ? debtor.daysDiff : 0, 
          amount: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(debtor.displayAmount),
          dueDate: debtor.nextDueDate ? new Date(debtor.nextDueDate).toLocaleDateString('pt-BR') : ''
        }
      );
      setGeneratedMessage({ id: debtor.id, text: msg });
    } finally {
      setLoadingId(null);
    }
  };

  const handleSendWhatsApp = (phone: string, text: string) => {
    const cleanPhone = phone.replace(/\D/g, '');
    const url = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const openRenegotiationModal = (debtor: any) => {
      const originalLoan = loans.find(l => l.id === debtor.id);
      if (originalLoan) {
          setEditingLoan(originalLoan);

          const outstandingBalance = originalLoan.installments
              .filter(i => i.status === 'pending')
              .reduce((acc, curr) => acc + curr.amount, 0);

          const today = new Date();
          const nextInstallment = originalLoan.installments
              .filter(i => i.status === 'pending')
              .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];
          
          let suggestedDate = new Date();
          
          if (nextInstallment) {
              const currentNextDate = new Date(nextInstallment.dueDate);
              if (currentNextDate < today) {
                   suggestedDate.setDate(today.getDate() + 5); // Sugere 5 dias para frente se estiver atrasado
              } else {
                   suggestedDate = new Date(currentNextDate); // Mantém data original se não venceu
              }
          } else {
              suggestedDate.setDate(today.getDate() + 30);
          }

          setEditForm({
              baseAmount: outstandingBalance,
              adjustment: 5, // 5% default adjustment
              nextDueDate: suggestedDate.toISOString().split('T')[0]
          });
      }
  };

  // Função auxiliar para calcular as novas parcelas baseadas nos inputs
  const getSimulatedInstallments = () => {
      if (!editingLoan || !editForm.nextDueDate) return [];

      const pendingOriginals = editingLoan.installments.filter(i => i.status === 'pending');
      const count = pendingOriginals.length;
      if (count === 0) return [];

      const totalWithAdjustment = editForm.baseAmount * (1 + editForm.adjustment / 100);
      const newAmountPerInstallment = totalWithAdjustment / count;

      let currentDate = new Date(editForm.nextDueDate);
      // Ajuste de fuso para visualização correta
      currentDate.setHours(12, 0, 0, 0);

      return pendingOriginals.map((original, index) => {
          // Clona a data atual para a parcela
          const installmentDate = new Date(currentDate);
          
          // Avança a data para a próxima iteração (próximo mês)
          currentDate.setMonth(currentDate.getMonth() + 1);

          return {
              originalId: original.id,
              number: original.number,
              newDate: installmentDate,
              newAmount: newAmountPerInstallment
          };
      });
  };

  const simulatedInstallments = getSimulatedInstallments();
  const totalSimulated = simulatedInstallments.reduce((acc, curr) => acc + curr.newAmount, 0);

  const handleSaveRenegotiation = async () => {
      if (!editingLoan) return;
      setActionLoadingId(editingLoan.id);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const newSchedule = getSimulatedInstallments();
      
      // Mapeia installments: mantém os pagos, substitui os pendentes pelos novos valores/datas
      const updatedInstallments: Installment[] = editingLoan.installments.map(inst => {
          const simulation = newSchedule.find(s => s.originalId === inst.id);
          if (simulation && inst.status === 'pending') {
              return {
                  ...inst,
                  dueDate: simulation.newDate.toISOString(),
                  amount: simulation.newAmount,
                  status: 'pending' // Assegura que continua pendente
              };
          }
          return inst;
      });

      // Recalcula o total do empréstimo somando pagas + novas pendentes
      const newTotalAmount = updatedInstallments.reduce((acc, curr) => acc + curr.amount, 0);

      const updatedLoan: Loan = {
          ...editingLoan,
          totalAmount: newTotalAmount,
          status: LoanStatus.ACTIVE, // Se estava atrasado, volta para ativo pois foi renegociado
          installments: updatedInstallments
      };

      updateLoan(updatedLoan);
      setEditingLoan(null);
      setActionLoadingId(null);
  };

  const handlePayInstallment = async (id: string) => {
      setActionLoadingId(id);
      await new Promise(resolve => setTimeout(resolve, 600));
      payInstallment(id);
      setActionLoadingId(null);
  };

  const handleSettle = async (id: string) => {
      setActionLoadingId(id);
      await new Promise(resolve => setTimeout(resolve, 800));
      settleLoan(id); 
      setActionLoadingId(null);
  };

  const totalAmount = debtors.reduce((acc, curr) => acc + curr.displayAmount, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle className={viewFilter === 'overdue' ? "text-rose-500" : (viewFilter === 'upcoming' ? "text-blue-500" : "text-emerald-500")} />
            {viewFilter === 'overdue' ? 'Central de Cobrança' : (viewFilter === 'upcoming' ? 'Próximos Vencimentos' : 'Contratos Quitados')}
          </h1>
          <p className="text-slate-500 mt-1">
             {viewFilter === 'overdue' && 'Gerencie atrasos e recupere crédito.'}
             {viewFilter === 'upcoming' && 'Acompanhe parcelas que vão vencer.'}
             {viewFilter === 'settled' && 'Histórico de empréstimos finalizados.'}
          </p>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto">
             <div className="flex-1 md:flex-none bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm text-center">
                <span className="block text-xs text-slate-500 uppercase font-bold">
                    {viewFilter === 'settled' ? 'Total Quitado' : (viewFilter === 'overdue' ? 'Total em Atraso' : 'Total a Receber')}
                </span>
                <span className={`text-lg font-bold ${viewFilter === 'overdue' ? 'text-rose-600' : (viewFilter === 'settled' ? 'text-emerald-600' : 'text-blue-600')}`}>
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalAmount)}
                </span>
             </div>
        </div>
      </div>

      {/* Tabs Filter */}
      <div className="flex space-x-1 bg-slate-100 p-1 rounded-xl w-fit overflow-x-auto">
          <button 
             onClick={() => setViewFilter('overdue')}
             className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${viewFilter === 'overdue' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
              Em Atraso
          </button>
          <button 
             onClick={() => setViewFilter('upcoming')}
             className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${viewFilter === 'upcoming' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
              A Vencer
          </button>
          <button 
             onClick={() => setViewFilter('settled')}
             className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${viewFilter === 'settled' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
              Quitados
          </button>
      </div>

      {debtors.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-100 shadow-sm">
            <div className="bg-emerald-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCheck className="text-emerald-500 w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Nenhum registro encontrado!</h3>
            <p className="text-slate-500 mt-2 max-w-md mx-auto">
                {viewFilter === 'overdue' && 'Nenhum empréstimo com atraso detectado na data de hoje.'}
                {viewFilter === 'upcoming' && 'Nenhuma parcela prevista para vencer nos próximos dias.'}
                {viewFilter === 'settled' && 'Ainda não há empréstimos quitados no histórico.'}
            </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {debtors.map((debtor) => (
            <div key={debtor.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
                <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h3 className="font-bold text-slate-800 text-lg">{debtor.clientName}</h3>
                        {viewFilter === 'settled' ? (
                            <p className="text-slate-500 text-sm flex items-center gap-1 mt-1">
                                <CheckCheck size={14} className="text-emerald-500"/> Contrato Finalizado
                            </p>
                        ) : (
                            <p className="text-slate-500 text-sm">
                                {debtor.isOverdue ? 'Vencido há' : 'Vence em'} <span className={`font-bold ${debtor.isOverdue ? 'text-rose-600' : 'text-blue-600'}`}>{debtor.daysDiff} dias</span>
                            </p>
                        )}
                        {debtor.nextDueDate && viewFilter !== 'settled' && (
                            <p className="text-xs text-slate-400 mt-1">Data: {new Date(debtor.nextDueDate).toLocaleDateString('pt-BR')}</p>
                        )}
                    </div>
                    <span className={`px-2 py-1 rounded-md text-xs font-bold ${
                        viewFilter === 'settled' 
                        ? 'bg-emerald-100 text-emerald-700' 
                        : (debtor.isOverdue 
                            ? (debtor.daysDiff > 30 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700')
                            : 'bg-blue-50 text-blue-700')
                    }`}>
                        {debtor.displayStatus}
                    </span>
                </div>
                
                <div className="mb-6">
                    <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">
                        {viewFilter === 'settled' ? 'Valor Total Quitado' : 'Saldo Devedor'}
                    </p>
                    <p className={`text-2xl font-bold ${viewFilter === 'settled' ? 'text-emerald-600' : 'text-slate-900'}`}>
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(debtor.displayAmount)}
                    </p>
                    {viewFilter !== 'settled' && (
                        <p className="text-xs text-slate-400 mt-1">
                            Parcela Atual: {debtor.installments.filter((i:any) => i.status === 'paid').length + 1}/{debtor.installmentsCount}
                        </p>
                    )}
                </div>

                {generatedMessage?.id === debtor.id ? (
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 animate-fade-in">
                        <p className="text-sm text-slate-600 italic whitespace-pre-wrap">"{generatedMessage.text}"</p>
                        <div className="mt-2 flex justify-end">
                            <button 
                                onClick={() => setGeneratedMessage(null)}
                                className="text-xs text-slate-400 mr-3 hover:text-slate-600"
                            >
                                Descartar
                            </button>
                            <button 
                                onClick={() => handleSendWhatsApp(debtor.clientPhone, generatedMessage.text)}
                                className="text-xs font-bold text-green-600 flex items-center hover:text-green-700"
                            >
                                <Send size={12} className="mr-1" /> Enviar agora
                            </button>
                        </div>
                    </div>
                ) : null}

                {viewFilter !== 'settled' && (
                <div className="space-y-2">
                    <div className="flex gap-2">
                         <button 
                            onClick={() => handlePayInstallment(debtor.id)}
                            disabled={actionLoadingId === debtor.id}
                            className="flex-1 flex justify-center items-center py-2 px-3 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg text-sm font-medium border border-brand-200 transition-colors disabled:opacity-50"
                        >
                            {actionLoadingId === debtor.id ? <Loader2 className="animate-spin" size={16} /> : (
                                <>
                                    <Banknote size={16} className="mr-2" />
                                    Pagar Parcela
                                </>
                            )}
                        </button>
                        <button 
                            onClick={() => handleSettle(debtor.id)}
                            disabled={actionLoadingId === debtor.id}
                            className="flex-1 flex justify-center items-center py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium border border-emerald-200 transition-colors disabled:opacity-50"
                        >
                            {actionLoadingId === debtor.id ? <Loader2 className="animate-spin" size={16} /> : (
                                <>
                                    <CheckCheck size={16} className="mr-2" />
                                    Quitar
                                </>
                            )}
                        </button>
                    </div>

                    <div className="flex gap-2">
                        <button 
                        onClick={() => handleGenerateMessage(debtor)}
                        disabled={loadingId === debtor.id || actionLoadingId === debtor.id}
                        className={`flex-1 flex justify-center items-center py-2 px-3 rounded-lg text-sm font-medium transition-all shadow-sm border disabled:opacity-70 ${
                            debtor.isOverdue 
                            ? 'bg-white border-rose-200 text-rose-600 hover:bg-rose-50'
                            : 'bg-white border-blue-200 text-blue-600 hover:bg-blue-50'
                        }`}
                        >
                        {loadingId === debtor.id ? <Loader2 className="animate-spin" size={16} /> : (
                            <>
                                <MessageCircle className="mr-2" size={16} />
                                Cobrança AI
                            </>
                        )}
                        </button>
                         <button 
                            onClick={() => openRenegotiationModal(debtor)}
                            disabled={actionLoadingId === debtor.id}
                            className="flex-1 flex justify-center items-center py-2 px-3 bg-white hover:bg-slate-50 text-slate-600 rounded-lg text-sm font-medium border border-slate-200 transition-colors disabled:opacity-50 shadow-sm"
                        >
                             <RefreshCw size={16} className="mr-2" />
                             Renegociar
                        </button>
                    </div>
                </div>
                )}
                
                {viewFilter === 'settled' && (
                    <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-center">
                        <p className="text-emerald-700 text-sm font-medium flex items-center justify-center gap-2">
                            <CheckCheck size={16} />
                            Empréstimo Quitado
                        </p>
                    </div>
                )}

                </div>
            </div>
            ))}
        </div>
      )}

      {/* Modal de Renegociação Avançado */}
      {editingLoan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                  <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                          <RefreshCw size={20} className="text-brand-600"/>
                          Renegociar Empréstimo
                      </h3>
                      <button onClick={() => setEditingLoan(null)} className="text-slate-400 hover:text-slate-600 transition-colors">
                          <X size={20} />
                      </button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-6 space-y-6">
                      <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-sm text-blue-800 flex items-start gap-2">
                          <Sparkles className="flex-shrink-0 mt-0.5 text-blue-600" size={16}/>
                          <p>Defina o novo prazo e o reajuste. Todas as parcelas pendentes serão atualizadas automaticamente na tabela abaixo.</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Novo Início (Prazo)</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Calendar size={18} className="text-slate-500" />
                                </div>
                                <input 
                                    type="date" 
                                    className="w-full pl-10 px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 text-slate-900"
                                    value={editForm.nextDueDate}
                                    onChange={e => setEditForm({...editForm, nextDueDate: e.target.value})}
                                />
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Reajuste/Multa (%)</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Percent size={18} className="text-slate-500" />
                                </div>
                                <input 
                                    type="number" 
                                    className="w-full pl-10 px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-brand-500 focus:border-brand-500 text-slate-900"
                                    value={editForm.adjustment}
                                    onChange={e => setEditForm({...editForm, adjustment: parseFloat(e.target.value)})}
                                />
                            </div>
                          </div>
                      </div>

                      <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
                          <div className="p-3 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
                              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Nova Simulação</span>
                              <span className="text-xs font-bold text-brand-600">Total: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalSimulated)}</span>
                          </div>
                          <table className="w-full text-sm text-left">
                              <thead className="bg-white text-xs text-slate-500">
                                  <tr>
                                      <th className="px-4 py-2 font-medium">#</th>
                                      <th className="px-4 py-2 font-medium">Novo Vencimento</th>
                                      <th className="px-4 py-2 font-medium text-right">Valor</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                  {simulatedInstallments.map((inst, idx) => (
                                      <tr key={idx} className="bg-white">
                                          <td className="px-4 py-2 text-slate-500">{inst.number}</td>
                                          <td className="px-4 py-2 text-slate-800 font-medium">
                                              {inst.newDate.toLocaleDateString('pt-BR')}
                                          </td>
                                          <td className="px-4 py-2 text-right font-bold text-slate-700">
                                              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(inst.newAmount)}
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-slate-50">
                      <button 
                          onClick={handleSaveRenegotiation}
                          className="w-full flex justify-center items-center py-3 px-4 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-medium shadow-md shadow-brand-200 transition-colors"
                      >
                          <Save size={18} className="mr-2" />
                          Confirmar Renegociação
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};