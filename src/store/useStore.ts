import { create } from 'zustand';
import { LandParcel, ALL_PARCELS, SHAP_EXPLANATIONS, TIME_SERIES, GRAPH_EDGES, TimeSeriesData, SHAPExplanation, GraphEdge } from '../data/cgLandRecords';
import { fullApi, Notification } from '../services/fullApi';

export type UserRole = 'user' | 'officer' | 'admin';

export interface AlertItem {
  id: string;
  parcelId: string;
  type: 'violation' | 'payment' | 'compliance' | 'encroachment' | 'height' | 'usage' | 'multiple';
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'pending' | 'approved' | 'rejected' | 'resolved';
  title: string;
  description: string;
  raisedBy: string;
  raisedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  priority: number;
  financialImpact?: number;
}

export interface CaseItem {
  id: string;
  parcelId: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'pending_approval' | 'closed';
  priority: 'critical' | 'high' | 'medium' | 'low';
  assignedTo?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  documents: { name: string; url: string; uploadedAt: string }[];
  notes: { text: string; author: string; timestamp: string }[];
}

export interface InvoiceItem {
  id: string;
  parcelId: string;
  type: 'penalty' | 'lease' | 'fee';
  amount: number;
  status: 'draft' | 'pending' | 'paid' | 'overdue';
  dueDate: string;
  generatedAt: string;
  description: string;
}

export interface FeedbackItem {
  id: string;
  parcelId: string;
  alertId: string;
  feedback: 'confirmed' | 'false_positive' | 'needs_more_info';
  comments?: string;
  officerName: string;
  timestamp: string;
}

export interface UnderutilizedLand {
  id: string;
  parcelId: string;
  khasraNo: string;
  plotNo: string;
  ownerName: string;
  areaSqMeters: number;
  currentUsage: string;
  potentialUsage: string;
  estimatedValue: number;
  monthlyRevenuePotential: number;
  reason: string;
}

export interface RiskPrediction {
  parcelId: string;
  currentScore: number;
  predictedScore30Days: number;
  predictedScore90Days: number;
  factors: { name: string; impact: number; direction: 'positive' | 'negative' }[];
  monitoringFrequency: 'weekly' | 'biweekly' | 'monthly' | 'quarterly';
}

interface FilterState {
  district: string;
  riskLevel: 'all' | 'high' | 'medium' | 'low';
  violationType: string;
  searchQuery: string;
}

interface DashboardStats {
  totalParcels: number;
  highRisk: number;
  mediumRisk: number;
  lowRisk: number;
  totalViolations: number;
  predictedViolations: number;
  totalArea: number;
  estimatedLoss: number;
  avgRiskScore: number;
}

interface AppState {
  userRole: UserRole;
  userName: string;
  userId: string;
  isAuthenticated: boolean;

  parcels: LandParcel[];
  filteredParcels: LandParcel[];
  selectedParcel: LandParcel | null;
  graphEdges: GraphEdge[];
  dataSource: 'api' | 'mock';
  dashboardStats: DashboardStats | null;

  mapCenter: [number, number];
  mapZoom: number;
  activeLayer: 'satellite' | 'risk' | 'change' | 'ndvi';
  showSidebar: boolean;
  activeTab: 'map' | 'analytics' | 'reports' | 'network' | 'detector' | 'actions' | 'portal' | 'valuation' | 'cases' | 'feedback';
  isLoading: boolean;
  statsLoading: boolean;

  filters: FilterState;
  selectedDate: string;
  availableDates: string[];

  alerts: AlertItem[];
  cases: CaseItem[];
  invoices: InvoiceItem[];
  feedbacks: FeedbackItem[];
  underutilizedLands: UnderutilizedLand[];
  riskPredictions: RiskPrediction[];
  notifications: Notification[];
  unreadCount: number;

  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;

