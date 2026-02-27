import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { LoanCalculator } from './pages/LoanCalculator';
import { Customers } from './pages/Customers';
import { Collections } from './pages/Collections';
import { Login } from './pages/Login';
import { PageView } from './types';
import { Settings, HelpCircle, Trash2, AlertTriangle, CheckCircle } from 'lucide-react';
import { DataProvider, useData } from './contexts/DataContext';

const SettingsPage = () => {
  const { clearAllData, settings, updateSettings } = useData();
  const [formData, setFormData] = useState(settings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleSave = () => {
    updateSettings(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => {
    if (confirm('ATENÇÃO: Tem certeza absoluta? \n\nTodos os clientes, empréstimos e histórico financeiro serão apagados permanentemente do seu navegador. Esta ação não pode ser desfeita.')) {
        clearAllData();
        alert('O sistema foi resetado com sucesso.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
            <Settings className="text-slate-600" />
            Configurações
          </h1>
          <p className="text-slate-500 mt-1">Preferências do sistema e conta.</p>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-6">
          <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">Empresa</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome Fantasia</label>
              <input 
                type="text" 
                value={formData.companyName}
                onChange={(e) => setFormData({...formData, companyName: e.target.value})}
                className="w-full border-slate-300 rounded-lg p-2 border bg-white text-slate-900 focus:ring-brand-500 focus:border-brand-500" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CNPJ</label>
              <input 
                type="text" 
                value={formData.companyCnpj}
                onChange={(e) => setFormData({...formData, companyCnpj: e.target.value})}
                className="w-full border-slate-300 rounded-lg p-2 border bg-white text-slate-900 focus:ring-brand-500 focus:border-brand-500" 
              />
            </div>
          </div>

          <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2 pt-4">Parâmetros Padrão</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Juros Padrão (%)</label>
              <input 
                type="number" 
                value={formData.defaultInterestRate}
                step="0.1"
                onChange={(e) => setFormData({...formData, defaultInterestRate: parseFloat(e.target.value)})}
                className="w-full border-slate-300 rounded-lg p-2 border bg-white text-slate-900 focus:ring-brand-500 focus:border-brand-500" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Multa Atraso (%)</label>
              <input 
                type="number" 
                value={formData.lateFee}
                step="0.1"
                onChange={(e) => setFormData({...formData, lateFee: parseFloat(e.target.value)})}
                className="w-full border-slate-300 rounded-lg p-2 border bg-white text-slate-900 focus:ring-brand-500 focus:border-brand-500" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mora Diária (%)</label>
              <input 
                type="number" 
                value={formData.dailyPenalty}
                step="0.01"
                onChange={(e) => setFormData({...formData, dailyPenalty: parseFloat(e.target.value)})}
                className="w-full border-slate-300 rounded-lg p-2 border bg-white text-slate-900 focus:ring-brand-500 focus:border-brand-500" 
              />
            </div>
          </div>
          
          <div className="pt-4 flex justify-end">
            <button 
                onClick={handleSave}
                className={`flex items-center px-6 py-2 rounded-lg font-medium transition-all shadow-lg ${saved ? 'bg-emerald-600 text-white shadow-emerald-200' : 'bg-brand-600 text-white hover:bg-brand-700 shadow-brand-200'}`}
            >
                {saved ? <CheckCircle size={18} className="mr-2"/> : null}
                {saved ? 'Salvo com Sucesso!' : 'Salvar Alterações'}
            </button>
          </div>
        </div>

        <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 flex items-start gap-4">
            <HelpCircle className="text-blue-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-bold text-blue-800">Precisa de Ajuda?</h3>
              <p className="text-blue-600 text-sm mt-1">Entre em contato com nosso suporte técnico para dúvidas sobre integração bancária ou configuração de API do WhatsApp.</p>
            </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-rose-50 p-6 rounded-2xl border border-rose-100 mt-6">
            <div className="flex items-start gap-4">
              <AlertTriangle className="text-rose-600 flex-shrink-0 mt-1" />
              <div className="flex-1">
                  <h3 className="font-bold text-rose-800">Zona de Perigo</h3>
                  <p className="text-rose-600 text-sm mt-1">Apagar todos os clientes, empréstimos e histórico de transações. Esta ação não pode ser desfeita.</p>
                  <button 
                      onClick={handleReset}
                      className="mt-4 bg-white text-rose-600 border border-rose-200 px-4 py-2 rounded-lg text-sm font-bold hover:bg-rose-100 transition-colors flex items-center shadow-sm"
                  >
                      <Trash2 size={16} className="mr-2"/>
                      Apagar Tudo
                  </button>
              </div>
            </div>
        </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentPage, setCurrentPage] = useState<PageView>('dashboard');

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentPage('dashboard');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'customers':
        return <Customers />;
      case 'calculator':
        return <LoanCalculator />;
      case 'collections':
        return <Collections />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <Dashboard />;
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Layout 
      currentPage={currentPage} 
      onNavigate={setCurrentPage}
      onLogout={handleLogout}
    >
      {renderPage()}
    </Layout>
  );
}

const App: React.FC = () => {
  return (
    <DataProvider>
      <AppContent />
    </DataProvider>
  );
};

export default App;