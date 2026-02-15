import { MapView } from '../components/Map/MapView';
import { ParcelDetails } from '../components/Sidebar/ParcelDetails';
import { LayerControls } from '../components/Controls/LayerControls';
import { QuickSearch } from '../components/Controls/QuickSearch';
import { useStore } from '../store/useStore';
import { ArrowLeft } from 'lucide-react';

interface MapPageProps {
  onBack: () => void;
}

export default function MapPage({ onBack }: MapPageProps) {
  const { showSidebar, selectedParcel } = useStore();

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
            <h1 className="text-xl font-bold text-white">Geospatial Map</h1>
            <p className="text-xs text-gray-400">Interactive satellite imagery and parcel visualization</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          <span>Live Satellite Feed</span>
        </div>
      </header>

      {/* Map Content - min-height so Leaflet has size when navigating from Detector */}
      <div className="flex-1 relative min-h-[60vh]">
        <MapView />
        <LayerControls />
        <QuickSearch />
        
        {showSidebar && selectedParcel && (
          <ParcelDetails />
        )}
      </div>
    </div>
  );
}