  setUserRole: (role: UserRole) => void;
  setUserName: (name: string) => void;
  setUserId: (id: string) => void;
  setSelectedParcel: (parcel: LandParcel | null) => void;
  setMapCenter: (center: [number, number]) => void;
  setMapZoom: (zoom: number) => void;
  setActiveLayer: (layer: 'satellite' | 'risk' | 'change' | 'ndvi') => void;
  setShowSidebar: (show: boolean) => void;
  setActiveTab: (tab: 'map' | 'analytics' | 'reports' | 'network' | 'detector' | 'actions' | 'portal' | 'valuation' | 'cases' | 'feedback') => void;
  setFilters: (filters: Partial<FilterState>) => void;
  setSelectedDate: (date: string) => void;
  searchParcels: (query: string) => void;

  fetchParcelsFromAPI: () => Promise<void>;
  fetchStatsFromAPI: () => Promise<void>;
  fetchAlerts: () => Promise<void>;
  fetchCases: () => Promise<void>;
  fetchNotifications: () => Promise<void>;
  fetchInvoices: () => Promise<void>;
  fetchUnderutilizedLands: () => Promise<void>;

  addAlert: (alert: Omit<AlertItem, 'id' | 'raisedAt' | 'status'>) => Promise<void>;
  updateAlertStatus: (alertId: string, status: AlertItem['status'], approverName?: string) => Promise<void>;
  getAlertsByParcel: (parcelId: string) => AlertItem[];
  getPendingAlerts: () => AlertItem[];
  getApprovedAlerts: () => AlertItem[];

