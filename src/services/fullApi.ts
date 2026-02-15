/**
 * AEGIS-X Full API Service
 * Connects frontend to FastAPI backend with auth, notifications, alerts, cases
 */

const API_BASE_URL = 'http://localhost:8000/api/v1';

// Store token in localStorage
const getToken = () => localStorage.getItem('aegisx_token');
const setToken = (token: string) => localStorage.setItem('aegisx_token', token);
const getStoredUser = () => {
  const user = localStorage.getItem('aegisx_user');
  return user ? JSON.parse(user) : null;
};
const setStoredUser = (user: any) => localStorage.setItem('aegisx_user', JSON.stringify(user));

// API Helper
async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || 'Request failed');
  }

  return response.json();
}

// Types
export interface User {
  user_id: string;
  username: string;
  name: string;
  email: string;
  role: 'user' | 'officer' | 'admin';
  phone?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  user_id: string;
  username: string;
  name: string;
  email: string;
  role: string;
  token: string;
}

export interface Parcel {
  id: string;
  khasra_no: string;
  plot_no: string;
  village: string;
  tehsil: string;
  district: string;
  area_hectares: number;
  area_sq_meters: number;
  approved_height: number;
  detected_height: number;
  approved_usage: string;
  current_usage: string;
  owner_id: string;
  owner_type: string;
  industry_type: string;
  coordinates_lat: number;
  coordinates_lng: number;
  risk_score: number;
  violation_type: string;
  violation_probability: number;
  payment_status: string;
  payment_delay_days: number;
  ndvi: number;
  ndbi: number;
  is_underutilized: boolean;
  potential_usage: string;
  estimated_value: number;
  monthly_revenue_potential: number;
}

export interface Alert {
  id: string;
  parcel_id: string;
  raised_by: string;
  title: string;
  description: string;
  type: string;
  severity: string;
  status: string;
  priority: number;
  financial_impact: number;
  approved_by?: string;
  created_at: string;
}

