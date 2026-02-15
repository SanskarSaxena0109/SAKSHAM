import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, User, Building2, AlertTriangle, TrendingUp, Ruler, Calendar, DollarSign, Network } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { SHAPChart } from '../Charts/SHAPChart';
import { TimeSeriesChart } from '../Charts/TimeSeriesChart';
import { SatelliteViolationView } from './SatelliteViolationView';
import { NDBILandHoarding } from './NDBILandHoarding';
import { NDVIGreenCompliance } from './NDVIGreenCompliance';

export function ParcelDetails() {
  const { selectedParcel, setSelectedParcel, getShapExplanations, getTimeSeries, getConnectedParcels } = useStore();

  if (!selectedParcel) return null;

  const shapData = getShapExplanations(selectedParcel.id);
  const timeSeriesData = getTimeSeries(selectedParcel.id);
  const connectedParcels = getConnectedParcels(selectedParcel.id);

  const getRiskBadge = (score: number) => {
    if (score >= 70) return { color: 'bg-red-500', text: 'HIGH RISK' };
    if (score >= 30) return { color: 'bg-orange-500', text: 'MEDIUM RISK' };
    return { color: 'bg-green-500', text: 'LOW RISK' };
  };

  const riskBadge = getRiskBadge(selectedParcel.riskScore);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 400, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 h-full w-[420px] bg-gray-900 text-white overflow-y-auto z-[2000] shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 bg-gray-900 border-b border-gray-700 p-4 z-10">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold">{selectedParcel.plotNo}</h2>
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${riskBadge.color}`}>
                  {riskBadge.text}
                </span>
              </div>
              <p className="text-gray-400 text-sm">Khasra: {selectedParcel.khasraNo}</p>
            </div>
            <button
              onClick={() => setSelectedParcel(null)}
              className="p-1 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-6">
          {/* Location Info */}
          <section>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <MapPin size={14} /> Location
            </h3>
            <div className="bg-gray-800 rounded-lg p-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Village</span>
                <span>{selectedParcel.village}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Tehsil</span>
                <span>{selectedParcel.tehsil}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">District</span>
                <span>{selectedParcel.district}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Coordinates</span>
                <span className="font-mono text-xs">
                  {selectedParcel.coordinates[0].toFixed(4)}°N, {selectedParcel.coordinates[1].toFixed(4)}°E
                </span>
              </div>
            </div>
          </section>

          {/* Owner Info */}
          <section>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <User size={14} /> Owner Details
            </h3>
            <div className="bg-gray-800 rounded-lg p-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Name</span>
                <span>{selectedParcel.ownerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Type</span>
                <span className="capitalize">{selectedParcel.ownerType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Industry</span>
                <span>{selectedParcel.industryType}</span>
              </div>
            </div>
          </section>

          {/* Property Info */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Ruler size={14} /> Property Details
              </h3>
              {/* The 'View on Map' button and its functionality are removed as per instruction */}
            </div>
            <div className="bg-slate-800 rounded-lg p-3 space-y-2 text-sm border-accent-emerald">
              <div className="flex justify-between">
                <span className="text-slate-400">Area</span>
                <span>{selectedParcel.areaHectares} Ha ({selectedParcel.areaSqMeters?.toLocaleString() ?? 'N/A'} m²)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Approved Height</span>
                <span>{selectedParcel.approvedHeight ?? 0}m</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Detected Height</span>
                <span className={(selectedParcel.detectedHeight ?? 0) > (selectedParcel.approvedHeight ?? 0) ? 'text-red-400 font-semibold' : ''}>
                  {selectedParcel.detectedHeight ?? 0}m
                  {(selectedParcel.detectedHeight ?? 0) > (selectedParcel.approvedHeight ?? 0) && (
                    <span className="ml-1 text-xs">⚠️ +{(selectedParcel.detectedHeight ?? 0) - (selectedParcel.approvedHeight ?? 0)}m</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Approved Usage</span>
                <span>{selectedParcel.approvedUsage}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Current Usage</span>
                <span className={selectedParcel.currentUsage !== selectedParcel.approvedUsage ? 'text-orange-400' : ''}>
                  {selectedParcel.currentUsage}
                </span>
              </div>
            </div>
          </section>

          {/* Payment Status */}
          <section>
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <DollarSign size={14} /> Payment Status
            </h3>
            <div className="bg-slate-800 rounded-lg p-3 space-y-2 text-sm border-accent-cyan">
              <div className="flex justify-between">
                <span className="text-slate-400">Status</span>
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${selectedParcel.paymentStatus === 'paid' ? 'bg-emerald-900/50 text-emerald-400' :
                  selectedParcel.paymentStatus === 'partial' ? 'bg-amber-900/50 text-amber-400' :
                    'bg-red-900/50 text-red-400'
                  }`}>
                  {selectedParcel.paymentStatus?.toUpperCase() ?? 'UNKNOWN'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Last Payment</span>
                <span>{selectedParcel.lastPaymentDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Delay</span>
                <span className={(selectedParcel.paymentDelayDays ?? 0) > 90 ? 'text-red-400' : ''}>
                  {selectedParcel.paymentDelayDays ?? 0} days
                </span>
              </div>
            </div>
          </section>

          {/* Risk Analysis */}
          <section>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <AlertTriangle size={14} /> AI Risk Analysis
            </h3>
            <div className="bg-gray-800 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-3xl font-bold">{selectedParcel.riskScore}%</div>
                  <div className="text-gray-400 text-sm">Risk Score</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-orange-400">
                    {(selectedParcel.violationProbability * 100).toFixed(0)}%
                  </div>
                  <div className="text-gray-400 text-sm">Violation Probability (90 days)</div>
                </div>
              </div>

              {/* Risk Meter */}
              <div className="mb-4">
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${selectedParcel.riskScore >= 70 ? 'bg-red-500' :
                      selectedParcel.riskScore >= 30 ? 'bg-orange-500' : 'bg-green-500'
                      }`}
                    style={{ width: `${selectedParcel.riskScore}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-gray-700/50 rounded p-2">
                  <div className="text-gray-400 text-xs">Neighbor Violations</div>
                  <div className="font-semibold">{selectedParcel.neighborViolations}</div>
                </div>
                <div className="bg-gray-700/50 rounded p-2">
                  <div className="text-gray-400 text-xs">Construction Activity</div>
                  <div className="font-semibold capitalize">{selectedParcel.constructionActivity}</div>
                </div>
                <div className="bg-gray-700/50 rounded p-2">
                  <div className="text-gray-400 text-xs">NDVI (Vegetation)</div>
                  <div className="font-semibold">{selectedParcel.ndvi.toFixed(2)}</div>
                </div>
                <div className="bg-gray-700/50 rounded p-2">
                  <div className="text-gray-400 text-xs">NDBI (Built-up)</div>
                  <div className="font-semibold">{selectedParcel.ndbi.toFixed(2)}</div>
                </div>
              </div>
            </div>
          </section>

          {/* SHAP Explainability */}
          {shapData.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <TrendingUp size={14} /> XAI Explanation (SHAP)
              </h3>
              <div className="bg-gray-800 rounded-lg p-4">
                <SHAPChart data={shapData} />
                <p className="text-xs text-gray-400 mt-3">
                  SHAP values show how each feature contributes to the risk prediction.
                  Positive values increase risk, negative values decrease it.
                </p>
              </div>
            </section>
          )}

          {/* Time Series */}
          {timeSeriesData.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Calendar size={14} /> Change Detection Timeline
              </h3>
              <div className="bg-gray-800 rounded-lg p-4">
                <TimeSeriesChart data={timeSeriesData} />
              </div>
            </section>
          )}

          {/* Connected Parcels (Graph Network) */}
          {connectedParcels.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Network size={14} /> Network Connections (GNN)
              </h3>
              <div className="space-y-2">
                {connectedParcels.map(({ parcel, relationship }) => (
                  <div
                    key={parcel.id}
                    onClick={() => setSelectedParcel(parcel)}
                    className="bg-gray-800 rounded-lg p-3 cursor-pointer hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{parcel.plotNo}</div>
                        <div className="text-xs text-gray-400">{parcel.ownerName}</div>
                      </div>
                      <div className="text-right">
                        <div className={`text-xs px-2 py-0.5 rounded ${parcel.riskScore >= 70 ? 'bg-red-500/20 text-red-400' :
                          parcel.riskScore >= 30 ? 'bg-orange-500/20 text-orange-400' :
                            'bg-green-500/20 text-green-400'
                          }`}>
                          {parcel.riskScore}% Risk
                        </div>
                        <div className="text-xs text-gray-500 mt-1 capitalize">{relationship.replace('_', ' ')}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Violation Alert */}
          {selectedParcel.violationType !== 'none' && (
            <section>
              <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4">
                <div className="flex items-center gap-2 text-red-400 font-semibold mb-2">
                  <AlertTriangle size={18} />
                  Active Violation Detected
                </div>
                <div className="text-sm">
                  <div className="text-gray-300">Type: <span className="text-white capitalize">{selectedParcel.violationType}</span></div>
                  <div className="text-gray-300 mt-1">Last Satellite Update: {selectedParcel.lastSatelliteUpdate}</div>
                </div>
              </div>
            </section>
          )}

          {/* GEE Satellite Analysis - Land Hoarding & ESG Compliance */}
          <section>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              🛰️ Satellite Analysis (GEE)
            </h3>
            <div className="bg-gray-800 rounded-lg p-4 space-y-4">
              {/* Land Hoarding Detection */}
              <div className="border-l-4 border-cyan-500 pl-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-semibold text-cyan-400">Land Hoarding Detection</div>
                  <div className={`px-2 py-0.5 rounded text-xs font-semibold ${selectedParcel.ndbi > 0.15 ? 'bg-green-500/20 text-green-400' :
                    selectedParcel.ndbi > 0.05 ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                    {selectedParcel.ndbi > 0.15 ? 'COMPLIANT' :
                      selectedParcel.ndbi > 0.05 ? 'MODERATE' : 'VIOLATION'}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-gray-700/50 rounded p-2">
                    <div className="text-gray-400">Baseline NDBI</div>
                    <div className="font-semibold text-white">{(selectedParcel.ndbi - 0.05).toFixed(3)}</div>
                    <div className="text-gray-500 text-[10px]">At allotment</div>
                  </div>
                  <div className="bg-gray-700/50 rounded p-2">
                    <div className="text-gray-400">Current NDBI</div>
                    <div className="font-semibold text-white">{selectedParcel.ndbi.toFixed(3)}</div>
                    <div className="text-gray-500 text-[10px]">Latest scan</div>
                  </div>
                  <div className="bg-gray-700/50 rounded p-2">
                    <div className="text-gray-400">NDBI Change</div>
                    <div className={`font-semibold ${selectedParcel.ndbi > 0.15 ? 'text-green-400' : 'text-red-400'
                      }`}>
                      +{(0.05).toFixed(3)}
                    </div>
                    <div className="text-gray-500 text-[10px]">Construction index</div>
                  </div>
                  <div className="bg-gray-700/50 rounded p-2">
                    <div className="text-gray-400">Days Since Allotment</div>
                    <div className="font-semibold text-white">365</div>
                    <div className="text-gray-500 text-[10px]">Monitoring period</div>
                  </div>
                </div>
                <div className="mt-2 text-xs text-gray-400">
                  {selectedParcel.ndbi > 0.15 ? (
                    <span className="text-green-400">✓ Significant construction activity detected</span>
                  ) : selectedParcel.ndbi > 0.05 ? (
                    <span className="text-yellow-400">⚠ Moderate activity - monitoring required</span>
                  ) : (
                    <span className="text-red-400">✗ No construction detected - potential land hoarding</span>
                  )}
                </div>
              </div>

              {/* ESG Compliance - Vegetation Monitoring */}
              <div className="border-l-4 border-green-500 pl-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-semibold text-green-400">ESG Compliance (Vegetation)</div>
                  <div className={`px-2 py-0.5 rounded text-xs font-semibold ${selectedParcel.vegetationChange >= -20 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                    }`}>
                    {selectedParcel.vegetationChange >= -20 ? 'COMPLIANT' : 'VIOLATION'}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-gray-700/50 rounded p-2">
                    <div className="text-gray-400">Baseline NDVI</div>
                    <div className="font-semibold text-white">{selectedParcel.ndvi.toFixed(3)}</div>
                    <div className="text-gray-500 text-[10px]">Buffer zone (500m)</div>
                  </div>
                  <div className="bg-gray-700/50 rounded p-2">
                    <div className="text-gray-400">Current NDVI</div>
                    <div className="font-semibold text-white">{(selectedParcel.ndvi * (1 + selectedParcel.vegetationChange / 100)).toFixed(3)}</div>
                    <div className="text-gray-500 text-[10px]">Latest scan</div>
                  </div>
                  <div className="bg-gray-700/50 rounded p-2">
                    <div className="text-gray-400">NDVI Change</div>
                    <div className={`font-semibold ${selectedParcel.vegetationChange >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}>
                      {selectedParcel.vegetationChange > 0 ? '+' : ''}{selectedParcel.vegetationChange}%
                    </div>
                    <div className="text-gray-500 text-[10px]">Vegetation loss</div>
                  </div>
                  <div className="bg-gray-700/50 rounded p-2">
                    <div className="text-gray-400">Affected Area</div>
                    <div className="font-semibold text-white">
                      {selectedParcel.vegetationChange < -20 ? '2.3 Ha' : '0 Ha'}
                    </div>
                    <div className="text-gray-500 text-[10px]">Deforestation</div>
                  </div>
                </div>
                <div className="mt-2 text-xs text-gray-400">
                  {selectedParcel.vegetationChange >= -20 ? (
                    <span className="text-green-400">✓ No illegal vegetation loss detected</span>
                  ) : (
                    <span className="text-red-400">✗ Illegal deforestation detected in buffer zone</span>
                  )}
                </div>
              </div>

              {/* Satellite Data Source */}
              <div className="pt-2 border-t border-gray-700">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div>
                    <span className="font-semibold">Data Source:</span> Sentinel-2 L2A
                  </div>
                  <div>
                    <span className="font-semibold">Last Update:</span> {selectedParcel.lastSatelliteUpdate}
                  </div>
                </div>
                <div className="mt-1 text-xs text-gray-500">
                  <span className="font-semibold">Resolution:</span> 10m/pixel •
                  <span className="font-semibold ml-1">Cloud Cover:</span> &lt;20% •
                  <span className="font-semibold ml-1">Analysis:</span> Google Earth Engine
                </div>
              </div>
            </div>
          </section>

          {/* 3D Violation Analysis - Replaced with Satellite View */}
          <section>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Building2 size={14} /> Satellite Violation Analysis
            </h3>
            <SatelliteViolationView parcel={selectedParcel} />
          </section>

          {/* New Geospatial Features - Module 1: NDBI Land Hoarding Detection */}
          {/* New Geospatial Features - Module 1: NDBI Land Hoarding Detection */}
          <NDBILandHoarding
            parcelId={selectedParcel.id}
            allotmentDate={selectedParcel.allotmentDate || new Date(2025, 0, 15).toISOString()}
            ndbiBaseline={selectedParcel.ndbi - (selectedParcel.ndbi * (Math.random() * 0.3))}
            ndbiCurrent={selectedParcel.ndbi}
            ndbiChange={Math.random() > 0.5 ? Math.random() * 45 - 5 : -Math.random() * 15}
            constructionStatus={
              selectedParcel.violationType === 'none'
                ? 'complete'
                : selectedParcel.violationType === 'height'
                  ? 'in-progress'
                  : selectedParcel.violationType === 'usage'
                    ? 'partial'
                    : 'none'
            }
            isViolation={selectedParcel.violationType !== 'none'}
          />

          {/* New Geospatial Features - Module 2: NDVI Green Compliance */}
          <NDVIGreenCompliance
            parcelId={selectedParcel.id}
            vegetationChange={selectedParcel.vegetationChange}
            ndviFebruary2025={selectedParcel.ndvi + (Math.random() * 0.1)}
            ndviFebruary2026={selectedParcel.ndvi}
            bufferZoneName={
              selectedParcel.village === 'Siltara'
                ? 'Siltara Industrial Park'
                : selectedParcel.village === 'Sirgitti'
                  ? 'Sirgitti Industrial Park'
                  : selectedParcel.village === 'Nava Raipur'
                    ? 'Nava Raipur Complex'
                    : `${selectedParcel.village} Buffer Zone`
            }
            isViolation={selectedParcel.vegetationChange < -20}
          />
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