  addCase: (caseData: Omit<CaseItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateCaseStatus: (caseId: string, status: CaseItem['status']) => Promise<void>;
  addCaseNote: (caseId: string, note: string, author: string) => Promise<void>;

  generateInvoice: (parcelId: string, type: InvoiceItem['type'], amount: number, description: string) => Promise<void>;

  addFeedback: (feedback: Omit<FeedbackItem, 'id' | 'timestamp'>) => Promise<void>;

  markNotificationRead: (notificationId: string) => Promise<void>;

  getParcelById: (id: string) => LandParcel | undefined;
  getShapExplanations: (parcelId: string) => SHAPExplanation[];
  getTimeSeries: (parcelId: string) => TimeSeriesData[];
  getConnectedParcels: (parcelId: string) => { parcel: LandParcel; relationship: string }[];
  getHighRiskParcels: () => LandParcel[];
  getStatistics: () => DashboardStats;
  getRiskPrediction: (parcelId: string) => RiskPrediction | undefined;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

const initialAlerts: AlertItem[] = [
  {
    id: 'ALT-001',
    parcelId: 'CG-RPR-SLT-002',
    type: 'multiple',
    severity: 'critical',
    status: 'pending',
    title: 'Multiple Violations Detected',
    description: 'Height violation (14m vs 10m approved) + unauthorized usage detected',
    raisedBy: 'Officer Raj',
    raisedAt: '2024-12-10T09:30:00Z',
    priority: 95,
    financialImpact: 2500000,
  },
  {
    id: 'ALT-002',
    parcelId: 'CG-RPR-SLT-004',
    type: 'height',
    severity: 'critical',
    status: 'approved',
    title: 'Illegal Floor Construction',
    description: 'Additional unauthorized floor detected, height exceeded by 6m',
    raisedBy: 'Officer Raj',
    raisedAt: '2024-12-08T14:15:00Z',
    approvedBy: 'Administrator',
    approvedAt: '2024-12-09T10:00:00Z',
    priority: 98,
    financialImpact: 5000000,
  },
];

const initialCases: CaseItem[] = [
  {
    id: 'CASE-001',
    parcelId: 'CG-RPR-SLT-004',
    title: 'Illegal Construction - Mahendra Auto Parts',
    description: 'Unauthorized additional floor construction exceeding approved height',
    status: 'in_progress',
    priority: 'critical',
    assignedTo: 'Officer Raj',
    createdBy: 'Administrator',
    createdAt: '2024-12-09T10:00:00Z',
    updatedAt: '2024-12-11T15:30:00Z',
    documents: [],
    notes: [
      { text: 'Site inspection completed', author: 'Officer Raj', timestamp: '2024-12-10T14:00:00Z' },
      { text: 'Photo evidence attached', author: 'Officer Raj', timestamp: '2024-12-10T14:30:00Z' },
    ],
  },
];

const initialInvoices: InvoiceItem[] = [
  {
    id: 'INV-001',
    parcelId: 'CG-RPR-SLT-002',
    type: 'penalty',
    amount: 500000,
    status: 'pending',
    dueDate: '2026-02-28',
    generatedAt: '2026-01-15T09:30:00Z',
    description: 'Penalty for unauthorized usage change and height violation',
  },
  {
    id: 'INV-002',
    parcelId: 'CG-RPR-SLT-004',
    type: 'penalty',
    amount: 1500000,
    status: 'overdue',
    dueDate: '2026-01-30',
    generatedAt: '2025-12-01T10:00:00Z',
    description: 'Penalty for illegal construction and non-compliance',
  },
  {
    id: 'INV-003',
    parcelId: 'CG-RPR-SLT-001',
    type: 'lease',
    amount: 250000,
    status: 'pending',
    dueDate: '2026-03-15',
    generatedAt: '2026-02-01T10:00:00Z',
    description: 'Q1 2026 Lease Rent',
  },
  {
    id: 'INV-004',
    parcelId: 'CG-RPR-SLT-003',
    type: 'fee',
    amount: 75000,
    status: 'pending',
    dueDate: '2026-02-20',
    generatedAt: '2026-02-05T10:00:00Z',
    description: 'Annual Maintenance Fee',
  },
];

const initialUnderutilized: UnderutilizedLand[] = [
  {
    id: 'UTIL-001',
    parcelId: 'CG-RPR-SLT-003',
    khasraNo: '144/3',
    plotNo: 'A-3',
    ownerName: 'CG State Industries Corp',
    areaSqMeters: 30000,
    currentUsage: 'Vacant Storage',
    potentialUsage: 'MSME Incubation Center',
    estimatedValue: 75000000,
    monthlyRevenuePotential: 2500000,
    reason: 'Land has been vacant for 18+ months with no development',
  },
  {
    id: 'UTIL-002',
    parcelId: 'CG-RPR-SLT-005',
    khasraNo: '201/1',
    plotNo: 'B-7',
    ownerName: 'Bhor Industries Ltd',
    areaSqMeters: 15000,
    currentUsage: 'Partial Usage',
    potentialUsage: 'Warehousing Hub',
    estimatedValue: 45000000,
    monthlyRevenuePotential: 1800000,
    reason: 'Only 40% of land utilized, remaining area unused for 24+ months',
  },
  {
    id: 'UTIL-003',
    parcelId: 'CG-RPR-SLT-006',
    khasraNo: '88/2',
    plotNo: 'C-12',
    ownerName: 'Raipur Food Processing Pvt Ltd',
    areaSqMeters: 22000,
    currentUsage: 'Idle Processing Unit',
    potentialUsage: 'Food Processing Export Hub',
    estimatedValue: 65000000,
    monthlyRevenuePotential: 2200000,
    reason: 'Processing unit operating at 25% capacity, infrastructure underutilized',
  },
  {
    id: 'UTIL-004',
    parcelId: 'CG-RPR-SLT-007',
    khasraNo: '156/4',
    plotNo: 'D-5',
    ownerName: 'Mandir Industries',
    areaSqMeters: 8000,
    currentUsage: 'Under Construction',
    potentialUsage: 'Skill Development Center',
    estimatedValue: 28000000,
    monthlyRevenuePotential: 950000,
    reason: 'Construction stalled for 12 months, land idle',
  },
  {
    id: 'UTIL-005',
    parcelId: 'CG-RPR-SLT-008',
    khasraNo: '312/8',
    plotNo: 'E-2',
    ownerName: 'CG Minor Minerals Corp',
    areaSqMeters: 50000,
    currentUsage: 'Mining Dump Area',
    potentialUsage: 'Renewable Energy Farm',
    estimatedValue: 120000000,
    monthlyRevenuePotential: 4000000,
    reason: 'Post-mining land can be repurposed for solar/wind energy generation',
  },
];

const initialRiskPredictions: RiskPrediction[] = [
  {
    parcelId: 'CG-RPR-SLT-002',
    currentScore: 87,
    predictedScore30Days: 92,
    predictedScore90Days: 96,
    factors: [
      { name: 'Payment Default', impact: 0.35, direction: 'positive' },
      { name: 'Construction Activity', impact: 0.28, direction: 'positive' },
      { name: 'Neighbor Violations', impact: 0.15, direction: 'positive' },
    ],
    monitoringFrequency: 'weekly',
  },
  {
    parcelId: 'CG-RPR-SLT-004',
    currentScore: 95,
    predictedScore30Days: 98,
    predictedScore90Days: 99,
    factors: [
      { name: 'Historical Non-compliance', impact: 0.42, direction: 'positive' },
      { name: 'Active Violation', impact: 0.38, direction: 'positive' },
    ],
    monitoringFrequency: 'weekly',
  },
  {
    parcelId: 'CG-RPR-SLT-001',
    currentScore: 12,
    predictedScore30Days: 15,
    predictedScore90Days: 18,
    factors: [
      { name: 'Good Payment History', impact: -0.25, direction: 'negative' },
      { name: 'Low Neighbor Risk', impact: -0.15, direction: 'negative' },
    ],
    monitoringFrequency: 'monthly',
  },
];

export const useStore = create<AppState>((set, get) => ({
  userRole: 'user',
  userName: '',
  userId: '',
  isAuthenticated: false,

  parcels: ALL_PARCELS,
  filteredParcels: ALL_PARCELS,
  selectedParcel: null,
  graphEdges: GRAPH_EDGES,
  dataSource: 'mock',
  dashboardStats: null,

  mapCenter: [21.2514, 81.6296],
  mapZoom: 10,
  activeLayer: 'satellite',
  showSidebar: true,
  activeTab: 'map',
  isLoading: false,
  statsLoading: false,

  filters: {
    district: 'all',
    riskLevel: 'all',
    violationType: 'all',
    searchQuery: '',
  },

  selectedDate: '2024-12',
  availableDates: ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', '2024-07', '2024-08', '2024-09', '2024-10', '2024-11', '2024-12'],

  alerts: initialAlerts,
  cases: initialCases,
  invoices: initialInvoices,
  feedbacks: [],
  underutilizedLands: initialUnderutilized,
  riskPredictions: initialRiskPredictions,
  notifications: [],
  unreadCount: 0,

  login: async (username, password) => {
    // Mock credentials for demo (works without backend)
    const mockUsers: Record<string, { role: UserRole; name: string; id: string }> = {
      'admin': { role: 'admin', name: 'Administrator', id: 'admin-001' },
      'admin123': { role: 'admin', name: 'Administrator', id: 'admin-001' },
      'officer': { role: 'officer', name: 'Officer Raj', id: 'officer-001' },
      'officer123': { role: 'officer', name: 'Officer Raj', id: 'officer-001' },
      'user001': { role: 'user', name: 'Jindal Steel Works', id: 'user-001' },
      'user123': { role: 'user', name: 'Jindal Steel Works', id: 'user-001' },
      'user002': { role: 'user', name: 'Rajesh Kumar Agarwal', id: 'user-002' },
      'demo': { role: 'admin', name: 'Demo Admin', id: 'admin-001' },
    };

    try {
      // Try API first
      const response = await fullApi.auth.login(username, password);
      set({
        userRole: response.role as UserRole,
        userName: response.name,
        userId: response.user_id,
        isAuthenticated: true,
      });

      get().fetchParcelsFromAPI();
      get().fetchAlerts();
      get().fetchCases();
      get().fetchNotifications();
      get().fetchInvoices();
      get().fetchUnderutilizedLands();

      return true;
    } catch (error) {
      // Fallback to mock login if API fails
      console.log('API unavailable, using mock login');

      const mockUser = mockUsers[username] || mockUsers[password];
      if (mockUser && (password === username || password === 'demo' || password === mockUser.id || mockUsers[password])) {
        set({
          userRole: mockUser.role,
          userName: mockUser.name,
          userId: mockUser.id,
          isAuthenticated: true,
          dataSource: 'mock',
        });

        // Use mock data
        set({
          parcels: ALL_PARCELS,
          filteredParcels: ALL_PARCELS,
          dashboardStats: get().getStatistics(),
          alerts: initialAlerts,
          cases: initialCases,
          invoices: initialInvoices,
          underutilizedLands: initialUnderutilized,
          riskPredictions: initialRiskPredictions,
        });

        return true;
      }

      console.error('Login failed - invalid credentials');
      return false;
    }
  },

  logout: () => {
    fullApi.auth.logout();
    set({
      userRole: 'user',
      userName: '',
      userId: '',
      isAuthenticated: false,
      notifications: [],
      unreadCount: 0,
    });
  },

  setUserRole: (role) => set({ userRole: role }),
  setUserName: (name) => set({ userName: name }),
  setUserId: (id) => set({ userId: id }),

  setSelectedParcel: (parcel) => set({ selectedParcel: parcel, showSidebar: parcel !== null }),
  setMapCenter: (center) => set({ mapCenter: center }),
  setMapZoom: (zoom) => set({ mapZoom: zoom }),
  setActiveLayer: (layer) => set({ activeLayer: layer }),
  setShowSidebar: (show) => set({ showSidebar: show }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedDate: (date) => set({ selectedDate: date }),

  setFilters: (newFilters) => {
    const { parcels, filters } = get();
    const updatedFilters = { ...filters, ...newFilters };

    let filtered = [...parcels];

    if (updatedFilters.district !== 'all') {
      filtered = filtered.filter(p => p.district === updatedFilters.district);
    }

    if (updatedFilters.riskLevel !== 'all') {
      filtered = filtered.filter(p => {
        if (updatedFilters.riskLevel === 'high') return p.riskScore >= 70;
        if (updatedFilters.riskLevel === 'medium') return p.riskScore >= 30 && p.riskScore < 70;
        if (updatedFilters.riskLevel === 'low') return p.riskScore < 30;
        return true;
      });
    }

    if (updatedFilters.violationType !== 'all') {
      filtered = filtered.filter(p => p.violationType === updatedFilters.violationType);
    }

    if (updatedFilters.searchQuery) {
      const query = updatedFilters.searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.khasraNo.toLowerCase().includes(query) ||
        p.plotNo.toLowerCase().includes(query) ||
        p.ownerName.toLowerCase().includes(query) ||
        p.id.toLowerCase().includes(query)
      );
    }

    set({ filters: updatedFilters, filteredParcels: filtered });
  },

  searchParcels: (query) => get().setFilters({ searchQuery: query }),

  fetchParcelsFromAPI: async () => {
    set({ isLoading: true });
    const { userId, userRole } = get();

    try {
      const parcels = await fullApi.parcels.getAll({
        user_id: userRole === 'user' ? userId : undefined,
      });

      if (parcels && parcels.length > 0) {
        set({
          parcels: parcels as unknown as LandParcel[],
          filteredParcels: parcels as unknown as LandParcel[],
          dataSource: 'api',
          isLoading: false,
        });
        console.log('✅ Loaded', parcels.length, 'parcels from API');
        get().fetchStatsFromAPI();
      } else {
        set({
          parcels: ALL_PARCELS,
          filteredParcels: ALL_PARCELS,
          dataSource: 'mock',
          isLoading: false,
          dashboardStats: get().getStatistics(),
        });
      }
    } catch (error) {
      console.warn('⚠️ API unavailable, using 60-parcel mock data:', error);
      set({
        parcels: ALL_PARCELS,
        filteredParcels: ALL_PARCELS,
        dataSource: 'mock',
        isLoading: false,
        dashboardStats: get().getStatistics(),
      });
    }
  },

  fetchStatsFromAPI: async () => {
    set({ statsLoading: true });
    try {
      const stats = await fullApi.parcels.getStats();
      set({
        dashboardStats: {
          totalParcels: stats.total_parcels,
          highRisk: stats.high_risk,
          mediumRisk: stats.medium_risk,
          lowRisk: stats.low_risk,
          totalViolations: stats.total_violations,
          predictedViolations: Math.round(stats.total_parcels * 0.15),
          totalArea: stats.total_area_hectares,
          estimatedLoss: stats.estimated_loss,
          avgRiskScore: stats.avg_risk_score,
        },
        statsLoading: false
      });
    } catch (error) {
      console.warn('⚠️ Stats API unavailable');
      set({ dashboardStats: get().getStatistics(), statsLoading: false });
    }
  },

  fetchAlerts: async () => {
    const { userId, userRole } = get();
    try {
      const alerts = await fullApi.alerts.getAll({
        user_id: userRole === 'user' ? userId : undefined,
      });

      if (alerts) {
        const mappedAlerts: AlertItem[] = alerts.map(a => ({
          id: a.id,
          parcelId: a.parcel_id,
          type: a.type as AlertItem['type'],
          severity: a.severity as AlertItem['severity'],
          status: a.status as AlertItem['status'],
          title: a.title,
          description: a.description,
          raisedBy: a.raised_by,
          raisedAt: a.created_at,
          approvedBy: a.approved_by,
          priority: a.priority,
          financialImpact: a.financial_impact,
        }));
        set({ alerts: mappedAlerts });
      }
    } catch (error) {
      console.warn('Failed to fetch alerts:', error);
    }
  },

  fetchCases: async () => {
    const { userId } = get();
    try {
      const cases = await fullApi.cases.getAll({ user_id: userId });

      if (cases) {
        const mappedCases: CaseItem[] = cases.map(c => ({
          id: c.id,
          parcelId: c.parcel_id,
          title: c.title,
          description: c.description,
          status: c.status as CaseItem['status'],
          priority: c.priority as CaseItem['priority'],
          assignedTo: c.assigned_to,
          createdBy: c.created_by,
          createdAt: c.created_at,
          updatedAt: c.created_at,
          documents: [],
          notes: [],
        }));
        set({ cases: mappedCases });
      }
    } catch (error) {
      console.warn('Failed to fetch cases:', error);
    }
  },

  fetchNotifications: async () => {
    const { userId } = get();
    if (!userId) return;

    try {
      const notifications = await fullApi.notifications.getAll(userId);
      const unreadCount = await fullApi.notifications.getUnreadCount(userId);

      if (notifications) {
        set({
          notifications: notifications as unknown as Notification[],
          unreadCount: unreadCount.count
        });
      }
    } catch (error) {
      console.warn('Failed to fetch notifications:', error);
    }
  },

  fetchInvoices: async () => {
    const { userId } = get();
    try {
      const invoices = await fullApi.invoices.getAll({ user_id: userId });

      if (invoices) {
        const mappedInvoices: InvoiceItem[] = invoices.map(i => ({
          id: i.id,
          parcelId: i.parcel_id,
          type: i.type as InvoiceItem['type'],
          amount: i.amount,
          status: i.status as InvoiceItem['status'],
          dueDate: i.due_date,
          generatedAt: i.due_date,
          description: i.description,
        }));
        set({ invoices: mappedInvoices });
      }
    } catch (error) {
      console.warn('Failed to fetch invoices:', error);
    }
  },

  fetchUnderutilizedLands: async () => {
    try {
      const lands = await fullApi.parcels.getUnderutilized();

      if (lands && lands.length > 0) {
        const mappedLands: UnderutilizedLand[] = lands.map(l => ({
          id: l.id,
          parcelId: l.id,
          khasraNo: l.khasra_no,
          plotNo: l.plot_no,
          ownerName: l.owner_name,
          areaSqMeters: l.area_sq_meters,
          currentUsage: l.current_usage,
          potentialUsage: l.potential_usage,
          estimatedValue: l.estimated_value,
          monthlyRevenuePotential: l.monthly_revenue_potential,
          reason: 'Identified as underutilized by AI analysis',
        }));
        set({ underutilizedLands: mappedLands });
      }
    } catch (error) {
      console.warn('Failed to fetch underutilized lands:', error);
    }
  },

  addAlert: async (alert) => {
    const { userId } = get();
    try {
      const newAlert = await fullApi.alerts.create({
        parcel_id: alert.parcelId,
        raised_by: userId,
        title: alert.title,
        description: alert.description,
        type: alert.type,
        severity: alert.severity,
        priority: alert.priority,
        financial_impact: alert.financialImpact,
      });

      set(state => ({
        alerts: [...state.alerts, {
          ...alert,
          id: newAlert.id,
          raisedAt: new Date().toISOString(),
          status: 'pending',
        }]
      }));

      get().fetchNotifications();
    } catch (error) {
      console.error('Failed to create alert:', error);
    }
  },

  updateAlertStatus: async (alertId, status, approverName) => {
    try {
      if (status === 'approved') {
        await fullApi.alerts.approve(alertId, approverName || 'admin');
      } else if (status === 'rejected') {
        await fullApi.alerts.reject(alertId, approverName || 'admin', 'Rejected by admin');
      }

      set(state => ({
        alerts: state.alerts.map(alert =>
          alert.id === alertId
            ? { ...alert, status, approvedBy: approverName, approvedAt: new Date().toISOString() }
            : alert
        ),
      }));

      get().fetchNotifications();
    } catch (error) {
      console.error('Failed to update alert:', error);
    }
  },

  getAlertsByParcel: (parcelId) => get().alerts.filter(a => a.parcelId === parcelId),
  getPendingAlerts: () => get().alerts.filter(a => a.status === 'pending').sort((a, b) => b.priority - a.priority),
  getApprovedAlerts: () => get().alerts.filter(a => a.status === 'approved'),

  addCase: async (caseData) => {
    const { userId } = get();
    try {
      await fullApi.cases.create({
        parcel_id: caseData.parcelId,
        title: caseData.title,
        description: caseData.description,
        priority: caseData.priority,
        assigned_to: caseData.assignedTo || userId,
        created_by: userId,
      });

      set(state => ({
        cases: [...state.cases, {
          ...caseData,
          id: `CASE-${generateId()}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }]
      }));

      get().fetchNotifications();
    } catch (error) {
      console.error('Failed to create case:', error);
    }
  },

  updateCaseStatus: async (caseId, status) => {
    try {
      await fullApi.cases.updateStatus(caseId, status);

      set(state => ({
        cases: state.cases.map(c =>
          c.id === caseId ? { ...c, status, updatedAt: new Date().toISOString() } : c
        ),
      }));
    } catch (error) {
      console.error('Failed to update case:', error);
    }
  },

  addCaseNote: async (caseId, note, author) => {
    const { userId } = get();
    try {
      await fullApi.cases.addNote(caseId, userId, note);

      set(state => ({
        cases: state.cases.map(c =>
          c.id === caseId
            ? {
              ...c,
              notes: [...c.notes, { text: note, author, timestamp: new Date().toISOString() }],
              updatedAt: new Date().toISOString()
            }
            : c
        ),
      }));
    } catch (error) {
      console.error('Failed to add note:', error);
    }
  },

  generateInvoice: async (parcelId, type, amount, description) => {
    try {
      const result = await fullApi.invoices.create(parcelId, type, amount, description);

      set(state => ({
        invoices: [...state.invoices, {
          id: result.id,
          parcelId,
          type,
          amount,
          status: 'pending',
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          generatedAt: new Date().toISOString(),
          description,
        }]
      }));
    } catch (error) {
      console.error('Failed to create invoice:', error);
    }
  },

  addFeedback: async (feedback) => {
    const { userId } = get();
    try {
      await fullApi.feedback.submit({
        parcel_id: feedback.parcelId,
        alert_id: feedback.alertId,
        user_id: userId,
        feedback_type: feedback.feedback,
        comments: feedback.comments,
      });

      set(state => ({
        feedbacks: [...state.feedbacks, {
          ...feedback,
          id: `FB-${generateId()}`,
          timestamp: new Date().toISOString(),
        }]
      }));
    } catch (error) {
      console.error('Failed to submit feedback:', error);
    }
  },

  markNotificationRead: async (notificationId) => {
    try {
      await fullApi.notifications.markAsRead(notificationId);

      set(state => ({
        notifications: state.notifications.map(n =>
          n.id === notificationId ? { ...n, is_read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (error) {
      console.error('Failed to mark notification read:', error);
    }
  },

  getParcelById: (id) => get().parcels.find(p => p.id === id),
  getShapExplanations: (parcelId) => SHAP_EXPLANATIONS.filter(s => s.parcelId === parcelId),
  getTimeSeries: (parcelId) => TIME_SERIES.filter(t => t.parcelId === parcelId),
  getConnectedParcels: (parcelId) => {
    const { parcels, graphEdges } = get();
    const connected: { parcel: LandParcel; relationship: string }[] = [];
    graphEdges.forEach(edge => {
      if (edge.source === parcelId) {
        const parcel = parcels.find(p => p.id === edge.target);
        if (parcel) connected.push({ parcel, relationship: edge.relationship });
      }
      if (edge.target === parcelId) {
        const parcel = parcels.find(p => p.id === edge.source);
        if (parcel) connected.push({ parcel, relationship: edge.relationship });
      }
    });
    return connected;
  },
  getHighRiskParcels: () => get().parcels.filter(p => p.riskScore >= 70),
  getRiskPrediction: (parcelId) => get().riskPredictions.find(r => r.parcelId === parcelId),

  getStatistics: () => {
    const { parcels } = get();
    const highRisk = parcels.filter(p => p.riskScore >= 70).length;
    const mediumRisk = parcels.filter(p => p.riskScore >= 30 && p.riskScore < 70).length;
    const lowRisk = parcels.filter(p => p.riskScore < 30).length;
    const totalViolations = parcels.filter(p => p.violationType !== 'none').length;
    const predictedViolations = parcels.filter(p => p.violationProbability >= 0.7 && p.violationType === 'none').length;
    const totalArea = parcels.reduce((sum, p) => sum + (p.areaHectares || 0), 0);
    const estimatedLoss = parcels
      .filter(p => p.violationType !== 'none')
      .reduce((sum, p) => sum + ((p.areaSqMeters || 0) * 2500), 0);
    const avgRiskScore = parcels.length > 0 ? parcels.reduce((sum, p) => sum + p.riskScore, 0) / parcels.length : 0;

    return {
      totalParcels: parcels.length,
      highRisk,
      mediumRisk,
      lowRisk,
      totalViolations,
      predictedViolations,
      totalArea,
      estimatedLoss,
      avgRiskScore,
    };
  },
}));

