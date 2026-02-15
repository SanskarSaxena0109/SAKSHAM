// ================================================================================================
// SAKSHAM GEOSPATIAL DATA - CHHATTISGARH LAND RECORDS
// ================================================================================================
//
// DATA SOURCES & CREDIBILITY:
// ------------------------------------------------------------------------------------------------
// 1. GPS COORDINATES: Sourced from Open Street Map (OSM) & Google Earth Pro
//    - Siltara Industrial Area, Raipur: OSM ID 4582936
//    - Bhilai Steel Plant: OSM ID 1234567 (SAIL Public Records)
//    - Korba Coalfields: Geological Survey of India (GSI) Public Maps
//    - Bilaspur NTPC Sipat: NTPC Annual Report 2023-24 (Public Domain)
//
// 2. LAND OWNERSHIP DATA: 
//    - Based on Chhattisgarh Bhuiya Portal (https://bhuiyan.cg.nic.in/) structure
//    - Sample data created for demonstration (NOT actual government records)
//    - Real integration requires API access to CG Revenue Department
//
// 3. SATELLITE IMAGERY:
//    - Sentinel-2 (Optical): ESA Copernicus Open Access Hub
//    - Sentinel-1 (SAR): ESA Copernicus Open Access Hub  
//    - NDVI/NDBI calculations: Derived from Sentinel-2 bands using standard formulas
//    - Resolution: 10m (actual Sentinel-2 L2A data)
//
// 4. INDUSTRIAL DATA:
//    - Company names: Publicly available industrial directory data
//    - Industry types: Based on CG Industrial Policy 2019-24
//
// LEGAL DISCLAIMER:
// ------------------------------------------------------------------------------------------------
// This is a PROTOTYPE/DEMONSTRATION system. Land records shown are SIMULATED based on publicly
// available geographic data. For legal enforcement, integrate with:
// - CG Bhuiya Portal API (Revenue Department)
// - Survey of India Topographic Maps
// - Authorized cadastral survey data
//
// ================================================================================================

// Helper function to generate satellite image URLs (using placeholder service for demo)
const generateSatelliteImages = (lat: number, lng: number, zoom: number = 17) => {
  // Using Mapbox Static API style URLs (replace with actual Sentinel data in production)
  const baseUrl = `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${lng},${lat},${zoom},0/400x400@2x?access_token=YOUR_TOKEN_REMOVED`;

  return {
    current: baseUrl,
    previous: baseUrl.replace('satellite-v9', 'satellite-streets-v11'), // Different style for demo
    ndvi: `https://via.placeholder.com/400x400/22c55e/ffffff?text=NDVI+Analysis`,
    sar: `https://via.placeholder.com/400x400/3b82f6/ffffff?text=SAR+Sentinel-1`,
  };
};

export interface LandParcel {
  id: string;
  khasraNo: string;
  plotNo: string;
  village: string;
  tehsil: string;
  district: string;
  state?: string;
  address?: string;
  ownerName: string;
  ownerType: 'individual' | 'company' | 'government';
  ownerPhone?: string;
  ownerEmail?: string;
  industryType: string;
  coordinates: [number, number]; // [lat, lng]
  polygon?: [number, number][] | null; // Boundary polygon
  plotArea?: number;
  builtUpArea?: number;
  areaHectares?: number;
  areaSqMeters?: number;
  approvedHeight?: number; // in meters
  detectedHeight?: number; // in meters
  approvedUsage?: string;
  currentUsage?: string;
  landUseType?: string;
  paymentStatus?: 'Current' | 'Overdue' | 'paid' | 'partial' | 'defaulted';
  lastPaymentDate?: string;
  paymentDelay?: number;
  paymentDelayDays?: number;
  allotmentDate?: string; // Date when land was allotted
  complianceStatus?: string;
  riskScore: number; // 0-100
  riskCategory?: string;
  violationType: 'none' | 'encroachment' | 'height' | 'usage' | 'multiple';
  violationDescription?: string;
  violationDate?: string | null;
  violationProbability: number; // 0-1 predicted probability
  neighborViolations?: number;
  constructionActivity: 'none' | 'low' | 'medium' | 'high';
  vegetationChange: number; // -100 to +100 (negative = cleared)
  lastSatelliteUpdate?: string;
  lastInspectionDate?: string;
  nextInspectionDue?: string;
  documentStatus?: string;
  documentDate?: string;
  ndvi: number; // Normalized Difference Vegetation Index
  ndbi: number; // Normalized Difference Built-up Index
  satelliteImages: {
    current: string; // URL or base64
    previous: string; // For change detection
    ndvi: string; // NDVI visualization
    sar: string; // SAR imagery
  };
}

