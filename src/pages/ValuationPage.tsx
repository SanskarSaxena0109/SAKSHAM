import { useState } from 'react';
import { ArrowLeft, TrendingUp, DollarSign, Building2, MapPin, BarChart3, Lightbulb, AlertTriangle } from 'lucide-react';
import { useStore } from '../store/useStore';

interface ValuationPageProps {
  onBack: () => void;
}

export default function ValuationPage({ onBack }: ValuationPageProps) {
  const { underutilizedLands } = useStore();
  const [selectedLand, setSelectedLand] = useState<string | null>(null);

  const totalPotentialValue = underutilizedLands.reduce((sum, l) => sum + l.estimatedValue, 0);
  const totalMonthlyRevenue = underutilizedLands.reduce((sum, l) => sum + l.monthlyRevenuePotential, 0);

  const formatCurrency = (amount: number) => {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
    return `₹${amount.toLocaleString()}`;
  };

  const potentialUses = [
    { name: 'MSME Incubation Center', description: 'Small-scale manufacturing units for local entrepreneurs', revenueMultiplier: 1.2 },
    { name: 'Warehousing Hub', description: 'Storage and logistics facility for agricultural/industrial goods', revenueMultiplier: 1.5 },
    { name: 'Food Processing Unit', description: 'Agro-based processing industry utilizing local produce', revenueMultiplier: 1.3 },
    { name: 'Skill Development Center', description: 'Training facility for industrial skills (CSR initiative)', revenueMultiplier: 0.8 },
    { name: 'Renewable Energy Farm', description: 'Solar/wind energy generation facility', revenueMultiplier: 1.1 },
  ];

  const avgLandValue = underutilizedLands.length > 0 ? totalPotentialValue / underutilizedLands.length : 0;
  const avgMonthlyRevenue = underutilizedLands.length > 0 ? totalMonthlyRevenue / underutilizedLands.length : 0;
  const totalArea = underutilizedLands.reduce((sum, l) => sum + l.areaSqMeters, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="border-b border-white/10 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Economic Value & Valuation</h1>
                <p className="text-xs text-green-300">Underutilized land identification and revenue optimization</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-green-600/20 to-emerald-600/20 border border-green-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <DollarSign className="w-8 h-8 text-green-400" />
              <div>
                <div className="text-2xl font-bold text-white">{formatCurrency(totalPotentialValue)}</div>
                <div className="text-xs text-green-300">Total Asset Value</div>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-blue-600/20 to-cyan-600/20 border border-blue-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <TrendingUp className="w-8 h-8 text-blue-400" />
              <div>
                <div className="text-2xl font-bold text-white">{formatCurrency(totalMonthlyRevenue * 12)}</div>
                <div className="text-xs text-blue-300">Annual Revenue Potential</div>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <Building2 className="w-8 h-8 text-purple-400" />
              <div>
                <div className="text-2xl font-bold text-white">{underutilizedLands.length}</div>
                <div className="text-xs text-purple-300">Underutilized Plots</div>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-yellow-600/20 to-orange-600/20 border border-yellow-500/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <Lightbulb className="w-8 h-8 text-yellow-400" />
              <div>
                <div className="text-2xl font-bold text-white">{potentialUses.length}</div>
                <div className="text-xs text-yellow-300">Alternative Uses</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Underutilized Lands</h2>
              <div className="space-y-4">
                {underutilizedLands.map(land => (
                  <div 
                    key={land.id}
                    onClick={() => setSelectedLand(land.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      selectedLand === land.id 
                        ? 'bg-green-500/20 border-green-500/40' 
                        : 'bg-slate-700/30 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <MapPin className="w-5 h-5 text-green-400" />
                        <div>
                          <div className="font-semibold text-white">{land.plotNo} - {land.khasraNo}</div>
                          <div className="text-xs text-gray-400">{land.ownerName}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-green-400 font-bold">{formatCurrency(land.estimatedValue)}</div>
                        <div className="text-xs text-gray-400">Estimated Value</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-gray-500">Current Usage</div>
                        <div className="text-white">{land.currentUsage}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Potential Usage</div>
                        <div className="text-green-400 font-medium">{land.potentialUsage}</div>
                      </div>
                    </div>
                    <div className="mt-3 p-3 bg-slate-700/30 rounded-lg">
                      <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Reason for identification</span>
                      </div>
                      <p className="text-sm text-gray-300">{land.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Alternative Use Recommendations</h2>
              <div className="space-y-4">
                {potentialUses.map((use, idx) => (
                  <div key={idx} className="p-4 bg-gradient-to-r from-slate-700/30 to-slate-700/10 rounded-xl border border-white/10">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-white flex items-center gap-2">
                          <Lightbulb className="w-4 h-4 text-yellow-400" />
                          {use.name}
                        </h3>
                        <p className="text-sm text-gray-400 mt-1">{use.description}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-green-400 font-bold">+{((use.revenueMultiplier - 1) * 100).toFixed(0)}%</div>
                        <div className="text-xs text-gray-500">Revenue Boost</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Quick Analysis</h3>
              <div className="space-y-4">
                <div className="p-4 bg-slate-700/30 rounded-xl">
                  <div className="text-gray-400 text-sm mb-1">Avg. Land Value</div>
                  <div className="text-white text-xl font-bold">{formatCurrency(avgLandValue)}</div>
                </div>
                <div className="p-4 bg-slate-700/30 rounded-xl">
                  <div className="text-gray-400 text-sm mb-1">Avg. Monthly Revenue</div>
                  <div className="text-white text-xl font-bold">{formatCurrency(avgMonthlyRevenue)}</div>
                </div>
                <div className="p-4 bg-slate-700/30 rounded-xl">
                  <div className="text-gray-400 text-sm mb-1">Total Area</div>
                  <div className="text-white text-xl font-bold">{(totalArea / 10000).toFixed(2)} ha</div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-2">Generate Report</h3>
              <p className="text-gray-400 text-sm mb-4">
                Create a comprehensive valuation report for underutilized lands.
              </p>
              <button className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Generate Valuation Report
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

