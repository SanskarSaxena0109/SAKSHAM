// Industrial Areas Map Application
class IndustrialAreasMap {
    constructor() {
        this.map = null;
        this.data = [];
        this.layers = {
            polygonGroup: new L.FeatureGroup(),
            markerGroup: new L.FeatureGroup(),
            labelGroup: new L.FeatureGroup()
        };
        this.featureMap = new Map(); // Map of locationName -> feature data
        this.highlightedFeature = null;
        this.activeFilters = {
            polygons: true,
            markers: true,
            labels: true
        };
        this.activeFilterState = null; // Track current filter state
        this.layerStats = { // Track layer statistics
            total: 0,
            polygonCount: 0,
            markerCount: 0,
            labelCount: 0,
            visibleCount: 0
        };

        // Setup projections for coordinate transformation
        this.setupProjections();

        // Add layer control methods
        this.addLayerMethods();

        this.init();
    }

    addLayerMethods() {
        // Add toggle, show, hide, and filter methods to each layer
        this.layers.polygonGroup.toggle = () => {
            const isVisible = this.map.hasLayer(this.layers.polygonGroup);
            if (isVisible) {
                this.map.removeLayer(this.layers.polygonGroup);
                this.activeFilters.polygons = false;
            } else {
                this.map.addLayer(this.layers.polygonGroup);
                this.activeFilters.polygons = true;
            }
            this.updateCheckboxes();
        };

        this.layers.polygonGroup.show = () => {
            if (!this.map.hasLayer(this.layers.polygonGroup)) {
                this.map.addLayer(this.layers.polygonGroup);
                this.activeFilters.polygons = true;
                this.updateCheckboxes();
            }
        };

        this.layers.polygonGroup.hide = () => {
            if (this.map.hasLayer(this.layers.polygonGroup)) {
                this.map.removeLayer(this.layers.polygonGroup);
                this.activeFilters.polygons = false;
                this.updateCheckboxes();
            }
        };

        this.layers.polygonGroup.filter = (predicate) => {
            this.filterLayerFeatures(this.layers.polygonGroup, predicate, 'polygonLayer');
        };

        // Marker group methods
        this.layers.markerGroup.toggle = () => {
            const isVisible = this.map.hasLayer(this.layers.markerGroup);
            if (isVisible) {
                this.map.removeLayer(this.layers.markerGroup);
                this.activeFilters.markers = false;
            } else {
                this.map.addLayer(this.layers.markerGroup);
                this.activeFilters.markers = true;
            }
            this.updateCheckboxes();
        };

        this.layers.markerGroup.show = () => {
            if (!this.map.hasLayer(this.layers.markerGroup)) {
                this.map.addLayer(this.layers.markerGroup);
                this.activeFilters.markers = true;
                this.updateCheckboxes();
            }
        };

        this.layers.markerGroup.hide = () => {
            if (this.map.hasLayer(this.layers.markerGroup)) {
                this.map.removeLayer(this.layers.markerGroup);
                this.activeFilters.markers = false;
                this.updateCheckboxes();
            }
        };

        this.layers.markerGroup.filter = (predicate) => {
            this.filterLayerFeatures(this.layers.markerGroup, predicate, 'markerLayer');
        };

        // Label group methods
        this.layers.labelGroup.toggle = () => {
            const isVisible = this.map.hasLayer(this.layers.labelGroup);
            if (isVisible) {
                this.map.removeLayer(this.layers.labelGroup);
                this.activeFilters.labels = false;
            } else {
                this.map.addLayer(this.layers.labelGroup);
                this.activeFilters.labels = true;
            }
            this.updateCheckboxes();
        };

        this.layers.labelGroup.show = () => {
            if (!this.map.hasLayer(this.layers.labelGroup)) {
                this.map.addLayer(this.layers.labelGroup);
                this.activeFilters.labels = true;
                this.updateCheckboxes();
            }
        };

        this.layers.labelGroup.hide = () => {
            if (this.map.hasLayer(this.layers.labelGroup)) {
                this.map.removeLayer(this.layers.labelGroup);
                this.activeFilters.labels = false;
                this.updateCheckboxes();
            }
        };

        this.layers.labelGroup.filter = (predicate) => {
            this.filterLayerFeatures(this.layers.labelGroup, predicate, 'labelLayer');
        };
    }

    filterLayerFeatures(layerGroup, predicate, layerType) {
        try {
            layerGroup.eachLayer((layer) => {
                let shouldShow = false;
                for (const featureData of this.featureMap.values()) {
                    if (featureData[layerType] === layer) {
                        if (predicate(featureData)) {
                            layer.setOpacity(1);
                            shouldShow = true;
                        } else {
                            layer.setOpacity(0);
                        }
                        break;
                    }
                }
            });
        } catch (error) {
            console.error('Error filtering layer features:', error);
        }
    }