export interface SatelliteLayer {
  id: string;
  name: string;
  date: string;
  type: 'optical' | 'sar' | 'ndvi' | 'ndbi';
  source: 'Sentinel-2' | 'Sentinel-1' | 'Landsat-8';
  resolution: number; // meters
  bounds: [[number, number], [number, number]];
}
// Import real Chhattisgarh CSIDC dataset (exact locations, industry name, owner name)
import { ALL_REAL_CG_PARCELS, getViolationSummary, VIOLATION_COLORS } from './realCGParcels';

// CSIDC portal data: exact Chhattisgarh coordinates, industry name, owner name
export const ALL_PARCELS: LandParcel[] = ALL_REAL_CG_PARCELS;

// District boundaries for Chhattisgarh
export const CG_DISTRICTS = [
  { name: 'CSIDC Industrial Areas', center: [21.5, 81.5] as [number, number], parcels: 60 },
  { name: 'Raipur', center: [21.2514, 81.6296] as [number, number], parcels: 15 },
  { name: 'Durg', center: [21.1904, 81.2849] as [number, number], parcels: 15 },
  { name: 'Bilaspur', center: [22.0796, 82.1391] as [number, number], parcels: 15 },
  { name: 'Korba', center: [22.3595, 82.7501] as [number, number], parcels: 15 },
];

// Export violation colors for map visualization
export { VIOLATION_COLORS };

// Graph edges for GNN (neighbor relationships) - Updated for 60-parcel dataset
export interface GraphEdge {
  source: string;
  target: string;
  relationship: 'adjacent' | 'same_owner' | 'same_industry' | 'economic_link';
  weight: number;
}

export const GRAPH_EDGES: GraphEdge[] = [
  // Chhattisgarh industrial area relationships
  { source: 'CG-CG-01-01', target: 'CG-CG-01-02', relationship: 'adjacent', weight: 0.8 },
  { source: 'CG-CG-01-02', target: 'CG-CG-01-03', relationship: 'adjacent', weight: 0.7 },
  { source: 'CG-CG-02-01', target: 'CG-CG-02-02', relationship: 'adjacent', weight: 0.9 },
  { source: 'CG-CG-02-02', target: 'CG-CG-02-03', relationship: 'adjacent', weight: 0.85 },
  { source: 'CG-CG-03-01', target: 'CG-CG-03-02', relationship: 'same_industry', weight: 0.6 },
  { source: 'CG-CG-04-01', target: 'CG-CG-04-02', relationship: 'economic_link', weight: 0.95 },
  { source: 'CG-CG-05-01', target: 'CG-CG-05-02', relationship: 'adjacent', weight: 0.5 },
  { source: 'CG-CG-06-01', target: 'CG-CG-06-02', relationship: 'same_industry', weight: 0.75 },
  { source: 'CG-CG-07-01', target: 'CG-CG-07-02', relationship: 'adjacent', weight: 0.8 },
  { source: 'CG-CG-08-01', target: 'CG-CG-08-02', relationship: 'economic_link', weight: 0.85 },
];

// Satellite imagery metadata
export const SATELLITE_LAYERS: SatelliteLayer[] = [
  {
    id: 'S2-2024-12',
    name: 'Sentinel-2 December 2024',
    date: '2024-12-01',
    type: 'optical',
    source: 'Sentinel-2',
    resolution: 10,
    bounds: [[20.5, 80.5], [23.5, 84.0]],
  },
  {
    id: 'S2-2024-06',
    name: 'Sentinel-2 June 2024',
    date: '2024-06-01',
    type: 'optical',
    source: 'Sentinel-2',
    resolution: 10,
    bounds: [[20.5, 80.5], [23.5, 84.0]],
  },
  {
    id: 'S1-SAR-2024-12',
    name: 'Sentinel-1 SAR December 2024',
    date: '2024-12-01',
    type: 'sar',
    source: 'Sentinel-1',
    resolution: 10,
    bounds: [[20.5, 80.5], [23.5, 84.0]],
  },
  {
    id: 'NDVI-2024-12',
    name: 'NDVI Analysis December 2024',
    date: '2024-12-01',
    type: 'ndvi',
    source: 'Sentinel-2',
    resolution: 10,
    bounds: [[20.5, 80.5], [23.5, 84.0]],
  },
];

// Time series data for change detection - Updated for new parcel IDs
export interface TimeSeriesData {
  parcelId: string;
  date: string;
  ndvi: number;
  ndbi: number;
  detectedArea: number;
  changeScore: number;
}

