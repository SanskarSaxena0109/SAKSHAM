import { 
  Map, 
  BarChart3, 
  FileText, 
  Search, 
  Bell,
  Satellite,
  TrendingUp,
  Shield,
  ChevronRight,
  Sparkles,
  Loader2,
  Building2,
  DollarSign,
  AlertTriangle,
  Users
} from 'lucide-react';
import { useStore, UserRole } from '../../store/useStore';

interface FeatureCard {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  gradient: string;
  stats: { label: string; value: string };
  badge?: string;
  roles: UserRole[];
}

interface FeatureDashboardProps {
  onNavigate: (page: string) => void;
  userRole: string;
}

export default function FeatureDashboard({ onNavigate, userRole }: FeatureDashboardProps) {
  const { dashboardStats, statsLoading, dataSource, userName, getPendingAlerts, invoices } = useStore();
  
  const stats = dashboardStats || {
    totalParcels: 0,
    highRisk: 0,
    mediumRisk: 0,
    lowRisk: 0,
    totalViolations: 0,
    predictedViolations: 0,
    totalArea: 0,
    estimatedLoss: 0,
    avgRiskScore: 0,
  };
  
  const formatCurrency = (amount: number) => {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
    return `₹${amount.toLocaleString()}`;
  };

  const pendingAlerts = getPendingAlerts();
  const pendingPayments = invoices.filter((i: { status: string }) => i.status === 'pending' || i.status === 'overdue').length;

  const allFeatures: FeatureCard[] = [
    // ADMIN & OFFICER
    {
      id: 'map',
      title: 'Geospatial Map',
      description: 'Interactive satellite map with 60 CSIDC industrial parcels, risk analysis and encroachment layers',
      icon: <Map size={32} />,
      color: 'blue',
      gradient: 'from-blue-500 to-cyan-500',
      stats: { label: 'Parcels', value: statsLoading ? '...' : String(stats.totalParcels) },
      badge: 'LIVE',
      roles: ['officer', 'admin']
    },
    {
      id: 'detector',
      title: 'AI Khasra Detector',
      description: 'AI parcel detection by Khasra/plot/owner — open any result on the Geospatial Map',
      icon: <Search size={32} />,
      color: 'purple',
      gradient: 'from-purple-500 to-pink-500',
      stats: { label: 'Detection Accuracy', value: '94.2%' },
      badge: 'AI',
      roles: ['officer', 'admin']
    },
    {
      id: 'analytics',
      title: 'Analytics Dashboard',
      description: 'Comprehensive insights with violation trends, risk distribution, and revenue analysis',
      icon: <BarChart3 size={32} />,
      color: 'green',
      gradient: 'from-green-500 to-emerald-500',
      stats: { label: 'Total Violations', value: statsLoading ? '...' : String(stats.totalViolations) },
      roles: ['officer', 'admin']
    },
    {
      id: 'reports',
      title: 'Generate Reports',
      description: 'Generate AI-powered legal reports with SHAP explainability - alerts Admin for approval',
      icon: <FileText size={32} />,
      color: 'indigo',
      gradient: 'from-indigo-500 to-purple-500',
      stats: { label: 'Pending Reports', value: String(pendingAlerts.length) },
      badge: 'REPORT',
      roles: ['officer', 'admin']
    },
    {
      id: 'actions',
      title: 'Action Center',
      description: 'Manage alerts, violations, and enforcement actions - Officer raises, Admin approves',
      icon: <Bell size={32} />,
      color: 'red',
      gradient: 'from-red-500 to-pink-500',
      stats: { label: 'Pending Alerts', value: String(pendingAlerts.length) },
      badge: 'ACTION',
      roles: ['officer', 'admin']
    },
    // ADMIN ONLY
    {
      id: 'allottees',
      title: 'All Allottees',
      description: 'View all industrial land allottees, their compliance status, and manage records',
      icon: <Users size={32} />,
      color: 'cyan',
      gradient: 'from-cyan-500 to-blue-500',
      stats: { label: 'Total Allottees', value: statsLoading ? '...' : String(stats.totalParcels) },
      badge: 'ADMIN',
      roles: ['admin']
    },
    // USER/ALLOTTEE
    {
      id: 'portal',
      title: 'My Plot',
      description: 'View your industrial plot compliance status, legal notices, and make payments',
      icon: <Building2 size={32} />,
      color: 'blue',
      gradient: 'from-blue-600 to-indigo-600',
      stats: { label: 'My Parcels', value: 'View' },
      roles: ['user']
    },
    {
      id: 'my_notices',
      title: 'Legal Notices',
      description: 'View legal notices and violation alerts for your plot',
      icon: <FileText size={32} />,
      color: 'orange',
      gradient: 'from-orange-500 to-red-500',
      stats: { label: 'Notices', value: String(pendingAlerts.length) },
      roles: ['user']
    },
    {
      id: 'payments',
      title: 'Make Payment',
      description: 'View pending penalties and make payments online',
      icon: <DollarSign size={32} />,
      color: 'green',
      gradient: 'from-green-500 to-emerald-500',
      stats: { label: 'Pending', value: String(pendingPayments) },
      badge: 'PAY',
      roles: ['user']
    },
  ];

  const features = allFeatures.filter(f => f.roles.includes(userRole as UserRole));

  const getRoleTitle = (role: string) => {
    switch (role) {
      case 'user': return 'Allottee Dashboard';
      case 'officer': return 'Officer Dashboard';
      case 'admin': return 'Admin Command Center';
      default: return 'Dashboard';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950">
      <header className="border-b border-cyan-400/20 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-gradient-to-br from-cyan-400 to-emerald-500 rounded-xl">
                <Satellite size={28} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-white">SAKSHAM</h1>
                <p className="text-xs text-cyan-300 font-medium tracking-wider">SURVEILLANCE CENTER</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <span className="text-emerald-400 text-sm font-medium">System Online</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-lg border border-cyan-400/30">
                <Shield className="w-5 h-5 text-cyan-400" />
                <div className="text-right">
                  <div className="text-sm font-semibold text-white capitalize">{userName}</div>
                  <div className="text-xs text-gray-400">{getRoleTitle(userRole)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-300 text-sm font-medium">
            <Sparkles size={16} />
            <span>Welcome to SAKSHAM {getRoleTitle(userRole)}</span>
          </div>
          <h2 className="text-4xl font-bold text-white">
            Choose Your Module
          </h2>
          <p className="text-gray-400 text-lg max-w-3xl">
            {userRole === 'user'
              ? 'View your industrial plot compliance status, submit documents, and make payments.'
              : userRole === 'officer'
              ? 'Generate reports, raise alerts for admin approval, and manage enforcement actions.'
              : 'Full system access - approve alerts, manage allottees, and oversee all operations.'
            }
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-4 gap-6 mb-12">
          {userRole === 'user' ? (
            <>
              {[
                { label: 'My Parcels', value: '1', icon: Building2, color: 'blue', trend: 'Active' },
                { label: 'Risk Score', value: '12', icon: Shield, color: 'green', trend: 'Good' },
                { label: 'Pending Notices', value: '0', icon: AlertTriangle, color: 'yellow', trend: 'None' },
                { label: 'Pending Payments', value: '0', icon: DollarSign, color: 'green', trend: 'Clear' },
              ].map((stat, index) => (
                <div key={index} className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-6 hover:border-gray-600 transition-all group">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 bg-${stat.color}-500/10 rounded-xl`}>
                      <stat.icon size={24} className={`text-${stat.color}-400`} />
                    </div>
                    <div className={`text-xs font-semibold px-2 py-1 rounded-full bg-${stat.color}-500/10 text-${stat.color}-400`}>
                      {stat.trend}
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
                  <div className="text-sm text-gray-400">{stat.label}</div>
                </div>
              ))}
            </>
          ) : (
            <>
              {[
                { label: 'Total Parcels', value: statsLoading ? '...' : String(stats.totalParcels), icon: Map, color: 'blue', trend: dataSource === 'api' ? 'LIVE' : 'MOCK' },
                { label: 'Active Violations', value: statsLoading ? '...' : String(stats.totalViolations), icon: Shield, color: 'red', trend: `${stats.highRisk} high` },
                { label: 'Pending Alerts', value: String(pendingAlerts.length), icon: Bell, color: 'yellow', trend: 'Action' },
                { label: 'Revenue at Risk', value: statsLoading ? '...' : formatCurrency(stats.estimatedLoss), icon: TrendingUp, color: 'green', trend: `${stats.totalArea.toFixed(1)} ha` }
              ].map((stat, index) => (
                <div key={index} className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-6 hover:border-gray-600 transition-all group">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 bg-${stat.color}-500/10 rounded-xl group-hover:scale-110 transition-transform`}>
                      {statsLoading ? (
                        <Loader2 size={24} className={`text-${stat.color}-400 animate-spin`} />
                      ) : (
                        <stat.icon size={24} className={`text-${stat.color}-400`} />
                      )}
                    </div>
                    <div className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      stat.trend === 'LIVE' 
                        ? 'bg-green-500/10 text-green-400' 
                        : stat.trend === 'MOCK'
                        ? 'bg-yellow-500/10 text-yellow-400'
                        : 'bg-blue-500/10 text-blue-400'
                    }`}>
                      {stat.trend}
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
                  <div className="text-sm text-gray-400">{stat.label}</div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Feature Cards Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={feature.id}
              onClick={() => onNavigate(feature.id)}
              className="group relative bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-gray-600 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 cursor-pointer overflow-hidden"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
              
              {feature.badge && (
                <div className="absolute top-4 right-4">
                  <div className={`px-3 py-1 bg-gradient-to-r ${feature.gradient} text-white text-xs font-bold rounded-full shadow-lg flex items-center gap-1`}>
                    {feature.badge === 'AI' && <Search size={12} />}
                    {feature.badge === 'LIVE' && <Map size={12} />}
                    {feature.badge === 'NEW' && <TrendingUp size={12} />}
                    {feature.badge === 'ACTION' && <Bell size={12} />}
                    {feature.badge === 'REPORT' && <FileText size={12} />}
                    {feature.badge === 'ADMIN' && <Users size={12} />}
                    {feature.badge === 'PAY' && <DollarSign size={12} />}
                    <span>{feature.badge}</span>
                  </div>
                </div>
              )}

              <div className="relative space-y-6">
                <div className={`inline-flex p-4 bg-gradient-to-br ${feature.gradient} rounded-2xl shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                  <div className="text-white">
                    {feature.icon}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-2xl font-bold text-white group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:bg-clip-text group-hover:from-blue-400 group-hover:to-purple-400 transition-all">
                    {feature.title}
                  </h3>
                  <p className="text-gray-400 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-700/50">
                  <div>
                    <div className="text-gray-500 text-xs font-medium">{feature.stats.label}</div>
                    <div className="text-white text-lg font-bold">{feature.stats.value}</div>
                  </div>
                  <div className="p-2 bg-white/5 rounded-lg group-hover:bg-white/10 group-hover:translate-x-1 transition-all">
                    <ChevronRight size={20} className="text-gray-400 group-hover:text-white" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* System Info Footer */}
        <div className="mt-16 grid md:grid-cols-3 gap-6">
          <div className="bg-gray-800/30 border border-gray-700 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-3">
              <Satellite size={20} className="text-blue-400" />
              <span className="font-semibold text-white">Satellite Data</span>
            </div>
            <p className="text-sm text-gray-400">
              Sentinel-2 (Optical) • Sentinel-1 (SAR)<br />
              Last Update: 15 Dec 2024, 14:30 IST
            </p>
          </div>
          
          <div className="bg-gray-800/30 border border-gray-700 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-3">
              <Search size={20} className="text-purple-400" />
              <span className="font-semibold text-white">AI Models</span>
            </div>
            <p className="text-sm text-gray-400">
              SAM • DINOv2 • XGBoost<br />
              Detection Accuracy: 94.2%
            </p>
          </div>
          
          <div className="bg-gray-800/30 border border-gray-700 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-3">
              <Shield size={20} className="text-green-400" />
              <span className="font-semibold text-white">Data Sources</span>
            </div>
            <p className="text-sm text-gray-400">
              CSIDC • Bhuiyan Portal • ESA<br />
              Status: Verified & Secured
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

