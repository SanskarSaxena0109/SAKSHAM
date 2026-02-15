import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useStore } from '../../store/useStore';
import api, { IndustrialArea, WordExtractLocation } from '../../services/api';
import { VIOLATION_COLORS } from '../../data/cgLandRecords';

function formatPopupContent(area: IndustrialArea): string {
  const lat = area.latitude ?? area.centroid[0];
  const lng = area.longitude ?? area.centroid[1];
  const rows = [
    ['Name', area.name],
    ['ID', area.id],
    ['Geometry type', area.geometry_type ?? '—'],
    ['Latitude', lat != null ? lat.toFixed(6) : '—'],
    ['Longitude', lng != null ? lng.toFixed(6) : '—'],
    ['Centroid', area.centroid ? `${area.centroid[0].toFixed(6)}°N, ${area.centroid[1].toFixed(6)}°E` : '—'],
    ['BBox min X', area.bbox_minx != null ? String(area.bbox_minx) : '—'],
    ['BBox min Y', area.bbox_miny != null ? String(area.bbox_miny) : '—'],
    ['BBox max X', area.bbox_maxx != null ? String(area.bbox_maxx) : '—'],
    ['BBox max Y', area.bbox_maxy != null ? String(area.bbox_maxy) : '—'],
    ['Polygon points', area.coordinates_count != null ? String(area.coordinates_count) : (area.polygon?.length ?? '—')],
  ];
  return `
    <div class="p-3 min-w-[280px] bg-gray-900 text-white rounded-lg text-left">
      <div class="font-bold text-cyan-400 text-lg border-b border-gray-700 pb-2 mb-2">🏭 ${area.name}</div>
      <div class="text-xs space-y-1 font-mono">
        ${rows.map(([k, v]) => `<div><span class="text-gray-500">${k}:</span> <span class="text-gray-200">${v}</span></div>`).join('')}
      </div>
    </div>
  `;
}

