#!/usr/bin/env python3
import csv
import json

csv.field_size_limit(int(1e7))  # Increase limit for large polygon fields

areas = {}
with open('industrial_areas_with_locations_named.csv', 'r') as f:
    reader = csv.DictReader(f)
    for row in reader:
        name = row['location_name'].strip()
        lat = float(row['centroid_lat'])
        lng = float(row['centroid_lon'])
        
        if name not in areas:
            areas[name] = {
                'name': row['industrial_area'].strip(),
                'lat': lat,
                'lng': lng,
                'location_code': row['location_code'].strip()
            }

print('EXACT INDUSTRIAL AREAS FROM CSV:')
print('=' * 100)
for i, (display, data) in enumerate(sorted(areas.items()), 1):
    print(f'{i:2d}. {display:40s} | Lat: {data["lat"]:13.10f} | Lng: {data["lng"]:13.10f}')

print('\n\nTYPESCRIPT ARRAY FORMAT:')
print('=' * 100)
print('const REAL_INDUSTRIAL_AREAS = [')
for i, (display, data) in enumerate(sorted(areas.items())):
    print(f'  {{ name: \'{data["name"]}\', lat: {data["lat"]}, lng: {data["lng"]}, ownerseed: {i+1} }},')
print('];')

print(f'\n\nTOTAL AREAS: {len(areas)}')
print(f'Latitude Range: {min(d["lat"] for d in areas.values()):.4f} to {max(d["lat"] for d in areas.values()):.4f}')
print(f'Longitude Range: {min(d["lng"] for d in areas.values()):.4f} to {max(d["lng"] for d in areas.values()):.4f}')
print('\nChhattisgarh Bounds:')
print('  Latitude:  17.8° to 23.5°N')
print('  Longitude: 80.1° to 84.3°E')
