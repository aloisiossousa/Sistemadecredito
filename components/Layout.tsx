import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calculator, 
  AlertTriangle, 
  Settings, 
  Menu, 
  X,
  Wallet,
  LogOut
} from 'lucide-react';
import { PageView } from '../types';

interface LayoutProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ currentPage, onNavigate, onLogout, children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const NavItem = ({ page, icon: Icon, label }: { page: PageView; icon: any; label: string }) => (
    <button
      onClick={() => {
        onNavigate(page);
        setIsSidebarOpen(false);
      }}
      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors mb-1
        ${currentPage === page 
          ? 'bg-brand-600 text-white shadow-lg' 
          : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700'
        }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b p-4 flex justify-between items-center sticky top-0 z-20 shadow-sm">
        <div className="flex items-center space-x-2">
          <div className="bg-brand-600 p-1.5 rounded-lg">
            <Wallet className="text-white h-5 w-5" />
          </div>
          <span className="font-bold text-xl text-slate-800">CrediFácil</span>
        </div>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-slate-600">
          {isSidebarOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Sidebar */}
      <aside 
        className={`fixed md:sticky md:top-0 inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 transform transition-transform duration-200 ease-in-out md:translate-x-0 
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} shadow-xl md:shadow-none h-screen flex flex-col`}
      >
        <div className="p-6 hidden md:flex items-center space-x-3 border-b border-slate-100">
           <div className="bg-brand-600 p-2 rounded-xl shadow-lg shadow-brand-200">
            <Wallet className="text-white h-6 w-6" />
          </div>
          <span className="font-bold text-2xl text-slate-800 tracking-tight">CrediFácil</span>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-4 mt-2">Principal</div>
            <NavItem page="dashboard" icon={LayoutDashboard} label="Dashboard" />
            <NavItem page="customers" icon={Users} label="Clientes" />
            <NavItem page="calculator" icon={Calculator} label="Simulador" />
            
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-4 mt-6">Financeiro</div>
            <NavItem page="collections" icon={AlertTriangle} label="Cobrança" />
            
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-4 mt-6">Sistema</div>
            <NavItem page="settings" icon={Settings} label="Configurações" />
          </div>
        </nav>
        
        <div className="p-4 border-t border-slate-100 space-y-4">
           <button 
            onClick={onLogout}
            className="w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-rose-600 transition-colors"
           >
              <LogOut size={20} />
              <span className="font-medium">Sair do Sistema</span>
           </button>

          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-4 text-white">
            <p className="text-xs text-slate-300 mb-1">Status do Sistema</p>
            <div className="flex items-center space-x-2">
              <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse"></span>
              <span className="text-sm font-medium">Online & Sincronizado</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto h-[calc(100vh-64px)] md:h-screen p-4 md:p-8">
        <div className="max-w-7xl mx-auto animate-fade-in">
          {children}
        </div>
      </main>
      
      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-20 md:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
};