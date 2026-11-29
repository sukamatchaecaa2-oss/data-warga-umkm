export type UiTemplateId = 
  | 'modern-emerald' 
  | 'biru-bahari'
  | 'tanah-subur'
  | 'minimalist-clean' 
  | 'corporate-indigo' 
  | 'warm-amber'
  | 'cyber-teal'
  | 'royal-purple';

export interface UiTemplateConfig {
  id: UiTemplateId;
  name: string;
  subtitle: string;
  tagline: string;
  primaryColor: string;
  primaryHex: string;
  accentHex: string;
  bannerGradient: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  sidebarActiveBg: string;
  sidebarActiveText: string;
  sidebarActiveIcon: string;
  buttonPrimary: string;
  buttonSecondary: string;
  cardBorder: string;
  cardRadius: string;
  accentRing: string;
  fontClass: string;
  description: string;
  recommendedFor: string;
}

export const UI_TEMPLATES: Record<UiTemplateId, UiTemplateConfig> = {
  'modern-emerald': {
    id: 'modern-emerald',
    name: 'Modern Emerald',
    subtitle: 'Desa Digital Asri',
    tagline: 'Segar, Bersahabat & Ramah Lingkungan',
    primaryColor: 'emerald',
    primaryHex: '#059669',
    accentHex: '#10b981',
    bannerGradient: 'from-emerald-800 via-teal-800 to-slate-950',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200',
    sidebarActiveBg: 'bg-emerald-50 text-emerald-800 font-semibold shadow-xs',
    sidebarActiveText: 'text-emerald-700',
    sidebarActiveIcon: 'text-emerald-600',
    buttonPrimary: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/25',
    buttonSecondary: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200',
    cardBorder: 'border-slate-200 hover:border-emerald-300/80',
    cardRadius: 'rounded-2xl',
    accentRing: 'focus:ring-emerald-500/20 focus:border-emerald-500',
    fontClass: 'font-sans',
    description: 'Tampilan visual modern beraksen hijau emerald, rounded card halus, dan bayangan lembut khas aplikasi layanan publik terpadu.',
    recommendedFor: 'Standar resmi administrasi desa modern',
  },
  'biru-bahari': {
    id: 'biru-bahari',
    name: 'Biru Bahari (Desa Pesisir)',
    subtitle: 'Pesisir, Maritim & Nelayan Modern',
    tagline: 'Sejuk, Berwibawa & Luas Membentang',
    primaryColor: 'blue',
    primaryHex: '#0284c7',
    accentHex: '#38bdf8',
    bannerGradient: 'from-sky-900 via-blue-900 to-slate-950',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-800',
    badgeBorder: 'border-sky-200',
    sidebarActiveBg: 'bg-sky-50 text-sky-900 font-semibold shadow-xs',
    sidebarActiveText: 'text-sky-700',
    sidebarActiveIcon: 'text-sky-600',
    buttonPrimary: 'bg-sky-600 hover:bg-sky-500 text-white shadow-sm shadow-sky-600/25',
    buttonSecondary: 'bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200',
    cardBorder: 'border-sky-100 hover:border-sky-300',
    cardRadius: 'rounded-2xl',
    accentRing: 'focus:ring-sky-500/20 focus:border-sky-500',
    fontClass: 'font-sans',
    description: 'Palet alternatif bertema biru laut samudra dan langit cerah yang sangat pas untuk desa pesisir pantai, kawasan tambak perikanan, dan wisata bahari.',
    recommendedFor: 'Desa pesisir, perikanan, & wisata bahari',
  },
  'tanah-subur': {
    id: 'tanah-subur',
    name: 'Tanah Subur (Agraris Hangat)',
    subtitle: 'Pertanian Makmur & Lembah Hijau',
    tagline: 'Hangat, Alami, Sejahtera & Membumi',
    primaryColor: 'lime',
    primaryHex: '#65a30d',
    accentHex: '#84cc16',
    bannerGradient: 'from-stone-900 via-emerald-950 to-amber-950',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-stone-800',
    badgeBorder: 'border-amber-300',
    sidebarActiveBg: 'bg-amber-50/80 text-amber-950 font-semibold shadow-xs',
    sidebarActiveText: 'text-stone-800',
    sidebarActiveIcon: 'text-lime-700',
    buttonPrimary: 'bg-lime-700 hover:bg-lime-600 text-white shadow-sm shadow-lime-700/25',
    buttonSecondary: 'bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300',
    cardBorder: 'border-stone-200 hover:border-lime-400',
    cardRadius: 'rounded-2xl',
    accentRing: 'focus:ring-lime-500/20 focus:border-lime-600',
    fontClass: 'font-sans',
    description: 'Palet alternatif bernuansa tanah lempung subur, dedaunan zaitun, dan panen emas yang hangat untuk desa agraris, perkebunan, dan peternakan rakyat.',
    recommendedFor: 'Desa agraris, perkebunan & ketahanan pangan',
  },
  'minimalist-clean': {
    id: 'minimalist-clean',
    name: 'Minimalis Bersih (Ramah Pemula)',
    subtitle: 'Kontras Tinggi & Mudah Dipakai',
    tagline: 'Fokus Data, Ringan & Bebas Distraksi',
    primaryColor: 'slate',
    primaryHex: '#0f172a',
    accentHex: '#334155',
    bannerGradient: 'from-slate-900 via-slate-800 to-black',
    badgeBg: 'bg-slate-200',
    badgeText: 'text-slate-900',
    badgeBorder: 'border-slate-300',
    sidebarActiveBg: 'bg-slate-900 text-white font-bold shadow-xs',
    sidebarActiveText: 'text-white',
    sidebarActiveIcon: 'text-white',
    buttonPrimary: 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs font-bold',
    buttonSecondary: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300',
    cardBorder: 'border-slate-300 hover:border-slate-500',
    cardRadius: 'rounded-xl',
    accentRing: 'focus:ring-slate-500/20 focus:border-slate-900',
    fontClass: 'font-sans',
    description: 'Desain ultra-minimalis dengan garis batas tegas, tombol monokrom berkontras tinggi tanpa ornamen membingungkan bagi operator baru atau warga awam.',
    recommendedFor: 'Operator baru & warga yang menyukai kepraktisan',
  },
  'corporate-indigo': {
    id: 'corporate-indigo',
    name: 'Eksekutif Indigo',
    subtitle: 'Sistem Informasi Pemerintahan',
    tagline: 'Resmi, Berwibawa & Presisi Data',
    primaryColor: 'indigo',
    primaryHex: '#4f46e5',
    accentHex: '#6366f1',
    bannerGradient: 'from-indigo-900 via-blue-900 to-slate-950',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-800',
    badgeBorder: 'border-indigo-200',
    sidebarActiveBg: 'bg-indigo-50 text-indigo-900 font-semibold shadow-xs',
    sidebarActiveText: 'text-indigo-700',
    sidebarActiveIcon: 'text-indigo-600',
    buttonPrimary: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/25',
    buttonSecondary: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200',
    cardBorder: 'border-indigo-100 hover:border-indigo-300',
    cardRadius: 'rounded-2xl',
    accentRing: 'focus:ring-indigo-500/20 focus:border-indigo-500',
    fontClass: 'font-sans',
    description: 'Tema korporat birokrasi pemerintahan dengan aksen nila profesional dan ketegasan laporan eksekutif.',
    recommendedFor: 'Presentasi kedinasan & laporan pimpinan',
  },
  'warm-amber': {
    id: 'warm-amber',
    name: 'Ekonomi Madani',
    subtitle: 'Ramah Warga & Pelaku Usaha',
    tagline: 'Hangat, Semangat & Pro-Rakyat',
    primaryColor: 'amber',
    primaryHex: '#d97706',
    accentHex: '#f59e0b',
    bannerGradient: 'from-amber-900 via-yellow-900 to-slate-950',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    badgeBorder: 'border-amber-200',
    sidebarActiveBg: 'bg-amber-50 text-amber-900 font-semibold shadow-xs',
    sidebarActiveText: 'text-amber-800',
    sidebarActiveIcon: 'text-amber-600',
    buttonPrimary: 'bg-amber-600 hover:bg-amber-500 text-white shadow-sm shadow-amber-600/25',
    buttonSecondary: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200',
    cardBorder: 'border-amber-200/80 hover:border-amber-400',
    cardRadius: 'rounded-2xl',
    accentRing: 'focus:ring-amber-500/20 focus:border-amber-500',
    fontClass: 'font-sans',
    description: 'Kombinasi warna hangat bernuansa keemasan madani yang bersahabat untuk pendataan ekonomi mikro & paguyuban UMKM desa.',
    recommendedFor: 'Pemberdayaan UMKM & Koperasi Desa',
  },
  'cyber-teal': {
    id: 'cyber-teal',
    name: 'Digital Cyber Teal',
    subtitle: 'Inovasi Bahari & Geo-Spasial',
    tagline: 'Cepat, Futuristik & Berbasis Peta',
    primaryColor: 'teal',
    primaryHex: '#0d9488',
    accentHex: '#14b8a6',
    bannerGradient: 'from-teal-900 via-cyan-900 to-slate-950',
    badgeBg: 'bg-teal-100',
    badgeText: 'text-teal-800',
    badgeBorder: 'border-teal-200',
    sidebarActiveBg: 'bg-teal-50 text-teal-900 font-semibold shadow-xs',
    sidebarActiveText: 'text-teal-700',
    sidebarActiveIcon: 'text-teal-600',
    buttonPrimary: 'bg-teal-600 hover:bg-teal-500 text-white shadow-sm shadow-teal-600/25',
    buttonSecondary: 'bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200',
    cardBorder: 'border-teal-100 hover:border-teal-300',
    cardRadius: 'rounded-2xl',
    accentRing: 'focus:ring-teal-500/20 focus:border-teal-500',
    fontClass: 'font-sans',
    description: 'Aksen hijau toska dan cyan modern yang dirancang khusus untuk visualisasi pemetaan GIS dan dashboard analitik desa cerdas.',
    recommendedFor: 'Monitoring Peta GIS & Desa Presisi',
  },
  'royal-purple': {
    id: 'royal-purple',
    name: 'Kreatif Ungu Madani',
    subtitle: 'Ekonomi Kreatif & Desa Wisata',
    tagline: 'Inspiratif, Elegan & Berdaya Saing',
    primaryColor: 'purple',
    primaryHex: '#7c3aed',
    accentHex: '#8b5cf6',
    bannerGradient: 'from-purple-900 via-violet-900 to-slate-950',
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-800',
    badgeBorder: 'border-purple-200',
    sidebarActiveBg: 'bg-purple-50 text-purple-900 font-semibold shadow-xs',
    sidebarActiveText: 'text-purple-700',
    sidebarActiveIcon: 'text-purple-600',
    buttonPrimary: 'bg-purple-600 hover:bg-purple-500 text-white shadow-sm shadow-purple-600/25',
    buttonSecondary: 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200',
    cardBorder: 'border-purple-100 hover:border-purple-300',
    cardRadius: 'rounded-2xl',
    accentRing: 'focus:ring-purple-500/20 focus:border-purple-500',
    fontClass: 'font-sans',
    description: 'Nuansa ungu dinamis yang membangkitkan kreativitas, sangat cocok untuk promosi produk desa wisata dan kerajinan warga.',
    recommendedFor: 'Desa Wisata & Industri Kreatif',
  },
};
