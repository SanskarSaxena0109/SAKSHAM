import { useState } from 'react';
import { ArrowLeft, FileText, AlertTriangle, CheckCircle, Clock, Upload, MessageSquare, Building2, MapPin, TrendingUp } from 'lucide-react';
import { useStore } from '../store/useStore';
import { LandParcel } from '../data/cgLandRecords';

interface AllotteePortalPageProps {
  onBack: () => void;
}

export default function AllotteePortalPage({ onBack }: AllotteePortalPageProps) {
  const { userName, parcels, invoices, getAlertsByParcel } = useStore();
  const [selectedParcel, setSelectedParcel] = useState<LandParcel | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'dispute'>('overview');

  const userParcels = parcels.filter(p => 
    p.ownerName.toLowerCase().includes(userName.toLowerCase()) ||
    userName.toLowerCase().includes('user001') && p.id === 'CG-RPR-SLT-001'
  );

  const totalArea = userParcels.reduce((sum, p) => sum + p.areaSqMeters, 0);
  const totalRiskScore = userParcels.length > 0 
    ? userParcels.reduce((sum, p) => sum + p.riskScore, 0) / userParcels.length 
    : 0;
  const pendingInvoices = invoices.filter(i => i.status === 'pending' || i.status === 'overdue');

  const getRiskColor = (score: number) => {
    if (score >= 70) return 'text-red-500';
    if (score >= 30) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getRiskBg = (score: number) => {
    if (score >= 70) return 'bg-red-500/10 border-red-500/30';
    if (score >= 30) return 'bg-yellow-500/10 border-yellow-500/30';
    return 'bg-green-500/10 border-green-500/30';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="border-b border-white/10 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={onBack}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Allottee Portal</h1>
                <p className="text-xs text-blue-300">View your plot status and submit documents</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm font-semibold text-white">{userName}</div>
                <div className="text-xs text-green-400">Verified Allottee</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Your Industrial Plots</h2>
              {userParcels.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Building2 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>No plots found for your account</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {userParcels.map(parcel => (
                    <div 
                      key={parcel.id}
                      onClick={() => setSelectedParcel(parcel)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        selectedParcel?.id === parcel.id 
                          ? 'bg-blue-500/20 border-blue-500/40' 
                          : 'bg-slate-700/30 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <MapPin className="w-5 h-5 text-blue-400" />
                          <div>
                            <div className="font-semibold text-white">{parcel.plotNo}</div>
                            <div className="text-xs text-gray-400">{parcel.village}, {parcel.tehsil}</div>
                          </div>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-sm font-semibold ${getRiskBg(parcel.riskScore)} ${getRiskColor(parcel.riskScore)}`}>
                          Risk: {parcel.riskScore}
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <div className="text-gray-500">Area</div>
                          <div className="text-white font-medium">{parcel.areaSqMeters.toLocaleString()} sq.m</div>
                        </div>
                        <div>
                          <div className="text-gray-500">Usage</div>
                          <div className="text-white font-medium">{parcel.currentUsage}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">Status</div>
                          <div className={`font-medium ${parcel.violationType === 'none' ? 'text-green-400' : 'text-red-400'}`}>
                            {parcel.violationType === 'none' ? 'Compliant' : 'Violation'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedParcel && (
              <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white">{selectedParcel.plotNo} - Compliance Details</h3>
                  <div className="flex gap-2">
                    {(['overview', 'documents', 'dispute'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          activeTab === tab 
                            ? 'bg-blue-600 text-white' 
                            : 'bg-slate-700 text-gray-400 hover:text-white'
                        }`}
                      >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    {getAlertsByParcel(selectedParcel.id).length > 0 ? (
                      <div className="space-y-3">
                        {getAlertsByParcel(selectedParcel.id).map(alert => (
                          <div key={alert.id} className={`p-4 rounded-xl border ${getRiskBg(alert.severity === 'critical' ? 90 : alert.severity === 'high' ? 70 : 50)}`}>
                            <div className="flex items-center gap-2 mb-2">
                              <AlertTriangle className="w-5 h-5 text-yellow-500" />
                              <span className="font-semibold text-white">{alert.title}</span>
                            </div>
                            <p className="text-gray-400 text-sm">{alert.description}</p>
                            <div className="mt-2 text-xs text-gray-500">
                              Raised on: {new Date(alert.raisedAt).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 text-green-400 p-4 bg-green-500/10 rounded-xl border border-green-500/30">
                        <CheckCircle className="w-6 h-6" />
                        <span>Your plot is compliant with all regulations</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div className="bg-slate-700/30 rounded-xl p-4">
                        <div className="text-gray-400 text-sm mb-1">Approved Height</div>
                        <div className="text-white text-xl font-bold">{selectedParcel.approvedHeight}m</div>
                      </div>
                      <div className="bg-slate-700/30 rounded-xl p-4">
                        <div className="text-gray-400 text-sm mb-1">Detected Height</div>
                        <div className="text-white text-xl font-bold">{selectedParcel.detectedHeight}m</div>
                      </div>
                      <div className="bg-slate-700/30 rounded-xl p-4">
                        <div className="text-gray-400 text-sm mb-1">Approved Usage</div>
                        <div className="text-white text-sm font-medium">{selectedParcel.approvedUsage}</div>
                      </div>
                      <div className="bg-slate-700/30 rounded-xl p-4">
                        <div className="text-gray-400 text-sm mb-1">Current Usage</div>
                        <div className="text-white text-sm font-medium">{selectedParcel.currentUsage}</div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'documents' && (
                  <div className="space-y-4">
                    <div className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center">
                      <Upload className="w-12 h-12 mx-auto text-gray-500 mb-4" />
                      <p className="text-white font-medium mb-2">Upload Supporting Documents</p>
                      <p className="text-gray-400 text-sm mb-4">Upload building permits, compliance certificates, or other documents</p>
                      <button className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">
                        Choose Files
                      </button>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 p-3 bg-slate-700/30 rounded-lg">
                        <FileText className="w-5 h-5 text-blue-400" />
                        <span className="text-white flex-1">Building_Permit_2024.pdf</span>
                        <span className="text-green-400 text-sm">Uploaded</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'dispute' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-700/30 rounded-xl">
                      <div className="flex items-center gap-2 mb-3">
                        <MessageSquare className="w-5 h-5 text-blue-400" />
                        <span className="font-medium text-white">Submit Dispute or Query</span>
                      </div>
                      <textarea 
                        className="w-full bg-slate-800 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={4}
                        placeholder="Describe your dispute or query regarding your plot compliance..."
                      />
                      <button className="mt-3 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">
                        Submit Query
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Quick Stats</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-gray-400">
                    <Building2 className="w-4 h-4" />
                    <span>Total Plots</span>
                  </div>
                  <span className="text-white font-bold">{userParcels.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-gray-400">
                    <MapPin className="w-4 h-4" />
                    <span>Total Area</span>
                  </div>
                  <span className="text-white font-bold">{(totalArea / 10000).toFixed(2)} ha</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-gray-400">
                    <TrendingUp className="w-4 h-4" />
                    <span>Avg Risk Score</span>
                  </div>
                  <span className={`font-bold ${getRiskColor(totalRiskScore)}`}>{totalRiskScore.toFixed(0)}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Pending Payments</h3>
              {pendingInvoices.length === 0 ? (
                <div className="flex items-center gap-2 text-green-400">
                  <CheckCircle className="w-5 h-5" />
                  <span>No pending payments</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingInvoices.map(inv => (
                    <div key={inv.id} className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-white font-medium">{inv.type.toUpperCase()}</span>
                        <span className="text-yellow-400 font-bold">₹{(inv.amount / 100000).toFixed(1)}L</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-400">
                        <Clock className="w-3 h-3" />
                        <span>Due: {inv.dueDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-2">Need Help?</h3>
              <p className="text-gray-400 text-sm mb-4">
                Contact CSIDC support for any queries regarding your industrial plot.
              </p>
              <button className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">
                Contact Support
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

