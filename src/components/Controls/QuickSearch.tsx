import { useState, useRef, useEffect } from 'react';
import { Search, MapPin, User, Building2, X, Navigation, Globe, Landmark, Home } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '../../store/useStore';

interface LocationResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  type: string;
  class: string;
}

export function QuickSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<'all' | 'parcels' | 'places'>('all');
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [placeResults, setPlaceResults] = useState<LocationResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { parcels, setSelectedParcel, setMapCenter, setMapZoom } = useStore();

  const filteredParcels = query.length > 0 && (searchType === 'all' || searchType === 'parcels')
    ? parcels.filter(p =>
        p.khasraNo.toLowerCase().includes(query.toLowerCase()) ||
        p.plotNo.toLowerCase().includes(query.toLowerCase()) ||
        p.ownerName.toLowerCase().includes(query.toLowerCase()) ||
        p.id.toLowerCase().includes(query.toLowerCase()) ||
        p.village.toLowerCase().includes(query.toLowerCase()) ||
        p.district.toLowerCase().includes(query.toLowerCase()) ||
        p.industryType.toLowerCase().includes(query.toLowerCase()) ||
        p.tehsil.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 6)
    : [];

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
        setPlaceResults([]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (query.length >= 3 && (searchType === 'all' || searchType === 'places')) {
      setIsSearchingPlaces(true);
      searchTimeoutRef.current = setTimeout(async () => {
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=8&countrycodes=in&viewbox=77.5,20.0,84.0,25.0&bounded=1`
          );
          const data: LocationResult[] = await response.json();
          setPlaceResults(data);
        } catch (error) {
          console.error('Location search error:', error);
          setPlaceResults([]);
        } finally {
          setIsSearchingPlaces(false);
        }
      }, 500);
    } else {
      setPlaceResults([]);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [query, searchType]);

  const handleSelectParcel = (parcelId: string) => {
    const parcel = parcels.find(p => p.id === parcelId);
    if (parcel) {
      setSelectedParcel(parcel);
      setMapCenter(parcel.coordinates);
      setMapZoom(16);
      setIsOpen(false);
      setQuery('');
      setPlaceResults([]);
    }
  };

  const handleSelectPlace = (place: LocationResult) => {
    const lat = parseFloat(place.lat);
    const lon = parseFloat(place.lon);
    const type = place.type?.toLowerCase() || '';
    const className = place.class?.toLowerCase() || '';
    
    let zoomLevel = 14;
    if (className.includes('boundary') || type.includes('administrative')) {
      zoomLevel = 10;
    } else if (type.includes('city') || type.includes('town')) {
      zoomLevel = 12;
    } else if (type.includes('village')) {
      zoomLevel = 14;
    } else {
      zoomLevel = 16;
    }
    
    setMapCenter([lat, lon]);
    setMapZoom(zoomLevel);
    setIsOpen(false);
    setQuery('');
    setPlaceResults([]);
  };

  const getPlaceIcon = (place: LocationResult) => {
    const type = place.type?.toLowerCase() || '';
    const className = place.class?.toLowerCase() || '';
    
    if (className.includes('boundary') || type.includes('administrative')) {
      return <Landmark size={16} className="text-purple-400" />;
    }
    if (className.includes('place') || type.includes('city') || type.includes('town') || type.includes('village')) {
      return <Home size={16} className="text-green-400" />;
    }
    if (className.includes('building')) {
      return <Building2 size={16} className="text-blue-400" />;
    }
    return <Globe size={16} className="text-cyan-400" />;
  };

  const getIndustryColor = (type: string): string => {
    switch (type.toLowerCase()) {
      case 'steel manufacturing': return '#dc2626';
      case 'textile mill': return '#7c3aed';
      case 'warehouse': return '#2563eb';
      case 'auto parts': return '#ea580c';
      case 'chemical': return '#059669';
      case 'food processing': return '#db2777';
      default: return '#06b6d4';
    }
  };

  const showParcelResults = searchType === 'all' || searchType === 'parcels';
  const showPlaceResults = searchType === 'all' || searchType === 'places';

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000]">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-3 px-5 py-3 bg-gray-900/95 backdrop-blur-sm rounded-xl text-gray-300 hover:text-white hover:bg-gray-800 transition-all shadow-2xl border border-gray-700"
        >
          <Search size={18} className="text-cyan-400" />
          <span className="text-sm font-medium">Search parcels, places, addresses...</span>
          <kbd className="hidden md:inline-block px-2 py-1 bg-gray-700 rounded text-[11px] text-gray-400 font-mono">⌘K</kbd>
        </button>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-[550px] bg-gray-900/95 backdrop-blur-xl rounded-xl shadow-2xl border border-gray-700 overflow-hidden"
        >
          {/* Search Header */}
          <div className="flex items-center gap-3 p-4 border-b border-gray-700 bg-gray-800/50">
            <Search size={20} className="text-cyan-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search parcels, addresses, cities, landmarks..."
              className="flex-1 bg-transparent text-white placeholder-gray-500 focus:outline-none text-base"
            />
            <button
              onClick={() => {
                setIsOpen(false);
                setQuery('');
                setPlaceResults([]);
              }}
              className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X size={18} className="text-gray-400" />
            </button>
          </div>

          {/* Search Type Tabs */}
          <div className="flex border-b border-gray-700">
            <button
              onClick={() => setSearchType('all')}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                searchType === 'all' 
                  ? 'text-cyan-400 border-b-2 border-cyan-400 bg-gray-800/30' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/20'
              }`}
            >
              All Results
            </button>
            <button
              onClick={() => setSearchType('parcels')}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                searchType === 'parcels' 
                  ? 'text-cyan-400 border-b-2 border-cyan-400 bg-gray-800/30' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/20'
              }`}
            >
              Industrial Parcels
            </button>
            <button
              onClick={() => setSearchType('places')}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                searchType === 'places' 
                  ? 'text-cyan-400 border-b-2 border-cyan-400 bg-gray-800/30' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/20'
              }`}
            >
              Places & Addresses
            </button>
          </div>

          {/* Results */}
          <div className="max-h-[450px] overflow-y-auto">
            {/* Place Results (from OpenStreetMap) */}
            {showPlaceResults && (placeResults.length > 0 || isSearchingPlaces) && (
              <div className="p-2">
                <div className="text-xs text-gray-500 px-2 py-1 mb-1 flex items-center gap-1">
                  <Globe size={12} />
                  {isSearchingPlaces ? 'Searching places...' : 'Places & Addresses'}
                </div>
                {isSearchingPlaces && (
                  <div className="flex items-center gap-2 p-3 text-gray-400">
                    <div className="w-4 h-4 border-2 border-gray-500/30 border-t-cyan-400 rounded-full animate-spin"></div>
                    <span className="text-sm">Searching...</span>
                  </div>
                )}
                {placeResults.map((place) => (
                  <motion.button
                    key={place.place_id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => handleSelectPlace(place)}
                    className="w-full flex items-center gap-3 p-3 hover:bg-gray-800/80 transition-all rounded-lg text-left group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center">
                      {getPlaceIcon(place)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white truncate">{place.display_name.split(',')[0]}</div>
                      <div className="text-xs text-gray-500 truncate">{place.display_name.split(',').slice(1, 4).join(',')}</div>
                    </div>
                    <Navigation size={14} className="text-gray-500 group-hover:text-cyan-400" />
                  </motion.button>
                ))}
              </div>
            )}

            {/* Parcel Results */}
            {showParcelResults && filteredParcels.length > 0 && (
              <div className="p-2 border-t border-gray-700">
                <div className="text-xs text-gray-500 px-2 py-1 mb-1 flex items-center gap-1">
                  <Building2 size={12} />
                  Industrial Parcels ({filteredParcels.length})
                </div>
                {filteredParcels.map((parcel) => (
                  <motion.button
                    key={parcel.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => handleSelectParcel(parcel.id)}
                    className="w-full flex items-center gap-3 p-3 hover:bg-gray-800/80 transition-all rounded-lg text-left group"
                  >
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: getIndustryColor(parcel.industryType) + '20' }}
                    >
                      <Building2 size={18} style={{ color: getIndustryColor(parcel.industryType) }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{parcel.plotNo}</span>
                        <span className="text-xs text-gray-400">({parcel.khasraNo})</span>
                        <span 
                          className="px-2 py-0.5 rounded text-[10px] font-medium"
                          style={{ backgroundColor: getIndustryColor(parcel.industryType) + '20', color: getIndustryColor(parcel.industryType) }}
                        >
                          {parcel.industryType}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
                        <User size={12} />
                        <span className="truncate">{parcel.ownerName}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                        <MapPin size={12} />
                        <span>{parcel.village}, {parcel.district}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-bold ${
                        parcel.riskScore >= 70 ? 'text-red-400' :
                        parcel.riskScore >= 30 ? 'text-orange-400' : 'text-green-400'
                      }`}>
                        {parcel.riskScore}%
                      </div>
                      <div className="text-[10px] text-gray-500">Risk</div>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}

            {/* Empty States */}
            {query.length > 0 && !isSearchingPlaces && filteredParcels.length === 0 && placeResults.length === 0 && (
              <div className="p-8 text-center">
                <Search size={40} className="mx-auto text-gray-600 mb-3" />
                <p className="text-gray-400 font-medium">No results found</p>
                <p className="text-gray-500 text-sm mt-1">Try different keywords or search for places</p>
              </div>
            )}

            {/* Initial State */}
            {query.length === 0 && (
              <div className="p-4">
                <p className="text-xs text-gray-500 mb-3">Quick search tips:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-gray-800/50 rounded-lg p-2">
                    <span className="text-cyan-400 font-medium">Industrial Parcels</span>
                    <p className="text-gray-500">Search by plot, owner, industry</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-2">
                    <span className="text-green-400 font-medium">Places & Addresses</span>
                    <p className="text-gray-500">Search cities, villages, landmarks</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-2">
                    <span className="text-purple-400 font-medium">Districts</span>
                    <p className="text-gray-500">Raipur, Durg, Bilaspur, Korba</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-2">
                    <span className="text-orange-400 font-medium">Keyboard Shortcut</span>
                    <p className="text-gray-500">Press ⌘K or Ctrl+K</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}

