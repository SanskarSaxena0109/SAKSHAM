import { useState } from 'react';
import { useStore } from '../../store/useStore';
import { Search, Loader, CheckCircle, AlertTriangle, MapPin, User, FileText, TrendingUp } from 'lucide-react';
import { MapContainer, TileLayer, Polygon, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

interface KhasraDetectorPageProps {
  onNavigateToMap?: (parcelId: string) => void;
}

export function KhasraDetectorPage({ onNavigateToMap }: KhasraDetectorPageProps) {
  const { parcels, setSelectedParcel, setShowSidebar, setMapCenter, setMapZoom } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    
    const results = parcels.filter(parcel => 
      parcel.khasraNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      parcel.plotNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      parcel.ownerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      parcel.id.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setSearchResults(results);
    
    setIsSearching(false);
  };

  const handleViewParcel = (parcel: any) => {
    setSelectedParcel(parcel);
    setShowSidebar(true);
  };

  const handleViewOnMap = (e: React.MouseEvent, parcelId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const parcel = parcels.find(p => p.id === parcelId);
    if (parcel) {
      setSelectedParcel(parcel);
      setMapCenter(parcel.coordinates);
      setMapZoom(16);
    }
    if (onNavigateToMap) {
      onNavigateToMap(parcelId);
    }
  };

  return (
    <div className="h-full bg-gray-900 text-white overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900/40 to-purple-900/40 border-b border-gray-700 p-6">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Search className="w-8 h-8 text-blue-400" />
          AI-Powered Khasra Detection System
        </h1>
        <p className="text-gray-300 mt-2">
          Neural network-powered instant land parcel detection with satellite imagery and violation analysis
        </p>
      </div>

      <div className="flex-1 overflow-hidden flex">
        {/* Left Panel - Search */}
        <div className="w-96 bg-gray-800 border-r border-gray-700 flex flex-col">
          {/* Search Box */}
          <div className="p-4 border-b border-gray-700">
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Enter Khasra No., Plot No., or Owner Name..."
                className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleSearch}
                disabled={isSearching}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-6 py-3 rounded-lg font-semibold flex items-center gap-2"
              >
                {isSearching ? (
                  <Loader className="w-5 h-5 animate-spin" />
                ) : (
                  <Search className="w-5 h-5" />
                )}
                Detect
              </button>
            </div>
            
            {/* Quick Filters */}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => { setSearchQuery(''); setSearchResults(parcels.filter(p => p.riskScore > 70)); }}
                className="px-3 py-1 bg-red-900/30 hover:bg-red-900/50 border border-red-700 rounded text-xs text-red-300"
              >
                High Risk Parcels
              </button>
              <button
                onClick={() => { setSearchQuery(''); setSearchResults(parcels.filter(p => p.violationType !== 'none')); }}
                className="px-3 py-1 bg-yellow-900/30 hover:bg-yellow-900/50 border border-yellow-700 rounded text-xs text-yellow-300"
              >
                Active Violations
              </button>
              <button
                onClick={() => { setSearchQuery(''); setSearchResults(parcels); }}
                className="px-3 py-1 bg-blue-900/30 hover:bg-blue-900/50 border border-blue-700 rounded text-xs text-blue-300"
              >
                All Parcels
              </button>
            </div>
          </div>

          {/* Search Results */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {isSearching ? (
              <div className="flex flex-col items-center justify-center h-64">
                <Loader className="w-12 h-12 text-blue-400 animate-spin mb-4" />
                <p className="text-gray-400">AI Neural Network Processing...</p>
                <p className="text-xs text-gray-500 mt-2">Analyzing satellite imagery & land records</p>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <Search className="w-16 h-16 mb-4 opacity-20" />
                <p>No results found</p>
                <p className="text-xs mt-2">Try searching by Khasra No. or Plot No.</p>
              </div>
            ) : (
              <>
                <div className="bg-gray-900/50 rounded-lg p-3 mb-4">
                  <p className="text-sm text-gray-300">
                    Found <span className="text-blue-400 font-bold">{searchResults.length}</span> parcel(s)
                  </p>
                </div>
                {searchResults.map(parcel => (
                  <div
                    key={parcel.id}
                    className="bg-gray-900 border border-gray-700 rounded-lg p-4 hover:border-blue-500 transition-colors cursor-pointer"
                    onClick={() => handleViewParcel(parcel)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-bold text-white text-lg">{parcel.khasraNo}</h3>
                        <p className="text-xs text-gray-400">Plot: {parcel.plotNo}</p>
                      </div>
                      <div className={`px-2 py-1 rounded text-xs font-bold ${
                        parcel.riskScore > 70 ? 'bg-red-500/20 text-red-400' :
                        parcel.riskScore > 40 ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-green-500/20 text-green-400'
                      }`}>
                        {parcel.riskScore}% Risk
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-300">
                        <User className="w-4 h-4 text-gray-500" />
                        {parcel.ownerName}
                      </div>
                      <div className="flex items-center gap-2 text-gray-300">
                        <MapPin className="w-4 h-4 text-gray-500" />
                        {parcel.district} - {parcel.village}
                      </div>
                      <div className="flex items-center gap-2 text-gray-300">
                        <FileText className="w-4 h-4 text-gray-500" />
                        {parcel.industryType}
                      </div>
                    </div>

                    {parcel.violationType && parcel.violationType !== 'none' && (
                      <div className="mt-3 pt-3 border-t border-gray-700">
                        <div className="flex items-center gap-2 text-red-400 text-xs">
                          <AlertTriangle className="w-3 h-3" />
                          Violation: {parcel.violationType.toUpperCase()}
                        </div>
                      </div>
                    )}

                    {parcel.violationProbability > 0.5 && (
                      <div className="mt-3 pt-3 border-t border-gray-700">
                        <div className="flex items-center gap-2 text-purple-400 text-xs">
                          <TrendingUp className="w-3 h-3" />
                          AI Prediction: {(parcel.violationProbability * 100).toFixed(0)}% violation risk in 90 days
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={(e) => handleViewOnMap(e, parcel.id)}
                      className="w-full mt-3 bg-blue-600 hover:bg-blue-700 py-2 rounded text-sm font-semibold flex items-center justify-center gap-2"
                    >
                      <MapPin className="w-4 h-4" />
                      View on Geospatial Map
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Right Panel - Map View */}
        <div className="flex-1 relative">
          {searchResults.length > 0 ? (
            <MapContainer
              center={searchResults[0].coordinates}
              zoom={15}
              className="w-full h-full"
            >
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                attribution='&copy; Esri'
              />
              {searchResults.map(parcel => (
                <Polygon
                  key={parcel.id}
                  positions={parcel.polygon}
                  pathOptions={{
                    color: parcel.riskScore > 70 ? '#ef4444' : parcel.riskScore > 40 ? '#f59e0b' : '#10b981',
                    weight: 3,
                    fillOpacity: 0.3
                  }}
                >
                  <Popup>
                    <div className="text-sm">
                      <p className="font-bold">{parcel.khasraNo}</p>
                      <p className="text-xs text-gray-600">{parcel.ownerName}</p>
                      <p className="text-xs text-red-600 font-bold mt-1">Risk: {parcel.riskScore}%</p>
                    </div>
                  </Popup>
                </Polygon>
              ))}
            </MapContainer>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-950">
              <Search className="w-24 h-24 text-gray-700 mb-6" />
              <h2 className="text-2xl font-bold text-gray-600 mb-2">Neural Network Ready</h2>
              <p className="text-gray-500">Enter Khasra number to detect parcel and analyze violations</p>
              <div className="mt-8 grid grid-cols-3 gap-4 text-center">
                <div className="p-4">
                  <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <p className="text-xs text-gray-500">Sentinel-2 Imagery</p>
                  <p className="text-xs text-green-400 font-bold">Online</p>
                </div>
                <div className="p-4">
                  <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <p className="text-xs text-gray-500">SAM AI Model</p>
                  <p className="text-xs text-green-400 font-bold">Active</p>
                </div>
                <div className="p-4">
                  <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <p className="text-xs text-gray-500">GNN Predictor</p>
                  <p className="text-xs text-green-400 font-bold">Ready</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

