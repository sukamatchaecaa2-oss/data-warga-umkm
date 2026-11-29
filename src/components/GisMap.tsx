import React, { useState, useMemo, useEffect } from 'react';
import { 
  MapPin, 
  Layers, 
  Navigation, 
  Phone, 
  Store, 
  Search, 
  Compass, 
  Plus, 
  Sparkles, 
  Info, 
  CheckCircle2, 
  ExternalLink, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Route, 
  Footprints, 
  Bike, 
  Car, 
  Ruler, 
  CloudSun, 
  Eye, 
  Building2, 
  Coffee, 
  Shirt, 
  Palette, 
  Sprout, 
  Wrench,
  X,
  Star,
  Map as MapIcon,
  Crosshair
} from 'lucide-react';
import { Umkm, KategoriUmkm } from '../types';
import { formatRupiah } from '../utils/masking';

interface GisMapProps {
  umkmList: Umkm[];
  onOpenAddUmkmWithCoords?: (coords: { lat: number; lng: number; dusun: string }) => void;
  selectedUmkmId?: string;
}

// Haversine formula to compute distance in meters between two lat/lng coordinates
function calculateDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export const GisMap: React.FC<GisMapProps> = ({
  umkmList,
  onOpenAddUmkmWithCoords,
  selectedUmkmId,
}) => {
  // Selected UMKM State
  const [selectedUmkm, setSelectedUmkm] = useState<Umkm | null>(
    selectedUmkmId ? umkmList.find((u) => u.id === selectedUmkmId) || null : umkmList[0] || null
  );

  useEffect(() => {
    if (selectedUmkmId) {
      const match = umkmList.find((u) => u.id === selectedUmkmId);
      if (match) setSelectedUmkm(match);
    }
  }, [selectedUmkmId, umkmList]);

  // Map Layer Style: 'roadmap' (Google Maps style) | 'satellite' (Citra Satelit) | 'terrain' (Topografi)
  const [mapLayer, setMapLayer] = useState<'roadmap' | 'satellite' | 'terrain'>('roadmap');

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [radiusFilter, setRadiusFilter] = useState<number | 'all'>('all'); // meters from Balai Desa

  // Tools: Coordinate Picker & Distance Ruler
  const [isPickerActive, setIsPickerActive] = useState<boolean>(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number; x: number; y: number } | null>(null);

  const [isRulerActive, setIsRulerActive] = useState<boolean>(false);
  const [rulerPoints, setRulerPoints] = useState<Array<{ x: number; y: number; lat: number; lng: number }>>([]);

  // Navigation Route Mode from Balai Desa to Selected UMKM
  const [isRouteActive, setIsRouteActive] = useState<boolean>(true);

  // Street View / Foto Lapangan Modal
  const [isStreetViewOpen, setIsStreetViewOpen] = useState<boolean>(false);

  // Map Zoom State (scale 1.0 to 2.2)
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [hoveredUmkmId, setHoveredUmkmId] = useState<string | null>(null);

  // Balai Desa Sukamaju Coordinates (Pusat Pemerintahan Desa)
  const BALAI_DESA = {
    name: 'Kantor Balai Desa Sukamaju',
    lat: -6.5950,
    lng: 106.8190,
    address: 'Jl. Raya Sukamaju No. 12, RW 01',
  };

  // Map geographic boundaries for Desa Sukamaju
  const bounds = {
    minLat: -6.605,
    maxLat: -6.590,
    minLng: 106.810,
    maxLng: 106.830,
  };

  // Convert lat/lng to SVG coordinates in 1000 x 650 system
  const toSvgCoords = (lat: number, lng: number) => {
    const x = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 1000;
    const y = ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * 650;
    return {
      x: Math.min(940, Math.max(60, x)),
      y: Math.min(590, Math.max(60, y)),
    };
  };

  const balaiDesaCoords = toSvgCoords(BALAI_DESA.lat, BALAI_DESA.lng);

  // Map click handler (supports picker & ruler)
  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 1000;
    const clickY = ((e.clientY - rect.top) / rect.height) * 650;

    const lng = bounds.minLng + (clickX / 1000) * (bounds.maxLng - bounds.minLng);
    const lat = bounds.maxLat - (clickY / 650) * (bounds.maxLat - bounds.minLat);

    if (isRulerActive) {
      if (rulerPoints.length >= 2) {
        setRulerPoints([{ x: clickX, y: clickY, lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) }]);
      } else {
        setRulerPoints((prev) => [
          ...prev,
          { x: clickX, y: clickY, lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) },
        ]);
      }
      return;
    }

    if (isPickerActive) {
      setPickedCoords({
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
        x: clickX,
        y: clickY,
      });
    }
  };

  // Distance between ruler points
  const measuredDistance = useMemo(() => {
    if (rulerPoints.length < 2) return null;
    return calculateDistanceInMeters(
      rulerPoints[0].lat,
      rulerPoints[0].lng,
      rulerPoints[1].lat,
      rulerPoints[1].lng
    );
  }, [rulerPoints]);

  // Distance from Balai Desa to Selected UMKM
  const routeDistance = useMemo(() => {
    if (!selectedUmkm) return null;
    const straightDist = calculateDistanceInMeters(
      BALAI_DESA.lat,
      BALAI_DESA.lng,
      selectedUmkm.latitude,
      selectedUmkm.longitude
    );
    const roadDist = Math.round(straightDist * 1.25);
    const motorMinutes = Math.max(1, Math.ceil(roadDist / 350));
    const walkMinutes = Math.max(2, Math.ceil(roadDist / 75));
    const carMinutes = Math.max(2, Math.ceil(roadDist / 300));
    return {
      meters: roadDist,
      km: (roadDist / 1000).toFixed(2),
      motorMinutes,
      walkMinutes,
      carMinutes,
    };
  }, [selectedUmkm]);

  // Sector color mapping
  const getSectorStyle = (cat: KategoriUmkm) => {
    switch (cat) {
      case 'Kuliner & Makanan':
        return {
          fill: '#f59e0b',
          glow: '#fbbf24',
          badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
          pinBorder: '#b45309',
          icon: Coffee,
        };
      case 'Fashion & Konveksi':
        return {
          fill: '#ec4899',
          glow: '#f472b6',
          badgeBg: 'bg-pink-100 text-pink-900 border-pink-300',
          pinBorder: '#be185d',
          icon: Shirt,
        };
      case 'Kriya & Kerajinan':
        return {
          fill: '#9333ea',
          glow: '#c084fc',
          badgeBg: 'bg-purple-100 text-purple-900 border-purple-300',
          pinBorder: '#6b21a8',
          icon: Palette,
        };
      case 'Pertanian & Peternakan':
        return {
          fill: '#059669',
          glow: '#34d399',
          badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
          pinBorder: '#047857',
          icon: Sprout,
        };
      case 'Jasa & Bengkel':
        return {
          fill: '#2563eb',
          glow: '#60a5fa',
          badgeBg: 'bg-blue-100 text-blue-900 border-blue-300',
          pinBorder: '#1d4ed8',
          icon: Wrench,
        };
      default:
        return {
          fill: '#0d9488',
          glow: '#2dd4bf',
          badgeBg: 'bg-teal-100 text-teal-900 border-teal-300',
          pinBorder: '#0f766e',
          icon: Store,
        };
    }
  };

  // Filtered UMKM list based on category, search, and radius
  const filteredUmkm = useMemo(() => {
    return umkmList.filter((u) => {
      if (filterCategory !== 'all' && u.kategori !== filterCategory) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = u.namaUsaha.toLowerCase().includes(q);
        const matchesOwner = u.namaPemilik.toLowerCase().includes(q);
        const matchesAddress = u.alamatUsaha.toLowerCase().includes(q);
        const matchesDusun = u.dusun.toLowerCase().includes(q);
        const matchesProduct = u.produk?.some((p) => p.namaProduk.toLowerCase().includes(q));
        if (!matchesName && !matchesOwner && !matchesAddress && !matchesDusun && !matchesProduct) {
          return false;
        }
      }

      if (radiusFilter !== 'all') {
        const dist = calculateDistanceInMeters(BALAI_DESA.lat, BALAI_DESA.lng, u.latitude, u.longitude);
        if (dist > radiusFilter) return false;
      }

      return true;
    });
  }, [umkmList, filterCategory, searchQuery, radiusFilter]);

  // Zoom handlers
  const handleZoomIn = () => setZoomLevel((prev) => Math.min(2.0, prev + 0.2));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(1, prev - 0.2));
  const handleResetZoom = () => setZoomLevel(1);

  return (
    <div className="space-y-5">
      
      {/* 1. TOP STATS & QUICK TOOLS BAR */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/25">
              <MapPin size={18} />
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Peta Digital GIS Desa Sukamaju
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {filteredUmkm.length} Lokasi Aktif
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              Kec. Cilaku • Cianjur
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
            Peta Geografis (GIS) menghadirkan visualisasi spasial interaktif sebaran lokasi usaha mikro di seluruh dusun secara akurat. Melalui sistem navigasi dan pemetaan zonasi ini, perangkat desa dapat merencanakan intervensi bantuan infrastruktur tepat sasaran serta memantau klaster ekonomi lokal. Fitur rute, pengukur jarak, dan Street View memudahkan pemetaan lapangan tanpa perlu survei manual yang berulang.
          </p>
        </div>

        {/* Quick Tools & Weather Widget */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Weather Widget */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50/90 border border-amber-200/90 text-amber-900 text-xs font-bold">
            <CloudSun size={15} className="text-amber-600 shrink-0" />
            <span>26°C Cerah Berawan • Elevasi 435 mdpl</span>
          </div>

          {/* Coordinate picker toggle */}
          <button
            onClick={() => {
              setIsPickerActive(!isPickerActive);
              if (!isPickerActive) {
                setIsRulerActive(false);
              } else {
                setPickedCoords(null);
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              isPickerActive
                ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-300 shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Compass size={14} />
            <span>{isPickerActive ? 'Ambil Titik: AKTIF' : 'Ambil Titik Baru'}</span>
          </button>

          {/* Ruler Distance Tool */}
          <button
            onClick={() => {
              setIsRulerActive(!isRulerActive);
              if (!isRulerActive) {
                setIsPickerActive(false);
                setRulerPoints([]);
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              isRulerActive
                ? 'bg-blue-600 text-white ring-2 ring-blue-300 shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Ruler size={14} />
            <span>{isRulerActive ? 'Ukur Jarak: AKTIF' : 'Ukur Jarak'}</span>
          </button>
        </div>
      </div>

      {/* Edukasi & Deskripsi Fitur Peta GIS (3 Kalimat untuk Perangkat Desa) */}
      <div className="bg-gradient-to-r from-teal-50 via-cyan-50/70 to-white p-4 rounded-2xl border border-teal-200/80 shadow-2xs flex items-start gap-3.5">
        <div className="p-2.5 rounded-xl bg-teal-700 text-white shrink-0 shadow-xs mt-0.5">
          <MapPin size={18} />
        </div>
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-teal-950 uppercase tracking-wider">
              Pedoman Fitur: Peta GIS Wilayah Desa
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-teal-200/80 text-teal-900">
              Peta Geospasial
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            Peta GIS desa menampilkan sebaran lokasi UMKM dan potensi wilayah secara visual langsung di atas peta digital interaktif. Perangkat desa dapat melihat titik usaha, mengukur jarak fasilitas, serta memeriksa zonasi ekonomi hanya dengan sekali klik. Fitur ini mempermudah perencanaan pembangunan desa dan promosi produk unggulan warga kepada pihak luar.
          </p>
        </div>
      </div>

      {/* 2. DEDICATED CLEAN TOOLBAR (RAPAT, TERSTRUKTUR, TIDAK MENUTUPI PETA) */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        
        {/* Left: Search Bar & Filters */}
        <div className="flex items-center gap-2 flex-wrap flex-1 min-w-[280px]">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari toko, pemilik, produk..."
              className="w-full pl-9 pr-7 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 text-slate-800 text-xs font-bold border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">Semua Sektor Usaha ({umkmList.length})</option>
            <option value="Kuliner & Makanan">Kuliner & Makanan</option>
            <option value="Kriya & Kerajinan">Kriya & Kerajinan</option>
            <option value="Pertanian & Peternakan">Pertanian & Peternakan</option>
            <option value="Fashion & Konveksi">Fashion & Konveksi</option>
            <option value="Jasa & Bengkel">Jasa & Bengkel</option>
          </select>

          {/* Radius Filter */}
          <select
            value={radiusFilter}
            onChange={(e) => setRadiusFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-slate-50 text-slate-800 text-xs font-bold border border-slate-200 focus:bg-white focus:outline-none cursor-pointer"
          >
            <option value="all">Semua Radius Jarak</option>
            <option value={500}>Radius &lt; 500 Meter</option>
            <option value={1000}>Radius &lt; 1 Kilometer</option>
            <option value={2000}>Radius &lt; 2 Kilometer</option>
          </select>
        </div>

        {/* Right: Map Style Layer Switcher */}
        <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setMapLayer('roadmap')}
            className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              mapLayer === 'roadmap'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapIcon size={13} />
            <span>Peta Standar</span>
          </button>
          <button
            type="button"
            onClick={() => setMapLayer('satellite')}
            className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              mapLayer === 'satellite'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers size={13} />
            <span>Satelit</span>
          </button>
          <button
            type="button"
            onClick={() => setMapLayer('terrain')}
            className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              mapLayer === 'terrain'
                ? 'bg-amber-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass size={13} />
            <span>Topografi</span>
          </button>
        </div>

      </div>

      {/* 3. MAIN MAP CONTAINER & INSPECTOR SIDEBAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* ================= MAP CANVAS SECTION ================= */}
        <div className="lg:col-span-2 bg-slate-100 rounded-3xl border border-slate-300 shadow-md overflow-hidden relative flex flex-col">
          
          {/* Zoom Controls (Right Floating) */}
          <div className="absolute right-4 bottom-14 z-30 flex flex-col gap-1.5 shadow-md">
            <button
              onClick={handleZoomIn}
              className="w-8 h-8 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 flex items-center justify-center transition cursor-pointer shadow-xs"
              title="Perbesar Peta"
            >
              <ZoomIn size={16} />
            </button>
            <button
              onClick={handleZoomOut}
              className="w-8 h-8 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 flex items-center justify-center transition cursor-pointer shadow-xs"
              title="Perkecil Peta"
            >
              <ZoomOut size={16} />
            </button>
            <button
              onClick={handleResetZoom}
              className="w-8 h-8 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 flex items-center justify-center transition cursor-pointer shadow-xs"
              title="Reset Zoom ke 100%"
            >
              <RotateCcw size={14} />
            </button>
          </div>

          {/* Informative Banner when Picker Active */}
          {isPickerActive && (
            <div className="absolute top-4 left-4 right-4 z-30 bg-amber-500 text-slate-950 p-2.5 rounded-2xl shadow-lg flex items-center justify-between text-xs font-bold animate-fadeIn">
              <div className="flex items-center gap-2">
                <Compass size={16} className="animate-spin text-slate-950" />
                <span>
                  {pickedCoords
                    ? `Titik Koordinat: Lat ${pickedCoords.lat}, Lng ${pickedCoords.lng}`
                    : 'Klik area peta di bawah untuk mengambil titik koordinat lokasi usaha baru.'}
                </span>
              </div>
              {pickedCoords && onOpenAddUmkmWithCoords && (
                <button
                  onClick={() =>
                    onOpenAddUmkmWithCoords({
                      lat: pickedCoords.lat,
                      lng: pickedCoords.lng,
                      dusun:
                        pickedCoords.x < 350
                          ? 'Dusun Mekarsari'
                          : pickedCoords.x > 650
                          ? 'Dusun Sukamulya'
                          : 'Dusun Krajan',
                    })
                  }
                  className="px-3 py-1 rounded-xl bg-slate-950 text-white font-extrabold text-xs hover:bg-slate-900 transition flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} /> Daftarkan di Titik Ini
                </button>
              )}
            </div>
          )}

          {/* Informative Banner when Ruler Active */}
          {isRulerActive && (
            <div className="absolute top-4 left-4 z-30 bg-blue-600 text-white px-3.5 py-2 rounded-2xl shadow-lg flex items-center gap-2 text-xs font-bold animate-fadeIn">
              <Ruler size={16} />
              <span>
                {rulerPoints.length === 0 && 'Klik titik pertama di peta.'}
                {rulerPoints.length === 1 && 'Klik titik kedua untuk melihat jarak tempuh.'}
                {rulerPoints.length === 2 && `Jarak Terukur: ${measuredDistance} Meter (${((measuredDistance || 0) / 1000).toFixed(2)} km)`}
              </span>
              {rulerPoints.length > 0 && (
                <button
                  onClick={() => setRulerPoints([])}
                  className="ml-2 px-2 py-0.5 rounded-lg bg-blue-800 text-white text-[10px] font-bold"
                >
                  Reset
                </button>
              )}
            </div>
          )}

          {/* ================= REALISTIC SVG MAP VIEW (1000 x 650) ================= */}
          <div className="relative aspect-[16/10] sm:aspect-[16/10.5] w-full select-none cursor-crosshair overflow-hidden">
            <svg
              className="w-full h-full transition-transform duration-300 ease-out"
              viewBox="0 0 1000 650"
              preserveAspectRatio="xMidYMid slice"
              onClick={handleMapClick}
              style={{
                transform: `scale(${zoomLevel})`,
                transformOrigin: 'center center',
              }}
            >
              <defs>
                {/* 1. Drop shadows */}
                <filter id="roadShadow" x="-10%" y="-10%" width="120%" height="120%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.16" />
                </filter>
                <filter id="pinShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.32" />
                </filter>

                {/* 2. Patterns */}
                <pattern id="ricePattern" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 6,24 L 6,10 M 20,28 L 20,14" stroke="#86efac" strokeWidth="2" strokeLinecap="round" />
                </pattern>

                <radialGradient id="satForest" cx="30%" cy="40%" r="60%">
                  <stop offset="0%" stopColor="#1e3a24" />
                  <stop offset="60%" stopColor="#162e1c" />
                  <stop offset="100%" stopColor="#0d1f12" />
                </radialGradient>

                <radialGradient id="satFields" cx="70%" cy="60%" r="55%">
                  <stop offset="0%" stopColor="#2d4a22" />
                  <stop offset="70%" stopColor="#1f3616" />
                  <stop offset="100%" stopColor="#13240e" />
                </radialGradient>

                <pattern id="terrainContour" width="60" height="60" patternUnits="userSpaceOnUse">
                  <circle cx="30" cy="30" r="28" fill="none" stroke="#d97706" strokeWidth="1" strokeDasharray="4,4" opacity="0.3" />
                </pattern>
              </defs>

              {/* LAYER 1: BASE MAP GROUND */}
              {mapLayer === 'roadmap' && (
                <>
                  {/* Google Maps Base Ground */}
                  <rect width="1000" height="650" fill="#f4f3f0" />

                  {/* Agricultural / Persawahan & Perkebunan Teh Krajan & Sukamulya */}
                  <path
                    d="M 50,40 Q 300,20 460,120 Q 560,200 400,320 Q 200,360 70,250 Z"
                    fill="#e2f5df"
                  />
                  <path
                    d="M 520,380 Q 860,340 960,450 Q 920,640 600,640 Q 460,570 520,380 Z"
                    fill="#e2f5df"
                  />
                  <path
                    d="M 40,360 Q 250,340 300,500 Q 260,640 40,620 Z"
                    fill="#dcfce7"
                  />
                  {/* Subtle paddy field texture */}
                  <rect x="50" y="380" width="240" height="240" fill="url(#ricePattern)" opacity="0.4" />
                  <rect x="560" y="400" width="380" height="220" fill="url(#ricePattern)" opacity="0.35" />
                </>
              )}

              {mapLayer === 'satellite' && (
                <>
                  {/* Aerial Imagery Texture */}
                  <rect width="1000" height="650" fill="#13240e" />
                  <rect width="500" height="350" fill="url(#satForest)" />
                  <rect x="500" y="300" width="500" height="350" fill="url(#satFields)" />
                  {/* Agricultural plot overlays */}
                  <rect x="60" y="380" width="220" height="220" fill="#1f3f18" stroke="#2e5923" strokeWidth="2" opacity="0.6" />
                  <rect x="560" y="400" width="360" height="220" fill="#25471d" stroke="#356129" strokeWidth="2" opacity="0.6" />
                </>
              )}

              {mapLayer === 'terrain' && (
                <>
                  {/* Topographic Contour Terrain */}
                  <rect width="1000" height="650" fill="#fef3c7" opacity="0.8" />
                  <rect width="1000" height="650" fill="url(#terrainContour)" />
                  <path
                    d="M 0,140 Q 300,80 600,180 T 1000,140"
                    fill="none"
                    stroke="#b45309"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.35"
                  />
                  <path
                    d="M 0,320 Q 350,260 700,360 T 1000,320"
                    fill="none"
                    stroke="#b45309"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.35"
                  />
                  <path
                    d="M 0,520 Q 400,450 800,560 T 1000,520"
                    fill="none"
                    stroke="#b45309"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.35"
                  />
                </>
              )}

              {/* Dusun Boundaries */}
              <polygon
                points="140,50 780,50 820,320 480,360 140,300"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#34d399' : '#059669'}
                strokeWidth="2.5"
                strokeDasharray="6,4"
                opacity="0.75"
              />
              <polygon
                points="40,320 380,350 440,620 60,630"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#60a5fa' : '#2563eb'}
                strokeWidth="2.5"
                strokeDasharray="6,4"
                opacity="0.75"
              />
              <polygon
                points="520,350 960,320 960,630 480,620"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#f59e0b' : '#d97706'}
                strokeWidth="2.5"
                strokeDasharray="6,4"
                opacity="0.75"
              />

              {/* LAYER 2: WATER BODIES (SUNGAI CILAKU) */}
              <path
                d="M 40,140 Q 280,240 450,280 T 680,500 T 960,600"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#075985' : '#80c5de'}
                strokeWidth="24"
                strokeLinecap="round"
                opacity="0.95"
              />
              <path
                d="M 40,140 Q 280,240 450,280 T 680,500 T 960,600"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#0ea5e9' : '#b2e2f2'}
                strokeWidth="10"
                strokeLinecap="round"
              />
              <text
                x="320"
                y="220"
                fill={mapLayer === 'satellite' ? '#7dd3fc' : '#0369a1'}
                fontSize="15"
                fontStyle="italic"
                fontWeight="bold"
                className="select-none"
              >
                Sungai Cilaku 〰
              </text>

              {/* LAYER 3: ROAD NETWORK */}
              {/* Secondary Residential Streets (White Roads) */}
              <path
                d="M 120,110 L 460,330 L 490,620"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#475569' : '#cbd5e1'}
                strokeWidth="18"
                strokeLinecap="round"
              />
              <path
                d="M 120,110 L 460,330 L 490,620"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#f8fafc' : '#ffffff'}
                strokeWidth="12"
                strokeLinecap="round"
              />

              <path
                d="M 460,330 Q 720,400 940,370"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#475569' : '#cbd5e1'}
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 460,330 Q 720,400 940,370"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#f8fafc' : '#ffffff'}
                strokeWidth="10"
                strokeLinecap="round"
              />

              {/* Main Arterial Highway (Jl. Raya Sukamaju - Yellow Highway Google Maps) */}
              <path
                d="M 0,340 Q 240,320 460,290 T 750,230 T 1000,180"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#b45309' : '#f59e0b'}
                strokeWidth="24"
                strokeLinecap="round"
                filter="url(#roadShadow)"
              />
              <path
                d="M 0,340 Q 240,320 460,290 T 750,230 T 1000,180"
                fill="none"
                stroke={mapLayer === 'satellite' ? '#fbbf24' : '#fef08a'}
                strokeWidth="16"
                strokeLinecap="round"
              />
              {/* White dashed highway centerline */}
              <path
                d="M 0,340 Q 240,320 460,290 T 750,230 T 1000,180"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeDasharray="8,8"
              />

              {/* Bridge crossing over river */}
              <rect x="430" y="265" width="28" height="15" fill="#94a3b8" rx="3" />

              {/* Highway Label */}
              <text
                x="650"
                y="215"
                fill={mapLayer === 'satellite' ? '#fef08a' : '#78350f'}
                fontSize="14"
                fontWeight="bold"
                className="select-none"
              >
                Jl. Raya Sukamaju (Cilaku) ➜
              </text>

              {/* LAYER 4: AREA LABELS (DUSUN) */}
              <text
                x="460"
                y="110"
                fill={mapLayer === 'satellite' ? '#a7f3d0' : '#047857'}
                fontSize="22"
                fontWeight="900"
                textAnchor="middle"
                opacity="0.8"
                className="select-none tracking-widest"
              >
                DUSUN KRAJAN
              </text>
              <text
                x="220"
                y="480"
                fill={mapLayer === 'satellite' ? '#93c5fd' : '#1d4ed8'}
                fontSize="22"
                fontWeight="900"
                textAnchor="middle"
                opacity="0.8"
                className="select-none tracking-widest"
              >
                DUSUN MEKARSARI
              </text>
              <text
                x="760"
                y="480"
                fill={mapLayer === 'satellite' ? '#fde68a' : '#b45309'}
                fontSize="22"
                fontWeight="900"
                textAnchor="middle"
                opacity="0.8"
                className="select-none tracking-widest"
              >
                DUSUN SUKAMULYA
              </text>

              {/* Landmark POIs */}
              <g transform="translate(300, 150)">
                <circle cx="0" cy="0" r="14" fill="#10b981" />
                <text x="0" y="-18" fill="#0f172a" fontSize="13" fontWeight="bold" textAnchor="middle">
                  🕌 Masjid Jami'
                </text>
              </g>

              <g transform="translate(680, 320)">
                <circle cx="0" cy="0" r="14" fill="#ef4444" />
                <text x="0" y="-18" fill="#0f172a" fontSize="13" fontWeight="bold" textAnchor="middle">
                  🏥 Puskesmas
                </text>
              </g>

              <g transform="translate(200, 560)">
                <circle cx="0" cy="0" r="14" fill="#3b82f6" />
                <text x="0" y="-18" fill="#0f172a" fontSize="13" fontWeight="bold" textAnchor="middle">
                  🏫 SDN Sukamaju
                </text>
              </g>

              {/* LAYER 5: RADIUS BUFFER GEOFENCE */}
              {radiusFilter !== 'all' && (
                <circle
                  cx={balaiDesaCoords.x}
                  cy={balaiDesaCoords.y}
                  r={radiusFilter === 500 ? 120 : radiusFilter === 1000 ? 250 : 450}
                  fill="#3b82f6"
                  fillOpacity="0.12"
                  stroke="#2563eb"
                  strokeWidth="3"
                  strokeDasharray="12,8"
                />
              )}

              {/* LAYER 6: BALAI DESA PIN (PUSAT PEMERINTAHAN) */}
              <g transform={`translate(${balaiDesaCoords.x}, ${balaiDesaCoords.y})`} className="cursor-pointer">
                <ellipse cx="0" cy="18" rx="26" ry="10" fill="rgba(0,0,0,0.25)" />
                <rect x="-20" y="-20" width="40" height="40" rx="10" fill="#10b981" stroke="#ffffff" strokeWidth="4" filter="url(#pinShadow)" />
                <text x="0" y="8" fill="#ffffff" fontSize="22" fontWeight="bold" textAnchor="middle">
                  🏛️
                </text>
                <g transform="translate(0, -32)">
                  <rect x="-85" y="-14" width="170" height="28" rx="8" fill="#065f46" stroke="#ffffff" strokeWidth="2" filter="url(#roadShadow)" />
                  <text x="0" y="5" fill="#ffffff" fontSize="13" fontWeight="900" textAnchor="middle">
                    Balai Desa Sukamaju
                  </text>
                </g>
              </g>

              {/* LAYER 7: ANIMATED NAVIGATION ROUTE LINE */}
              {isRouteActive && selectedUmkm && (
                <g>
                  {/* Glowing route line from Balai Desa to Selected UMKM */}
                  <line
                    x1={balaiDesaCoords.x}
                    y1={balaiDesaCoords.y}
                    x2={toSvgCoords(selectedUmkm.latitude, selectedUmkm.longitude).x}
                    y2={toSvgCoords(selectedUmkm.latitude, selectedUmkm.longitude).y}
                    stroke="#2563eb"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray="16 10"
                    className="animate-route-flow"
                    filter="url(#pinShadow)"
                  />
                  <line
                    x1={balaiDesaCoords.x}
                    y1={balaiDesaCoords.y}
                    x2={toSvgCoords(selectedUmkm.latitude, selectedUmkm.longitude).x}
                    y2={toSvgCoords(selectedUmkm.latitude, selectedUmkm.longitude).y}
                    stroke="#93c5fd"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray="16 10"
                    className="animate-route-flow"
                  />
                </g>
              )}

              {/* LAYER 8: RULER MEASUREMENT LINE */}
              {isRulerActive && rulerPoints.length === 2 && (
                <g>
                  <line
                    x1={rulerPoints[0].x}
                    y1={rulerPoints[0].y}
                    x2={rulerPoints[1].x}
                    y2={rulerPoints[1].y}
                    stroke="#eab308"
                    strokeWidth="6"
                    strokeDasharray="10 8"
                  />
                  <circle cx={rulerPoints[0].x} cy={rulerPoints[0].y} r="12" fill="#eab308" stroke="#ffffff" strokeWidth="3" />
                  <circle cx={rulerPoints[1].x} cy={rulerPoints[1].y} r="12" fill="#eab308" stroke="#ffffff" strokeWidth="3" />
                </g>
              )}

              {/* LAYER 9: REALISTIC 3D GOOGLE MAPS TEARDROP PINS */}
              {filteredUmkm.map((umkm) => {
                const { x, y } = toSvgCoords(umkm.latitude, umkm.longitude);
                const style = getSectorStyle(umkm.kategori);
                const isSelected = selectedUmkm?.id === umkm.id;
                const isHovered = hoveredUmkmId === umkm.id;

                return (
                  <g
                    key={umkm.id}
                    transform={`translate(${x}, ${y})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedUmkm(umkm);
                    }}
                    onMouseEnter={() => setHoveredUmkmId(umkm.id)}
                    onMouseLeave={() => setHoveredUmkmId(null)}
                    className="cursor-pointer group"
                  >
                    {/* Pulsing Ripple on Ground for Selected Pin */}
                    {isSelected && (
                      <circle
                        cx="0"
                        cy="0"
                        r="30"
                        fill={style.fill}
                        fillOpacity="0.35"
                        className="animate-radar-wave"
                      />
                    )}

                    {/* Realistic Ground Shadow */}
                    <ellipse
                      cx="0"
                      cy="4"
                      rx={isSelected ? "22" : "16"}
                      ry={isSelected ? "8" : "6"}
                      fill="rgba(0,0,0,0.3)"
                    />

                    {/* Google Maps Teardrop Shape Pin */}
                    <g transform={isSelected ? "translate(0, -6) scale(1.2)" : isHovered ? "translate(0, -4) scale(1.1)" : "translate(0, 0)"} className="transition-transform duration-200">
                      {/* Teardrop Needle Path */}
                      <path
                        d="M 0,0 C -12,-20 -22,-36 -22,-52 A 22,22 0 1,1 22,-52 C 22,-36 12,-20 0,0 Z"
                        fill={style.fill}
                        stroke="#ffffff"
                        strokeWidth={isSelected ? "4" : "3"}
                        filter="url(#pinShadow)"
                      />

                      {/* White Center Circle inside Pin */}
                      <circle
                        cx="0"
                        cy="-52"
                        r="11"
                        fill="#ffffff"
                      />

                      {/* Center Dot with Category Color */}
                      <circle
                        cx="0"
                        cy="-52"
                        r="6"
                        fill={style.fill}
                      />
                    </g>

                    {/* Floating Label Box (Clean, clamped, never clips out!) */}
                    {(isSelected || isHovered) && (
                      <g
                        transform={y < 120 ? "translate(0, 26)" : "translate(0, -78)"}
                        className="pointer-events-none animate-fadeIn"
                      >
                        <rect
                          x="-100"
                          y="-16"
                          width="200"
                          height="32"
                          rx="10"
                          fill="#ffffff"
                          stroke={style.fill}
                          strokeWidth="2.5"
                          filter="url(#roadShadow)"
                        />
                        <text
                          x="0"
                          y="5"
                          fill="#0f172a"
                          fontSize="13"
                          fontWeight="900"
                          textAnchor="middle"
                        >
                          {umkm.namaUsaha.length > 20 ? umkm.namaUsaha.slice(0, 19) + '..' : umkm.namaUsaha}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Clicked Position Marker for New Coordinate Picker */}
              {pickedCoords && (
                <g transform={`translate(${pickedCoords.x}, ${pickedCoords.y})`}>
                  <circle cx="0" cy="0" r="28" fill="#f59e0b" fillOpacity="0.4" className="animate-radar-wave" />
                  <ellipse cx="0" cy="4" rx="18" ry="7" fill="rgba(0,0,0,0.3)" />
                  <path
                    d="M 0,0 C -12,-20 -20,-34 -20,-48 A 20,20 0 1,1 20,-48 C 20,-34 12,-20 0,0 Z"
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth="4"
                    filter="url(#pinShadow)"
                  />
                  <circle cx="0" cy="-48" r="9" fill="#ffffff" />
                  <g transform="translate(0, -68)">
                    <rect x="-60" y="-12" width="120" height="24" rx="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
                    <text x="0" y="5" fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle">
                      📍 Titik Baru
                    </text>
                  </g>
                </g>
              )}
            </svg>
          </div>

          {/* Bottom Scale Bar & Legend */}
          <div className="px-5 py-3 bg-white/95 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 font-medium z-20">
            {/* Scale Bar */}
            <div className="flex items-center gap-2">
              <div className="flex flex-col items-center">
                <div className="w-20 h-1.5 border-b-2 border-l-2 border-r-2 border-slate-700"></div>
                <span className="text-[10px] font-mono font-bold text-slate-700">250 m</span>
              </div>
              <span className="text-[11px] text-slate-400">Skala 1:5.000</span>
            </div>

            {/* Quick Sector Legend */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Kuliner
              </span>
              <span className="flex items-center gap-1.5 font-bold text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span> Kriya
              </span>
              <span className="flex items-center gap-1.5 font-bold text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span> Pertanian
              </span>
              <span className="flex items-center gap-1.5 font-bold text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-pink-500"></span> Fashion
              </span>
              <span className="flex items-center gap-1.5 font-bold text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Bengkel
              </span>
            </div>

            {/* Map Attribution */}
            <span className="text-[10px] text-slate-400">
              © GIS Desa Sukamaju • OpenStreetMap
            </span>
          </div>

        </div>

        {/* ================= DETAIL INSPEKTOR UMKM SIDEBAR ================= */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
          
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Store size={18} className="text-emerald-600" />
              <h2 className="text-sm font-black text-slate-900 tracking-tight">Detail Lokasi UMKM</h2>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              GIS Inspector
            </span>
          </div>

          {selectedUmkm ? (
            <div className="space-y-4">
              
              {/* Photo Card with Street View Button */}
              <div className="h-44 rounded-2xl overflow-hidden bg-slate-100 relative group shadow-inner">
                <img
                  src={selectedUmkm.fotoTempatUrl}
                  alt={selectedUmkm.namaUsaha}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                
                {/* Category Badge */}
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-900/80 text-white backdrop-blur-xs">
                  {selectedUmkm.kategori}
                </span>

                {/* Legal Status Badge */}
                <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white shadow-xs flex items-center gap-1">
                  <CheckCircle2 size={11} />
                  <span>{selectedUmkm.statusLegalitas}</span>
                </span>

                {/* Street View Quick Button */}
                <button
                  type="button"
                  onClick={() => setIsStreetViewOpen(true)}
                  className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-white/90 hover:bg-white text-slate-800 text-[10px] font-extrabold shadow-sm transition flex items-center gap-1 cursor-pointer backdrop-blur-xs"
                >
                  <Eye size={12} className="text-emerald-600" />
                  <span>Foto Tampak Depan</span>
                </button>
              </div>

              {/* Title & Description */}
              <div>
                <h3 className="font-black text-base text-slate-900">{selectedUmkm.namaUsaha}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">{selectedUmkm.deskripsi}</p>
                <div className="text-[11px] text-slate-400 mt-1">Pemilik: <span className="font-bold text-slate-700">{selectedUmkm.namaPemilik}</span></div>
              </div>

              {/* Geographical Details Table */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-slate-400">Koordinat GPS:</span>
                  <span className="font-bold text-emerald-800">
                    {selectedUmkm.latitude}, {selectedUmkm.longitude}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Alamat Usaha:</span>
                  <span className="font-semibold text-slate-800 text-right max-w-[65%] truncate">{selectedUmkm.alamatUsaha}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Dusun & Wilayah:</span>
                  <span className="font-semibold text-slate-800">{selectedUmkm.dusun} (RT {selectedUmkm.rt}/RW {selectedUmkm.rw})</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                  <span className="text-slate-400">Omzet Usaha:</span>
                  <span className="font-extrabold text-emerald-700">{formatRupiah(selectedUmkm.omzetBulanan)} / bln</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Serapan Kerja:</span>
                  <span className="font-bold text-slate-800">{selectedUmkm.jumlahTenagaKerja} Orang Warga</span>
                </div>
              </div>

              {/* Direction & Navigation Card */}
              {routeDistance && (
                <div className="p-3.5 rounded-2xl bg-blue-50/90 border border-blue-200 text-blue-950 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black flex items-center gap-1.5">
                      <Route size={15} className="text-blue-600" />
                      <span>Rute dari Balai Desa:</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-blue-800">
                      {routeDistance.meters} m ({routeDistance.km} km)
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-1.5 border-t border-blue-200/60">
                    <span className="flex items-center gap-1 font-semibold"><Bike size={14} className="text-blue-600" /> ~{routeDistance.motorMinutes} mnt</span>
                    <span className="flex items-center gap-1 font-semibold"><Car size={14} className="text-indigo-600" /> ~{routeDistance.carMinutes} mnt</span>
                    <span className="flex items-center gap-1 font-semibold"><Footprints size={14} className="text-amber-600" /> ~{routeDistance.walkMinutes} mnt</span>
                  </div>

                  {/* Toggle route on map */}
                  <button
                    type="button"
                    onClick={() => setIsRouteActive(!isRouteActive)}
                    className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Route size={13} />
                    <span>{isRouteActive ? 'Sembunyikan Garis Rute' : 'Tampilkan Jalur Rute di Peta'}</span>
                  </button>
                </div>
              )}

              {/* External Navigation & WhatsApp Actions */}
              <div className="space-y-2 pt-1">
                <a
                  href={`https://wa.me/62${selectedUmkm.noWhatsapp.replace(/^0/, '')}?text=${encodeURIComponent(
                    `Halo ${selectedUmkm.namaPemilik}, saya melihat titik usaha "${selectedUmkm.namaUsaha}" di Peta GIS Desa Sukamaju.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm shadow-emerald-600/20"
                >
                  <Phone size={14} />
                  <span>Hubungi Pemilik via WhatsApp</span>
                </a>

                <a
                  href={`https://maps.google.com/?q=${selectedUmkm.latitude},${selectedUmkm.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <ExternalLink size={13} />
                  <span>Buka di Google Maps Asli (GPS)</span>
                </a>
              </div>

            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs">
              <MapPin size={36} className="mx-auto mb-2 text-slate-300" />
              <p>Klik salah satu pin usaha di peta untuk melihat rincian lokasi geografis.</p>
            </div>
          )}

        </div>

      </div>

      {/* 4. MODAL FOTO STREET VIEW / TAMPAK DEPAN TEMPAT USAHA */}
      {isStreetViewOpen && selectedUmkm && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <Eye size={16} className="text-emerald-600" />
                  <span>Foto Lokasi Lapangan: {selectedUmkm.namaUsaha}</span>
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {selectedUmkm.alamatUsaha}, {selectedUmkm.dusun}
                </p>
              </div>
              <button
                onClick={() => setIsStreetViewOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="h-64 sm:h-72 rounded-2xl overflow-hidden bg-slate-100 relative shadow-inner">
                <img
                  src={selectedUmkm.fotoTempatUrl}
                  alt={selectedUmkm.namaUsaha}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-3 left-3 right-3 p-2.5 rounded-xl bg-slate-950/80 text-white backdrop-blur-md flex items-center justify-between text-xs font-mono">
                  <span>GPS: {selectedUmkm.latitude}, {selectedUmkm.longitude}</span>
                  <span className="text-emerald-400 font-bold font-sans">Geotagging Terverifikasi</span>
                </div>
              </div>

              <div className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-200">
                <strong>Catatan Survei Wilayah:</strong> Titik koordinat usaha telah divalidasi oleh petugas pendataan Desa Sukamaju dan memenuhi zonasi peruntukan kegiatan usaha mikro di wilayah {selectedUmkm.dusun}.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsStreetViewOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Tutup
                </button>
                <a
                  href={`https://maps.google.com/?q=${selectedUmkm.latitude},${selectedUmkm.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ExternalLink size={13} />
                  <span>Buka di Google Maps</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