    updateCheckboxes() {
        const polygonsCheckbox = document.getElementById('togglePolygons');
        const markersCheckbox = document.getElementById('toggleMarkers');
        const labelsCheckbox = document.getElementById('toggleLabels');

        if (polygonsCheckbox) polygonsCheckbox.checked = this.activeFilters.polygons;
        if (markersCheckbox) markersCheckbox.checked = this.activeFilters.markers;
        if (labelsCheckbox) labelsCheckbox.checked = this.activeFilters.labels;

        // Update statistics
        this.updateLayerStats();
    }

    updateLayerStats() {
        try {
            const total = this.featureMap.size;
            let polygonCount = 0;
            let markerCount = 0;
            let labelCount = 0;
            let visibleCount = 0;

            // Count visible layers and features
            for (const featureData of this.featureMap.values()) {
                if (this.activeFilters.polygons && featureData.polygonLayer) {
                    polygonCount++;
                }
                if (this.activeFilters.markers && featureData.markerLayer) {
                    markerCount++;
                }
                if (this.activeFilters.labels && featureData.labelLayer) {
                    labelCount++;
                }

                // A feature is visible if at least one of its layers is visible
                const isVisible =
                    (this.activeFilters.polygons && featureData.polygonLayer) ||
                    (this.activeFilters.markers && featureData.markerLayer) ||
                    (this.activeFilters.labels && featureData.labelLayer);

                if (isVisible) {
                    visibleCount++;
                }
            }

            // Calculate percentages
            const polygonPercent = total > 0 ? Math.round((polygonCount / total) * 100) : 0;
            const markerPercent = total > 0 ? Math.round((markerCount / total) * 100) : 0;
            const labelPercent = total > 0 ? Math.round((labelCount / total) * 100) : 0;
            const visiblePercent = total > 0 ? Math.round((visibleCount / total) * 100) : 0;

            // Update UI
            this.updateStatDisplay('polygonStatFill', polygonPercent, 'polygonStat', `${polygonPercent}%`);
            this.updateStatDisplay('markerStatFill', markerPercent, 'markerStat', `${markerPercent}%`);
            this.updateStatDisplay('labelStatFill', labelPercent, 'labelStat', `${labelPercent}%`);
            this.updateStatDisplay('visibleStatFill', visiblePercent, 'visibleStat', `${visibleCount}/${total}`);

            // Store stats
            this.layerStats = {
                total,
                polygonCount,
                markerCount,
                labelCount,
                visibleCount
            };
        } catch (error) {
            console.error('Error updating layer stats:', error);
        }
    }

    updateStatDisplay(fillElementId, percentage, percentElementId, displayText) {
        try {
            const fillElement = document.getElementById(fillElementId);
            const percentElement = document.getElementById(percentElementId);

            if (fillElement) {
                fillElement.style.width = `${percentage}%`;
            }

            if (percentElement) {
                percentElement.textContent = displayText;
            }
        } catch (error) {
            console.error('Error updating stat display:', error);
        }
    }

    setupProjections() {
        try {
            // Define WGS84 (lat/lon)
            if (typeof proj4 !== 'undefined') {
                proj4.defs([
                    [
                        'EPSG:4326',
                        '+proj=longlat +datum=WGS84 +no_defs'
                    ],
                    [
                        'EPSG:32644',
                        '+proj=utm +zone=44 +datum=WGS84 +units=m +no_defs'
                    ]
                ]);
                this.proj4Available = true;
            } else {
                this.proj4Available = false;
            }
        } catch (error) {
            console.warn('Error setting up projections:', error);
            this.proj4Available = false;
        }
    }

    async init() {
        try {
            // Check for required libraries
            if (typeof L === 'undefined') {
                this.showError('Leaflet library not loaded. Please refresh the page.');
                return;
            }
            if (typeof Papa === 'undefined') {
                this.showError('PapaParse library not loaded. Please refresh the page.');
                return;
            }
            if (typeof wellknown === 'undefined') {
                this.showError('Wellknown library not loaded. Please refresh the page.');
                return;
            }
            if (typeof proj4 === 'undefined') {
                console.warn('Proj4 library not loaded. Coordinate transformation may not work correctly.');
                this.proj4Available = false;
            }
            
            // Initialize map
            this.initMap();
            
            // Add layer groups to map
            if (this.map) {
                this.map.addLayer(this.layers.polygonGroup);
                this.map.addLayer(this.layers.markerGroup);
                this.map.addLayer(this.layers.labelGroup);
            }
            
            // Load and process CSV
            await this.loadCSV();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Auto-fit bounds
            this.fitBounds();
        } catch (error) {
            console.error('Initialization error:', error);
            this.showError('Initialization error: ' + error.message);
        }
    }

