import { AlertTriangle, TrendingUp, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface NDHILandHoardingProps {
  parcelId: string;
  allotmentDate: string; // ISO date string
  ndbiBaseline: number; // NDBI value at allotment date (Feb 2025)
  ndbiCurrent: number; // Current NDBI value (Feb 2026)
  ndbiChange: number; // Percentage change
  constructionStatus: 'in-progress' | 'none' | 'partial' | 'complete';
  isViolation: boolean;
}

export function NDBILandHoarding({
  parcelId,
  allotmentDate,
  ndbiBaseline,
  ndbiCurrent,
  ndbiChange,
  constructionStatus,
  isViolation
}: NDHILandHoardingProps) {
  const months = Math.floor((new Date().getTime() - new Date(allotmentDate).getTime()) / (1000 * 60 * 60 * 24 * 30));

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete':
        return { bg: 'bg-green-600', text: 'text-green-400', label: '✓ Complete' };
      case 'in-progress':
        return { bg: 'bg-blue-600', text: 'text-blue-400', label: '→ In Progress' };
      case 'partial':
        return { bg: 'bg-yellow-600', text: 'text-yellow-400', label: '◑ Partial' };
      default:
        return { bg: 'bg-red-600', text: 'text-red-400', label: '✗ No Construction' };
    }
  };

  const statusColor = getStatusColor(constructionStatus);

  return (
    <section className="mb-6">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
        <TrendingUp size={14} /> Land Hoarding & Violation Detection
      </h3>
      <div className="bg-gray-800 rounded-lg p-4 space-y-4">
        {/* Timeline */}
        <div className="text-xs text-gray-400 text-center">
          <p>Allotted: {new Date(allotmentDate).toLocaleDateString()} • {months} months ago</p>
        </div>

        {/* NDBI Comparison - Side by Side */}
        <div className="grid grid-cols-2 gap-4">
          {/* Baseline (Allotment Date - Feb 2025) */}
          <div className="bg-gray-700/50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-400 mb-2">Feb 2025 (Allotment)</p>
            <div className="aspect-square bg-gradient-to-b from-amber-600 to-amber-400 rounded-lg flex items-center justify-center mb-2">
              <div className="text-center">
                <div className="text-2xl font-bold text-white">{ndbiBaseline.toFixed(2)}</div>
                <div className="text-xs text-amber-100">Barren</div>
              </div>
            </div>
            <p className="text-xs text-amber-400">No Built-up</p>
          </div>

          {/* Current (Feb 2026) */}
          <div className="bg-gray-700/50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-400 mb-2">Feb 2026 (Current)</p>
            <div
              className={`aspect-square rounded-lg flex items-center justify-center mb-2 ${
                ndbiChange > 0
                  ? 'bg-gradient-to-b from-blue-600 to-cyan-400'
                  : 'bg-gradient-to-b from-amber-600 to-amber-400'
              }`}
            >
              <div className="text-center">
                <div className="text-2xl font-bold text-white">{ndbiCurrent.toFixed(2)}</div>
                <div className="text-xs text-white/80">{ndbiChange > 0 ? 'Built-up' : 'Barren'}</div>
              </div>
            </div>
            <p className={`text-xs ${ndbiChange > 0 ? 'text-blue-400' : 'text-amber-400'}`}>
              {ndbiChange > 0 ? '↑ Built Structure' : '↓ Still Barren'}
            </p>
          </div>
        </div>

        {/* NDBI Change Metric */}
        <div className="bg-gray-700/50 rounded-lg p-3">
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs text-gray-400">NDBI Growth (12 Months)</span>
            <span className={`text-sm font-bold ${ndbiChange > 0 ? 'text-green-400' : 'text-red-400'}`}>
              {ndbiChange > 0 ? '+' : ''}{ndbiChange.toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-gray-600 rounded-full h-2 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(0, Math.min(100, 50 + ndbiChange / 2))}%` }}
              transition={{ duration: 0.8 }}
              className={`h-full ${ndbiChange > 0 ? 'bg-green-500' : 'bg-red-500'}`}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-gray-400">
            <span>-100%</span>
            <span>0% (No Growth)</span>
            <span>+100%</span>
          </div>
        </div>

        {/* Construction Status Indicator */}
        <div className={`rounded-lg p-3 border ${isViolation ? 'border-red-500/30 bg-red-500/10' : 'border-green-500/30 bg-green-500/10'}`}>
          <div className="flex items-start gap-2">
            {isViolation ? (
              <AlertTriangle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
            ) : (
              <CheckCircle size={16} className="text-green-400 mt-0.5 flex-shrink-0" />
            )}
            <div className="flex-1">
              <p className={`text-sm font-semibold ${isViolation ? 'text-red-400' : 'text-green-400'}`}>
                {isViolation ? 'Policy Violation: Land Hoarding' : 'Government Progress: In Favor'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {isViolation
                  ? `Plot allocated ${months} months ago but shows zero NDBI growth. Construction has not begun despite plot allotment.`
                  : `Plot shows significant NDBI growth of ${ndbiChange}% in 12 months. Construction actively progressing per Industrial Policy 2024-30.`}
              </p>
            </div>
          </div>
        </div>

        {/* Construction Activity Status */}
        <div className="bg-gray-700/50 rounded-lg p-3">
          <p className="text-xs text-gray-400 mb-2">Current Construction Status</p>
          <div className="flex items-center gap-2">
            <div className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColor.bg} ${statusColor.text}`}>
              {statusColor.label}
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Based on NDBI index analysis from Sentinel-2 satellite imagery
          </p>
        </div>

        {/* Heatmap visualization */}
        <div className="grid grid-cols-4 gap-2">
          {[0, 3, 6, 12].map((monthOffset) => {
            const progress = (monthOffset / 12) * ndbiChange;
            const intensity = Math.max(0, Math.min(100, 50 + progress / 2));
            return (
              <div key={monthOffset} className="text-center">
                <div
                  className="w-full aspect-square rounded-lg mb-1"
                  style={{
                    background: `linear-gradient(135deg, rgba(255, 179, 71, ${intensity / 150}), rgba(34, 197, 94, ${intensity / 150}))`
                  }}
                />
                <p className="text-xs text-gray-400">+{monthOffset}m</p>
              </div>
            );
          })}
        </div>

        {/* Data Source */}
        <div className="text-center text-xs text-gray-500">
          Sentinel-2 L2A • NDBI Index • Google Earth Engine
        </div>
      </div>
    </section>
  );
}

