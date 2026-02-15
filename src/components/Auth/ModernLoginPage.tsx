import { useState } from 'react';
import { Satellite, Shield, Lock, User, ChevronRight, Sparkles, Building2, Briefcase, Crown, FileText, AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';

interface LoginPageProps {
  onLogin: (credentials: { username: string; password: string; role: string }) => void;
}

export default function ModernLoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    setTimeout(() => {
      // Try login
      onLogin({ username, password, role });
      setIsLoading(false);
    }, 1000);
  };

  const demoLogin = (demoRole: string) => {
    const creds = {
      user: { username: 'user001', password: 'user123' },
      officer: { username: 'officer', password: 'officer123' },
      admin: { username: 'admin', password: 'admin123' }
    };
    setUsername(creds[demoRole as keyof typeof creds].username);
    setPassword(creds[demoRole as keyof typeof creds].password);
    setRole(demoRole);
    setError('');
    setTimeout(() => {
      onLogin({ username: creds[demoRole as keyof typeof creds].username, password: creds[demoRole as keyof typeof creds].password, role: demoRole });
    }, 500);
  };

  const roleFeatures = {
    user: [
      { icon: FileText, text: 'View compliance status' },
      { icon: CheckCircle, text: 'Submit documents' },
      { icon: AlertTriangle, text: 'View violation alerts' },
    ],
    officer: [
      { icon: AlertTriangle, text: 'Raise enforcement alerts' },
      { icon: FileText, text: 'Submit inspection reports' },
      { icon: Shield, text: 'Track case progress' },
    ],
    admin: [
      { icon: CheckCircle, text: 'Approve/reject alerts' },
      { icon: Briefcase, text: 'Case management' },
      { icon: Crown, text: 'Full system access' },
    ]
  };

  const currentFeatures = roleFeatures[role as keyof typeof roleFeatures];

  return (
    <div
      className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950"
    >
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-cyan-400/20 to-emerald-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-purple-500/15 to-pink-500/15 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-7xl grid lg:grid-cols-2 gap-12 items-center">
          
          <div className="text-white space-y-8 hidden lg:block">
            <div className="space-y-4 bg-slate-900/70 backdrop-blur-sm rounded-2xl p-4 border border-cyan-400/30 shadow-2xl shadow-cyan-500/10">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-br from-cyan-400 to-emerald-500 rounded-2xl shadow-2xl shadow-cyan-500/50">
                  <Satellite size={48} className="text-white" />
                </div>
                <div>
                  <h1 className="text-5xl font-black bg-gradient-to-r from-cyan-300 via-emerald-300 to-cyan-400 bg-clip-text text-transparent">
                    SAKSHAM
                  </h1>
                  <p className="text-sm text-cyan-300 font-medium tracking-wider">SATELLITE & AI-KHASRA SURVEILLANCE</p>
                </div>
              </div>
            </div>

            <div className="space-y-6 bg-slate-900/70 backdrop-blur-sm rounded-2xl p-6 border border-emerald-400/30 shadow-2xl shadow-emerald-500/10">
              <div>
                <h2 className="text-3xl font-bold leading-tight">
                  The Future of<br />
                  <span className="bg-gradient-to-r from-emerald-300 to-cyan-300 bg-clip-text text-transparent">
                    Land Governance
                  </span>
                </h2>
              </div>

              <p className="text-emerald-100 text-lg leading-relaxed">
                AI-powered platform with role-based access for industrial allottees,
                enforcement officers, and administrators.
              </p>

              <div className="space-y-3 pt-4">
                {currentFeatures.map((feature, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 text-emerald-100 bg-slate-800/50 p-3 rounded-lg border border-emerald-400/30 hover:border-emerald-300/60 transition-colors"
                  >
                    <feature.icon size={20} className="text-cyan-400" />
                    <span className="text-sm">{feature.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-cyan-300 pt-4 bg-slate-900/70 backdrop-blur-sm rounded-lg p-3 border border-cyan-400/30 shadow-md shadow-cyan-500/20">
              <Shield size={16} />
              <span>Secured by Government of Chhattisgarh</span>
            </div>
          </div>

          <div className="w-full max-w-md">
            <div className="bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-cyan-400/40 shadow-2xl shadow-cyan-500/20 p-8 space-y-6">

              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 rounded-full text-cyan-300 text-sm font-medium mb-4 border border-cyan-400/30">
                  <Sparkles size={16} />
                  <span>
                    {role === 'user' ? 'Allottee Portal' : role === 'officer' ? 'Officer Portal' : 'Admin Command Center'}
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-cyan-300">Welcome Back</h3>
                <p className="text-emerald-200 text-sm">Sign in to access your dashboard</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-cyan-300">Select Role</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'user', label: 'User', icon: Building2 },
                      { id: 'officer', label: 'Officer', icon: Briefcase },
                      { id: 'admin', label: 'Admin', icon: Crown }
                    ].map(r => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRole(r.id)}
                        className={`py-3 px-2 rounded-xl text-sm font-semibold transition-all flex flex-col items-center gap-1 ${
                          role === r.id
                            ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-white shadow-lg shadow-cyan-500/50'
                            : 'bg-white/10 text-cyan-300 hover:bg-white/20 border border-cyan-400/30'
                        }`}
                      >
                        <r.icon size={18} />
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-cyan-300">
                    {role === 'user' ? 'Allottee ID / Company Name' : role === 'officer' ? 'Employee ID' : 'Administrator ID'}
                  </label>
                  <div className="relative">
                    <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-800/60 border border-cyan-400/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition-all"
                      placeholder={role === 'user' ? 'Enter allottee/company name' : role === 'officer' ? 'Enter employee ID' : 'Enter admin ID'}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-cyan-300">Password</label>
                  <div className="relative">
                    <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400/70" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-800/60 border border-cyan-400/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition-all"
                      placeholder="Enter your password"
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-red-300 bg-red-500/10 border border-red-400/50 rounded-lg p-3">
                    <AlertCircle size={18} />
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-4 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed border border-cyan-400/50"
                >
                  {isLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Login as {role === 'user' ? 'Allottee' : role === 'officer' ? 'Officer' : 'Admin'}</span>
                      <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-cyan-400/30"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-transparent text-cyan-300">Quick Demo Access</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { role: 'user', label: 'User', icon: Building2 },
                  { role: 'officer', label: 'Officer', icon: Briefcase },
                  { role: 'admin', label: 'Admin', icon: Crown }
                ].map((demo) => (
                  <button
                    key={demo.role}
                    type="button"
                    onClick={() => demoLogin(demo.role)}
                    className="px-3 py-2.5 bg-white/10 hover:bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-xs font-medium rounded-lg transition-all hover:scale-105 flex flex-col items-center gap-1"
                  >
                    <demo.icon size={16} />
                    {demo.label}
                  </button>
                ))}
              </div>

              <div className="text-center text-xs text-gray-400 pt-2">
                Protected by NIC (National Informatics Centre)
              </div>
            </div>
          </div>

        </div>
      </div>

      <div className="absolute bottom-4 left-0 right-0 text-center text-gray-500 text-xs z-20">
        © 2024 SAKSHAM • Government of Chhattisgarh • All Rights Reserved
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        
        @keyframes float-delayed {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-30px); }
        }

        .animate-float {
          animation: float 6s ease-in-out infinite;
        }

        .animate-float-delayed {
          animation: float-delayed 8s ease-in-out infinite;
        }

        .delay-1000 {
          animation-delay: 1s;
        }
      `}</style>
    </div>
  );
}