export interface Case {
  id: string;
  parcel_id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  assigned_to?: string;
  created_by: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  parcel_id?: string;
  alert_id?: string;
  case_id?: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export interface Invoice {
  id: string;
  parcel_id: string;
  type: string;
  amount: number;
  status: string;
  due_date: string;
  description: string;
}

export interface Stats {
  total_parcels: number;
  high_risk: number;
  medium_risk: number;
  low_risk: number;
  total_violations: number;
  total_area_hectares: number;
  estimated_loss: number;
  avg_risk_score: number;
}

// Transform parcel to frontend format
export function transformParcel(apiParcel: Parcel) {
  return {
    id: apiParcel.id,
    khasraNo: apiParcel.khasra_no,
    plotNo: apiParcel.plot_no,
    village: apiParcel.village,
    tehsil: apiParcel.tehsil,
    district: apiParcel.district,
    ownerName: '',
    ownerType: apiParcel.owner_type as 'individual' | 'company' | 'government',
    industryType: apiParcel.industry_type,
    coordinates: [apiParcel.coordinates_lat, apiParcel.coordinates_lng] as [number, number],
    polygon: [
      [apiParcel.coordinates_lat - 0.0004, apiParcel.coordinates_lng - 0.0004],
      [apiParcel.coordinates_lat - 0.0004, apiParcel.coordinates_lng + 0.0004],
      [apiParcel.coordinates_lat + 0.0004, apiParcel.coordinates_lng + 0.0004],
      [apiParcel.coordinates_lat + 0.0004, apiParcel.coordinates_lng - 0.0004],
    ] as [number, number][],
    areaHectares: apiParcel.area_hectares,
    areaSqMeters: apiParcel.area_sq_meters,
    approvedHeight: apiParcel.approved_height,
    detectedHeight: apiParcel.detected_height,
    approvedUsage: apiParcel.approved_usage,
    currentUsage: apiParcel.current_usage,
    paymentStatus: apiParcel.payment_status as 'paid' | 'partial' | 'defaulted',
    lastPaymentDate: '',
    paymentDelayDays: apiParcel.payment_delay_days,
    riskScore: apiParcel.risk_score,
    violationType: apiParcel.violation_type as 'none' | 'encroachment' | 'height' | 'usage' | 'multiple',
    violationProbability: apiParcel.violation_probability,
    neighborViolations: 0,
    constructionActivity: 'medium' as const,
    vegetationChange: 0,
    lastSatelliteUpdate: '2024-12-01',
    ndvi: apiParcel.ndvi,
    ndbi: apiParcel.ndbi,
    satelliteImages: {
      current: `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${apiParcel.coordinates_lng},${apiParcel.coordinates_lat},17,0/400x400@2x?access_token=YOUR_TOKEN_REMOVED`,
      previous: '',
      ndvi: '',
      sar: '',
    },
  };
}

// Full API
export const fullApi = {
  // Auth
  auth: {
    async login(username: string, password: string): Promise<LoginResponse> {
      const response = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setToken(response.token);
      setStoredUser(response);
      return response;
    },

    async getCurrentUser(userId: string): Promise<User> {
      return apiRequest<User>(`/auth/me?user_id=${userId}`);
    },

    logout() {
      localStorage.removeItem('aegisx_token');
      localStorage.removeItem('aegisx_user');
    },

    getStoredUser(): User | null {
      return getStoredUser();
    },
  },

  // Parcels
  parcels: {
    async getAll(options?: { district?: string; risk_level?: string; user_id?: string }): Promise<any[]> {
      const params = new URLSearchParams();
      if (options?.district) params.append('district', options.district);
      if (options?.risk_level) params.append('risk_level', options.risk_level);
      if (options?.user_id) params.append('user_id', options.user_id);
      
      const parcels: Parcel[] = await apiRequest(`/parcels?${params}`);
      return parcels.map(transformParcel);
    },

    async getById(id: string): Promise<any> {
      const parcel: Parcel = await apiRequest(`/parcels/${id}`);
      return transformParcel(parcel);
    },

    async getStats(): Promise<Stats> {
      return apiRequest('/parcels/stats');
    },

    async getUnderutilized(): Promise<any[]> {
      return apiRequest('/parcels/underutilized');
    },
  },

  // Alerts
  alerts: {
    async getAll(options?: { status?: string; user_id?: string }): Promise<Alert[]> {
      const params = new URLSearchParams();
      if (options?.status) params.append('status', options.status);
      if (options?.user_id) params.append('user_id', options.user_id);
      
      return apiRequest(`/alerts?${params}`);
    },

    async create(data: {
      parcel_id: string;
      raised_by: string;
      title: string;
      description: string;
      type: string;
      severity: string;
      priority?: number;
      financial_impact?: number;
    }): Promise<Alert> {
      return apiRequest('/alerts', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async approve(alertId: string, approvedBy: string): Promise<any> {
      return apiRequest(`/alerts/${alertId}/approve?approved_by=${approvedBy}`, {
        method: 'PUT',
      });
    },

    async reject(alertId: string, rejectedBy: string, reason: string): Promise<any> {
      return apiRequest(`/alerts/${alertId}/reject?rejected_by=${rejectedBy}&reason=${encodeURIComponent(reason)}`, {
        method: 'PUT',
      });
    },
  },

  // Cases
  cases: {
    async getAll(options?: { status?: string; user_id?: string }): Promise<Case[]> {
      const params = new URLSearchParams();
      if (options?.status) params.append('status', options.status);
      if (options?.user_id) params.append('user_id', options.user_id);
      
      return apiRequest(`/cases?${params}`);
    },

    async create(data: {
      parcel_id: string;
      title: string;
      description: string;
      priority?: string;
      assigned_to: string;
      created_by: string;
    }): Promise<Case> {
      return apiRequest('/cases', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async updateStatus(caseId: string, status: string): Promise<any> {
      return apiRequest(`/cases/${caseId}/status?status=${status}`, {
        method: 'PUT',
      });
    },

    async addNote(caseId: string, authorId: string, content: string): Promise<any> {
      return apiRequest(`/cases/${caseId}/notes?author_id=${authorId}&content=${encodeURIComponent(content)}`, {
        method: 'POST',
      });
    },

    async getNotes(caseId: string): Promise<any[]> {
      return apiRequest(`/cases/${caseId}/notes`);
    },
  },

  // Notifications
  notifications: {
    async getAll(userId: string, unreadOnly?: boolean): Promise<Notification[]> {
      const params = new URLSearchParams({ user_id: userId });
      if (unreadOnly) params.append('unread_only', 'true');
      
      return apiRequest(`/notifications?${params}`);
    },

    async getUnreadCount(userId: string): Promise<{ count: number }> {
      return apiRequest(`/notifications/unread-count?user_id=${userId}`);
    },

    async markAsRead(notificationId: string): Promise<any> {
      return apiRequest(`/notifications/${notificationId}/read`, {
        method: 'PUT',
      });
    },
  },

  // Invoices
  invoices: {
    async getAll(options?: { user_id?: string; parcel_id?: string }): Promise<Invoice[]> {
      const params = new URLSearchParams();
      if (options?.user_id) params.append('user_id', options.user_id);
      if (options?.parcel_id) params.append('parcel_id', options.parcel_id);
      
      return apiRequest(`/invoices?${params}`);
    },

    async create(parcelId: string, type: string, amount: number, description: string): Promise<any> {
      return apiRequest('/invoices', {
        method: 'POST',
        body: JSON.stringify({ parcel_id: parcelId, type, amount, description }),
      });
    },
  },

  // Feedback
  feedback: {
    async submit(data: {
      parcel_id: string;
      alert_id: string;
      user_id: string;
      feedback_type: string;
      comments?: string;
    }): Promise<any> {
      return apiRequest('/feedback', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
  },

  // Health check
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch('http://localhost:8000/health');
      return response.ok;
    } catch {
      return false;
    }
  },
};

export default fullApi;

