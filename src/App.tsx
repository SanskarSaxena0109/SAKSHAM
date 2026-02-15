import { useState, useCallback, useEffect } from 'react';
import { SplashScreen } from './components/Splash/SplashScreen';
import ModernLoginPage from './components/Auth/ModernLoginPage';
import FeatureDashboard from './components/Dashboard/FeatureDashboard';
import MapPage from './pages/MapPage';
import DetectorPage from './pages/DetectorPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ReportsPage from './pages/ReportsPage';
import ActionCenterPage from './pages/ActionCenterPage';
import AllotteePortalPage from './pages/AllotteePortalPage';
import AdminAllotteesPage from './pages/AdminAllotteesPage';
import MyNoticesPage from './pages/MyNoticesPage';
import MakePaymentPage from './pages/MakePaymentPage';
import { useStore, UserRole } from './store/useStore';
import 'leaflet/dist/leaflet.css';

type PageType = 'dashboard' | 'map' | 'detector' | 'analytics' | 'reports' | 'actions' | 'portal' | 'valuation' | 'allottees' | 'my_notices' | 'payments';

const roleBasedPages: Record<UserRole, PageType[]> = {
  user: ['dashboard', 'portal', 'my_notices', 'payments'],
  officer: ['dashboard', 'map', 'detector', 'analytics', 'reports', 'actions'],
  admin: ['dashboard', 'map', 'detector', 'analytics', 'reports', 'actions', 'allottees'],
};

export function App() {
  const login = useStore(state => state.login);
  const logout = useStore(state => state.logout);
  const userRole = useStore(state => state.userRole);
  const isAuthenticated = useStore(state => state.isAuthenticated);
  const fetchParcelsFromAPI = useStore(state => state.fetchParcelsFromAPI);
  const getParcelById = useStore(state => state.getParcelById);
  const setSelectedParcel = useStore(state => state.setSelectedParcel);
  const setMapCenter = useStore(state => state.setMapCenter);
  const setMapZoom = useStore(state => state.setMapZoom);

  const [isEntryComplete, setIsEntryComplete] = useState(false);
  const [currentPage, setCurrentPage] = useState<PageType>('dashboard');

  useEffect(() => {
    fetchParcelsFromAPI();
  }, []);

  const handleSplashComplete = useCallback(() => {
    setIsEntryComplete(true);
  }, []);

  const handleLogin = async (credentials: { username: string; password: string; role: string }) => {
    await login(credentials.username, credentials.password);
    setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    logout();
    setCurrentPage('dashboard');
  };

  const handleNavigate = (page: string) => {
    const allowedPages = roleBasedPages[userRole];

    if (allowedPages.includes(page as PageType)) {
      setCurrentPage(page as PageType);
    } else {
      setCurrentPage('dashboard');
    }
  };

  const handleNavigateToMapFromAnalytics = (parcelId: string) => {
    const parcel = getParcelById(parcelId);
    if (parcel) {
      setSelectedParcel(parcel);
      setMapCenter(parcel.coordinates);
      setMapZoom(16);
    }
    setCurrentPage('map');
  };

  const handleBackToDashboard = () => {
    setCurrentPage('dashboard');
  };

  const handleNavigateToMap = useCallback((parcelId: string) => {
    const parcel = getParcelById(parcelId);
    if (parcel) {
      setSelectedParcel(parcel);
      setMapCenter(parcel.coordinates);
      setMapZoom(16);
    }
    setCurrentPage('map');
  }, [getParcelById, setSelectedParcel, setMapCenter, setMapZoom]);

  if (!isEntryComplete) {
    return (
      <SplashScreen
        onComplete={handleSplashComplete}
        videoSrc="/assets/splash.mp4.mp4"
        duration={8000}
      />
    );
  }

  if (!isAuthenticated) {
    return <ModernLoginPage onLogin={handleLogin} />;
  }

  if (currentPage === 'dashboard') {
    return (
      <div className="relative">
        <FeatureDashboard
          onNavigate={handleNavigate}
          userRole={userRole}
        />
        <button
          onClick={handleLogout}
          className="fixed bottom-6 right-6 px-6 py-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-semibold rounded-xl transition-all flex items-center gap-2 z-50 backdrop-blur-sm"
        >
          <span>Logout ({userRole})</span>
        </button>
      </div>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'map':
        return <MapPage onBack={handleBackToDashboard} />;
      case 'detector':
        return <DetectorPage onBack={handleBackToDashboard} onNavigateToMap={handleNavigateToMap} />;
      case 'analytics':
        return <AnalyticsPage onBack={handleBackToDashboard} onNavigateToMap={handleNavigateToMapFromAnalytics} />;
      case 'reports':
        return <ReportsPage onBack={handleBackToDashboard} />;
      case 'actions':
        return <ActionCenterPage onBack={handleBackToDashboard} />;
      case 'portal':
        return <AllotteePortalPage onBack={handleBackToDashboard} />;
      case 'allottees':
        return <AdminAllotteesPage onBack={handleBackToDashboard} onNavigateToMap={handleNavigateToMap} />;
      case 'my_notices':
        return <MyNoticesPage onBack={handleBackToDashboard} />;
      case 'payments':
        return <MakePaymentPage onBack={handleBackToDashboard} />;
      default:
        if (userRole === 'user') {
          return <AllotteePortalPage onBack={handleBackToDashboard} />;
        }
        return <FeatureDashboard onNavigate={handleNavigate} userRole={userRole} />;
    }
  };

  return (
    <div className="h-screen overflow-hidden">
      {renderPage()}
      <button
        onClick={handleLogout}
        className="fixed bottom-6 right-6 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-semibold rounded-lg transition-all z-50 backdrop-blur-sm"
      >
        Logout
      </button>
    </div>
  );
}

