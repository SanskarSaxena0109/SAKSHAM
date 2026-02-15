import { ActionCenterDashboard } from '../components/ActionCenter/ActionCenterDashboard';
import { ArrowLeft } from 'lucide-react';

interface ActionCenterPageProps {
  onBack: () => void;
}

export default function ActionCenterPage({ onBack }: ActionCenterPageProps) {
  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Page Header */}
      <header className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between z-50">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors flex items-center gap-2 text-gray-400 hover:text-white"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Back to Dashboard</span>
          </button>
          <div className="h-6 w-px bg-gray-700"></div>
          <div>
            <h1 className="text-xl font-bold text-white">Action Center</h1>
            <p className="text-xs text-gray-400">Enforcement workflow: Notices, Alerts, Payments & Legal Filing</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 border border-red-500/30 rounded-lg">
          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
          <span className="text-red-400 text-sm font-medium">5 Pending Actions</span>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <ActionCenterDashboard />
      </div>
    </div>
  );
}

