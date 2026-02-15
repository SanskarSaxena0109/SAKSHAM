import React, { useState } from 'react';
import { Shield, Lock, User, AlertCircle, Eye, EyeOff, Building2, Briefcase, Crown, Satellite } from 'lucide-react';

interface LoginPageProps {
  onLogin: (credentials: { username: string; password: string; role: string }) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'user'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    setTimeout(() => {
      const validCredentials = [
        { username: 'user001', password: 'user123', role: 'user', name: 'Jindal Steel Works' },
        { username: 'user002', password: 'user123', role: 'user', name: 'Rajesh Kumar Agarwal' },
        { username: 'officer', password: 'officer123', role: 'officer', name: 'Officer Raj' },
        { username: 'admin', password: 'admin123', role: 'admin', name: 'Administrator' },
      ];

      const isValid = validCredentials.some(
        cred => cred.username === formData.username && cred.password === formData.password
      );

      if (isValid) {
        const user = validCredentials.find(
          cred => cred.username === formData.username && cred.password === formData.password
        );
        onLogin({ ...formData, username: user?.name || formData.username });
      } else {
        setError('Invalid credentials. Try the demo credentials below.');
      }
      setLoading(false);
    }, 800);
  };

  const roleInfo = {
    user: {
      title: 'Allottee Portal',
      description: 'Industrial plot owners can view compliance status, submit documents, and track their plot details',
      icon: <Building2 size={20} />,
      color: 'blue'
    },
    officer: {
      title: 'Officer Dashboard',
      description: 'CSIDC officers can raise alerts, submit reports, and manage enforcement actions (requires admin approval)',
      icon: <Briefcase size={20} />,
      color: 'green'
    },
    admin: {
      title: 'Admin Command Center',
      description: 'Full system access with approval authority, case management, and system configuration',
      icon: <Crown size={20} />,
      color: 'purple'
    }
  };

  const currentRoleInfo = roleInfo[formData.role as keyof typeof roleInfo];

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden">
      {/* Satellite Imagery Background with Blur */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url('/api/placeholder/1920/1080')`,
          filter: 'blur(8px) brightness(0.4)',
          transform: 'scale(1.1)'
        }}
      ></div>

      {/* Dark Overlay for Better Contrast */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900/80 via-emerald-900/70 to-purple-900/80"></div>

      {/* Animated SAKSHAM Gradient Overlay */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-4000"></div>
      </div>

      {/* Floating Satellites Animation */}
      <div className="absolute inset-0 overflow-hidden opacity-10">
        <Satellite className="absolute top-20 left-20 w-16 h-16 text-emerald-300 animate-float" />
        <Satellite className="absolute top-40 right-32 w-12 h-12 text-cyan-300 animate-float animation-delay-2000" />
        <Satellite className="absolute bottom-32 left-1/3 w-14 h-14 text-purple-300 animate-float animation-delay-4000" />
      </div>

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Header Section */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-28 h-28 bg-gradient-to-br from-emerald-400 to-cyan-400 rounded-full mb-6 shadow-2xl border-4 border-white/30 backdrop-blur-sm glow-saksham animate-pulse-slow">
            <Shield className="w-16 h-16 text-white drop-shadow-2xl" />
          </div>
          <h1 className="text-6xl font-black text-white mb-3 tracking-tight drop-shadow-2xl">
            <span className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-purple-300 bg-clip-text text-transparent filter drop-shadow-lg">
              SAKSHAM
            </span>
          </h1>
          <p className="text-emerald-100 text-lg font-bold drop-shadow-2xl px-4">
            Satellite and AI-powered Khasra Surveillance
          </p>
          <p className="text-cyan-100 text-base mt-1 drop-shadow-2xl font-semibold">
            Hazard Assessment Module
          </p>
          <p className="text-purple-100 text-sm mt-2 drop-shadow-xl font-medium">
            Chhattisgarh State Industrial Development Corporation
          </p>
        </div>

        {/* Enhanced Glassmorphism Login Card */}
        <div className="bg-slate-900/40 backdrop-blur-2xl rounded-3xl shadow-2xl border-2 border-white/30 p-8 glow-saksham">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white drop-shadow-lg">Secure Login</h2>
            <p className="text-emerald-100 text-sm mt-1 font-medium">Select your role and enter credentials</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 backdrop-blur-sm border border-red-400/30 rounded-lg flex items-center gap-2 text-red-100">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Role Selector */}
            <div>
              <label className="block text-sm font-semibold text-white mb-3 drop-shadow-md">
                Select Login Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'user', label: 'User', icon: Building2 },
                  { id: 'officer', label: 'Officer', icon: Briefcase },
                  { id: 'admin', label: 'Admin', icon: Crown }
                ].map(role => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, role: role.id })}
                    className={`py-3 px-2 rounded-xl text-sm font-semibold transition-all flex flex-col items-center gap-1 ${formData.role === role.id
                      ? 'bg-gradient-to-br from-emerald-500 via-cyan-500 to-purple-600 text-white shadow-lg glow-green scale-105'
                      : 'bg-white/10 backdrop-blur-sm text-white/70 hover:bg-white/20 hover:text-white border border-white/10'
                      }`}
                  >
                    <role.icon size={18} />
                    {role.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Role Info Card */}
            <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold mb-1">
                {currentRoleInfo.icon}
                <span>{currentRoleInfo.title}</span>
              </div>
              <p className="text-xs text-white/70">{currentRoleInfo.description}</p>
            </div>

            {/* Username Input */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-white mb-2 drop-shadow-md">
                {formData.role === 'user' ? 'Allottee ID / Company Name' :
                  formData.role === 'officer' ? 'Employee ID' : 'Administrator ID'}
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-emerald-300 w-5 h-5" />
                <input
                  id="username"
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-white/50 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 outline-none transition-all"
                  placeholder={formData.role === 'user' ? 'Enter allottee/company name' :
                    formData.role === 'officer' ? 'Enter employee ID' : 'Enter admin ID'}
                  required
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white mb-2 drop-shadow-md">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-cyan-300 w-5 h-5" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full pl-10 pr-12 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-white/50 focus:ring-2 focus:ring-cyan-400 focus:border-cyan-400 outline-none transition-all"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/50 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input type="checkbox" className="w-4 h-4 text-emerald-500 bg-white/10 border-white/20 rounded focus:ring-emerald-400" />
                <span className="ml-2 text-sm text-white/80">Remember me</span>
              </label>
              <a href="#" className="text-sm text-emerald-300 hover:text-emerald-200 font-medium transition-colors">
                Forgot password?
              </a>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-emerald-500 via-cyan-500 to-purple-600 text-white py-4 rounded-xl font-bold hover:from-emerald-600 hover:via-cyan-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-2xl hover:shadow-emerald-500/50 hover:scale-105 glow-saksham"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Authenticating...
                </span>
              ) : (
                `Login as ${formData.role === 'user' ? 'Allottee' : formData.role === 'officer' ? 'Officer' : 'Administrator'}`
              )}
            </button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6 p-4 bg-gradient-to-r from-emerald-500/20 via-cyan-500/20 to-purple-500/20 backdrop-blur-sm rounded-xl border border-white/20">
            <p className="text-xs font-bold text-emerald-200 mb-3">Demo Credentials:</p>
            <div className="grid grid-cols-1 gap-2 text-xs text-white/90">
              <div className="flex items-center gap-2">
                <Building2 size={14} className="text-emerald-300" />
                <span><strong>User:</strong> user001 / user123</span>
              </div>
              <div className="flex items-center gap-2">
                <Briefcase size={14} className="text-cyan-300" />
                <span><strong>Officer:</strong> officer / officer123</span>
              </div>
              <div className="flex items-center gap-2">
                <Crown size={14} className="text-purple-300" />
                <span><strong>Admin:</strong> admin / admin123</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 text-center text-xs text-white/60">
            <p>Secured by 256-bit AES Encryption</p>
            <p className="mt-1">© 2024 Government of Chhattisgarh. All rights reserved.</p>
          </div>
        </div>

        {/* Support Info */}
        <div className="mt-6 text-center">
          <p className="text-emerald-200 text-sm drop-shadow-lg">
            Need assistance? Contact IT Support: <span className="text-white font-bold">+91 771 234 5678</span>
          </p>
        </div>

        {/* Stats */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/20">
            <div className="text-2xl font-bold text-emerald-300 drop-shadow-lg">50K+</div>
            <div className="text-xs text-white/70 mt-1">Parcels</div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/20">
            <div className="text-2xl font-bold text-cyan-300 drop-shadow-lg">₹12Cr</div>
            <div className="text-xs text-white/70 mt-1">Protected</div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/20">
            <div className="text-2xl font-bold text-purple-300 drop-shadow-lg">98%</div>
            <div className="text-xs text-white/70 mt-1">Accuracy</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

