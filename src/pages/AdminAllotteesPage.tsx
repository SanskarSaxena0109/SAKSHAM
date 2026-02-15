import { useState } from 'react';
import { ArrowLeft, Search, MapPin, AlertTriangle, CheckCircle, Users, Eye, Edit } from 'lucide-react';
import { useStore } from '../store/useStore';

interface AdminAllotteesPageProps {
  onBack: () => void;
  onNavigateToMap: (parcelId: string) => void;
}

export default function AdminAllotteesPage({ onBack, onNavigateToMap }: AdminAllotteesPageProps) {
  const { parcels, invoices, getAlertsByParcel } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'high_risk' | 'medium_risk' | 'low_risk' | 'violation'>('all');
  const [selectedParcel, setSelectedParcel] = useState<string | null>(null);

  const filteredParcels = parcels.filter(p => {
    const matchesSearch = !searchQuery || 
      p.ownerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.plotNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.khasraNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    
    if (filter === 'all') return true;
    if (filter === 'high_risk') return p.riskScore >= 70;
    if (filter === 'medium_risk') return p.riskScore >= 30 && p.riskScore < 70;
    if (filter === 'low_risk') return p.riskScore < 30;
    if (filter === 'violation') return p.violationType !== 'none';
    
    return true;
  });

  const getRiskColor = (score: number) => {
    if (score >= 70) return 'text-red-400 bg-red-500/10';
    if (score >= 30) return 'text-yellow-400 bg-yellow-500/10';
    return 'text-green-400 bg-green-500/10';
  };

  const selectedParcelData = parcels.find(p => p.id === selectedParcel);
  const selectedParcelAlerts = selectedParcel ? getAlertsByParcel(selectedParcel) : [];
  const selectedParcelInvoices = invoices.filter(i => i.parcelId === selectedParcel);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="border-b border-white/10 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">All Allottees</h1>
                <p className="text-xs text-cyan-300">View and manage all industrial land allottees</p>
              </div>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <span className="text-blue-400 text-sm font-medium">{filteredParcels.length} Allottees</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Allottees List */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search and Filter */}
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, plot number, khasra..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div className="flex gap-2">
                {(['all', 'high_risk', 'medium_risk', 'low_risk', 'violation'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      filter === f ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {f.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </button>
                ))}
              </div>
            </div>

            {/* Allottees Table */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-slate-700/50">
                  <tr>
                    <th className="text-left p-4 text-gray-400 font-medium">Plot No.</th>
                    <th className="text-left p-4 text-gray-400 font-medium">Owner</th>
                    <th className="text-left p-4 text-gray-400 font-medium">District</th>
                    <th className="text-left p-4 text-gray-400 font-medium">Risk Score</th>
                    <th className="text-left p-4 text-gray-400 font-medium">Violation</th>
                    <th className="text-left p-4 text-gray-400 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredParcels.map(parcel => (
                    <tr 
                      key={parcel.id}
                      onClick={() => setSelectedParcel(parcel.id)}
                      className={`border-t border-slate-700/50 cursor-pointer hover:bg-slate-700/30 transition-colors ${
                        selectedParcel === parcel.id ? 'bg-cyan-500/10' : ''
                      }`}
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-cyan-400" />
                          <span className="text-white font-medium">{parcel.plotNo}</span>
                        </div>
                        <span className="text-gray-500 text-xs">{parcel.khasraNo}</span>
                      </td>
                      <td className="p-4">
                        <div className="text-white">{parcel.ownerName}</div>
                        <div className="text-gray-500 text-xs">{parcel.industryType}</div>
                      </td>
                      <td className="p-4 text-gray-300">{parcel.district}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-bold ${getRiskColor(parcel.riskScore)}`}>
                          {parcel.riskScore}
                        </span>
                      </td>
                      <td className="p-4">
                        {parcel.violationType !== 'none' ? (
                          <span className="flex items-center gap-1 text-red-400">
                            <AlertTriangle className="w-4 h-4" />
                            {parcel.violationType}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-green-400">
                            <CheckCircle className="w-4 h-4" />
                            Compliant
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button className="p-2 hover:bg-slate-600 rounded-lg text-cyan-400">
                            <Eye className="w-4 h-4" />
                          </button>
                          <button className="p-2 hover:bg-slate-600 rounded-lg text-yellow-400">
                            <Edit className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Panel - Details */}
          <div className="space-y-4">
            {selectedParcelData ? (
              <>
                <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                  <h3 className="text-lg font-bold text-white mb-4">{selectedParcelData.plotNo} - Details</h3>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-700/30 rounded-lg p-3">
                        <div className="text-gray-400 text-xs">Owner</div>
                        <div className="text-white font-medium">{selectedParcelData.ownerName}</div>
                      </div>
                      <div className="bg-slate-700/30 rounded-lg p-3">
                        <div className="text-gray-400 text-xs">Type</div>
                        <div className="text-white font-medium capitalize">{selectedParcelData.ownerType}</div>
                      </div>
                      <div className="bg-slate-700/30 rounded-lg p-3">
                        <div className="text-gray-400 text-xs">Area</div>
                        <div className="text-white font-medium">{selectedParcelData.areaSqMeters.toLocaleString()} sq.m</div>
                      </div>
                      <div className="bg-slate-700/30 rounded-lg p-3">
                        <div className="text-gray-400 text-xs">Risk Score</div>
                        <div className={`text-2xl font-bold ${selectedParcelData.riskScore >= 70 ? 'text-red-400' : selectedParcelData.riskScore >= 30 ? 'text-yellow-400' : 'text-green-400'}`}>
                          {selectedParcelData.riskScore}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-700/30 rounded-lg p-3">
                      <div className="text-gray-400 text-xs mb-1">Location</div>
                      <div className="text-white">{selectedParcelData.village}, {selectedParcelData.tehsil}, {selectedParcelData.district}</div>
                    </div>

                    <div className="bg-slate-700/30 rounded-lg p-3">
                      <div className="text-gray-400 text-xs mb-1">Current Usage</div>
                      <div className="text-white">{selectedParcelData.currentUsage}</div>
                    </div>

                    <button 
                      onClick={() => onNavigateToMap(selectedParcelData.id)}
                      className="w-full py-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                    >
                      <MapPin className="w-5 h-5" />
                      View on Map
                    </button>
                  </div>
                </div>

                {/* Alerts for this parcel */}
                {selectedParcelAlerts.length > 0 && (
                  <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Alerts ({selectedParcelAlerts.length})</h3>
                    <div className="space-y-2">
                      {selectedParcelAlerts.map(alert => (
                        <div key={alert.id} className={`p-3 rounded-lg border ${
                          alert.status === 'pending' ? 'bg-yellow-500/10 border-yellow-500/30' :
                          alert.status === 'approved' ? 'bg-green-500/10 border-green-500/30' :
                          'bg-red-500/10 border-red-500/30'
                        }`}>
                          <div className="flex items-center justify-between">
                            <span className="text-white font-medium text-sm">{alert.title}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              alert.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                              alert.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>{alert.status}</span>
                          </div>
                          <p className="text-gray-400 text-xs mt-1">{alert.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Invoices for this parcel */}
                {selectedParcelInvoices.length > 0 && (
                  <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Invoices ({selectedParcelInvoices.length})</h3>
                    <div className="space-y-2">
                      {selectedParcelInvoices.map(inv => (
                        <div key={inv.id} className="p-3 rounded-lg bg-slate-700/30 border border-slate-600">
                          <div className="flex items-center justify-between">
                            <span className="text-white font-medium text-sm">{inv.type.toUpperCase()}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              inv.status === 'paid' ? 'bg-green-500/20 text-green-400' :
                              inv.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>{inv.status}</span>
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-white font-bold">₹{(inv.amount / 100000).toFixed(1)}L</span>
                            <span className="text-gray-400 text-xs">Due: {inv.dueDate}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-12 text-center">
                <Users className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                <p className="text-gray-400">Select an allottee to view details</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

