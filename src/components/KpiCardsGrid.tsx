import React from 'react';
import { 
  Users, 
  Store, 
  Briefcase, 
  HeartHandshake, 
  ArrowUpRight, 
  TrendingUp, 
  CheckCircle2, 
  ShieldCheck 
} from 'lucide-react';
import { Warga, Umkm } from '../types';
import { formatRupiah } from '../utils/masking';

export interface KpiCardsGridProps {
  wargaList: Warga[];
  umkmList: Umkm[];
  onNavigateTab?: (tab: string) => void;
  className?: string;
  onCardClick?: (cardId: string) => void;
}

interface SingleKpiCardProps {
  id: string;
  label: string;
  value: number | string;
  unit: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  iconBgColor: string;
  iconColor: string;
  accentBorderColor: string;
  subDetails: React.ReactNode;
  trendText?: string;
  trendPositive?: boolean;
  staggerClass?: string;
  onClick?: () => void;
}

export const SingleKpiCard: React.FC<SingleKpiCardProps> = ({
  id,
  label,
  value,
  unit,
  icon: Icon,
  iconBgColor,
  iconColor,
  accentBorderColor,
  subDetails,
  trendText,
  trendPositive = true,
  staggerClass = 'stagger-1',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`relative bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs animate-card-reveal ${staggerClass}
        transition-all duration-300 ease-out
        hover:-translate-y-1 hover:shadow-lg hover:border-slate-300 ${accentBorderColor}
        active:scale-[0.99] group cursor-pointer select-none overflow-hidden`}
    >
      {/* Subtle Top Accent Reveal on Hover */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {/* Top Header: Label kiri, Icon kanan atas */}
      <div className="flex items-start justify-between gap-3 relative z-10">
        <div className="min-w-0">
          <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider block truncate">
            {label}
          </span>
          {trendText && (
            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold">
              <TrendingUp size={12} className={`${trendPositive ? 'text-emerald-600' : 'text-slate-500'} shrink-0 group-hover:translate-x-0.5 transition-transform duration-300`} />
              <span className={trendPositive ? 'text-emerald-700' : 'text-slate-600'}>
                {trendText}
              </span>
            </div>
          )}
        </div>

        {/* Icon di kanan atas */}
        <div className={`p-2.5 rounded-xl ${iconBgColor} ${iconColor} shrink-0 transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-3`}>
          <Icon size={20} />
        </div>
      </div>

      {/* Main Metric: Angka Besar + Sparkline Visual */}
      <div className="mt-4 flex items-end justify-between gap-3 relative z-10">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight tabular-nums group-hover:text-emerald-700 transition-colors duration-200">
            {value}
          </span>
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            {unit}
          </span>
        </div>

        {/* Animated Micro-Sparkline SVG */}
        <div className="w-16 h-8 opacity-75 group-hover:opacity-100 transition-opacity duration-300 shrink-0">
          <svg viewBox="0 0 60 28" className="w-full h-full overflow-visible">
            <path
              d="M 2 24 Q 15 18, 25 20 T 45 8 T 58 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className={`${iconColor} animate-sparkline`}
            />
            <circle cx="58" cy="4" r="2.5" fill="currentColor" className={`${iconColor} animate-gentle-pulse`} />
          </svg>
        </div>
      </div>

      {/* Sub-details / Footer */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 text-xs text-slate-600 relative z-10 tabular-nums">
        {subDetails}
      </div>
    </div>
  );
};

export const KpiCardsGrid: React.FC<KpiCardsGridProps> = ({
  wargaList = [],
  umkmList = [],
  onNavigateTab,
  className = '',
  onCardClick,
}) => {
  // Aggregate Metrics
  const totalWarga = wargaList.length;
  const totalLaki = wargaList.filter((w) => w.jenisKelamin === 'L').length;
  const totalPerempuan = wargaList.filter((w) => w.jenisKelamin === 'P').length;
  const uniqueKk = new Set(wargaList.map((w) => w.noKk)).size;

  const penerimaBansos = wargaList.filter((w) => w.kategoriBansos && w.kategoriBansos !== 'Tidak Ada').length;
  const bansosPercent = totalWarga > 0 ? Math.round((penerimaBansos / totalWarga) * 100) : 0;

  const totalUmkm = umkmList.length;
  const totalTenagaKerja = umkmList.reduce((acc, u) => acc + (u.jumlahTenagaKerja || 0), 0);
  const totalOmzetBulan = umkmList.reduce((acc, u) => acc + (u.omzetBulanan || 0), 0);
  const umkmTerverifikasi = umkmList.filter((u) => u.statusVerifikasi === 'Terverifikasi').length;

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5 ${className}`}>
      {/* 1. KARTU: Total Penduduk */}
      <SingleKpiCard
        id="kpi-warga"
        label="Total Penduduk"
        value={totalWarga.toLocaleString('id-ID')}
        unit="Jiwa"
        icon={Users}
        iconBgColor="bg-blue-50"
        iconColor="text-blue-600"
        accentBorderColor="hover:border-blue-300"
        trendText={`${uniqueKk} Kepala Keluarga`}
        staggerClass="stagger-1"
        onClick={() => {
          onCardClick?.('warga');
          onNavigateTab?.('warga');
        }}
        subDetails={
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>{totalLaki} L</span>
            <span className="text-slate-300">•</span>
            <span>{totalPerempuan} P</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-emerald-700">{uniqueKk} KK</span>
          </div>
        }
      />

      {/* 2. KARTU: Unit UMKM Aktif */}
      <SingleKpiCard
        id="kpi-umkm"
        label="Unit UMKM Aktif"
        value={totalUmkm}
        unit="Usaha"
        icon={Store}
        iconBgColor="bg-emerald-50"
        iconColor="text-emerald-600"
        accentBorderColor="hover:border-emerald-300"
        trendText={`${umkmTerverifikasi} Terverifikasi`}
        staggerClass="stagger-2"
        onClick={() => {
          onCardClick?.('umkm');
          onNavigateTab?.('umkm_manage');
        }}
        subDetails={
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="text-emerald-700 font-semibold">{umkmTerverifikasi} Lolos Verifikasi</span>
            <span className="text-slate-300">•</span>
            <span className="text-emerald-700 font-bold inline-flex items-center gap-0.5 group-hover:underline">
              Kelola <ArrowUpRight size={12} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </span>
          </div>
        }
      />

      {/* 3. KARTU: Penyerapan Kerja & Omzet */}
      <SingleKpiCard
        id="kpi-naker"
        label="Penyerapan Kerja"
        value={totalTenagaKerja}
        unit="Orang"
        icon={Briefcase}
        iconBgColor="bg-purple-50"
        iconColor="text-purple-600"
        accentBorderColor="hover:border-purple-300"
        trendText="Ekonomi Riil"
        staggerClass="stagger-3"
        onClick={() => {
          onCardClick?.('naker');
          onNavigateTab?.('umkm_manage');
        }}
        subDetails={
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="text-slate-500">Omzet Bulanan:</span>
            <span className="font-bold text-slate-900 truncate max-w-[140px]" title={formatRupiah(totalOmzetBulan)}>
              {formatRupiah(totalOmzetBulan)}
            </span>
          </div>
        }
      />

      {/* 4. KARTU: Penerima Bansos */}
      <SingleKpiCard
        id="kpi-bansos"
        label="Penerima Bansos"
        value={penerimaBansos}
        unit="Keluarga"
        icon={HeartHandshake}
        iconBgColor="bg-amber-50"
        iconColor="text-amber-600"
        accentBorderColor="hover:border-amber-300"
        trendText={`${bansosPercent}% Populasi`}
        staggerClass="stagger-4"
        onClick={() => {
          onCardClick?.('bansos');
          onNavigateTab?.('warga');
        }}
        subDetails={
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="text-slate-500">Keluarga Binaan:</span>
            <span className="font-semibold text-amber-700">{bansosPercent}% Warga</span>
            <span className="text-slate-300">•</span>
            <span className="text-amber-700 font-bold inline-flex items-center gap-0.5 group-hover:underline">
              Cek <ArrowUpRight size={12} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </span>
          </div>
        }
      />
    </div>
  );
};
