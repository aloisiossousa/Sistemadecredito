import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { TrendingUp, Users, AlertOctagon, PiggyBank, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useData } from '../contexts/DataContext';

const StatCard = ({ title, value, subtext, icon: Icon, trend, color }: any) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow duration-300">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      {trend && (
        <span className={`flex items-center text-xs font-semibold px-2 py-1 rounded-full ${trend === 'up' ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50'}`}>
          {trend === 'up' ? <ArrowUpRight size={14} className="mr-1"/> : <ArrowDownRight size={14} className="mr-1"/>}
          {trend === 'up' ? '+0%' : '-0%'}
        </span>
      )}
    </div>
    <div>
      <h3 className="text-slate-500 text-sm font-medium uppercase tracking-wide">{title}</h3>
      <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
      <p className="text-slate-400 text-xs mt-2">{subtext}</p>
    </div>
  </div>
);

export const Dashboard = () => {
  const { getFinancialSummary } = useData();
  const summary = getFinancialSummary();
  
  const formatMoney = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  // Dados zerados, com apenas o mês atual dinâmico
  const chartData = [
    { name: 'Jan', emprestado: 0, recebido: 0 },
    { name: 'Fev', emprestado: 0, recebido: 0 },
    { name: 'Mar', emprestado: 0, recebido: 0 },
    { name: 'Abr', emprestado: 0, recebido: 0 },
    { name: 'Mai', emprestado: 0, recebido: 0 },
    { name: 'Jun', emprestado: 0, recebido: 0 },
    { name: 'Jul', emprestado: summary.activePortfolio > 0 ? summary.activePortfolio : 0, recebido: summary.monthlyReceived }, 
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Visão Geral</h1>
        <p className="text-slate-500 mt-1">Bem-vindo ao painel de controle da CrediFácil.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Carteira Ativa" 
          value={formatMoney(summary.activePortfolio)} 
          subtext="Total emprestado em aberto" 
          icon={PiggyBank} 
          color="bg-blue-500"
          trend="up"
        />
        <StatCard 
          title="Recebido (Mês)" 
          value={formatMoney(summary.monthlyReceived)} 
          subtext="Entradas no mês atual" 
          icon={TrendingUp} 
          color="bg-brand-500"
          trend="up"
        />
        <StatCard 
          title="Clientes" 
          value={summary.totalClients.toString()} 
          subtext="Cadastros totais" 
          icon={Users} 
          color="bg-violet-500"
        />
        <StatCard 
          title="Inadimplência" 
          value={formatMoney(summary.defaultedAmount)} 
          subtext="Risco da carteira" 
          icon={AlertOctagon} 
          color="bg-rose-500"
          trend="down"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Fluxo de Caixa (Semestral)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} tickFormatter={(value) => `R$${value/1000}k`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  cursor={{fill: '#f1f5f9'}}
                />
                <Bar dataKey="emprestado" name="Emprestado" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={32} />
                <Bar dataKey="recebido" name="Recebido" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Projeção de Recebimentos</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <Tooltip 
                   contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Line type="monotone" dataKey="recebido" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, fill: '#8b5cf6', strokeWidth: 2, stroke: '#fff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};