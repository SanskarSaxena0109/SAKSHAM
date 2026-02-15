import { AnalyticsDashboard } from '../components/Analytics/AnalyticsDashboard';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../store/useStore';

interface AnalyticsPageProps {
  onBack: () => void;
  onNavigateToMap?: (parcelId: string) => void;
}

export default function AnalyticsPage({ onBack, onNavigateToMap }: AnalyticsPageProps) {
  const setSelectedParcel = useStore(state => state.setSelectedParcel);
  const getParcelById = useStore(state => state.getParcelById);
  const setMapCenter = useStore(state => state.setMapCenter);
  const setMapZoom = useStore(state => state.setMapZoom);

  const handleNavigateToMap = (parcelId: string) => {
    if (onNavigateToMap) {
      onNavigateToMap(parcelId);
      return;
    }
    const parcel = getParcelById(parcelId);
    if (parcel) {
      setSelectedParcel(parcel);
      setMapCenter(parcel.coordinates);
      setMapZoom(16);
    }
    onBack();
  };

  return (
    <div className="h-screen flex flex-col bg-gray-900">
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
            <h1 className="text-xl font-bold text-white">Analytics Dashboard</h1>
            <p className="text-xs text-gray-400">Comprehensive insights and trend analysis</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 text-sm text-gray-400">
          <span>Last Updated: 15 Dec 2024, 14:30 IST</span>
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        <AnalyticsDashboard onNavigateToMap={handleNavigateToMap} />
      </div>
    </div>
  );
}

