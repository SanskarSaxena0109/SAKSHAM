import { Layers, Satellite, AlertTriangle, TrendingUp, Leaf, Filter, X, ChevronDown, Box, Maximize2, Ruler, Activity, AlertCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useState } from 'react';
import { CG_DISTRICTS } from '../../data/cgLandRecords';

export function LayerControls() {
  const { 
    activeLayer, 
    setActiveLayer, 
    filters, 
    setFilters,
    selectedDate,
    setSelectedDate,
    availableDates,
    filteredParcels,
    selectedParcel
  } = useStore();
  
  const [showFilters, setShowFilters] = useState(false);
  const [show3DAnalysis, setShow3DAnalysis] = useState(false);

  const layers = [
    { id: 'satellite' as const, label: 'Satellite', icon: Satellite, color: 'bg-blue-500' },
    { id: 'risk' as const, label: 'Risk Heatmap', icon: AlertTriangle, color: 'bg-red-500' },
    { id: 'change' as const, label: 'Change Detection', icon: TrendingUp, color: 'bg-orange-500' },
    { id: 'ndvi' as const, label: 'Vegetation (NDVI)', icon: Leaf, color: 'bg-green-500' },
  ];

  return (
    <div className="absolute top-4 left-4 z-[1000] space-y-2">
      {/* Layer Selector */}
      <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg p-3 shadow-xl">
        <div className="flex items-center gap-2 text-gray-300 text-xs font-semibold uppercase tracking-wider mb-3">
          <Layers size={14} />
          Layers
        </div>
        <div className="space-y-1">
          {layers.map((layer) => (
            <button
              key={layer.id}
              onClick={() => setActiveLayer(layer.id)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
                activeLayer === layer.id
                  ? 'bg-cyan-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${layer.color}`} />
              <layer.icon size={14} />
              {layer.label}
            </button>
          ))}
        </div>
      </div>

      {/* Time Slider */}
      <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg p-3 shadow-xl">
        <div className="text-gray-300 text-xs font-semibold uppercase tracking-wider mb-3">
          📅 Time Machine
        </div>
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={availableDates.length - 1}
            value={availableDates.indexOf(selectedDate)}
            onChange={(e) => setSelectedDate(availableDates[parseInt(e.target.value)])}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <div className="flex justify-between text-xs text-gray-400">
            <span>{availableDates[0]}</span>
            <span className="text-cyan-400 font-semibold">{selectedDate}</span>
            <span>{availableDates[availableDates.length - 1]}</span>
          </div>
        </div>
      </div>

      {/* Filter Toggle */}
      <button
        onClick={() => setShowFilters(!showFilters)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
          showFilters ? 'bg-cyan-600 text-white' : 'bg-gray-900/95 text-gray-300 hover:bg-gray-800'
        }`}
      >
        <div className="flex items-center gap-2">
          <Filter size={14} />
          Filters
          {(filters.district !== 'all' || filters.riskLevel !== 'all' || filters.violationType !== 'all') && (
            <span className="w-2 h-2 bg-cyan-400 rounded-full" />
          )}
        </div>
        <ChevronDown size={14} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
      </button>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg p-3 shadow-xl">
          <div className="space-y-3">
            {/* District Filter */}
            <div>
              <label className="text-xs text-gray-400 block mb-1">District</label>
              <select
                value={filters.district}
                onChange={(e) => setFilters({ district: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All Districts</option>
                {CG_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>{d.name} ({d.parcels})</option>
                ))}
              </select>
            </div>

            {/* Risk Level Filter */}
            <div>
              <label className="text-xs text-gray-400 block mb-1">Risk Level</label>
              <select
                value={filters.riskLevel}
                onChange={(e) => setFilters({ riskLevel: e.target.value as 'all' | 'high' | 'medium' | 'low' })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All Levels</option>
                <option value="high">🔴 High Risk (70-100)</option>
                <option value="medium">🟠 Medium Risk (30-69)</option>
                <option value="low">🟢 Low Risk (0-29)</option>
              </select>
            </div>

            {/* Violation Type Filter */}
            <div>
              <label className="text-xs text-gray-400 block mb-1">Violation Type</label>
              <select
                value={filters.violationType}
                onChange={(e) => setFilters({ violationType: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All Types</option>
                <option value="none">No Violation</option>
                <option value="encroachment">Encroachment</option>
                <option value="height">Height Violation</option>
                <option value="usage">Usage Violation</option>
                <option value="multiple">Multiple Violations</option>
              </select>
            </div>

            {/* Clear Filters */}
            <button
              onClick={() => setFilters({ district: 'all', riskLevel: 'all', violationType: 'all', searchQuery: '' })}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-gray-300 transition-colors"
            >
              <X size={14} />
              Clear Filters
            </button>
          </div>
        </div>
      )}

      {/* 3D Height Analysis Button */}
      <button
        onClick={() => setShow3DAnalysis(!show3DAnalysis)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
          show3DAnalysis ? 'bg-purple-600 text-white' : 'bg-gray-900/95 text-gray-300 hover:bg-gray-800'
        }`}
      >
        <div className="flex items-center gap-2">
          <Box size={14} />
          3D Height Analysis
        </div>
        <ChevronDown size={14} className={`transition-transform ${show3DAnalysis ? 'rotate-180' : ''}`} />
      </button>

      {/* 3D Height Analysis Panel */}
      {show3DAnalysis && (
        <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg p-3 shadow-xl max-h-96 overflow-y-auto">
          {selectedParcel ? (
            <div className="space-y-3">
              <div className="text-xs text-purple-400 font-semibold mb-2">
                📐 3D Analysis: {selectedParcel.plotNo}
              </div>
              
              {/* Mock 3D Visualization */}
              <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg p-3 border border-gray-700">
                <div className="flex items-center justify-center h-32 relative overflow-hidden rounded">
                  <div className="absolute inset-0 bg-gradient-to-t from-purple-500/20 to-transparent"></div>
                  <div className="relative z-10 text-center">
                    <Box size={40} className="mx-auto text-purple-400 mb-2" />
                    <div className="text-xs text-gray-400">3D Model View</div>
                  </div>
                  {/* Mock building heights visualization */}
                  <div className="absolute bottom-2 left-2 right-2 flex items-end justify-center gap-1 h-16">
                    <div className="w-4 bg-blue-500/60 rounded-t" style={{ height: '60%' }}></div>
                    <div className="w-4 bg-purple-500/60 rounded-t" style={{ height: '80%' }}></div>
                    <div className="w-4 bg-red-500/60 rounded-t" style={{ height: '100%' }}></div>
                    <div className="w-4 bg-orange-500/60 rounded-t" style={{ height: '70%' }}></div>
                    <div className="w-4 bg-green-500/60 rounded-t" style={{ height: '50%' }}></div>
                  </div>
                </div>
                <div className="text-center text-xs text-gray-500 mt-2">
                  Simulated 3D Building Height Analysis
                </div>
              </div>

              {/* Height Analysis */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gray-800/50 rounded-lg p-2">
                  <div className="text-xs text-gray-400">Approved Height</div>
                  <div className="text-sm font-semibold text-white">{selectedParcel.approvedHeight}m</div>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-2">
                  <div className="text-xs text-gray-400">Detected Height</div>
                  <div className={`text-sm font-semibold ${selectedParcel.detectedHeight > selectedParcel.approvedHeight ? 'text-red-400' : 'text-green-400'}`}>
                    {selectedParcel.detectedHeight}m
                  </div>
                </div>
              </div>

              {/* Risk Analysis */}
              <div className="bg-gray-800/50 rounded-lg p-2">
                <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
                  <Ruler size={12} />
                  Height Deviation
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${selectedParcel.detectedHeight > selectedParcel.approvedHeight ? 'bg-red-500' : 'bg-green-500'}`}
                      style={{ width: `${Math.min((selectedParcel.detectedHeight / selectedParcel.approvedHeight) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <span className={`text-xs font-semibold ${selectedParcel.detectedHeight > selectedParcel.approvedHeight ? 'text-red-400' : 'text-green-400'}`}>
                    {selectedParcel.detectedHeight > selectedParcel.approvedHeight ? '+' : ''}{selectedParcel.detectedHeight - selectedParcel.approvedHeight}m
                  </span>
                </div>
              </div>

              {/* Risk Assessment */}
              <div className={`rounded-lg p-2 border ${
                selectedParcel.riskScore >= 70 ? 'bg-red-500/10 border-red-500/30' :
                selectedParcel.riskScore >= 30 ? 'bg-yellow-500/10 border-yellow-500/30' :
                'bg-green-500/10 border-green-500/30'
              }`}>
                <div className="flex items-center gap-1 text-xs mb-1">
                  <AlertCircle size={12} className={
                    selectedParcel.riskScore >= 70 ? 'text-red-400' :
                    selectedParcel.riskScore >= 30 ? 'text-yellow-400' :
                    'text-green-400'
                  } />
                  <span className={
                    selectedParcel.riskScore >= 70 ? 'text-red-400' :
                    selectedParcel.riskScore >= 30 ? 'text-yellow-400' :
                    'text-green-400'
                  }>Risk Assessment</span>
                </div>
                <div className="text-sm text-white">
                  {selectedParcel.detectedHeight > selectedParcel.approvedHeight 
                    ? `⚠️ Height violation detected! Exceeds approved by ${selectedParcel.detectedHeight - selectedParcel.approvedHeight}m`
                    : '✓ Within approved height limits'
                  }
                </div>
              </div>

              {/* Construction Activity */}
              <div className="bg-gray-800/50 rounded-lg p-2">
                <div className="text-xs text-gray-400 mb-1">Construction Activity</div>
                <div className="flex items-center gap-2">
                  <Activity size={14} className={
                    selectedParcel.constructionActivity === 'high' ? 'text-red-400' :
                    selectedParcel.constructionActivity === 'medium' ? 'text-yellow-400' :
                    'text-green-400'
                  } />
                  <span className="text-sm capitalize text-white">{selectedParcel.constructionActivity}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <Box size={32} className="mx-auto text-gray-600 mb-2" />
              <p className="text-sm text-gray-400">Select a parcel on the map</p>
              <p className="text-xs text-gray-500 mt-1">to view 3D height analysis</p>
            </div>
          )}
        </div>
      )}

      {/* Results Count */}
      <div className="bg-gray-900/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-xl">
        <div className="text-sm text-gray-300">
          Showing <span className="text-cyan-400 font-bold">{filteredParcels.length}</span> parcels
        </div>
      </div>
    </div>
  );
}