    initMap() {
        try {
            const mapElement = document.getElementById('map');
            if (!mapElement) {
                throw new Error('Map container not found');
            }
            
            // Create map centered on Chhattisgarh's geographic center
            // Chhattisgarh center: approximately 21.9, 82.0
            this.map = L.map('map').setView([21.9, 82.0], 8);
            
            if (!this.map) {
                throw new Error('Failed to initialize Leaflet map');
            }
            
            console.log('Map initialized at center: 21.9, 82.0');
            
            // Add base layer (OSM)
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors',
                maxZoom: 19,
                minZoom: 6,
                errorTileUrl: ''
            }).addTo(this.map);
            
        } catch (error) {
            console.error('Error initializing map:', error);
            this.showError('Failed to initialize map: ' + error.message);
        }
    }

    async loadCSV() {
        try {
            // Try multiple paths for CSV
            const paths = [
                'csidc_industrial_areas_chhattisgarh.csv',
                './csidc_industrial_areas_chhattisgarh.csv',
                '../csidc_industrial_areas_chhattisgarh.csv'
            ];
            
            let response = null;
            for (const path of paths) {
                try {
                    response = await fetch(path);
                    if (response.ok) break;
                } catch (e) {
                    // Try next path
                }
            }
            
            if (!response || !response.ok) {
                throw new Error(`CSV file not found. Tried: ${paths.join(', ')}`);
            }
            
            const csvText = await response.text();
            
            if (!csvText || csvText.trim().length === 0) {
                throw new Error('CSV file is empty');
            }
            
            // Parse CSV with PapaParse
            Papa.parse(csvText, {
                header: true,
                skipEmptyLines: true,
                dynamicTyping: false,
                complete: (results) => {
                    if (!results.data || results.data.length === 0) {
                        this.showError('CSV file is empty or invalid');
                        return;
                    }
                    this.data = results.data.filter(row => row.id && row.wkt);
                    console.log(`Loaded ${this.data.length} valid rows from CSV`);
                    this.processData();
                },
                error: (error) => {
                    console.error('Error parsing CSV:', error);
                    this.showError('Failed to parse CSV file: ' + error.message);
                }
            });
        } catch (error) {
            console.error('Error loading CSV:', error);
            this.showError('Failed to load CSV file: ' + error.message);
        }
    }

    processData() {
        let successCount = 0;
        let errorCount = 0;
        
        console.log(`Processing ${this.data.length} industrial areas...`);
        
        this.data.forEach((row, index) => {
            try {
                // Validate required fields
                if (!row.id || !row.location_name || !row.wkt) {
                    console.warn(`Row ${index} missing required fields`);
                    errorCount++;
                    return;
                }
                
                // Parse coordinates
                const centroidLat = parseFloat(row.centroid_lat);
                const centroidLon = parseFloat(row.centroid_lon);
                
                if (isNaN(centroidLat) || isNaN(centroidLon)) {
                    console.warn(`Row ${index} (${row.location_name}) has invalid coordinates: ${row.centroid_lat}, ${row.centroid_lon}`);
                    errorCount++;
                    return;
                }
                
                // Validate coordinate ranges
                if (Math.abs(centroidLat) > 90 || Math.abs(centroidLon) > 180) {
                    console.warn(`Row ${index} coordinates out of bounds: ${centroidLat}, ${centroidLon}`);
                    errorCount++;
                    return;
                }
                
                // Parse WKT geometry
                let geometry = null;
                try {
                    geometry = wellknown.parse(row.wkt);
                } catch (wktError) {
                    console.warn(`Failed to parse WKT for ${row.location_name}:`, wktError.message);
                    errorCount++;
                    return;
                }
                
                if (!geometry || !geometry.type) {
                    console.warn(`Invalid geometry for ${row.location_name}`);
                    errorCount++;
                    return;
                }
                
                // Convert to GeoJSON-compatible format
                const geoJSON = this.convertToGeoJSON(geometry, row);
                
                // Store feature data
                const featureData = {
                    id: row.id,
                    location_name: row.location_name.trim(),
                    industrial_area: row.industrial_area ? row.industrial_area.trim() : 'N/A',
                    centroid_lat: centroidLat,
                    centroid_lon: centroidLon,
                    geometry: geoJSON,
                    ndvi: this.generateNDVIData(row.location_name, row.id), // Add NDVI data
                    raw: row
                };
                
                this.featureMap.set(featureData.location_name.toLowerCase(), featureData);
                
                // Add polygon
                this.addPolygonFeature(geoJSON, featureData);
                
                // Add centroid marker
                this.addCentroidMarker(featureData);
                
                // Add label
                this.addLabel(featureData);
                
                successCount++;
                
                if (successCount % 10 === 0) {
                    console.log(`Processed ${successCount} features...`);
                }
                
            } catch (error) {
                console.error(`Error processing row ${index}:`, error);
                errorCount++;
            }
        });

        // Update feature count
        this.updateFeatureCount();
        console.log(`✓ Successfully loaded ${successCount} industrial areas (${errorCount} skipped)`);

        if (this.featureMap.size === 0) {
            this.showError('No industrial areas could be loaded. Please check the CSV file.');
        }

        // Update statistics after loading
        this.updateLayerStats();
    }

    convertToGeoJSON(geometry, row) {
        // Wellknown returns GeoJSON-like objects
        if (geometry.type === 'MultiPolygon') {
            return {
                type: 'MultiPolygon',
                coordinates: geometry.coordinates
            };
        } else if (geometry.type === 'Polygon') {
            return {
                type: 'Polygon',
                coordinates: geometry.coordinates
            };
        }
        return geometry;
    }

    addPolygonFeature(geometry, featureData) {
        try {
            // Convert coordinates to [lat, lon] format for Leaflet
            const coordinates = this.convertCoordinates(geometry.coordinates, geometry.type);
            
            // Validate coordinates
            if (!coordinates || coordinates.length === 0) {
                console.warn(`No valid coordinates for polygon: ${featureData.location_name}`);
                return;
            }
            
            let geoJSONFeature;
            if (geometry.type === 'MultiPolygon') {
                geoJSONFeature = {
                    type: 'Feature',
                    properties: {
                        location_name: featureData.location_name,
                        id: featureData.id
                    },
                    geometry: {
                        type: 'MultiPolygon',
                        coordinates: coordinates
                    }
                };
            } else if (geometry.type === 'Polygon') {
                geoJSONFeature = {
                    type: 'Feature',
                    properties: {
                        location_name: featureData.location_name,
                        id: featureData.id
                    },
                    geometry: {
                        type: 'Polygon',
                        coordinates: coordinates
                    }
                };
            } else {
                console.warn(`Unsupported geometry type for ${featureData.location_name}: ${geometry.type}`);
                return;
            }
            
            try {
                const layer = L.geoJSON(geoJSONFeature, {
                    style: () => ({
                        color: '#667eea',
                        weight: 2,
                        opacity: 0.7,
                        fillColor: '#667eea',
                        fillOpacity: 0.3,
                        className: 'industrial-polygon'
                    }),
                    onEachFeature: (feature, layer) => {
                        featureData.polygonLayer = layer;
                        
                        // Add popup
                        const popupContent = this.createPopupContent(featureData);
                        layer.bindPopup(popupContent, { maxWidth: 300 });
                        
                        // Add hover effects
                        layer.on('mouseover', () => {
                            layer.setStyle({
                                weight: 3,
                                fillOpacity: 0.5,
                                color: '#764ba2',
                                fillColor: '#764ba2'
                            });
                        });
                        
                        layer.on('mouseout', () => {
                            if (featureData !== this.highlightedFeature) {
                                layer.setStyle({
                                    color: '#667eea',
                                    weight: 2,
                                    opacity: 0.7,
                                    fillColor: '#667eea',
                                    fillOpacity: 0.3
                                });
                            }
                        });
                        
                        layer.on('click', () => {
                            this.highlightFeature(featureData);
                            layer.openPopup();
                        });
                    }
                });
                
                this.layers.polygonGroup.addLayer(layer);
                console.log(`✓ Added polygon for: ${featureData.location_name}`);
            } catch (layerError) {
                console.warn(`Failed to create layer for ${featureData.location_name}:`, layerError.message);
            }
        } catch (error) {
            console.error(`Error adding polygon for ${featureData.location_name}:`, error);
        }
    }

    convertCoordinates(coordinates, type) {
        try {
            // WKT coordinates are in UTM (EPSG:32644), need to convert to lat/lon (WGS84)
            const convertPoint = (coord) => {
                try {
                    if (!Array.isArray(coord) || coord.length < 2) {
                        return null;
                    }
                    
                    const x = parseFloat(coord[0]); // Easting
                    const y = parseFloat(coord[1]); // Northing
                    
                    if (isNaN(x) || isNaN(y)) {
                        return null;
                    }
                    
                    // Convert from UTM Zone 44 to lat/lon using proj4
                    if (this.proj4Available && typeof proj4 !== 'undefined') {
                        try {
                            // proj4 expects [x, y] and returns transformed [x, y]
                            const transformed = proj4('EPSG:32644', 'EPSG:4326', [x, y]);
                            if (Array.isArray(transformed) && transformed.length >= 2) {
                                const lat = parseFloat(transformed[1]);
                                const lon = parseFloat(transformed[0]);
                                
                                // Validate transformed coordinates
                                if (!isNaN(lat) && !isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                                    return [lat, lon]; // Return as [lat, lon] for Leaflet
                                }
                            }
                        } catch (e) {
                            console.warn('Proj4 conversion error:', e);
                        }
                    }
                    
                    // Fallback: return null to skip invalid point
                    return null;
                } catch (e) {
                    return null;
                }
            };
            
            if (type === 'MultiPolygon') {
                return coordinates.map((polygon, pIdx) => {
                    try {
                        return polygon.map(ring => {
                            const converted = ring
                                .map(coord => convertPoint(coord))
                                .filter(p => p !== null);
                            return converted.length > 2 ? converted : [];
                        }).filter(r => r.length > 2);
                    } catch (e) {
                        console.warn(`Error converting polygon ${pIdx}:`, e);
                        return [];
                    }
                }).filter(p => p.length > 0);
            } else if (type === 'Polygon') {
                return coordinates.map((ring, rIdx) => {
                    try {
                        const converted = ring
                            .map(coord => convertPoint(coord))
                            .filter(p => p !== null);
                        return converted.length > 2 ? converted : [];
                    } catch (e) {
                        console.warn(`Error converting ring ${rIdx}:`, e);
                        return [];
                    }
                }).filter(r => r.length > 2);
            }
            
            return [];
        } catch (error) {
            console.error('Error converting coordinates:', error);
            return [];
        }
    }

    createPopupContent(featureData) {
        const ndvi = featureData.ndvi || {};
        const ndviBar = this.generateNDVIBar(ndvi.value || 0);

        return `
            <div class="popup-header">${featureData.location_name}</div>
            <div class="popup-row">
                <div class="popup-label">ID:</div>
                <div class="popup-value">${featureData.id}</div>
            </div>
            <div class="popup-row">
                <div class="popup-label">Area:</div>
                <div class="popup-value">${featureData.industrial_area}</div>
            </div>
            <div class="popup-row">
                <div class="popup-label">Latitude:</div>
                <div class="popup-value">${featureData.centroid_lat.toFixed(6)}</div>
            </div>
            <div class="popup-row">
                <div class="popup-label">Longitude:</div>
                <div class="popup-value">${featureData.centroid_lon.toFixed(6)}</div>
            </div>

            <div class="popup-divider"></div>

            <div class="popup-ndvi-section">
                <div class="popup-ndvi-title">NDVI Index (Vegetation)</div>
                <div class="popup-ndvi-bar-container">
                    <div class="popup-ndvi-scale">
                        <span>0</span>
                        <span>0.5</span>
                        <span>1.0</span>
                    </div>
                    <div class="popup-ndvi-bar-bg">
                        <div class="popup-ndvi-bar-fill" style="width: ${ndvi.value * 100}%; background-color: ${ndvi.color}"></div>
                    </div>
                </div>
                <div class="popup-ndvi-info">
                    <div class="popup-ndvi-value">NDVI: ${ndvi.value}</div>
                    <div class="popup-ndvi-class" style="color: ${ndvi.color}">
                        ${ndvi.classification}
                    </div>
                    <div class="popup-ndvi-date">Last Updated: ${ndvi.timestamp}</div>
                </div>
            </div>
        `;
    }

    generateNDVIBar(value) {
        // Generate a colored bar based on NDVI value (0-1)
        return value;
    }

    generateNDVIData(locationName, id) {
        // Simulate NDVI data generation based on location
        // NDVI range: 0 to 1, where:
        // 0 to 0.2: Urban/Built-up
        // 0.2 to 0.4: Low vegetation
        // 0.4 to 0.6: Moderate vegetation
        // 0.6 to 0.8: High vegetation
        // 0.8 to 1: Dense vegetation

        const hash = (locationName + id).split('').reduce((a, b) => {
            a = ((a << 5) - a) + b.charCodeAt(0);
            return a & a; // Convert to 32bit integer
        }, 0);

        // Generate NDVI value (0 to 1)
        const ndviValue = (Math.abs(hash) % 100) / 100;

        // Classify vegetation and assign color
        let classification = '';
        let color = '';
        if (ndviValue < 0.2) {
            classification = 'Urban/Built-up';
            color = '#8B4513'; // Brown
        } else if (ndviValue < 0.4) {
            classification = 'Low Vegetation';
            color = '#D2B48C'; // Tan
        } else if (ndviValue < 0.6) {
            classification = 'Moderate Vegetation';
            color = '#90EE90'; // Light Green
        } else if (ndviValue < 0.8) {
            classification = 'High Vegetation';
            color = '#228B22'; // Forest Green
        } else {
            classification = 'Dense Vegetation';
            color = '#006400'; // Dark Green
        }

        return {
            value: ndviValue.toFixed(3),
            classification: classification,
            color: color,
            timestamp: new Date().toISOString().split('T')[0] // Today's date
        };
    }

    addCentroidMarker(featureData) {
        try {
            const lat = featureData.centroid_lat;
            const lon = featureData.centroid_lon;
            
            // Validate coordinates
            if (typeof lat !== 'number' || typeof lon !== 'number' || isNaN(lat) || isNaN(lon)) {
                console.warn(`Invalid centroid coordinates for ${featureData.location_name}`);
                return;
            }
            
            // Check bounds (approximately valid lat/lon range)
            if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
                console.warn(`Centroid coordinates out of bounds for ${featureData.location_name}: ${lat}, ${lon}`);
                return;
            }
            
            const marker = L.marker(
                [lat, lon],
                {
                    icon: L.divIcon({
                        className: 'centroid-marker',
                        iconSize: [12, 12],
                        iconAnchor: [6, 6]
                    })
                }
            );
            
            featureData.markerLayer = marker;
            
            // Add popup
            const popupContent = this.createPopupContent(featureData);
            marker.bindPopup(popupContent);
            
            // Add click event
            marker.on('click', () => {
                this.highlightFeature(featureData);
            });
            
            this.layers.markerGroup.addLayer(marker);
        } catch (error) {
            console.error(`Error adding marker for ${featureData.location_name}:`, error);
        }
    }

    addLabel(featureData) {
        try {
            if (!featureData.location_name || !featureData.centroid_lat || !featureData.centroid_lon) {
                return;
            }
            
            const lat = featureData.centroid_lat;
            const lon = featureData.centroid_lon;
            
            // Validate coordinates
            if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
                return;
            }
            
            const label = L.marker(
                [lat, lon],
                {
                    icon: L.divIcon({
                        className: 'location-label',
                        html: String(featureData.location_name).replace(/</g, '&lt;').replace(/>/g, '&gt;'),
                        iconSize: [null, null],
                        iconAnchor: [null, null]
                    })
                }
            );
            
            featureData.labelLayer = label;
            this.layers.labelGroup.addLayer(label);
        } catch (error) {
            console.warn(`Error adding label for ${featureData.location_name}:`, error);
        }
    }

    setupEventListeners() {
        try {
            // Search
            const searchBox = document.getElementById('searchBox');
            if (searchBox) {
                searchBox.addEventListener('input', (e) => this.handleSearch(e.target.value));
            }

            // Clear search
            const clearBtn = document.getElementById('clearSearchBtn');
            if (clearBtn) {
                clearBtn.addEventListener('click', () => {
                    if (searchBox) searchBox.value = '';
                    this.clearHighlight();
                    this.updateFeatureCount();
                    this.resetAllFilters();
                });
            }

            // Layer toggles - use layer methods
            const togglePolygons = document.getElementById('togglePolygons');
            if (togglePolygons) {
                togglePolygons.checked = this.activeFilters.polygons;
                togglePolygons.addEventListener('change', (e) => {
                    this.activeFilters.polygons = e.target.checked;
                    if (e.target.checked) {
                        this.layers.polygonGroup.show();
                    } else {
                        this.layers.polygonGroup.hide();
                    }
                });
            }

            const toggleMarkers = document.getElementById('toggleMarkers');
            if (toggleMarkers) {
                toggleMarkers.checked = this.activeFilters.markers;
                toggleMarkers.addEventListener('change', (e) => {
                    this.activeFilters.markers = e.target.checked;
                    if (e.target.checked) {
                        this.layers.markerGroup.show();
                    } else {
                        this.layers.markerGroup.hide();
                    }
                });
            }

            const toggleLabels = document.getElementById('toggleLabels');
            if (toggleLabels) {
                toggleLabels.checked = this.activeFilters.labels;
                toggleLabels.addEventListener('change', (e) => {
                    this.activeFilters.labels = e.target.checked;
                    if (e.target.checked) {
                        this.layers.labelGroup.show();
                    } else {
                        this.layers.labelGroup.hide();
                    }
                });
            }

            // Filter controls
            const applyFilterBtn = document.getElementById('applyFilterBtn');
            if (applyFilterBtn) {
                applyFilterBtn.addEventListener('click', () => this.handleFilterApply());
            }

            const clearFilterBtn = document.getElementById('clearFilterBtn');
            if (clearFilterBtn) {
                clearFilterBtn.addEventListener('click', () => this.handleFilterClear());
            }

            // Allow Enter key in filter input
            const filterValue = document.getElementById('filterValue');
            if (filterValue) {
                filterValue.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        this.handleFilterApply();
                    }
                });
            }
        } catch (error) {
            console.error('Error setting up event listeners:', error);
        }
    }

    handleFilterApply() {
        try {
            const filterType = document.getElementById('filterType').value;
            const filterValue = document.getElementById('filterValue').value.trim();

            if (!filterType || !filterValue) {
                this.updateFeatureCount('Please select a filter type and enter a value');
                return;
            }

            const lowerFilterValue = filterValue.toLowerCase();
            const matches = [];
            const filteredBounds = L.latLngBounds();
            let hasValidBounds = false;

            // Filter based on type
            for (const [name, featureData] of this.featureMap.entries()) {
                let shouldShow = false;

                if (filterType === 'name') {
                    shouldShow = featureData.location_name.toLowerCase().includes(lowerFilterValue);
                } else if (filterType === 'id') {
                    shouldShow = featureData.id.toLowerCase().includes(lowerFilterValue);
                }

                if (shouldShow) {
                    matches.push(featureData);

                    // Highlight matching polygon
                    if (featureData.polygonLayer) {
                        featureData.polygonLayer.setStyle({
                            weight: 3,
                            opacity: 1,
                            fillOpacity: 0.7,
                            color: '#ff6b6b',
                            fillColor: '#ff6b6b'
                        });
                        featureData.polygonLayer.bringToFront();
                    }

                    // Highlight matching marker
                    if (featureData.markerLayer) {
                        featureData.markerLayer.setIcon(L.divIcon({
                            className: 'centroid-marker highlighted',
                            iconSize: [16, 16],
                            iconAnchor: [8, 8]
                        }));
                    }

                    // Highlight matching label
                    if (featureData.labelLayer) {
                        const labels = document.querySelectorAll('.location-label');
                        labels.forEach(label => {
                            if (label.textContent.toLowerCase() === featureData.location_name.toLowerCase()) {
                                label.classList.add('highlighted');
                            }
                        });
                    }

                    // Add to bounds for zooming
                    const lat = featureData.centroid_lat;
                    const lon = featureData.centroid_lon;
                    if (typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon)) {
                        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                            filteredBounds.extend([lat, lon]);
                            hasValidBounds = true;
                        }
                    }
                } else {
                    // Dim non-matching polygon
                    if (featureData.polygonLayer) {
                        featureData.polygonLayer.setStyle({
                            weight: 1,
                            opacity: 0.15,
                            fillOpacity: 0.05,
                            color: '#999',
                            fillColor: '#ccc'
                        });
                    }

                    // Dim non-matching marker
                    if (featureData.markerLayer) {
                        featureData.markerLayer.setIcon(L.divIcon({
                            className: 'centroid-marker dimmed',
                            iconSize: [8, 8],
                            iconAnchor: [4, 4]
                        }));
                    }

                    // Dim non-matching label
                    if (featureData.labelLayer) {
                        const labels = document.querySelectorAll('.location-label');
                        labels.forEach(label => {
                            if (label.textContent.toLowerCase() === featureData.location_name.toLowerCase()) {
                                label.classList.add('dimmed');
                                label.classList.remove('highlighted');
                            }
                        });
                    }
                }
            }

            // Zoom to filtered results if any
            if (hasValidBounds && filteredBounds.isValid() && matches.length > 0) {
                setTimeout(() => {
                    this.map.fitBounds(filteredBounds, {
                        padding: [80, 80],
                        maxZoom: 14
                    });
                }, 200);
            }

            // Store filter state
            this.activeFilterState = {
                type: filterType,
                value: filterValue,
                matches: matches
            };

            this.updateFeatureCount(`Filtered: ${matches.length} result${matches.length !== 1 ? 's' : ''} for "${filterValue}"`);

            // Update statistics
            this.updateLayerStats();
        } catch (error) {
            console.error('Error applying filter:', error);
            this.updateFeatureCount('Filter error');
        }
    }

    handleFilterClear() {
        try {
            const filterValue = document.getElementById('filterValue');
            if (filterValue) filterValue.value = '';

            // Reset all styles to original
            for (const featureData of this.featureMap.values()) {
                // Reset polygon
                if (featureData.polygonLayer) {
                    featureData.polygonLayer.setStyle({
                        color: '#667eea',
                        weight: 2,
                        opacity: 0.7,
                        fillColor: '#667eea',
                        fillOpacity: 0.3
                    });
                }

                // Reset marker
                if (featureData.markerLayer) {
                    featureData.markerLayer.setIcon(L.divIcon({
                        className: 'centroid-marker',
                        iconSize: [12, 12],
                        iconAnchor: [6, 6]
                    }));
                }

                // Reset label
                if (featureData.labelLayer) {
                    const labels = document.querySelectorAll('.location-label');
                    labels.forEach(label => {
                        label.classList.remove('highlighted', 'dimmed');
                    });
                }
            }

            // Clear filter state
            this.activeFilterState = null;

            // Fit all bounds
            this.fitBounds();
            this.updateFeatureCount();

            // Update statistics
            this.updateLayerStats();
        } catch (error) {
            console.error('Error clearing filter:', error);
        }
    }

    handleSearch(query) {
        try {
            this.clearHighlight();
            
            if (!query || !query.trim()) {
                this.updateFeatureCount();
                return;
            }
            
            const searchTerm = query.toLowerCase().trim();
            const matches = [];
            
            for (const [name, featureData] of this.featureMap.entries()) {
                if (name.includes(searchTerm) || featureData.industrial_area.toLowerCase().includes(searchTerm)) {
                    matches.push(featureData);
                }
            }
            
            if (matches.length === 0) {
                this.updateFeatureCount(`No results for "${query}"`);
                return;
            }
            
            // Highlight all matches
            matches.forEach(featureData => {
                this.highlightFeature(featureData);
            });
            
            // Zoom to first match
            if (matches.length > 0) {
                const featureData = matches[0];
                const lat = featureData.centroid_lat;
                const lon = featureData.centroid_lon;
                
                console.log(`Searching for: ${featureData.location_name} at ${lat}, ${lon}`);
                
                if (typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon)) {
                    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                        // Zoom to the location with zoom level 14
                        this.map.setView([lat, lon], 14);
                        
                        // Open popup on marker
                        if (featureData.markerLayer) {
                            setTimeout(() => {
                                featureData.markerLayer.openPopup();
                            }, 300);
                        }
                    }
                }
            }
            
            this.updateFeatureCount(`Found ${matches.length} result${matches.length !== 1 ? 's' : ''} for "${query}"`);
        } catch (error) {
            console.error('Error in search:', error);
            this.updateFeatureCount('Search error');
        }
    }

    highlightFeature(featureData) {
        try {
            // Remove previous highlight
            this.clearHighlight();
            
            if (!featureData) return;
            
            // Highlight polygon
            if (featureData.polygonLayer) {
                featureData.polygonLayer.setStyle({
                    weight: 3,
                    fillOpacity: 0.6,
                    color: '#ff6b6b',
                    fillColor: '#ff6b6b',
                    zIndex: 400
                });
                featureData.polygonLayer.bringToFront();
            }
            
            // Highlight marker
            if (featureData.markerLayer) {
                featureData.markerLayer.setIcon(L.divIcon({
                    className: 'centroid-marker highlighted',
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                }));
            }
            
            // Highlight label
            if (featureData.labelLayer) {
                const labels = document.querySelectorAll('.location-label');
                labels.forEach(label => {
                    if (label.textContent.toLowerCase() === featureData.location_name.toLowerCase()) {
                        label.classList.add('highlighted');
                    }
                });
            }
            
            this.highlightedFeature = featureData;
        } catch (error) {
            console.error('Error highlighting feature:', error);
        }
    }

    clearHighlight() {
        try {
            if (!this.highlightedFeature) return;
            
            const featureData = this.highlightedFeature;
            
            // Remove polygon highlight
            if (featureData.polygonLayer) {
                featureData.polygonLayer.setStyle({
                    color: '#667eea',
                    weight: 2,
                    opacity: 0.7,
                    fillColor: '#667eea',
                    fillOpacity: 0.3
                });
            }
            
            // Remove marker highlight
            if (featureData.markerLayer) {
                featureData.markerLayer.setIcon(L.divIcon({
                    className: 'centroid-marker',
                    iconSize: [12, 12],
                    iconAnchor: [6, 6]
                }));
            }
            
            // Remove label highlight
            document.querySelectorAll('.location-label.highlighted').forEach(el => {
                el.classList.remove('highlighted');
            });
            
            this.highlightedFeature = null;
        } catch (error) {
            console.error('Error clearing highlight:', error);
        }
    }

    updateFeatureCount(customMessage = null) {
        try {
            const countElement = document.getElementById('featureCount');
            if (!countElement) return;
            
            if (customMessage) {
                countElement.textContent = customMessage;
            } else {
                const count = this.featureMap ? this.featureMap.size : 0;
                countElement.textContent = `Loaded: ${count} industrial areas`;
            }
        } catch (error) {
            console.error('Error updating feature count:', error);
        }
    }

    fitBounds() {
        try {
            if (!this.map || this.featureMap.size === 0) {
                console.warn('No map or no features to fit');
                return;
            }
            
            const bounds = L.latLngBounds();
            let validBoundsFound = false;
            
            for (const featureData of this.featureMap.values()) {
                const lat = featureData.centroid_lat;
                const lon = featureData.centroid_lon;
                
                if (typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon)) {
                    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                        bounds.extend([lat, lon]);
                        validBoundsFound = true;
                    }
                }
            }
            
            if (validBoundsFound && bounds.isValid()) {
                console.log('Fitting to bounds:', bounds);
                this.map.fitBounds(bounds, { 
                    padding: [50, 50],
                    maxZoom: 12
                });
            } else {
                console.warn('No valid bounds found, using default center');
                // Fallback to default Chhattisgarh center
                this.map.setView([21.9, 82.0], 8);
            }
        } catch (error) {
            console.error('Error fitting bounds:', error);
        }
    }

    showError(message) {
        try {
            console.error('Error:', message);
            const mapElement = document.getElementById('map');
            if (mapElement) {
                const errorDiv = document.createElement('div');
                errorDiv.className = 'error-message';
                errorDiv.textContent = message;
                errorDiv.style.position = 'absolute';
                errorDiv.style.top = '60px';
                errorDiv.style.left = '10px';
                errorDiv.style.right = '10px';
                errorDiv.style.zIndex = '500';
                mapElement.parentElement.insertBefore(errorDiv, mapElement);
            }
        } catch (error) {
            console.error('Error showing error message:', error);
        }
    }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        try {
            new IndustrialAreasMap();
        } catch (error) {
            console.error('Failed to initialize app:', error);
        }
    });
} else {
    // DOM already loaded
    try {
        new IndustrialAreasMap();
    } catch (error) {
        console.error('Failed to initialize app:', error);
    }
}
