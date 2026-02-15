import { Search, Satellite, Map, BarChart3, FileText, Network, Bell, Settings, Menu, Crosshair, AlertTriangle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useState } from 'react';

export function Header() {
  const { activeTab, setActiveTab, searchParcels, getHighRiskParcels } = useStore();
  const [searchValue, setSearchValue] = useState('');

  const highRiskCount = getHighRiskParcels().length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    searchParcels(searchValue);
  };

  const tabs = [
    { id: 'map' as const, label: 'Map View', icon: Map },
    { id: 'detector' as const, label: 'Khasra Detector', icon: Crosshair },
    { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
    { id: 'network' as const, label: 'GNN Network', icon: Network },
    { id: 'actions' as const, label: 'Action Center', icon: AlertTriangle },
    { id: 'reports' as const, label: 'Reports', icon: FileText },
  ];

  return (
    <header className="bg-gray-900 border-b border-gray-700 px-4 py-3 z-[1001]">
      <div className="flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 bg-emerald-600 rounded-lg shadow-md">
            <Satellite className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-wide">SAKSHAM</h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest">Satellite & AI-Khasra Surveillance & Hazard Assessment</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-800 rounded-lg p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-700'
                }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Search */}
        <form onSubmit={handleSearch} className="hidden lg:flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search Khasra No., Plot No., Owner..."
              className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            Search
          </button>
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Alerts */}
          <button className="relative p-2 hover:bg-gray-800 rounded-lg transition-colors">
            <Bell className="w-5 h-5 text-gray-400" />
            {highRiskCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white">
                {highRiskCount}
              </span>
            )}
          </button>

          {/* Settings */}
          <button className="p-2 hover:bg-gray-800 rounded-lg transition-colors">
            <Settings className="w-5 h-5 text-gray-400" />
          </button>

          {/* Mobile Menu */}
          <button className="md:hidden p-2 hover:bg-gray-800 rounded-lg transition-colors">
            <Menu className="w-5 h-5 text-gray-400" />
          </button>

          {/* User */}
          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-gray-700">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
              CG
            </div>
            <div className="hidden lg:block text-right">
              <div className="text-sm font-medium text-white">CG Officer</div>
              <div className="text-[10px] text-gray-400">Administrator</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