export function MapView() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const industrialPolygonsRef = useRef<L.Polygon[]>([]);
  const industrialLabelsRef = useRef<L.Marker[]>([]);
  const parcelPolygonsRef = useRef<L.Polygon[]>([]);
  const parcelMarkersRef = useRef<L.CircleMarker[]>([]);
  const parcelLabelsRef = useRef<L.Marker[]>([]);
  const wordMarkersRef = useRef<L.Marker[]>([]);
  const [industrialAreas, setIndustrialAreas] = useState<IndustrialArea[]>([]);
  const [wordLocations, setWordLocations] = useState<WordExtractLocation[]>([]);
  const [wordExtractError, setWordExtractError] = useState<string | null>(null);
  const [showListPanel, setShowListPanel] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const isNavigatingRef = useRef(false);
  const lastNavigationCenterRef = useRef<[number, number] | null>(null);
  const initialBoundsFitDoneRef = useRef(false);
  const parcelBoundsFitDoneRef = useRef(false);
  
  const { mapCenter, mapZoom, setMapCenter, setMapZoom, filteredParcels } = useStore();

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const el = mapRef.current;
    let cancelled = false;
    let map: L.Map | null = null;
    let sizeCheckTimeout: ReturnType<typeof setTimeout> | null = null;

    const initMap = () => {
      if (cancelled || !el) return;
      map = L.map(el, {
        center: mapCenter,
        zoom: mapZoom,
        zoomControl: true,
      });

      const satelliteLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 19,
        }
      );

      const streetLayer = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }
      );

      satelliteLayer.addTo(map);

      const baseLayers = {
        'Satellite': satelliteLayer,
        'Street Map': streetLayer,
      };

      L.control.layers(baseLayers).addTo(map);
      L.control.scale({ imperial: false }).addTo(map);

      map.on('moveend', () => {
        if (isNavigatingRef.current) return;
        const center = map!.getCenter();
        const newCenter: [number, number] = [center.lat, center.lng];
        lastNavigationCenterRef.current = newCenter;
        setMapCenter(newCenter);
        setMapZoom(map!.getZoom());
      });

      mapInstanceRef.current = map;
      lastNavigationCenterRef.current = mapCenter;
      setMapReady(true);

      // Fix white screen when navigating from Detector: recalc size after layout
      sizeCheckTimeout = setTimeout(() => {
        if (map && !cancelled) map.invalidateSize();
      }, 200);
    };

    // Defer so container has dimensions when navigating from another page
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!cancelled) initMap();
      });
    });

    api.getIndustrialAreas().then(setIndustrialAreas).catch(() => setIndustrialAreas([]));

    return () => {
      cancelled = true;
      setMapReady(false);
      cancelAnimationFrame(raf);
      if (sizeCheckTimeout) clearTimeout(sizeCheckTimeout);
      if (map) {
        map.remove();
        map = null;
      }
      mapInstanceRef.current = null;
      initialBoundsFitDoneRef.current = false;
      parcelBoundsFitDoneRef.current = false;
    };
  }, []);

  // Industrial area boundaries from CSV (Chhattisgarh) + name labels at centroid
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !industrialAreas.length) return;

    industrialPolygonsRef.current.forEach(p => p.remove());
    industrialPolygonsRef.current = [];
    industrialLabelsRef.current.forEach(m => m.remove());
    industrialLabelsRef.current = [];

    const industrialColor = '#06b6d4';
    const industrialFillOpacity = 0.12;

    industrialAreas.forEach((area) => {
      if (!area.polygon || area.polygon.length < 3) return;

      // Draw polygon boundary
      const polygon = L.polygon(area.polygon as L.LatLngExpression[], {
        color: industrialColor,
        fillColor: industrialColor,
        fillOpacity: industrialFillOpacity,
        weight: 2.5,
        dashArray: '4,3',
        lineCap: 'round',
        lineJoin: 'round',
      });
      polygon.bindPopup(formatPopupContent(area));
      polygon.addTo(map);
      industrialPolygonsRef.current.push(polygon);

      // Add hover effect
      polygon.on('mouseover', function() {
        this.setStyle({ weight: 4, fillOpacity: 0.25, dashArray: 'none' });
      });
      polygon.on('mouseout', function() {
        this.setStyle({ weight: 2.5, fillOpacity: industrialFillOpacity, dashArray: '4,3' });
      });

      // Add name label at centroid
      const [lat, lng] = area.centroid;
      const labelIcon = L.divIcon({
        html: `
          <div style="
            white-space: nowrap;
            font-size: 13px;
            font-weight: 700;
            color: #fff;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.9), -2px -2px 4px rgba(0,0,0,0.9);
            background: linear-gradient(135deg, rgba(6, 182, 212, 0.95) 0%, rgba(8, 145, 178, 0.95) 100%);
            padding: 6px 12px;
            border-radius: 8px;
            border: 2px solid rgba(255,255,255,0.6);
            box-shadow: 0 4px 12px rgba(0,0,0,0.4);
            letter-spacing: 0.5px;
          ">${area.name}</div>
        `,
        className: 'industrial-area-label',
        iconSize: undefined,
        iconAnchor: [0, 0],
      });
      const labelMarker = L.marker([lat, lng], { icon: labelIcon, zIndexOffset: 1000 });
      labelMarker.bindPopup(formatPopupContent(area));
      labelMarker.addTo(map);
      industrialLabelsRef.current.push(labelMarker);
    });

    // Fit bounds once when industrial areas first load (stable view, no fluctuation)
    if (industrialAreas.length > 0 && !initialBoundsFitDoneRef.current) {
      initialBoundsFitDoneRef.current = true;
      isNavigatingRef.current = true;
      const bounds = L.latLngBounds(
        industrialAreas.flatMap((a) => (a.polygon?.length ? a.polygon : [a.centroid]))
      );
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
      setTimeout(() => {
        const center = map.getCenter();
        const newCenter: [number, number] = [center.lat, center.lng];
        lastNavigationCenterRef.current = newCenter;
        setMapCenter(newCenter);
        setMapZoom(map.getZoom());
        isNavigatingRef.current = false;
      }, 500);
    }
  }, [industrialAreas, setMapCenter, setMapZoom]);

  // CSIDC parcels: plot-wise precise boundary, encroachment highlight, industry/owner
  // Depends on mapReady so we draw after the map exists (created in deferred RAF).
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!mapReady || !map || !filteredParcels || filteredParcels.length === 0) return;

    parcelPolygonsRef.current.forEach(p => p.remove());
    parcelPolygonsRef.current = [];
    parcelMarkersRef.current.forEach(m => m.remove());
    parcelMarkersRef.current = [];
    parcelLabelsRef.current.forEach(m => m.remove());
    parcelLabelsRef.current = [];

    let validParcelCount = 0;
    const allPoints: [number, number][] = [];

    filteredParcels.forEach((parcel) => {
      // Support both [lat, lng] and API shapes (e.g. coordinates_lat/lng or [lng, lat] swap)
      const raw = parcel.coordinates;
      let lat: number;
      let lng: number;
      if (Array.isArray(raw) && raw.length >= 2) {
        const a = Number(raw[0]);
        const b = Number(raw[1]);
        // Chhattisgarh: lat 17–24, lng 80–84 — if a in 80–84 and b in 17–24, treat as [lng, lat]
        if (a >= 80 && a <= 84 && b >= 17 && b <= 24) {
          lng = a;
          lat = b;
        } else {
          lat = a;
          lng = b;
        }
      } else {
        return;
      }
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      if (lat < 20.0 || lat > 24.5 || lng < 80.0 || lng > 84.5) return;

      validParcelCount++;
      allPoints.push([lat, lng]);
      const violationType = parcel.violationType ?? 'none';
      const violationColor = VIOLATION_COLORS[violationType] || '#10b981';
      const isEncroachment = violationType === 'encroachment' || violationType === 'multiple';

      // Precise plot boundary polygon (plot-wise)
      const ring = parcel.polygon && parcel.polygon.length >= 3
        ? (parcel.polygon as L.LatLngExpression[])
        : [
            [lat - 0.00035, lng - 0.00035],
            [lat - 0.00035, lng + 0.00035],
            [lat + 0.00035, lng + 0.00035],
            [lat + 0.00035, lng - 0.00035],
          ] as L.LatLngExpression[];

      const boundaryStyle: L.PolylineOptions = isEncroachment
        ? {
            color: '#f59e0b',
            fillColor: '#f59e0b',
            fillOpacity: 0.35,
            weight: 3,
            dashArray: '8, 6',
            lineCap: 'round',
            lineJoin: 'round',
          }
        : {
            color: violationColor,
            fillColor: violationColor,
            fillOpacity: 0.2,
            weight: 2,
            dashArray: violationType === 'none' ? undefined : '4, 4',
          };

      const polygon = L.polygon(ring, boundaryStyle);
      const encroachmentBlock =
        (violationType === 'encroachment' || violationType === 'multiple') && parcel.violationDescription
          ? `
          <div class="border-l-4 border-amber-500 bg-amber-950/40 p-2 rounded-r mt-2 text-left">
            <div class="font-bold text-amber-400 text-xs uppercase">⚠️ Encroachment (Plot ${parcel.plotNo})</div>
            <div class="text-amber-200 text-xs mt-1">${parcel.violationDescription}</div>
          </div>
          `
          : '';

      const popupContent = `
        <div class="p-3 min-w-[340px] bg-gray-900 text-white rounded-lg border border-gray-700 text-left">
          <div class="font-bold text-cyan-400 text-base border-b border-gray-700 pb-2 mb-2">
            📍 Plot ${parcel.plotNo} — ${parcel.village}
          </div>
          ${isEncroachment ? '<div class="text-amber-400 font-bold text-sm mb-2">⚠️ ENCROACHMENT</div>' : ''}
          <div class="font-semibold text-white mb-1">Industry: <span class="text-cyan-300">${parcel.industryType}</span></div>
          <div class="font-semibold text-white mb-2">Owner: <span class="text-amber-200">${parcel.ownerName}</span></div>
          <div class="text-xs space-y-1.5 font-mono text-gray-300 border-t border-gray-700 pt-2">
            <div><span class="text-gray-500">Boundary:</span> precise plot extent (map outline)</div>
            <div><span class="text-gray-500">Khasra:</span> ${parcel.khasraNo} | ID: ${parcel.id}</div>
            <div><span class="text-gray-500">Location:</span> ${lat.toFixed(6)}°N, ${lng.toFixed(6)}°E</div>
            <div><span class="text-gray-500">Violation:</span> <span style="color: ${violationColor}">${violationType}</span> | Risk: ${parcel.riskScore ?? '—'}</div>
            <div><span class="text-gray-500">Address:</span> ${parcel.address || parcel.village}</div>
            ${encroachmentBlock}
          </div>
        </div>
      `;
      polygon.bindPopup(popupContent);
      polygon.on('mouseover', function () {
        this.setStyle({ weight: isEncroachment ? 4 : 3, fillOpacity: isEncroachment ? 0.5 : 0.35 });
      });
      polygon.on('mouseout', function () {
        this.setStyle({ weight: isEncroachment ? 3 : 2, fillOpacity: isEncroachment ? 0.35 : 0.2 });
      });
      polygon.addTo(map);
      parcelPolygonsRef.current.push(polygon);

      // Circle marker at centroid
      const circle = L.circleMarker([lat, lng], {
        radius: isEncroachment ? 10 : 8,
        fillColor: violationColor,
        color: isEncroachment ? '#f59e0b' : '#fff',
        weight: isEncroachment ? 3 : 2.5,
        opacity: 1,
        fillOpacity: 0.9,
        className: 'parcel-marker',
      });
      circle.bindPopup(popupContent);
      circle.on('mouseover', function () {
        this.setStyle({ radius: isEncroachment ? 14 : 12, weight: isEncroachment ? 4 : 3.5 });
      });
      circle.on('mouseout', function () {
        this.setStyle({ radius: isEncroachment ? 10 : 8, weight: isEncroachment ? 3 : 2.5 });
      });
      circle.addTo(map);
      parcelMarkersRef.current.push(circle);

      // Label: plot-wise with encroachment badge
      const labelIcon = L.divIcon({
        html: `
          <div style="
            white-space: nowrap;
            font-size: 11px;
            font-weight: 700;
            color: #fff;
            text-shadow: 1px 1px 3px rgba(0,0,0,0.9);
            background: ${isEncroachment ? 'rgba(245, 158, 11, 0.95)' : 'rgba(15, 23, 42, 0.92)'};
            padding: 4px 8px;
            border-radius: 6px;
            border: 1px solid ${isEncroachment ? 'rgba(251, 191, 36, 0.8)' : 'rgba(148, 163, 184, 0.4)'};
            max-width: 200px;
          ">
            ${isEncroachment ? '<span style="color:#fef3c7">⚠ Encroachment</span> ' : ''}
            <span style="color: #38bdf8;">Plot ${parcel.plotNo}</span>
            <div style="color: #94a3b8; font-size: 10px;">${parcel.industryType}</div>
            <div style="color: #64748b; font-size: 9px;">${parcel.ownerName} · ${parcel.village}</div>
          </div>
        `,
        className: 'parcel-label',
        iconSize: undefined,
        iconAnchor: [0, 0],
      });
      const labelMarker = L.marker([lat + 0.0004, lng], { icon: labelIcon, zIndexOffset: 500 });
      labelMarker.bindPopup(popupContent);
      labelMarker.addTo(map);
      parcelLabelsRef.current.push(labelMarker);
    });

    // Fit map to parcel bounds once when we have parcels but industrial areas didn't load (or to include both)
    if (validParcelCount > 0 && allPoints.length > 0 && !parcelBoundsFitDoneRef.current && !initialBoundsFitDoneRef.current) {
      parcelBoundsFitDoneRef.current = true;
      isNavigatingRef.current = true;
      const bounds = L.latLngBounds(allPoints);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
      setTimeout(() => {
        const center = map.getCenter();
        lastNavigationCenterRef.current = [center.lat, center.lng];
        setMapCenter([center.lat, center.lng]);
        setMapZoom(map.getZoom());
        isNavigatingRef.current = false;
      }, 500);
    }

    console.log(`✅ Rendered ${validParcelCount} parcels with plot boundaries, encroachment highlighted`);
  }, [filteredParcels, mapReady, setMapCenter, setMapZoom]);

  // Word-extracted locations (from .docx): plot those with lat/lng
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    wordMarkersRef.current.forEach(m => m.remove());
    wordMarkersRef.current = [];

    const withCoords = wordLocations.filter(
      (loc) => loc.latitude != null && loc.longitude != null && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)
    );
    withCoords.forEach((loc, idx) => {
      const lat = loc.latitude!;
      const lng = loc.longitude!;
      const labelIcon = L.divIcon({
        html: `
          <div style="
            white-space: nowrap;
            font-size: 11px;
            font-weight: 700;
            color: #fff;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
            background: rgba(34, 197, 94, 0.9);
            padding: 4px 8px;
            border-radius: 6px;
            border: 1px solid rgba(255,255,255,0.5);
          ">
            📄 ${loc.name || 'Word'}
          </div>
        `,
        className: 'word-location-marker',
        iconSize: undefined,
        iconAnchor: [0, 0],
      });
      const marker = L.marker([lat, lng], { icon: labelIcon });
      marker.bindPopup(`
        <div class="p-3 min-w-[260px] bg-gray-900 text-white rounded-lg">
          <div class="font-bold text-green-400 text-sm border-b border-gray-700 pb-2 mb-2">📄 From Word</div>
          <div class="text-xs space-y-1">
            <div><span class="text-gray-500">Name/Industry:</span> ${loc.name || '—'}</div>
            <div><span class="text-gray-500">Owner:</span> ${loc.owner || '—'}</div>
            <div><span class="text-gray-500">Location:</span> ${loc.location || '—'}</div>
            <div><span class="text-gray-500">Coordinates:</span> ${lat.toFixed(6)}°N, ${lng.toFixed(6)}°E</div>
          </div>
        </div>
      `);
      marker.addTo(map);
      wordMarkersRef.current.push(marker);
    });
  }, [wordLocations]);

  const handleWordUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setWordExtractError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.docx')) {
      setWordExtractError('Please upload a .docx file');
      return;
    }
    api.extractWord(file).then((res) => {
      setWordLocations(res.locations || []);
      if ((res.summary?.with_coordinates ?? 0) === 0 && (res.locations?.length ?? 0) > 0) {
        setWordExtractError('No rows with latitude/longitude found. Add Lat/Lng columns to your Word table.');
      }
    }).catch((err) => {
      setWordExtractError(err.message || 'Word extraction failed');
      setWordLocations([]);
    });
  };

  // Fly to searched location only when user requests a new center (prevents map fluctuation)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (isNavigatingRef.current) return;

    const last = lastNavigationCenterRef.current;
    const isSameCenter = last &&
      Math.abs(last[0] - mapCenter[0]) < 0.0001 &&
      Math.abs(last[1] - mapCenter[1]) < 0.0001;
    const isSameZoom = Math.abs(map.getZoom() - mapZoom) < 0.5;
    if (isSameCenter && isSameZoom) return;

    isNavigatingRef.current = true;
    lastNavigationCenterRef.current = mapCenter;
    map.flyTo(mapCenter, mapZoom, { duration: 1.2 });
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 1300);
  }, [mapCenter, mapZoom]);

  return (
    <div className="relative w-full h-full min-h-[400px]">
      <div ref={mapRef} className="w-full h-full min-h-[400px]" />
      
      {/* Legend - Industrial Areas & Parcel Violations */}
      <div className="absolute bottom-8 left-4 bg-gray-900/95 backdrop-blur-sm rounded-xl p-4 text-white text-sm z-[1000] border border-gray-700 max-w-xs">
        {/* Industrial Areas Section */}
        <div className="mb-4">
          <div className="font-semibold mb-2 flex items-center gap-2">
            <span className="text-cyan-400 text-lg">🏭</span>
            Industrial Areas
          </div>
          <div className="space-y-1 text-xs text-gray-300 ml-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-1 border-t-2 border-cyan-400 border-dashed"></div>
              <span>Boundary</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-cyan-400/20 border border-cyan-400"></div>
              <span>Fill</span>
            </div>
          </div>
        </div>

        {/* Parcel Violations Section */}
        <div className="border-t border-gray-700 pt-3 mt-3">
          <div className="font-semibold mb-2 flex items-center gap-2">
            <span className="text-lg">📍</span>
            Parcel Violations
          </div>
          <div className="space-y-1.5 text-xs ml-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#10b981' }}></div>
              <span className="text-gray-300">Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#f59e0b' }}></div>
              <span className="text-gray-300">Encroachment</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#ef4444' }}></div>
              <span className="text-gray-300">Height</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#ec4899' }}></div>
              <span className="text-gray-300">Usage</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#8b5cf6' }}></div>
              <span className="text-gray-300">Multiple</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#06b6d4' }}></div>
              <span className="text-gray-300">Payment</span>
            </div>
          </div>
          <div className="mt-2 pt-2 border-t border-gray-700 text-gray-400 text-xs">
            {filteredParcels?.length || 0} plots · boundaries shown
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="w-6 h-0.5 border-t-2 border-amber-500 border-dashed" />
            <span className="text-xs text-amber-400">Encroachment boundary</span>
          </div>
        </div>
        <div className="border-t border-gray-700 mt-3 pt-3">
          <div className="font-semibold mb-2 text-green-400">📄 Word data</div>
          <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-300 hover:text-white">
            <input type="file" accept=".docx" className="hidden" onChange={handleWordUpload} />
            <span className="px-2 py-1.5 rounded bg-gray-700 hover:bg-gray-600">Import .docx</span>
          </label>
          {wordLocations.length > 0 && (
            <div className="text-xs text-gray-400 mt-1">
              {wordLocations.filter(l => l.latitude != null && l.longitude != null).length} with coordinates
            </div>
          )}
          {wordExtractError && (
            <div className="text-xs text-red-400 mt-1">{wordExtractError}</div>
          )}
        </div>
      </div>

      {/* All locations panel: name + every CSV value */}
      {showListPanel && industrialAreas.length > 0 && (
        <div className="absolute top-4 right-4 w-[420px] max-h-[75vh] bg-gray-900/95 backdrop-blur-sm rounded-xl border border-cyan-600/40 z-[1000] flex flex-col overflow-hidden shadow-lg">
          <div className="p-4 border-b border-cyan-600/30 flex items-center justify-between bg-gradient-to-r from-gray-900 to-gray-800">
            <div>
              <span className="font-bold text-cyan-400 block">🏭 Industrial Areas</span>
              <span className="text-xs text-gray-400">{industrialAreas.length} locations from CSIDC</span>
            </div>
            <button
              type="button"
              onClick={() => setShowListPanel(false)}
              className="text-gray-400 hover:text-cyan-400 p-1 hover:bg-gray-700 rounded transition"
              aria-label="Close panel"
            >
              ✕
            </button>
          </div>
          <div className="overflow-y-auto p-3 space-y-2 flex-1">
            {industrialAreas.map((area, idx) => (
              <div
                key={area.id}
                className="bg-gray-800/60 hover:bg-gray-800 rounded-lg px-3 py-2.5 text-xs border border-gray-700/50 hover:border-cyan-500/50 transition cursor-pointer"
                onClick={() => {
                  // Pan to this area
                  const map = mapInstanceRef.current;
                  if (map && area.polygon?.length) {
                    const bounds = L.latLngBounds(area.polygon as L.LatLngExpression[]);
                    map.flyToBounds(bounds, { padding: [50, 50], maxZoom: 14 });
                  }
                }}
              >
                <div className="font-bold text-cyan-400 text-sm mb-1.5 flex items-start justify-between">
                  <span>{idx + 1}. {area.name}</span>
                  <span className="text-gray-500 text-xs">{area.coordinates_count ?? 0} pts</span>
                </div>
                <div className="space-y-0.5 text-gray-300">
                  <div className="flex justify-between">
                    <span className="text-gray-500">ID:</span>
                    <span className="text-gray-200 font-mono text-xs">{area.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Location:</span>
                    <span className="font-mono text-xs">
                      {area.centroid?.[0] != null && area.centroid?.[1] != null
                        ? `${Number(area.centroid[0]).toFixed(4)}°N, ${Number(area.centroid[1]).toFixed(4)}°E`
                        : '—'}
                    </span>
                  </div>
                  {area.geometry_type && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Geometry:</span>
                      <span className="text-gray-200 text-xs">{area.geometry_type}</span>
                    </div>
                  )}
                  {area.bbox_minx && area.bbox_maxx && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Bounds:</span>
                      <span className="text-gray-200 text-xs">
                        {(area.bbox_maxx - area.bbox_minx).toFixed(0)}m × {(area.bbox_maxy! - area.bbox_miny!).toFixed(0)}m
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {!showListPanel && industrialAreas.length > 0 && (
        <button
          type="button"
          onClick={() => setShowListPanel(true)}
          className="absolute top-4 right-4 bg-gray-900/95 backdrop-blur-sm rounded-lg px-3 py-2 text-cyan-400 text-sm font-medium z-[1000] border border-gray-700 hover:bg-gray-800"
        >
          Show all locations
        </button>
      )}

      {/* Coordinates Display */}
      <div className="absolute bottom-8 right-4 bg-gray-900/95 backdrop-blur-sm rounded-lg px-3 py-2 text-white text-xs z-[1000] font-mono border border-gray-700">
        {mapCenter[0].toFixed(4)}°N, {mapCenter[1].toFixed(4)}°E | Zoom: {mapZoom}
      </div>
    </div>
  );
}