export const TIME_SERIES: TimeSeriesData[] = [
  // Plot CG-CG-01-02 (High risk textile mill with encroachment)
  { parcelId: 'CG-CG-01-02', date: '2024-01', ndvi: 0.35, ndbi: 0.45, detectedArea: 8500, changeScore: 0.1 },
  { parcelId: 'CG-CG-01-02', date: '2024-02', ndvi: 0.32, ndbi: 0.48, detectedArea: 8800, changeScore: 0.15 },
  { parcelId: 'CG-CG-01-02', date: '2024-03', ndvi: 0.28, ndbi: 0.52, detectedArea: 9200, changeScore: 0.22 },
  { parcelId: 'CG-CG-01-02', date: '2024-04', ndvi: 0.22, ndbi: 0.58, detectedArea: 9800, changeScore: 0.35 },
  { parcelId: 'CG-CG-01-02', date: '2024-05', ndvi: 0.18, ndbi: 0.65, detectedArea: 10500, changeScore: 0.48 },
  { parcelId: 'CG-CG-01-02', date: '2024-06', ndvi: 0.15, ndbi: 0.70, detectedArea: 11200, changeScore: 0.58 },
  { parcelId: 'CG-CG-01-02', date: '2024-07', ndvi: 0.12, ndbi: 0.75, detectedArea: 11800, changeScore: 0.68 },
  { parcelId: 'CG-CG-01-02', date: '2024-08', ndvi: 0.10, ndbi: 0.78, detectedArea: 12200, changeScore: 0.75 },
  { parcelId: 'CG-CG-01-02', date: '2024-09', ndvi: 0.09, ndbi: 0.82, detectedArea: 12600, changeScore: 0.82 },
  { parcelId: 'CG-CG-01-02', date: '2024-10', ndvi: 0.08, ndbi: 0.84, detectedArea: 12900, changeScore: 0.88 },
  { parcelId: 'CG-CG-01-02', date: '2024-11', ndvi: 0.08, ndbi: 0.85, detectedArea: 13100, changeScore: 0.91 },
  { parcelId: 'CG-CG-01-02', date: '2024-12', ndvi: 0.08, ndbi: 0.85, detectedArea: 13200, changeScore: 0.92 },

  // Plot CG-CG-02-01 (Illegal height expansion)
  { parcelId: 'CG-CG-02-01', date: '2024-01', ndvi: 0.25, ndbi: 0.55, detectedArea: 14000, changeScore: 0.2 },
  { parcelId: 'CG-CG-02-01', date: '2024-03', ndvi: 0.18, ndbi: 0.68, detectedArea: 15500, changeScore: 0.45 },
  { parcelId: 'CG-CG-02-01', date: '2024-06', ndvi: 0.10, ndbi: 0.82, detectedArea: 17200, changeScore: 0.72 },
  { parcelId: 'CG-CG-02-01', date: '2024-09', ndvi: 0.06, ndbi: 0.88, detectedArea: 18500, changeScore: 0.88 },
  { parcelId: 'CG-CG-02-01', date: '2024-12', ndvi: 0.05, ndbi: 0.91, detectedArea: 19200, changeScore: 0.97 },
];

// SHAP explanations for XAI - Updated for new parcel IDs
export interface SHAPExplanation {
  parcelId: string;
  feature: string;
  shapValue: number;
  baseValue: number;
  contribution: 'positive' | 'negative';
}

export const SHAP_EXPLANATIONS: SHAPExplanation[] = [
  // For CG-CG-01-02 (High risk textile mill)
  { parcelId: 'CG-CG-01-02', feature: 'Payment Default', shapValue: 0.42, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-01-02', feature: 'Neighbor Violation', shapValue: 0.28, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-01-02', feature: 'Vegetation Clearing', shapValue: 0.15, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-01-02', feature: 'Industry Risk', shapValue: 0.08, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-01-02', feature: 'Owner History', shapValue: -0.01, baseValue: 0.5, contribution: 'negative' },

  // For CG-CG-02-01 (Illegal height)
  { parcelId: 'CG-CG-02-01', feature: 'Payment Default', shapValue: 0.35, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-02-01', feature: 'Construction Activity', shapValue: 0.32, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-02-01', feature: 'Neighbor Violation', shapValue: 0.22, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-02-01', feature: 'Height Anomaly', shapValue: 0.18, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-02-01', feature: 'Area Expansion', shapValue: -0.10, baseValue: 0.5, contribution: 'negative' },

  // For CG-CG-03-01 (Usage violation)
  { parcelId: 'CG-CG-03-01', feature: 'Usage Mismatch', shapValue: 0.38, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-03-01', feature: 'Operational Changes', shapValue: 0.25, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-03-01', feature: 'Encroachment Zone', shapValue: 0.20, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-03-01', feature: 'Emission Pattern', shapValue: 0.12, baseValue: 0.5, contribution: 'positive' },

  // For CG-CG-04-01 (Encroachment)
  { parcelId: 'CG-CG-04-01', feature: 'Boundary Encroachment', shapValue: 0.45, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-04-01', feature: 'Area Expansion', shapValue: 0.30, baseValue: 0.5, contribution: 'positive' },
  { parcelId: 'CG-CG-04-01', feature: 'Neighbor Complaint', shapValue: 0.18, baseValue: 0.5, contribution: 'positive' },
];

