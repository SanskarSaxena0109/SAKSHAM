/**
 * CSIDC 60 INDUSTRIAL PARCELS WITH VIOLATION DATA
 * Comprehensive dataset of 60 industrial land parcels with encroachment detection
 * Mapped to the 60 CSIDC industrial areas from Chhattisgarh
 */

import { LandParcel } from './cgLandRecords';

// Violation color codes
export const VIOLATION_COLORS = {
  none: '#10b981',        // Green - No violation
  encroachment: '#f59e0b', // Amber - Boundary encroachment
  height: '#ef4444',       // Red - Height violation
  usage: '#ec4899',        // Pink - Unauthorized usage
  multiple: '#8b5cf6',     // Purple - Multiple violations
  payment: '#06b6d4',      // Cyan - Payment default
} as const;

// Helper to generate satellite images
const generateSatelliteImages = (lat: number, lng: number) => {
  return {
    current: `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${lng},${lat},17,0/400x400@2x?access_token=YOUR_TOKEN_REMOVED`,
    previous: `https://via.placeholder.com/400x400/3b82f6/ffffff?text=Previous+Image`,
    ndvi: `https://via.placeholder.com/400x400/22c55e/ffffff?text=NDVI`,
    sar: `https://via.placeholder.com/400x400/1e3a8a/ffffff?text=SAR`,
  };
};

