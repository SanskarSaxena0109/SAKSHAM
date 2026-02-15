/**
 * Industrial Areas Service
 * Provides utilities for loading, searching, and filtering industrial areas data
 */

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

export interface IndustrialAreaStats {
  total: number;
  areas: IndustrialArea[];
  totalPoints: number;
  avgPointsPerArea: number;
  largestArea?: IndustrialArea;
  smallestArea?: IndustrialArea;
  bounds?: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  };
}

class IndustrialAreasService {
  private cache: IndustrialArea[] | null = null;
  private stats: IndustrialAreaStats | null = null;

  async loadAreas(): Promise<IndustrialArea[]> {
    if (this.cache) return this.cache;

    try {
      const api = (await import('./api')).default;
      this.cache = await api.getIndustrialAreas();
      this.calculateStats();
      return this.cache ?? [];
    } catch (error) {
      console.warn('Failed to load industrial areas:', error);
    }

    return [];
  }

  private calculateStats() {
    if (!this.cache) return;

    let totalPoints = 0;
    let minLat = 90,
      maxLat = -90;
    let minLng = 180,
      maxLng = -180;
    let largestArea: IndustrialArea | undefined;
    let smallestArea: IndustrialArea | undefined;
    let maxPoints = 0,
      minPoints = Infinity;

    this.cache.forEach((area) => {
      const points = area.coordinates_count || area.polygon?.length || 0;
      totalPoints += points;

      if (points > maxPoints) {
        maxPoints = points;
        largestArea = area;
      }
      if (points < minPoints) {
        minPoints = points;
        smallestArea = area;
      }

      const [lat, lng] = area.centroid;
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
    });

    this.stats = {
      total: this.cache.length,
      areas: this.cache,
      totalPoints,
      avgPointsPerArea: totalPoints / this.cache.length,
      largestArea,
      smallestArea,
      bounds:
        minLat !== 90
          ? { minLat, maxLat, minLng, maxLng }
          : undefined,
    };
  }

  getStats(): IndustrialAreaStats | null {
    return this.stats;
  }

  /**
   * Search for industrial areas by name (case-insensitive substring match)
   */
  search(query: string): IndustrialArea[] {
    if (!this.cache) return [];
    const q = query.toLowerCase();
    return this.cache.filter(
      (area) =>
        area.name.toLowerCase().includes(q) ||
        area.id.toLowerCase().includes(q)
    );
  }

  /**
   * Filter areas by bounding box (geographic region)
   */
  filterByBounds(
    minLat: number,
    maxLat: number,
    minLng: number,
    maxLng: number
  ): IndustrialArea[] {
    if (!this.cache) return [];
    return this.cache.filter((area) => {
      const [lat, lng] = area.centroid;
      return (
        lat >= minLat &&
        lat <= maxLat &&
        lng >= minLng &&
        lng <= maxLng
      );
    });
  }

  /**
   * Filter areas by size (number of polygon points)
   */
  filterBySize(
    minPoints?: number,
    maxPoints?: number
  ): IndustrialArea[] {
    if (!this.cache) return [];
    return this.cache.filter((area) => {
      const points = area.coordinates_count || area.polygon?.length || 0;
      if (minPoints && points < minPoints) return false;
      if (maxPoints && points > maxPoints) return false;
      return true;
    });
  }

  /**
   * Get area by ID
   */
  getAreaById(id: string): IndustrialArea | undefined {
    if (!this.cache) return undefined;
    return this.cache.find((area) => area.id === id);
  }

  /**
   * Get all areas sorted by name
   */
  getAllSorted(): IndustrialArea[] {
    if (!this.cache) return [];
    return [...this.cache].sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Calculate distance between two points (haversine formula)
   */
  static calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number {
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.asin(Math.sqrt(a));
    return R * c;
  }

  /**
   * Find nearest area to a given coordinate
   */
  findNearest(lat: number, lng: number): IndustrialArea | undefined {
    if (!this.cache) return undefined;

    let nearest: IndustrialArea | undefined;
    let minDistance = Infinity;

    this.cache.forEach((area) => {
      const [aLat, aLng] = area.centroid;
      const distance = IndustrialAreasService.calculateDistance(
        lat,
        lng,
        aLat,
        aLng
      );
      if (distance < minDistance) {
        minDistance = distance;
        nearest = area;
      }
    });

    return nearest;
  }
}

export const industrialAreasService = new IndustrialAreasService();

