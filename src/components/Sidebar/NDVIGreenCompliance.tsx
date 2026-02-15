import { TrendingDown, AlertTriangle, Leaf } from 'lucide-react';
import { motion } from 'framer-motion';

interface GreenComplianceProps {
  parcelId: string;
  vegetationChange: number;
  ndviFebruary2025: number;
  ndviFebruary2026: number;
  bufferZoneName?: string;
  isViolation: boolean;
}

export function NDVIGreenCompliance({
  parcelId,
  vegetationChange,
  ndviFebruary2025,
  ndviFebruary2026,
  bufferZoneName = 'Buffer Zone',
  isViolation
}: GreenComplianceProps) {
  const violationThreshold = -20; // >20% drop is a violation
  const hasViolation = vegetationChange < violationThreshold;

  return (
    <section className="mb-6">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
        <Leaf size={14} /> ESG & Green Compliance
      </h3>
      <div className="bg-gray-800 rounded-lg p-4 space-y-4">
        {/* Side-by-side NDVI comparison */}
        <div className="grid grid-cols-2 gap-4">
          {/* February 2025 */}
          <div className="bg-gray-700/50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-400 mb-2">Feb 2025 (Baseline)</p>
            <div className="aspect-square bg-gradient-to-b from-green-600 to-green-400 rounded-lg flex items-center justify-center mb-2">
              <div className="text-center">
                <div className="text-2xl font-bold text-white">{ndviFebruary2025.toFixed(2)}</div>
                <div className="text-xs text-green-100">NDVI</div>
              </div>
            </div>
            <p className="text-xs text-green-400">✓ Healthy Coverage</p>
          </div>

          {/* February 2026 */}
          <div className="bg-gray-700/50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-400 mb-2">Feb 2026 (Current)</p>
            <div
              className={`aspect-square rounded-lg flex items-center justify-center mb-2 ${
                hasViolation
                  ? 'bg-gradient-to-b from-red-600 to-orange-400'
                  : 'bg-gradient-to-b from-green-600 to-green-400'
              }`}
            >
              <div className="text-center">
                <div className="text-2xl font-bold text-white">{ndviFebruary2026.toFixed(2)}</div>
                <div className="text-xs text-white/80">NDVI</div>
              </div>
            </div>
            <p className={`text-xs ${hasViolation ? 'text-red-400' : 'text-green-400'}`}>
              {hasViolation ? '⚠ Degraded' : '✓ Stable'}
            </p>
          </div>
        </div>

        {/* Vegetation Change Indicator */}
        <div className="bg-gray-700/50 rounded-lg p-3">
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs text-gray-400">Vegetation Change (12 Months)</span>
            <span className={`text-sm font-bold ${vegetationChange < violationThreshold ? 'text-red-400' : 'text-green-400'}`}>
              {vegetationChange > 0 ? '+' : ''}{vegetationChange}%
            </span>
          </div>
          <div className="w-full bg-gray-600 rounded-full h-2 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(0, Math.min(100, 50 + vegetationChange / 2))}%` }}
              transition={{ duration: 0.8 }}
              className={`h-full ${
                vegetationChange < violationThreshold
                  ? 'bg-red-500'
                  : vegetationChange < 0
                  ? 'bg-yellow-500'
                  : 'bg-green-500'
              }`}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-gray-400">
            <span>-100%</span>
            <span>0%</span>
            <span>+100%</span>
          </div>
        </div>

        {/* Forest Protection Status */}
        <div className={`rounded-lg p-3 border ${hasViolation ? 'border-red-500/30 bg-red-500/10' : 'border-green-500/30 bg-green-500/10'}`}>
          <div className="flex items-start gap-2">
            {hasViolation ? (
              <AlertTriangle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
            ) : (
              <Leaf size={16} className="text-green-400 mt-0.5 flex-shrink-0" />
            )}
            <div className="flex-1">
              <p className={`text-sm font-semibold ${hasViolation ? 'text-red-400' : 'text-green-400'}`}>
                {hasViolation ? 'Environmental Violation Detected' : 'Forest Cover Protected'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {hasViolation
                  ? `Vegetation dropped ${Math.abs(vegetationChange)}% in protected zone. Exceeds threshold of ${Math.abs(violationThreshold)}%.`
                  : `Green belt coverage within acceptable range. NDVI change: ${vegetationChange}%.`}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                📍 {bufferZoneName} • Buffer Radius: 500m
              </p>
            </div>
          </div>
        </div>

        {/* Data Source */}
        <div className="text-center text-xs text-gray-500">
          Sentinel-2 L2A • Vegetation Index Analysis
        </div>
      </div>
    </section>
  );
}