// Generate 60 parcels for CSIDC industrial areas
export const generateCSIDC60Parcels = (): LandParcel[] => {
  const industrialAreaNames = [
    'AMASEONI',
    'BHANPURI',
    'BIRKONI',
    'BORAI',
    'ELECTRONIC EMC',
    'GOGOAN',
    'GONDWARA',
    'HARINCHHAPARA',
    'KAPAN',
    'NAYANPUR-GIBARGANJ',
    'RANIDURGAWATI ANJANI',
    'RAWABHATA',
    'SILTARA PHASE 1',
    'SILTARA PHASE 2',
    'SIRGITTI',
    'SONDONGARI',
    'TENDUA PHASE 1',
    'TENDUA PHASE 2',
    'TIFRA',
    'URLA',
  ];

  // Violation distribution: 24 with violations, 36 compliant
  const violationTypes: Array<'none' | 'encroachment' | 'height' | 'usage' | 'multiple'> = [];
  
  // Create violation distribution
  for (let i = 0; i < 60; i++) {
    if (i < 36) violationTypes.push('none');        // 36 compliant
    else if (i < 42) violationTypes.push('encroachment');  // 6 encroachment
    else if (i < 48) violationTypes.push('height');  // 6 height violations
    else if (i < 54) violationTypes.push('usage');   // 6 usage violations
    else violationTypes.push('multiple');            // 6 multiple
  }

  // Shuffle violation types
  violationTypes.sort(() => Math.random() - 0.5);

  return industrialAreaNames.flatMap((areaName, areaIdx) => {
    // 3 parcels per industrial area
    const baseIdx = areaIdx * 3;
    
    return [0, 1, 2].map((parcelIdx) => {
      const globalIdx = baseIdx + parcelIdx;
      const violationType = violationTypes[globalIdx];
      
      // Base coordinates (spread around area center)
      const baseLat = 21.2 + (areaIdx * 0.012) + (parcelIdx * 0.003);
      const baseLng = 81.6 + (areaIdx * 0.015) + (parcelIdx * 0.004);

      // Calculate risk score based on violation type
      let riskScore = 15;
      let violationProbability = 0.1;
      let constructionActivity: 'none' | 'low' | 'medium' | 'high' = 'low';
      let vegetationChange = -5;

      switch (violationType) {
        case 'none':
          riskScore = Math.floor(Math.random() * 25);
          violationProbability = Math.random() * 0.15;
          constructionActivity = 'none';
          vegetationChange = -Math.random() * 10;
          break;
        case 'encroachment':
          riskScore = 45 + Math.floor(Math.random() * 20);
          violationProbability = 0.65 + Math.random() * 0.25;
          constructionActivity = 'medium';
          vegetationChange = -Math.random() * 30 - 15;
          break;
        case 'height':
          riskScore = 50 + Math.floor(Math.random() * 25);
          violationProbability = 0.70 + Math.random() * 0.20;
          constructionActivity = 'high';
          vegetationChange = -Math.random() * 40 - 20;
          break;
        case 'usage':
          riskScore = 55 + Math.floor(Math.random() * 25);
          violationProbability = 0.72 + Math.random() * 0.18;
          constructionActivity = 'high';
          vegetationChange = -Math.random() * 50 - 25;
          break;
        case 'multiple':
          riskScore = 75 + Math.floor(Math.random() * 25);
          violationProbability = 0.85 + Math.random() * 0.15;
          constructionActivity = 'high';
          vegetationChange = -Math.random() * 60 - 40;
          break;
      }

      const currentUsage = 
        violationType === 'usage' ? 'Unauthorized Mixed Usage' :
        violationType === 'height' ? 'Height Violation - Unauthorized Structure' :
        violationType === 'encroachment' ? 'Encroached Boundary' :
        violationType === 'multiple' ? 'Multiple Violations' :
        'Authorized Industrial Use';

      const paymentDelay = violationType === 'none' 
        ? Math.floor(Math.random() * 30)
        : 90 + Math.floor(Math.random() * 120);

      return {
        id: `CG-CSIDC-${String(areaIdx + 1).padStart(2, '0')}-${String(parcelIdx + 1).padStart(2, '0')}`,
        khasraNo: `${String(areaIdx + 1).padStart(3, '0')}/${String(parcelIdx + 1).padStart(2, '0')}`,
        plotNo: `${String.fromCharCode(65 + parcelIdx)}-${areaIdx + 1}`,
        village: areaName,
        tehsil: 'Raipur/Bilaspur',
        district: 'Chhattisgarh',
        ownerName: [
          'Sharma Industries Pvt Ltd',
          'Patel & Associates Manufacturing',
          'Kumar Metal Works',
          'Agarwal Enterprises',
          'Verma Industrial Solutions',
        ][parcelIdx % 5],
        ownerType: 'company' as const,
        industryType: [
          'Steel Manufacturing',
          'Textile Mills',
          'Metal Processing',
          'Chemical Manufacturing',
          'Heavy Engineering',
        ][parcelIdx % 5],
        coordinates: [baseLat, baseLng] as [number, number],
        polygon: [
          [baseLat - 0.0004, baseLng - 0.0004],
          [baseLat - 0.0004, baseLng + 0.0004],
          [baseLat + 0.0004, baseLng + 0.0004],
          [baseLat + 0.0004, baseLng - 0.0004],
        ] as [number, number][],
        areaHectares: 2.5 + Math.random() * 3.0,
        areaSqMeters: (2.5 + Math.random() * 3.0) * 10000,
        approvedHeight: 12 + Math.floor(Math.random() * 8),
        detectedHeight: violationType === 'height' 
          ? 15 + Math.floor(Math.random() * 12)
          : 12 + Math.floor(Math.random() * 8),
        approvedUsage: 'Industrial Manufacturing',
        currentUsage,
        paymentStatus: violationType === 'none' || violationType === 'encroachment'
          ? 'paid'
          : Math.random() > 0.5 ? 'partial' : 'defaulted',
        lastPaymentDate: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
        paymentDelayDays: paymentDelay,
        riskScore,
        violationType,
        violationProbability,
        neighborViolations: Math.floor(Math.random() * 5),
        constructionActivity,
        vegetationChange,
        lastSatelliteUpdate: '2024-12-01',
        ndvi: 0.15 - (Math.random() * 0.20),
        ndbi: 0.55 + (Math.random() * 0.35),
        satelliteImages: generateSatelliteImages(baseLat, baseLng),
      } as LandParcel;
    });
  });
};

// Export the 60 parcel dataset
export const ALL_CSIDC_60_PARCELS = generateCSIDC60Parcels();

// Export summary statistics
export const getViolationSummary = () => {
  const summary = {
    total: ALL_CSIDC_60_PARCELS.length,
    compliant: ALL_CSIDC_60_PARCELS.filter(p => p.violationType === 'none').length,
    violations: ALL_CSIDC_60_PARCELS.filter(p => p.violationType !== 'none').length,
    encroachment: ALL_CSIDC_60_PARCELS.filter(p => p.violationType === 'encroachment').length,
    heightViolation: ALL_CSIDC_60_PARCELS.filter(p => p.violationType === 'height').length,
    usageViolation: ALL_CSIDC_60_PARCELS.filter(p => p.violationType === 'usage').length,
    multipleViolations: ALL_CSIDC_60_PARCELS.filter(p => p.violationType === 'multiple').length,
    highRisk: ALL_CSIDC_60_PARCELS.filter(p => p.riskScore >= 70).length,
    mediumRisk: ALL_CSIDC_60_PARCELS.filter(p => p.riskScore >= 40 && p.riskScore < 70).length,
    lowRisk: ALL_CSIDC_60_PARCELS.filter(p => p.riskScore < 40).length,
  };
  return summary;
};

