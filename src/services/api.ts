/**
 * SAKSHAM API Service
 * Connects frontend to FastAPI backend
 */

const API_BASE_URL = 'http://localhost:8000/api/v1';

export interface APIParcel {
  id: string;
  khasra_no: string;
  plot_no: string;
  village: string;
  tehsil: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  owner_name: string;
  owner_type: string;
  industry_type: string;
  approved_usage: string;
  current_usage: string;
  approved_height_m: number;
  detected_height_m: number;
  area_hectares: number;
  area_sq_meters: number;
  risk_score: number;
  violation_type: string;
  violation_probability: number;
  payment_status: string;
  last_payment_date: string;
  payment_delay_days: number;
  ndvi: number;
  ndbi: number;
}

export interface APIStats {
  total_parcels: number;
  total_area_hectares: number;
  avg_risk_score: number;
  high_risk: number;
  medium_risk: number;
  low_risk: number;
  total_violations: number;
  estimated_loss: number;
}

// Transform API parcel to frontend format
export function transformParcel(apiParcel: APIParcel) {
  return {
    id: apiParcel.id,
    khasraNo: apiParcel.khasra_no,
    plotNo: apiParcel.plot_no,
    village: apiParcel.village,
    tehsil: apiParcel.tehsil,
    district: apiParcel.district,
    ownerName: apiParcel.owner_name,
    ownerType: apiParcel.owner_type as 'individual' | 'company' | 'government',
    industryType: apiParcel.industry_type,
    coordinates: [apiParcel.latitude, apiParcel.longitude] as [number, number],
    polygon: [
      [apiParcel.latitude - 0.0004, apiParcel.longitude - 0.0004],
      [apiParcel.latitude - 0.0004, apiParcel.longitude + 0.0004],
      [apiParcel.latitude + 0.0004, apiParcel.longitude + 0.0004],
      [apiParcel.latitude + 0.0004, apiParcel.longitude - 0.0004],
    ] as [number, number][],
    areaHectares: apiParcel.area_hectares,
    areaSqMeters: apiParcel.area_sq_meters,
    approvedHeight: apiParcel.approved_height_m,
    detectedHeight: apiParcel.detected_height_m,
    approvedUsage: apiParcel.approved_usage,
    currentUsage: apiParcel.current_usage,
    paymentStatus: apiParcel.payment_status as 'paid' | 'partial' | 'defaulted',
    lastPaymentDate: apiParcel.last_payment_date,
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
      current: `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${apiParcel.longitude},${apiParcel.latitude},17,0/400x400@2x?access_token=YOUR_TOKEN_REMOVED`,
      previous: '',
      ndvi: '',
      sar: '',
    },
  };
}

export const api = {
  // Get all parcels
  async getParcels(options?: { district?: string; riskGte?: number; violationType?: string }) {
    const params = new URLSearchParams();
    if (options?.district) params.append('district', options.district);
    if (options?.riskGte) params.append('risk_gte', String(options.riskGte));
    if (options?.violationType) params.append('violation_type', options.violationType);
    
    const url = `${API_BASE_URL}/parcels/?${params}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error('Failed to fetch parcels');
    }
    
    const apiParcels: APIParcel[] = await response.json();
    return apiParcels.map(transformParcel);
  },
  
  // Search parcels
  async searchParcels(query: string) {
    const response = await fetch(`${API_BASE_URL}/parcels/search?q=${encodeURIComponent(query)}`);
    
    if (!response.ok) {
      throw new Error('Failed to search parcels');
    }
    
    const apiParcels: APIParcel[] = await response.json();
    return apiParcels.map(transformParcel);
  },
  
  // Get statistics
  async getStats(): Promise<APIStats> {
    const response = await fetch(`${API_BASE_URL}/parcels/stats`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch stats');
    }
    
    return response.json();
  },
  
  // Get single parcel
  async getParcel(id: string) {
    const response = await fetch(`${API_BASE_URL}/parcels/${id}`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch parcel');
    }
    
    const apiParcel: APIParcel = await response.json();
    return transformParcel(apiParcel);
  },
  
  // Health check
  async checkHealth() {
    const response = await fetch('http://localhost:8000/health');
    return response.ok;
  },

  // Industrial areas from API (data/csidc_industrial_areas_chhattisgarh.csv via backend)
  async getIndustrialAreas(): Promise<IndustrialArea[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/industrial-areas`);
      if (response.ok) {
        return response.json();
      }
    } catch (e) {
      console.warn('Failed to load industrial areas:', e);
    }
    return [];
  },

  // Encroachments from API (data/encroachments.csv via backend)
  async getEncroachments(): Promise<{ encroach_id: string; type: string; lat: number; lon: number; severity: number; notes: string }[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/encroachments`);
      if (response.ok) {
        return response.json();
      }
    } catch (e) {
      console.warn('Failed to load encroachments:', e);
    }
    return [];
  },

  // Extract data from Word (.docx) document
  async extractWord(file: File): Promise<WordExtractResult> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE_URL}/extract-word`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(err.detail || 'Word extraction failed');
    }
    return response.json();
  },
};

export interface WordExtractResult {
  filename: string;
  tables: { headers: string[]; normalized_headers: string[]; rows: Record<string, string>[] }[];
  paragraphs: string[];
  locations: WordExtractLocation[];
  summary: { table_count: number; total_rows: number; location_count: number; with_coordinates: number };
}

export interface WordExtractLocation {
  name: string;
  owner: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  raw: Record<string, string>;
}

export interface IndustrialArea {
  id: string;
  name: string;
  geometry_type?: string;
  bbox_minx?: number | null;
  bbox_miny?: number | null;
  bbox_maxx?: number | null;
  bbox_maxy?: number | null;
  centroid: [number, number]; // [lat, lng]
  latitude: number;
  longitude: number;
  polygon: [number, number][]; // [[lat, lng], ...]
  coordinates_count?: number;
}

export default api;

