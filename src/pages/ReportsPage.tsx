import { ReportsView } from '../components/Reports/ReportsView';
import { ArrowLeft } from 'lucide-react';

interface ReportsPageProps {
  onBack: () => void;
}

export default function ReportsPage({ onBack }: ReportsPageProps) {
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
            <h1 className="text-xl font-bold text-white">Legal Reports</h1>
            <p className="text-xs text-gray-400">AI-generated legal reports with SHAP explainability</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 text-sm text-gray-400">
          <span>Total Reports: 8</span>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <ReportsView />
      </div>
    </div>
  );
}

