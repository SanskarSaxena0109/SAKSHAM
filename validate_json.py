#!/usr/bin/env python3
"""Quick validation of industrial_areas.json"""
import json
from pathlib import Path

json_file = Path('public/industrial_areas.json')

try:
    data = json.load(open(json_file))
    print(f"✓ JSON Valid: {len(data)} areas loaded")
    print(f"✓ First area: {data[0]['name']}")
    
    sizes = [(d['name'], d.get('coordinates_count', 0)) for d in data]
    largest = max(sizes, key=lambda x: x[1])
    smallest = min(sizes, key=lambda x: x[1])
    
    print(f"✓ Largest area: {largest[0]} ({largest[1]} points)")
    print(f"✓ Smallest area: {smallest[0]} ({smallest[1]} points)")
    print(f"✓ Total points: {sum(x[1] for x in sizes)}")
    print(f"\n✅ All validation checks PASSED")
except Exception as e:
    print(f"❌ Validation FAILED: {e}")
