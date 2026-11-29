import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Store, 
  Briefcase, 
  HeartHandshake, 
  TrendingUp, 
  MapPin, 
  Plus, 
  FileText, 
  ArrowUpRight,
  ShieldCheck,
  Building,
  CheckCircle2,
  Clock,
  Sparkles,
  Palette,
  Check,
  MessageSquare,
  BookOpen,
  FileSpreadsheet,
  Activity,
  Sun,
  Zap,
  Sprout
} from 'lucide-react';
import { Warga, Umkm, LayananSurat, User } from '../types';
import { UiTemplateConfig, UiTemplateId, UI_TEMPLATES } from '../types/theme';
import { formatRupiah } from '../utils/masking';
import { sanitizeSafeImageUrl, sanitizeWhatsappDigits } from '../utils/security';
import { KpiCardsGrid } from './KpiCardsGrid';

interface DashboardStatsProps {
  wargaList: Warga[];
  umkmList: Umkm[];
  suratList: LayananSurat[];
  currentUser: User;
  onNavigateTab: (tab: string) => void;
  onOpenAddWarga: () => void;
  onOpenAddUmkm: () => void;
  onOpenGenerateSku: () => void;
  currentTemplate?: UiTemplateConfig;
  onOpenTemplatePicker?: () => void;
  onSelectTemplate?: (id: UiTemplateId) => void;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  wargaList,
  umkmList,
  suratList,
  currentUser,
  onNavigateTab,
  onOpenAddWarga,
  onOpenAddUmkm,
  onOpenGenerateSku,
  currentTemplate,
  onOpenTemplatePicker,
  onSelectTemplate,
}) => {
  // Live ticking clock state for real-time motion
  const [liveClock, setLiveClock] = useState(() => {
    const now = new Date();
    return now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setLiveClock(now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Aggregate Metrics
  const totalWarga = wargaList.length;
  const totalLaki = wargaList.filter((w) => w.jenisKelamin === 'L').length;
  const totalPerempuan = wargaList.filter((w) => w.jenisKelamin === 'P').length;
  
  // Total Kepala Keluarga (unique noKK)
  const uniqueKk = new Set(wargaList.map((w) => w.noKk)).size;

  // Bansos receivers
  const penerimaBansos = wargaList.filter((w) => w.kategoriBansos !== 'Tidak Ada').length;
  const bansosPercent = totalWarga > 0 ? Math.round((penerimaBansos / totalWarga) * 100) : 0;

  // UMKM Metrics
  const totalUmkm = umkmList.length;
  const totalTenagaKerja = umkmList.reduce((acc, u) => acc + (u.jumlahTenagaKerja || 0), 0);
  const totalOmzetBulan = umkmList.reduce((acc, u) => acc + (u.omzetBulanan || 0), 0);
  const umkmTerverifikasi = umkmList.filter((u) => u.statusVerifikasi === 'Terverifikasi').length;

  // Sektor UMKM Breakdown
  const categoryCounts = umkmList.reduce((acc, u) => {
    acc[u.kategori] = (acc[u.kategori] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Kesejahteraan Breakdown
  const desilCounts = wargaList.reduce((acc, w) => {
    acc[w.statusKesejahteraan] = (acc[w.statusKesejahteraan] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Dusun Breakdown
  const dusunCounts = wargaList.reduce((acc, w) => {
    acc[w.dusun] = (acc[w.dusun] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      {/* Executive Welcome Banner */}
      <div className={`relative overflow-hidden banner-sheen rounded-2xl bg-gradient-to-r ${currentTemplate?.bannerGradient || 'from-emerald-950 via-teal-900 to-slate-950'} p-6 sm:p-7 text-white border border-emerald-500/25 shadow-md animate-enter-fade`}>
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl animate-aurora" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Kolom Kiri */}
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs text-emerald-200/90 font-medium">
              <span className="font-bold uppercase tracking-wider text-emerald-300">
                Portal Resmi Desa Sukamaju
              </span>
              <span className="text-white/30">·</span>
              <span className="font-mono tabular-nums text-amber-200 flex items-center gap-1.5">
                <Clock size={12} className="shrink-0" />
                {liveClock}
              </span>
              <span className="text-white/30">·</span>
              <span>{currentUser.role === 'super_admin' ? 'Admin Desa' : 'Warga'}</span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Selamat Datang, {currentUser.name}
              </h1>
              <p className="text-sm text-emerald-100/85 mt-1.5 leading-relaxed">
                Portal pelayanan warga, administrasi Surat Keterangan Usaha (SKU), dan pendataan potensi UMKM Desa Sukamaju.
              </p>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button 
                onClick={() => onNavigateTab('warga')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer text-xs font-medium whitespace-nowrap"
                title="Buka Data Warga"
              >
                <Users size={14} className="text-cyan-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{totalWarga}</span>
                <span className="text-white/80">Warga Terdaftar</span>
              </button>

              <button 
                onClick={() => onNavigateTab('umkm_manage')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer text-xs font-medium whitespace-nowrap"
                title="Buka Data UMKM"
              >
                <Store size={14} className="text-emerald-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{totalUmkm}</span>
                <span className="text-white/80">UMKM Aktif</span>
              </button>

              <button 
                onClick={() => onNavigateTab('layanan_sku')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer text-xs font-medium whitespace-nowrap"
                title="Buka Layanan SKU"
              >
                <FileText size={14} className="text-amber-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{suratList.length}</span>
                <span className="text-white/80">Surat SKU</span>
              </button>
            </div>
          </div>

          {/* Kolom Kanan: Akses Cepat */}
          <div className="w-full lg:w-80 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/20 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/15">
                <div>
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">Akses Cepat Desa</h2>
                  <p className="text-[11px] text-emerald-200/80">Layanan Terpadu</p>
                </div>
                <span className="text-[11px] text-emerald-200 font-semibold">Aktif</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {currentUser.role === 'super_admin' && (
                  <button
                    onClick={onOpenAddWarga}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs btn-interactive cursor-pointer whitespace-nowrap"
                    title="Input Warga Baru"
                  >
                    <Plus size={14} className="text-emerald-600 shrink-0" />
                    <span>+ Warga</span>
                  </button>
                )}

                <button
                  onClick={onOpenAddUmkm}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 btn-interactive cursor-pointer whitespace-nowrap"
                >
                  <Store size={14} className="text-emerald-300 shrink-0" />
                  <span>Daftar UMKM</span>
                </button>

                <button
                  onClick={onOpenGenerateSku}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs btn-shine-sweep btn-interactive cursor-pointer whitespace-nowrap"
                  title="Buat Surat Keterangan Usaha"
                >
                  <FileText size={14} className="text-slate-950 shrink-0" />
                  <span>Buat SKU</span>
                </button>

                <button
                  onClick={() => onNavigateTab('pengaduan')}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare size={14} className="text-rose-300 shrink-0" />
                  <span>Pengaduan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Theme Switcher */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Palette size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Tema Tampilan
              </div>
              <div className="text-xs font-semibold text-slate-800 truncate">
                {currentTemplate?.name || 'Modern Emerald'}
                <span className="font-normal text-slate-400 hidden sm:inline"> · {currentTemplate?.subtitle || 'Desa Digital Asri'}</span>
              </div>
            </div>
          </div>

          {onOpenTemplatePicker && (
            <button
              onClick={onOpenTemplatePicker}
              className="h-9 flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Palette size={13} />
              <span>Semua Opsi</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2 pt-3 border-t border-slate-100">
          {(Object.keys(UI_TEMPLATES) as UiTemplateId[]).map((tmplKey) => {
            const t = UI_TEMPLATES[tmplKey];
            const isCurrent = currentTemplate?.id === tmplKey;
            return (
              <button
                key={tmplKey}
                onClick={() => onSelectTemplate && onSelectTemplate(tmplKey)}
                className={`h-9 flex items-center justify-between gap-1.5 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer border min-w-0 ${
                  isCurrent
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                }`}
                title={`${t.name} — ${t.tagline}`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: t.primaryHex }}
                  />
                  <span className="truncate">{t.name.split(' ')[0]}</span>
                </span>
                {isCurrent && <Check size={12} className="text-indigo-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 KPI Cards Grid (Komponen Kustom Terpadu) */}
      <KpiCardsGrid 
        wargaList={wargaList} 
        umkmList={umkmList} 
        onNavigateTab={onNavigateTab} 
      />

      {/* Analytics & Distribution Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Distribusi Kesejahteraan */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Klasifikasi Kesejahteraan</h2>
              <p className="text-xs text-slate-500">Data DTKS & Kategori Desil Warga</p>
            </div>
            <span className="p-2 rounded-lg bg-slate-100 text-slate-600">
              <ShieldCheck size={18} />
            </span>
          </div>

          <div className="space-y-3.5">
            {Object.entries({
              'Desil 1 (Sangat Miskin)': { color: 'bg-gradient-to-r from-rose-600 to-red-500', barBg: 'bg-rose-100/70', text: 'text-rose-700' },
              'Desil 2 (Miskin)': { color: 'bg-gradient-to-r from-orange-500 to-amber-500', barBg: 'bg-orange-100/70', text: 'text-orange-700' },
              'Desil 3 (Hampir Miskin)': { color: 'bg-gradient-to-r from-amber-500 to-yellow-500', barBg: 'bg-amber-100/70', text: 'text-amber-700' },
              'Desil 4 (Rentan)': { color: 'bg-gradient-to-r from-yellow-500 to-lime-500', barBg: 'bg-yellow-100/70', text: 'text-yellow-800' },
              'Mampu (Non-Bansos)': { color: 'bg-gradient-to-r from-emerald-600 to-teal-500', barBg: 'bg-emerald-100/70', text: 'text-emerald-700' },
            }).map(([label, style]) => {
              const count = desilCounts[label] || 0;
              const percent = totalWarga > 0 ? Math.round((count / totalWarga) * 100) : 0;
              return (
                <div key={label} className="space-y-1.5 group">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 group-hover:text-slate-900 transition-colors">{label}</span>
                    <span className="font-bold text-slate-900 tabular-nums">{count} <span className="text-slate-400 font-normal">({percent}%)</span></span>
                  </div>
                  <div className={`w-full h-2.5 rounded-full overflow-hidden ${style.barBg} shadow-inner`}>
                    <div
                      className={`h-full rounded-full ${style.color} animate-bar-grow transition-all duration-700 ease-out`}
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
            <span>Data diverifikasi resmi oleh Dinas Sosial &amp; Musyawarah Desa.</span>
          </div>
        </div>

        {/* Sektor Usaha UMKM */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Komposisi Sektor UMKM</h2>
              <p className="text-xs text-slate-500">Klasifikasi jenis usaha produktif desa</p>
            </div>
            <span className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <Store size={18} />
            </span>
          </div>

          <div className="space-y-3">
            {Object.entries(categoryCounts).map(([cat, count]) => {
              const percent = totalUmkm > 0 ? Math.round((count / totalUmkm) * 100) : 0;
              return (
                <div key={cat} className="space-y-1.5 group">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 truncate pr-2 group-hover:text-slate-900 transition-colors">{cat}</span>
                    <div className="flex items-center gap-2 font-bold text-slate-900 tabular-nums">
                      <span>{count} unit</span>
                      <span className="text-slate-400 font-normal">({percent}%)</span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden shadow-inner">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-500 animate-bar-grow transition-all duration-700 ease-out"
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Rata-rata Omzet / Unit:</span>
            <span className="font-bold text-slate-800 tabular-nums">
              {totalUmkm > 0 ? formatRupiah(Math.round(totalOmzetBulan / totalUmkm)) : 'Rp 0'}
            </span>
          </div>
        </div>

        {/* Sebaran Wilayah Dusun & Layanan Surat */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Sebaran Penduduk Wilayah</h2>
                <p className="text-xs text-slate-500">Distribusi KK & Warga per Dusun</p>
              </div>
              <span className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
                <MapPin size={18} />
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {Object.entries(dusunCounts).map(([dusun, count]) => {
                const umkmInDusun = umkmList.filter((u) => u.dusun === dusun).length;
                return (
                  <div key={dusun} className="p-3.5 rounded-xl bg-slate-50/80 hover:bg-emerald-50/60 border border-slate-100 hover:border-emerald-200 transition-all duration-200 flex items-center justify-between group cursor-default">
                    <div>
                      <div className="font-bold text-xs text-slate-800 group-hover:text-emerald-950 transition-colors">{dusun}</div>
                      <div className="text-[11px] text-slate-500">{umkmInDusun} unit UMKM binaan</div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-extrabold text-emerald-700 tabular-nums">{count}</span>
                      <span className="text-[11px] text-slate-500 ml-1">Jiwa</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick SKU Status Overview */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-slate-800">Status Layanan SKU</span>
              <button 
                onClick={() => onNavigateTab('layanan_sku')}
                className="text-emerald-600 hover:text-emerald-700 font-semibold"
              >
                Buka Layanan →
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 size={13} /> {suratList.filter(s => s.status === 'Disetujui').length} Terbit
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-semibold flex items-center gap-1">
                <Clock size={13} /> {suratList.filter(s => s.status === 'Menunggu Persetujuan').length} Menunggu
              </span>
            </div>
          </div>

          {/* Quick Pengaduan Overview */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <MessageSquare size={13} className="text-rose-600" />
                <span>Kanal Lapor & Aspirasi Warga</span>
              </span>
              <button 
                onClick={() => onNavigateTab('pengaduan')}
                className="text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
              >
                Buka Kanal →
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Kanal transparansi warga untuk perbaikan jalan, kendala bansos, dan usulan pembangunan.
            </p>
          </div>
        </div>
      </div>

      {/* Featured UMKM Showcase on Dashboard */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Potensi UMKM Unggulan Desa Sukamaju</h2>
            <p className="text-xs text-slate-500">Usaha warga dengan produk lokal bernilai tambah dan legalitas terdaftar</p>
          </div>
          <button
            onClick={() => onNavigateTab('katalog')}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
          >
            Lihat Semua Produk di Katalog Publik →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {umkmList.slice(0, 3).map((item, idx) => (
            <div
              key={item.id}
              className={`group rounded-xl border border-slate-200 overflow-hidden animate-card-reveal stagger-${idx + 1} hover:border-emerald-500 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex flex-col justify-between`}
            >
              <div>
                <div className="relative aspect-4/3 overflow-hidden bg-slate-100">
                  <img
                    src={sanitizeSafeImageUrl(item.fotoTempatUrl, 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&auto=format&fit=crop&q=80')}
                    alt={item.namaUsaha}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-600 text-white">
                    {item.statusLegalitas}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <div className="text-[11px] font-medium text-slate-500 truncate">{item.kategori} · {item.dusun}</div>
                  <div className="font-bold text-sm text-slate-900 line-clamp-1">{item.namaUsaha}</div>
                  <div className="text-xs text-slate-500 line-clamp-2">{item.deskripsi}</div>
                  
                  <div className="pt-2.5 flex items-center justify-between text-xs text-slate-600 border-t border-slate-100">
                    <span className="truncate pr-2">Pemilik: <b className="text-slate-800">{item.namaPemilik}</b></span>
                    <span className="font-bold text-emerald-700 font-mono tabular-nums shrink-0">{formatRupiah(item.omzetBulanan)}/bln</span>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-0">
                <a
                  href={`https://wa.me/${sanitizeWhatsappDigits(item.noWhatsapp)}?text=Halo%20${encodeURIComponent(item.namaUsaha)},%20saya%20tertarik%20dengan%20produk%20Anda.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full py-2 text-center rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition"
                >
                  Hubungi Penjual (WhatsApp)
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
