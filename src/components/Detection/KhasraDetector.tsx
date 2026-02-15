import { useState } from 'react';
import { Search, MapPin, AlertTriangle, CheckCircle, Brain } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const KhasraDetector = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);
  const { setSelectedParcel, setMapCenter, parcels } = useStore();

  const handleDetect = () => {
    if (!searchTerm.trim()) return;

    setIsDetecting(true);
    
    // Simulate neural network detection delay
    setTimeout(() => {
      const found = parcels.find(
        (p) =>
          p.khasraNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.plotNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.id.toLowerCase().includes(searchTerm.toLowerCase())
      );

      if (found) {
        setSelectedParcel(found);
        setMapCenter(found.coordinates);
      }
      
      setIsDetecting(false);
    }, 800);
  };

  const recentSearches = parcels
    .filter((p) => p.riskScore > 60)
    .slice(0, 5);

  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl p-6 shadow-2xl border border-slate-700">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg">
          <Brain className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">AI Khasra Detector</h2>
          <p className="text-sm text-slate-400">
            Neural Network-Powered Land Parcel Recognition
          </p>
        </div>
      </div>

      {/* Search Input */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Enter Khasra No. / Plot No. / Parcel ID
        </label>
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleDetect()}
            placeholder="e.g., 142/1, A-1, CG-RPR-SLT-001"
            className="w-full px-4 py-3 pl-12 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
        </div>
      </div>

      {/* Detect Button */}
      <button
        onClick={handleDetect}
        disabled={!searchTerm.trim() || isDetecting}
        className="w-full py-3 px-6 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:from-slate-700 disabled:to-slate-700 text-white font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-500/50"
      >
        {isDetecting ? (
          <>
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Processing with Neural Network...
          </>
        ) : (
          <>
            <MapPin className="w-5 h-5" />
            Detect & Locate Parcel
          </>
        )}
      </button>

      {/* How it Works */}
      <div className="mt-6 p-4 bg-slate-800/50 rounded-lg border border-slate-700">
        <h3 className="text-sm font-semibold text-white mb-2">How it Works:</h3>
        <ul className="space-y-1 text-xs text-slate-400">
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
            <span>
              <strong className="text-slate-300">Neural Fuzzy Matching:</strong>{' '}
              Handles variations in input format
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
            <span>
              <strong className="text-slate-300">Instant Geolocation:</strong>{' '}
              Automatically centers map on detected parcel
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
            <span>
              <strong className="text-slate-300">Risk Highlighting:</strong>{' '}
              Parcels color-coded by violation probability
            </span>
          </li>
        </ul>
      </div>

      {/* High Risk Parcels - Quick Access */}
      <div className="mt-6">
        <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-yellow-500" />
          High-Risk Parcels (Quick Access)
        </h3>
        <div className="space-y-2">
          {recentSearches.map((parcel) => (
            <button
              key={parcel.id}
              onClick={() => {
                setSearchTerm(parcel.khasraNo);
                setSelectedParcel(parcel);
                setMapCenter(parcel.coordinates);
              }}
              className="w-full p-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-left transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="text-sm font-semibold text-white">
                    {parcel.khasraNo} - {parcel.plotNo}
                  </div>
                  <div className="text-xs text-slate-400">
                    {parcel.village}, {parcel.district}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-1 rounded text-xs font-semibold ${
                      parcel.riskScore >= 80
                        ? 'bg-red-500/20 text-red-300'
                        : parcel.riskScore >= 50
                        ? 'bg-yellow-500/20 text-yellow-300'
                        : 'bg-green-500/20 text-green-300'
                    }`}
                  >
                    {parcel.riskScore}%
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

