// Helper to generate satellite imagery URLs for parcels
// In production, this would fetch from actual Sentinel-2/Sentinel-1 APIs

export const generateSatelliteImagesForParcel = (lat: number, lng: number, zoom: number = 17) => {
  // For demo: Using Mapbox static maps API  
  // In production: Replace with ESA Copernicus API or Google Earth Engine
  const mapboxToken = 'YOUR_TOKEN_REMOVED';
  
  return {
    current: `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${lng},${lat},${zoom},0/600x400@2x?access_token=${mapboxToken}`,
    previous: `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${lng},${lat},${zoom-1},0/600x400@2x?access_token=${mapboxToken}`,
    ndvi: createNDVIPlaceholder(lat, lng),
    sar: createSARPlaceholder(lat, lng),
  };
};

const createNDVIPlaceholder = (lat: number, lng: number) => {
  // Generate SVG-based NDVI visualization placeholder
  const svg = `
    <svg width="600" height="400" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ndviGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#8B4513;stop-opacity:1" />
          <stop offset="30%" style="stop-color:#D2691E;stop-opacity:1" />
          <stop offset="60%" style="stop-color:#9ACD32;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#228B22;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="600" height="400" fill="url(#ndviGradient)"/>
      <text x="300" y="200" font-family="Arial" font-size="24" fill="white" text-anchor="middle" font-weight="bold">
        NDVI Analysis
      </text>
      <text x="300" y="230" font-family="Arial" font-size="14" fill="white" text-anchor="middle">
        ${lat.toFixed(4)}, ${lng.toFixed(4)}
      </text>
      <text x="300" y="260" font-family="Arial" font-size="12" fill="white" text-anchor="middle" opacity="0.8">
        Sentinel-2 Derived (10m resolution)
      </text>
    </svg>
  `;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const createSARPlaceholder = (lat: number, lng: number) => {
  // Generate SVG-based SAR visualization placeholder
  const svg = `
    <svg width="600" height="400" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#000033;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#003366;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#0066CC;stop-opacity:1" />
        </linearGradient>
        <pattern id="noise" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#003366" opacity="0.3"/>
          <circle cx="2" cy="2" r="1" fill="white" opacity="0.1"/>
        </pattern>
      </defs>
      <rect width="600" height="400" fill="url(#sarGradient)"/>
      <rect width="600" height="400" fill="url(#noise)"/>
      <text x="300" y="200" font-family="Arial" font-size="24" fill="#00BFFF" text-anchor="middle" font-weight="bold">
        SAR (Radar) Imaging
      </text>
      <text x="300" y="230" font-family="Arial" font-size="14" fill="#87CEEB" text-anchor="middle">
        ${lat.toFixed(4)}, ${lng.toFixed(4)}
      </text>
      <text x="300" y="260" font-family="Arial" font-size="12" fill="#87CEEB" text-anchor="middle" opacity="0.8">
        Sentinel-1 C-Band (All-Weather)
      </text>
    </svg>
  `;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

