import { ArrowLeft, FileText, AlertTriangle, CheckCircle, Download, Eye } from 'lucide-react';
import { useStore } from '../store/useStore';

interface MyNoticesPageProps {
  onBack: () => void;
}

export default function MyNoticesPage({ onBack }: MyNoticesPageProps) {
  const { parcels, alerts } = useStore();

  // For demo, get first parcel as user's parcel
  const userParcel = parcels[0];
  const userAlerts = alerts.filter(a => a.parcelId === userParcel?.id);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'high': return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      default: return 'text-green-400 bg-green-500/10 border-green-500/30';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-400 bg-yellow-500/10';
      case 'approved': return 'text-green-400 bg-green-500/10';
      case 'rejected': return 'text-red-400 bg-red-500/10';
      default: return 'text-gray-400 bg-gray-500/10';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="border-b border-white/10 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div className="p-2 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">My Legal Notices</h1>
                <p className="text-xs text-orange-300">View violation alerts and legal notices for your plot</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {userParcel && (
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-bold text-white mb-2">Your Plot: {userParcel.plotNo}</h2>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="text-gray-400 text-xs">Khasra No.</div>
                <div className="text-white">{userParcel.khasraNo}</div>
              </div>
              <div>
                <div className="text-gray-400 text-xs">Location</div>
                <div className="text-white">{userParcel.village}, {userParcel.tehsil}</div>
              </div>
              <div>
                <div className="text-gray-400 text-xs">Area</div>
                <div className="text-white">{userParcel.areaSqMeters.toLocaleString()} sq.m</div>
              </div>
            </div>
          </div>
        )}

        <h3 className="text-xl font-bold text-white mb-4">Notices & Alerts ({userAlerts.length})</h3>

        {userAlerts.length === 0 ? (
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-12 text-center">
            <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
            <p className="text-xl font-bold text-white mb-2">No Active Notices</p>
            <p className="text-gray-400">Your plot is compliant with all regulations</p>
          </div>
        ) : (
          <div className="space-y-4">
            {userAlerts.map(alert => (
              <div key={alert.id} className={`p-6 rounded-2xl border ${getSeverityColor(alert.severity)}`}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className="w-5 h-5" />
                      <h3 className="text-lg font-bold text-white">{alert.title}</h3>
                    </div>
                    <p className="text-gray-300">{alert.description}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(alert.status)}`}>
                    {alert.status.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-slate-800/50 rounded-lg p-3">
                    <div className="text-gray-400 text-xs">Severity</div>
                    <div className="text-white font-medium capitalize">{alert.severity}</div>
                  </div>
                  <div className="bg-slate-800/50 rounded-lg p-3">
                    <div className="text-gray-400 text-xs">Raised On</div>
                    <div className="text-white font-medium">{new Date(alert.raisedAt).toLocaleDateString()}</div>
                  </div>
                </div>

                {alert.financialImpact && (
                  <div className="bg-slate-800/50 rounded-lg p-3 mb-4">
                    <div className="text-gray-400 text-xs">Potential Financial Impact</div>
                    <div className="text-red-400 font-bold text-xl">₹{(alert.financialImpact / 100000).toFixed(1)} Lakhs</div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center justify-center gap-2">
                    <Eye className="w-4 h-4" />
                    View Details
                  </button>
                  <button className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium flex items-center justify-center gap-2">
                    <Download className="w-4 h-4" />
                    Download Notice
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

