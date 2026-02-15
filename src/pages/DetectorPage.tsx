import { KhasraDetectorPage } from '../components/KhasraDetector/KhasraDetectorPage';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../store/useStore';

interface DetectorPageProps {
  onBack: () => void;
  onNavigateToMap?: (parcelId: string) => void;
}

export default function DetectorPage({ onBack, onNavigateToMap }: DetectorPageProps) {
  const setSelectedParcel = useStore(state => state.setSelectedParcel);
  const getParcelById = useStore(state => state.getParcelById);
  const setMapCenter = useStore(state => state.setMapCenter);
  const setMapZoom = useStore(state => state.setMapZoom);

  const handleNavigateToMap = (parcelId: string) => {
    const parcel = getParcelById(parcelId);
    if (parcel) {
      setSelectedParcel(parcel);
      setMapCenter(parcel.coordinates);
      setMapZoom(16);
    }
    if (onNavigateToMap) {
      onNavigateToMap(parcelId);
      return;
    }
    onBack();
  };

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
            <h1 className="text-xl font-bold text-white">AI Khasra Detector</h1>
            <p className="text-xs text-gray-400">Advanced multi-spectral satellite analysis powered by SAM & DINOv2</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/30 rounded-lg">
          <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
          <span className="text-purple-400 text-sm font-medium">AI Model Active</span>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <KhasraDetectorPage onNavigateToMap={handleNavigateToMap} />
      </div>
    </div>
  );
}

