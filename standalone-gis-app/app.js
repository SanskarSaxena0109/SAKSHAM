(function () {
  'use strict';

  var API_BASE = (typeof window !== 'undefined' && window.API_BASE) ? window.API_BASE : '';

  var LAYER_INDUSTRIAL = 'Industrial Areas';
  var LAYER_ENCROACHMENTS = 'Encroachments';
  var LAYER_ENCROACHMENT_AREAS = 'Encroachment Areas';
  var LAYER_PICKED = 'Picked Plot Marker';

  var map;
  var layerIndustrial;
  var layerEncroachments;
  var layerEncroachmentAreas;
  var layerPicked;
  var industrialFeatures = [];
  var encroachments = [];
  var pickedMarker = null;
  var pickMode = false;
  var lastHighlight = null;
  var industrialLayerMap = new Map();

  function initMap() {
    map = L.map('map').setView([21.3, 81.6], 8);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    layerIndustrial = L.layerGroup().addTo(map);
    layerEncroachments = L.layerGroup().addTo(map);
    layerEncroachmentAreas = L.layerGroup().addTo(map);
    layerPicked = L.layerGroup().addTo(map);
  }

  function parseWKT(wkt) {
    if (!wkt || typeof wkt !== 'string') return [];
    var rings = [];
    var re = /\(\(([^()]+)\)\)/g;
    var match;
    while ((match = re.exec(wkt)) !== null) {
      var part = match[1];
      var ring = [];
      var pairs = part.split(',');
      for (var i = 0; i < pairs.length; i++) {
        var nums = pairs[i].trim().split(/\s+/);
        if (nums.length >= 2) {
          var lon = parseFloat(nums[0]);
          var lat = parseFloat(nums[1]);
          if (isFinite(lon) && isFinite(lat)) ring.push(lon, lat);
        }
      }
      if (ring.length >= 6) rings.push(ring);
    }
    if (rings.length === 0) {
      var simple = wkt.match(/\(([^()]+)\)/);
      if (simple) {
        var ring = [];
        var pairs = simple[1].split(',');
        for (var j = 0; j < pairs.length; j++) {
          var nums = pairs[j].trim().split(/\s+/);
          if (nums.length >= 2) {
            var lon = parseFloat(nums[0]);
            var lat = parseFloat(nums[1]);
            if (isFinite(lon) && isFinite(lat)) ring.push(lon, lat);
          }
        }
        if (ring.length >= 6) rings.push(ring);
      }
    }
    return rings;
  }

  function wktToLeafletLatLngs(rings) {
    var out = [];
    for (var r = 0; r < rings.length; r++) {
      var ring = rings[r];
      var latlngs = [];
      for (var i = 0; i < ring.length; i += 2) {
        var lon = ring[i];
        var lat = ring[i + 1];
        if (lat != null && lon != null && isFinite(lat) && isFinite(lon)) {
          latlngs.push([lat, lon]);
        }
      }
      if (latlngs.length >= 3) out.push(latlngs);
    }
    return out;
  }

  function getScoreColor(score) {
    if (score === 0) return '#22c55e';
    if (score <= 5) return '#eab308';
    if (score <= 15) return '#f97316';
    return '#ef4444';
  }

  function loadIndustrialAreas() {
    if (API_BASE) {
      return fetch(API_BASE + '/industrial-areas')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          industrialFeatures = (data || []).map(function (row) {
            var poly = row.polygon || [];
            return {
              id: row.id,
              industrial_area: row.name,
              location_name: row.name || row.id,
              location_code: '',
              centroid_lat: row.centroid && row.centroid[0] != null ? row.centroid[0] : (row.latitude || 0),
              centroid_lon: row.centroid && row.centroid[1] != null ? row.centroid[1] : (row.longitude || 0),
              latlngRings: [poly],
              encroachment_count: 0,
              encroachment_score: 0,
              encroachments_inside: []
            };
          });
          return industrialFeatures;
        });
    }
    return fetch('data/csidc_industrial_areas_chhattisgarh.csv')
      .then(function (r) { return r.text(); })
      .then(function (text) {
        var parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
        var rows = parsed.data || [];
        industrialFeatures = rows.map(function (row) {
          var wkt = row.wkt || '';
          var rings = parseWKT(wkt);
          var latlngRings = wktToLeafletLatLngs(rings);
          return {
            id: row.id,
            industrial_area: row.industrial_area,
            location_name: row.location_name || row.industrial_area,
            location_code: row.location_code,
            centroid_lat: parseFloat(row.centroid_lat) || 0,
            centroid_lon: parseFloat(row.centroid_lon) || 0,
            latlngRings: latlngRings,
            encroachment_count: 0,
            encroachment_score: 0,
            encroachments_inside: []
          };
        });
        return industrialFeatures;
      });
  }

  function loadEncroachments() {
    if (API_BASE) {
      return fetch(API_BASE + '/encroachments')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          encroachments = (data || []).filter(function (e) { return isFinite(e.lat) && isFinite(e.lon); });
          return encroachments;
        });
    }
    return fetch('data/encroachments.csv')
      .then(function (r) { return r.text(); })
      .then(function (text) {
        var parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
        encroachments = (parsed.data || []).map(function (row) {
          return {
            encroach_id: row.encroach_id,
            type: row.type,
            lat: parseFloat(row.lat),
            lon: parseFloat(row.lon),
            severity: parseInt(row.severity, 10) || 0,
            notes: row.notes || ''
          };
        }).filter(function (e) { return isFinite(e.lat) && isFinite(e.lon); });
        return encroachments;
      });
  }

  function featToTurfPolygon(feat) {
    if (!feat.latlngRings || !feat.latlngRings.length) return null;
    var ringsTurf = feat.latlngRings.map(function (ring) {
      var closed = ring.length >= 3 && (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1])
        ? ring.concat([ring[0]])
        : ring;
      return closed.map(function (ll) { return [ll[1], ll[0]]; });
    });
    if (ringsTurf[0].length < 4) return null;
    return turf.polygon(ringsTurf);
  }

  function assignEncroachmentsToPolygons() {
    if (typeof turf === 'undefined') return;
    industrialFeatures.forEach(function (feat) {
      feat.encroachment_count = 0;
      feat.encroachment_score = 0;
      feat.encroachments_inside = [];
    });
    encroachments.forEach(function (enc) {
      var pt = turf.point([enc.lon, enc.lat]);
      for (var i = 0; i < industrialFeatures.length; i++) {
        var feat = industrialFeatures[i];
        var poly = featToTurfPolygon(feat);
        if (!poly) continue;
        if (turf.booleanPointInPolygon(pt, poly)) {
          feat.encroachment_count++;
          feat.encroachment_score += enc.severity;
          feat.encroachments_inside.push(enc);
          break;
        }
      }
    });
  }

  function addIndustrialPolygons() {
    layerIndustrial.clearLayers();
    industrialLayerMap.clear();
    var allBounds = [];
    industrialFeatures.forEach(function (feat) {
      if (!feat.latlngRings || !feat.latlngRings.length) return;
      var color = getScoreColor(feat.encroachment_score);
      var latlngs = feat.latlngRings.length === 1
        ? feat.latlngRings[0]
        : [feat.latlngRings[0]].concat(feat.latlngRings.slice(1));
      var poly = L.polygon(latlngs, {
        color: color,
        fillColor: color,
        fillOpacity: 0.35,
        weight: 2
      });
      poly.feature = feat;
      poly.bindPopup(
        '<strong>' + escapeHtml(feat.location_name) + '</strong><br>' +
        'ID: ' + escapeHtml(String(feat.id)) + '<br>' +
        'Encroachments inside: ' + feat.encroachment_count + '<br>' +
        'Encroachment score: ' + feat.encroachment_score
      );
      poly.on('click', function () {
        onPolygonClick(feat, poly);
      });
      layerIndustrial.addLayer(poly);
      industrialLayerMap.set(feat.id, poly);
      var outerRing = feat.latlngRings[0];
      allBounds.push(outerRing);

      var center = L.latLng(feat.centroid_lat, feat.centroid_lon);
      var label = L.marker(center, {
        icon: L.divIcon({
          html: '<span class="area-label">' + escapeHtml(feat.location_name) + '</span>',
          className: 'area-label-icon',
          iconSize: [120, 20],
          iconAnchor: [60, 10]
        })
      });
      label.feature = feat;
      layerIndustrial.addLayer(label);
    });
    if (allBounds.length) {
      var bounds = L.latLngBounds(allBounds.flat());
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }

  function escapeHtml(s) {
    if (s == null) return '';
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function onPolygonClick(feat, poly) {
    if (lastHighlight) {
      lastHighlight.setStyle({ weight: 2 });
    }
    poly.setStyle({ weight: 5 });
    lastHighlight = poly;
    map.fitBounds(poly.getBounds(), { padding: [60, 60], maxZoom: 16 });
    showPolygonSidebar(feat);
  }

  function showPolygonSidebar(feat) {
    document.getElementById('sidebarDefault').classList.add('hidden');
    document.getElementById('sidebarPick').classList.add('hidden');
    document.getElementById('sidebarPolygon').classList.remove('hidden');
    document.getElementById('polygonDetails').innerHTML =
      '<dt>Location name</dt><dd>' + escapeHtml(feat.location_name) + '</dd>' +
      '<dt>ID</dt><dd>' + escapeHtml(String(feat.id)) + '</dd>' +
      '<dt>Encroachment count</dt><dd>' + feat.encroachment_count + '</dd>' +
      '<dt>Encroachment score</dt><dd>' + feat.encroachment_score + '</dd>';
    var list = document.getElementById('encroachList');
    if (feat.encroachments_inside.length === 0) {
      list.innerHTML = '<li>None</li>';
    } else {
      list.innerHTML = feat.encroachments_inside.map(function (e) {
        return '<li>' + escapeHtml(e.encroach_id) + ' – ' + escapeHtml(e.type) + ' (severity ' + e.severity + ')</li>';
      }).join('');
    }
  }

  function turfPolygonToLeafletLatLngs(turfPoly) {
    var geom = turfPoly.geometry;
    if (!geom || geom.type !== 'Polygon') return [];
    var coords = geom.coordinates[0];
    if (!coords || !coords.length) return [];
    return coords.map(function (c) { return [c[1], c[0]]; });
  }

  function addEncroachmentAreaBoundaries() {
    if (typeof turf === 'undefined') return;
    layerEncroachmentAreas.clearLayers();
    industrialFeatures.forEach(function (feat) {
      var inside = feat.encroachments_inside;
      if (!inside || inside.length === 0) return;
      var color = getScoreColor(feat.encroachment_score);
      var hullPoly = null;
      if (inside.length === 1) {
        var pt = turf.point([inside[0].lon, inside[0].lat]);
        hullPoly = turf.buffer(pt, 0.04, { units: 'kilometers' });
      } else if (turf.convex) {
        var points = inside.map(function (e) { return turf.point([e.lon, e.lat]); });
        hullPoly = turf.convex(turf.featureCollection(points));
        if (hullPoly && hullPoly.geometry && hullPoly.geometry.type === 'LineString') {
          hullPoly = turf.buffer(hullPoly, 0.02, { units: 'kilometers' });
        }
      }
      if (!hullPoly || !hullPoly.geometry || hullPoly.geometry.type !== 'Polygon') return;
      var latlngs = turfPolygonToLeafletLatLngs(hullPoly);
      if (latlngs.length < 3) return;
      var areaPoly = L.polygon(latlngs, {
        color: color,
        fillColor: color,
        fillOpacity: 0.25,
        weight: 2.5,
        dashArray: '6,4'
      });
      areaPoly.feature = feat;
      areaPoly.bindPopup(
        '<strong>Encroachment area</strong><br>' +
        escapeHtml(feat.location_name) + '<br>' +
        'Count: ' + feat.encroachment_count + ' &middot; Score: ' + feat.encroachment_score
      );
      layerEncroachmentAreas.addLayer(areaPoly);
    });
  }

  function addEncroachmentMarkers() {
    layerEncroachments.clearLayers();
    encroachments.forEach(function (enc) {
      var m = L.circleMarker([enc.lat, enc.lon], {
        radius: 6,
        fillColor: '#dc2626',
        color: '#991b1b',
        weight: 2,
        fillOpacity: 0.9
      });
      m.bindPopup(
        '<strong>' + escapeHtml(enc.encroach_id) + '</strong><br>' +
        'Type: ' + escapeHtml(enc.type) + '<br>' +
        'Severity: ' + enc.severity + '<br>' +
        'Notes: ' + escapeHtml(enc.notes)
      );
      layerEncroachments.addLayer(m);
    });
  }

  function whichIndustrialArea(lat, lon) {
    if (typeof turf === 'undefined') return null;
    var pt = turf.point([lon, lat]);
    for (var i = 0; i < industrialFeatures.length; i++) {
      var feat = industrialFeatures[i];
      if (!feat.latlngRings.length) continue;
      var coords = feat.latlngRings[0];
      if (coords.length < 3) continue;
      var poly = turf.polygon([coords.concat([coords[0]])]);
      if (turf.booleanPointInPolygon(pt, poly)) return feat;
    }
    return null;
  }

  function setPickMode(on) {
    pickMode = on;
    document.getElementById('pickToggle').textContent = on ? 'Cancel Pick' : 'Pick Plot Location';
    document.body.classList.toggle('pick-mode', on);
    if (!on && pickedMarker) {
      layerPicked.removeLayer(pickedMarker);
      pickedMarker = null;
      document.getElementById('sidebarPick').classList.add('hidden');
      document.getElementById('sidebarDefault').classList.remove('hidden');
    }
  }

  function onMapClick(e) {
    if (!pickMode) return;
    var lat = e.latlng.lat;
    var lon = e.latlng.lng;
    if (pickedMarker) layerPicked.removeLayer(pickedMarker);
    pickedMarker = L.circleMarker([lat, lon], {
      radius: 8,
      fillColor: '#3b82f6',
      color: '#1d4ed8',
      weight: 2,
      fillOpacity: 0.9
    }).addTo(layerPicked);
    var area = whichIndustrialArea(lat, lon);
    document.getElementById('sidebarDefault').classList.add('hidden');
    document.getElementById('sidebarPolygon').classList.add('hidden');
    document.getElementById('sidebarPick').classList.remove('hidden');
    document.getElementById('pickDetails').innerHTML =
      '<dt>Latitude</dt><dd>' + lat.toFixed(6) + '</dd>' +
      '<dt>Longitude</dt><dd>' + lon.toFixed(6) + '</dd>' +
      '<dt>Inside industrial area</dt><dd>' + (area ? escapeHtml(area.location_name) : 'Outside all') + '</dd>';
    window._lastPickedLat = lat;
    window._lastPickedLon = lon;
    window._lastPickedArea = area;
  }

  function exportPickedCsv() {
    var lat = window._lastPickedLat;
    var lon = window._lastPickedLon;
    var area = window._lastPickedArea;
    if (lat == null || lon == null) return;
    var row = {
      lat: lat.toFixed(6),
      lon: lon.toFixed(6),
      industrial_area: area ? area.location_name : '',
      location_code: area ? area.location_code || '' : ''
    };
    var csv = 'lat,lon,industrial_area,location_code\n' +
      row.lat + ',' + row.lon + ',"' + (row.industrial_area || '').replace(/"/g, '""') + '","' + (row.location_code || '').replace(/"/g, '""') + '"';
    var a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = 'picked_plot.csv';
    a.click();
  }

  function searchLocation() {
    var q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
    if (!q) return;
    for (var i = 0; i < industrialFeatures.length; i++) {
      var feat = industrialFeatures[i];
      if ((feat.location_name || '').toLowerCase().indexOf(q) !== -1) {
        var poly = industrialLayerMap.get(feat.id);
        if (poly) {
          map.fitBounds(poly.getBounds(), { padding: [60, 60], maxZoom: 14 });
          poly.openPopup();
          showPolygonSidebar(feat);
        }
        return;
      }
    }
    alert('No location found for: ' + q);
  }

  function bindUi() {
    document.getElementById('pickToggle').addEventListener('click', function () {
      setPickMode(!pickMode);
    });
    document.getElementById('exportCsv').addEventListener('click', exportPickedCsv);
    document.getElementById('searchBtn').addEventListener('click', searchLocation);
    document.getElementById('searchInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') searchLocation();
    });
    map.on('click', onMapClick);

    document.getElementById('layerIndustrial').addEventListener('change', function () {
      if (this.checked) map.addLayer(layerIndustrial); else map.removeLayer(layerIndustrial);
    });
    document.getElementById('layerEncroachments').addEventListener('change', function () {
      if (this.checked) map.addLayer(layerEncroachments); else map.removeLayer(layerEncroachments);
    });
    document.getElementById('layerEncroachmentAreas').addEventListener('change', function () {
      if (this.checked) map.addLayer(layerEncroachmentAreas); else map.removeLayer(layerEncroachmentAreas);
    });
    document.getElementById('layerPicked').addEventListener('change', function () {
      if (this.checked) map.addLayer(layerPicked); else map.removeLayer(layerPicked);
    });
  }

  function run() {
    initMap();
    loadIndustrialAreas()
      .then(loadEncroachments)
      .then(function () {
        assignEncroachmentsToPolygons();
        addIndustrialPolygons();
        addEncroachmentAreaBoundaries();
        addEncroachmentMarkers();
        bindUi();
      })
      .catch(function (err) {
        console.error(err);
        alert('Failed to load data. Serve the app from a local server (e.g. npx serve .) so CSV fetch works.');
      });
  }

  run();
})();
