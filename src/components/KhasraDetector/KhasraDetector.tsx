import { useState } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, Satellite, BarChart3, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '../../store/useStore';

export function KhasraDetector() {
  const [khasraInput, setKhasraInput] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionResult, setDetectionResult] = useState<any>(null);
  const { parcels, setSelectedParcel, setActiveTab } = useStore();

  const handleDetect = async () => {
    if (!khasraInput.trim()) return;

    setIsDetecting(true);
    setDetectionResult(null);

    // Simulate AI detection process
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Find parcel
    const found = parcels.find(
      p => p.khasraNo.toLowerCase() === khasraInput.toLowerCase().trim()
    );

    if (found) {
      setDetectionResult({
        found: true,
        parcel: found,
        aiAnalysis: {
          buildingDetected: true,
          confidence: 94.5,
          heightEstimation: found.detectedHeight,
          approvedHeight: found.approvedHeight,
          heightViolation: found.detectedHeight > found.approvedHeight,
          areaChange: {
            previous: found.areaSqMeters * 0.92,
            current: found.areaSqMeters,
            changePercent: 8.7
          },
          spectralAnalysis: {
            ndvi: found.ndvi,
            ndbi: found.ndbi,
            vegetationLoss: found.vegetationChange
          },
          riskAssessment: {
            score: found.riskScore,
            probability: found.violationProbability,
            factors: [
              { name: 'Payment Delay', contribution: 35 },
              { name: 'Neighbor Violations', contribution: 28 },
              { name: 'Construction Activity', contribution: 22 },
              { name: 'Vegetation Clearing', contribution: 15 }
            ]
          }
        }
      });
    } else {
      setDetectionResult({
        found: false,
        message: `No parcel found with Khasra No: ${khasraInput}`
      });
    }

    setIsDetecting(false);
  };

  const handleViewOnMap = () => {
    if (detectionResult?.parcel) {
      setSelectedParcel(detectionResult.parcel);
      setActiveTab('map');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Satellite className="text-blue-400" size={32} />
            Khasra Detection System
          </h1>
          <p className="text-gray-400 mt-2">
            AI-powered real-time land parcel detection using Sentinel-2 satellite imagery
          </p>
        </div>

        {/* Search Input */}
        <div className="bg-gray-800 rounded-xl p-6 shadow-2xl border border-gray-700 mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-3">
            Enter Khasra Number
          </label>
          <div className="flex gap-3">
            <input
              type="text"
              value={khasraInput}
              onChange={(e) => setKhasraInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleDetect()}
              placeholder="e.g., 142/1, 143/2, 201/1..."
              className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              onClick={handleDetect}
              disabled={isDetecting || !khasraInput.trim()}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              {isDetecting ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Detecting...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Detect
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Available Khasra Nos: 142/1, 143/2, 144/3, 145/1, 146/2, 201/1, 205/3, 301/1, 302/4, 401/1, 405/2
          </p>
        </div>

        {/* Detection Result */}
        {detectionResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-800 rounded-xl shadow-2xl border border-gray-700 overflow-hidden"
          >
            {detectionResult.found ? (
              <>
                {/* Status Header */}
                <div className="bg-gradient-to-r from-green-600 to-blue-600 p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckCircle size={32} className="text-white" />
                      <div>
                        <h3 className="text-xl font-bold text-white">Parcel Detected</h3>
                        <p className="text-green-100 text-sm">
                          Khasra {detectionResult.parcel.khasraNo} • Plot {detectionResult.parcel.plotNo}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleViewOnMap}
                      className="px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg text-white font-medium transition-colors flex items-center gap-2"
                    >
                      <MapPin size={16} />
                      View on Map
                    </button>
                  </div>
                </div>

                {/* AI Analysis Details */}
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Info */}
                  <div className="bg-gray-900 rounded-lg p-4">
                    <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                      <MapPin size={16} className="text-blue-400" />
                      Location Details
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Village:</span>
                        <span className="text-white font-medium">{detectionResult.parcel.village}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Tehsil:</span>
                        <span className="text-white font-medium">{detectionResult.parcel.tehsil}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">District:</span>
                        <span className="text-white font-medium">{detectionResult.parcel.district}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Area:</span>
                        <span className="text-white font-medium">{detectionResult.parcel.areaHectares} ha</span>
                      </div>
                    </div>
                  </div>

                  {/* Owner Info */}
                  <div className="bg-gray-900 rounded-lg p-4">
                    <h4 className="text-white font-semibold mb-3">Ownership</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Owner:</span>
                        <span className="text-white font-medium">{detectionResult.parcel.ownerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Type:</span>
                        <span className="text-white font-medium capitalize">{detectionResult.parcel.ownerType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Industry:</span>
                        <span className="text-white font-medium">{detectionResult.parcel.industryType}</span>
                      </div>
                    </div>
                  </div>

                  {/* Height Analysis */}
                  <div className={`rounded-lg p-4 ${
                    detectionResult.aiAnalysis.heightViolation
                      ? 'bg-red-900/20 border-2 border-red-500'
                      : 'bg-green-900/20 border-2 border-green-500'
                  }`}>
                    <h4 className={`font-semibold mb-3 flex items-center gap-2 ${
                      detectionResult.aiAnalysis.heightViolation ? 'text-red-400' : 'text-green-400'
                    }`}>
                      {detectionResult.aiAnalysis.heightViolation ? (
                        <AlertCircle size={16} />
                      ) : (
                        <CheckCircle size={16} />
                      )}
                      Height Detection
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Approved Height:</span>
                        <span className="text-white font-medium">{detectionResult.aiAnalysis.approvedHeight}m</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Detected Height:</span>
                        <span className={`font-medium ${
                          detectionResult.aiAnalysis.heightViolation ? 'text-red-400' : 'text-green-400'
                        }`}>
                          {detectionResult.aiAnalysis.heightEstimation}m
                        </span>
                      </div>
                      {detectionResult.aiAnalysis.heightViolation && (
                        <div className="mt-2 p-2 bg-red-900/30 rounded text-xs text-red-300">
                          ⚠️ Unauthorized construction detected!
                          Excess: {detectionResult.aiAnalysis.heightEstimation - detectionResult.aiAnalysis.approvedHeight}m
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Area Change */}
                  <div className="bg-gray-900 rounded-lg p-4">
                    <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                      <BarChart3 size={16} className="text-orange-400" />
                      Area Change Analysis
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">6 Months Ago:</span>
                        <span className="text-white font-medium">
                          {Math.round(detectionResult.aiAnalysis.areaChange.previous)} m²
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Current:</span>
                        <span className="text-white font-medium">
                          {detectionResult.aiAnalysis.areaChange.current} m²
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Change:</span>
                        <span className={`font-medium ${
                          detectionResult.aiAnalysis.areaChange.changePercent > 5
                            ? 'text-red-400'
                            : 'text-yellow-400'
                        }`}>
                          +{detectionResult.aiAnalysis.areaChange.changePercent}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Spectral Analysis */}
                  <div className="bg-gray-900 rounded-lg p-4 md:col-span-2">
                    <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                      <Satellite size={16} className="text-purple-400" />
                      Spectral Analysis (Sentinel-2)
                    </h4>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400 block mb-1">NDVI (Vegetation)</span>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-green-500"
                              style={{ width: `${(detectionResult.aiAnalysis.spectralAnalysis.ndvi + 1) * 50}%` }}
                            />
                          </div>
                          <span className="text-white font-medium">
                            {detectionResult.aiAnalysis.spectralAnalysis.ndvi.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-1">NDBI (Built-up)</span>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-orange-500"
                              style={{ width: `${detectionResult.aiAnalysis.spectralAnalysis.ndbi * 100}%` }}
                            />
                          </div>
                          <span className="text-white font-medium">
                            {detectionResult.aiAnalysis.spectralAnalysis.ndbi.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-1">Vegetation Change</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-lg font-bold ${
                            detectionResult.aiAnalysis.spectralAnalysis.vegetationLoss < 0
                              ? 'text-red-400'
                              : 'text-green-400'
                          }`}>
                            {detectionResult.aiAnalysis.spectralAnalysis.vegetationLoss}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Risk Assessment */}
                  <div className="bg-gray-900 rounded-lg p-4 md:col-span-2">
                    <h4 className="text-white font-semibold mb-3">GNN Risk Prediction</h4>
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-400 text-sm">Violation Probability:</span>
                        <span className={`text-xl font-bold ${
                          detectionResult.parcel.riskScore >= 70 ? 'text-red-400' :
                          detectionResult.parcel.riskScore >= 30 ? 'text-orange-400' : 'text-green-400'
                        }`}>
                          {Math.round(detectionResult.aiAnalysis.riskAssessment.probability * 100)}%
                        </span>
                      </div>
                      <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            detectionResult.parcel.riskScore >= 70 ? 'bg-red-500' :
                            detectionResult.parcel.riskScore >= 30 ? 'bg-orange-500' : 'bg-green-500'
                          }`}
                          style={{ width: `${detectionResult.aiAnalysis.riskAssessment.probability * 100}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <span className="text-xs text-gray-500 uppercase font-semibold">Top Contributing Factors (SHAP):</span>
                      {detectionResult.aiAnalysis.riskAssessment.factors.map((factor: any) => (
                        <div key={factor.name} className="flex items-center gap-2 text-sm">
                          <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500"
                              style={{ width: `${factor.contribution}%` }}
                            />
                          </div>
                          <span className="text-gray-400 text-xs w-32">{factor.name}</span>
                          <span className="text-white font-medium w-12 text-right">{factor.contribution}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-12 text-center">
                <AlertCircle size={48} className="text-red-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">Parcel Not Found</h3>
                <p className="text-gray-400">{detectionResult.message}</p>
              </div>
            )}
          </motion.div>
        )}

        {/* Data Source Info */}
        <div className="mt-8 bg-gray-800/50 rounded-xl p-6 border border-gray-700">
          <h3 className="text-white font-semibold mb-4">Data Sources & Credibility</h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="text-blue-400 font-medium mb-2">🛰️ Satellite Imagery:</h4>
              <ul className="space-y-1 text-gray-400">
                <li>• Sentinel-2 L2A (ESA Copernicus - 10m resolution)</li>
                <li>• Sentinel-1 SAR (All-weather capability)</li>
                <li>• NDVI/NDBI derived from spectral bands</li>
                <li>• Updated: Monthly (cloud cover &lt; 20%)</li>
              </ul>
            </div>
            <div>
              <h4 className="text-green-400 font-medium mb-2">📋 Land Records:</h4>
              <ul className="space-y-1 text-gray-400">
                <li>• CG Bhuiya Portal (bhuiyan.cg.nic.in)</li>
                <li>• CSIDC Industrial Database</li>
                <li>• Revenue Department Records</li>
                <li>• Note: Sample data for demonstration</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

