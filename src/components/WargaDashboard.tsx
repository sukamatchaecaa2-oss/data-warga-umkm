import React, { useState, useEffect } from 'react';
import { 
  User as UserIcon, 
  Store, 
  FileText, 
  Users, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Plus, 
  ArrowRight, 
  ShieldCheck, 
  HeartHandshake, 
  Eye, 
  EyeOff, 
  Printer, 
  MapPin, 
  Phone, 
  ExternalLink,
  Building2,
  Calendar,
  Sparkles,
  MessageSquare,
  Calculator,
  Sun,
  Activity,
  Zap,
  Sprout
} from 'lucide-react';
import { User, Warga, Umkm, LayananSurat } from '../types';
import { UiTemplateConfig, UiTemplateId, UI_TEMPLATES } from '../types/theme';
import { maskNik, maskKk, formatRupiah, formatDateIndo } from '../utils/masking';
import { sanitizeSafeImageUrl } from '../utils/security';
import { Palette, Check } from 'lucide-react';
import { SimulasiKurModal } from './SimulasiKurModal';

interface WargaDashboardProps {
  currentUser: User;
  wargaList: Warga[];
  umkmList: Umkm[];
  suratList: LayananSurat[];
  onNavigateTab: (tab: string) => void;
  onOpenSelfRegisterUmkm: () => void;
  onOpenSelfSubmitSku: () => void;
  onViewSuratDetail: (surat: LayananSurat) => void;
  currentTemplate?: UiTemplateConfig;
  onOpenTemplatePicker?: () => void;
  onSelectTemplate?: (id: UiTemplateId) => void;
}

export const WargaDashboard: React.FC<WargaDashboardProps> = ({
  currentUser,
  wargaList,
  umkmList,
  suratList,
  onNavigateTab,
  onOpenSelfRegisterUmkm,
  onOpenSelfSubmitSku,
  onViewSuratDetail,
  currentTemplate,
  onOpenTemplatePicker,
  onSelectTemplate,
}) => {
  const [isMasked, setIsMasked] = useState(true);
  const [isSimulasiKurOpen, setIsSimulasiKurOpen] = useState(false);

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

  // Find current warga record strictly by authenticated user's NIK
  const currentWarga = currentUser.nik ? wargaList.find((w) => w.nik === currentUser.nik) : undefined;
  
  // Find UMKM owned by current citizen
  const myUmkmList = currentUser.nik ? umkmList.filter((u) => u.nikPemilik === currentUser.nik) : [];
  
  // Find Surat SKU submitted by current citizen
  const mySuratList = currentUser.nik ? suratList.filter((s) => s.nikPemohon === currentUser.nik) : [];

  // Find family members (same No KK)
  const familyMembers = currentWarga 
    ? wargaList.filter((w) => w.noKk === currentWarga.noKk) 
    : [];

  return (
    <div className="space-y-6">
      {/* Citizen Portal Welcome Banner */}
      <div className={`relative overflow-hidden banner-sheen rounded-2xl bg-gradient-to-r ${currentTemplate?.bannerGradient || 'from-blue-950 via-indigo-900 to-slate-950'} p-6 sm:p-7 text-white border border-blue-400/25 shadow-md animate-enter-fade`}>
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-cyan-400/15 blur-3xl animate-aurora" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Kolom Kiri */}
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs text-cyan-200/90 font-medium">
              <span className="font-bold uppercase tracking-wider text-cyan-300">
                Portal Layanan Mandiri Warga
              </span>
              <span className="text-white/30">·</span>
              <span className="font-mono tabular-nums text-amber-200 flex items-center gap-1.5">
                <Clock size={12} className="shrink-0" />
                {liveClock}
              </span>
              <span className="text-white/30">·</span>
              <span>Desa Sukamaju</span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Selamat Datang, {currentWarga?.namaLengkap || currentUser.name}
              </h1>
              <p className="text-sm text-blue-100/85 mt-1.5 leading-relaxed">
                Akses mandiri data kependudukan keluarga, ajukan Surat Keterangan Usaha (SKU) terverifikasi, dan pantau usaha UMKM Anda.
              </p>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button 
                onClick={() => onNavigateTab('warga_keluarga')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer text-xs font-medium whitespace-nowrap"
                title="Buka Data Kartu Keluarga"
              >
                <Users size={14} className="text-cyan-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{familyMembers.length}</span>
                <span className="text-white/80">Anggota Keluarga</span>
              </button>

              <button 
                onClick={() => onNavigateTab('warga_umkm')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer text-xs font-medium whitespace-nowrap"
                title="Buka Data UMKM Milik Saya"
              >
                <Store size={14} className="text-emerald-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{myUmkmList.length}</span>
                <span className="text-white/80">UMKM Dimiliki</span>
              </button>

              <button 
                onClick={() => onNavigateTab('warga_sku')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer text-xs font-medium whitespace-nowrap"
                title="Buka Status Pengajuan Surat SKU"
              >
                <FileText size={14} className="text-amber-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{mySuratList.length}</span>
                <span className="text-white/80">Pengajuan SKU</span>
              </button>
            </div>
          </div>

          {/* Kolom Kanan: Akses Cepat Warga */}
          <div className="w-full lg:w-80 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/20 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/15">
                <div>
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">Akses Cepat Warga</h2>
                  <p className="text-[11px] text-cyan-200/80">Layanan Mandiri</p>
                </div>
                <span className="text-[11px] font-mono text-white/80 tabular-nums">
                  RT {currentWarga?.rt || '01'} / RW {currentWarga?.rw || '02'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onOpenSelfSubmitSku}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs btn-interactive cursor-pointer whitespace-nowrap"
                  title="Ajukan Surat Keterangan Usaha (SKU)"
                >
                  <FileText size={14} className="text-blue-700 shrink-0" />
                  <span>Ajukan SKU</span>
                </button>

                <button
                  onClick={() => setIsSimulasiKurOpen(true)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs btn-shine-sweep btn-interactive cursor-pointer whitespace-nowrap"
                  title="Kalkulator Simulasi Angsuran KUR"
                >
                  <Calculator size={14} className="text-slate-950 shrink-0" />
                  <span>Simulasi KUR</span>
                </button>

                <button
                  onClick={() => onNavigateTab('warga_pengaduan')}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
                  title="Kirim Laporan / Aspirasi Warga"
                >
                  <MessageSquare size={14} className="text-rose-300 shrink-0" />
                  <span>Pengaduan</span>
                </button>

                <button
                  onClick={onOpenSelfRegisterUmkm}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 transition-colors cursor-pointer whitespace-nowrap"
                  title="Daftarkan Usaha UMKM Anda"
                >
                  <Store size={14} className="text-cyan-300 shrink-0" />
                  <span>Daftar UMKM</span>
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

      {/* 2. RINGKASAN STATUS UTAMA WARGA */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Status Kependudukan */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex items-center gap-4 min-w-0 animate-card-reveal stagger-1 hover:-translate-y-1 hover:shadow-md transition-all duration-300">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-slate-500 font-medium truncate">Status Kependudukan</div>
            <div className="text-base font-bold text-slate-900 capitalize truncate">
              {currentWarga
                ? currentWarga.statusKependudukan === 'tetap'
                  ? 'Warga Tetap'
                  : 'Domisili Sementara'
                : 'Akun Terdaftar'}
            </div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-0.5 truncate">
              {currentWarga
                ? `RT ${currentWarga.rt} / RW ${currentWarga.rw} • ${currentWarga.dusun}`
                : 'NIK belum tertaut sensus desa'}
            </div>
          </div>
        </div>

        {/* Status Bantuan Sosial */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex items-center gap-4 min-w-0 animate-card-reveal stagger-2 hover:-translate-y-1 hover:shadow-md transition-all duration-300">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            currentWarga && currentWarga.kategoriBansos !== 'Tidak Ada'
              ? 'bg-amber-50 text-amber-600' 
              : 'bg-slate-100 text-slate-500'
          }`}>
            <HeartHandshake size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-slate-500 font-medium truncate">Bantuan Sosial (DTKS)</div>
            <div className="text-base font-bold text-slate-900 truncate">
              {currentWarga && currentWarga.kategoriBansos !== 'Tidak Ada' ? currentWarga.kategoriBansos : 'Non-Bansos'}
            </div>
            <div className="text-[11px] text-slate-500 font-semibold mt-0.5 truncate">
              {currentWarga?.statusKesejahteraan
                ? `${currentWarga.statusKesejahteraan.split(' ')[0]} ${currentWarga.statusKesejahteraan.split(' ')[1] || ''}`
                : 'Belum terdata DTKS'}
            </div>
          </div>
        </div>

        {/* Status UMKM Terdaftar */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex items-center gap-4 min-w-0 animate-card-reveal stagger-3 hover:-translate-y-1 hover:shadow-md transition-all duration-300">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Store size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-slate-500 font-medium truncate">UMKM Milik Saya</div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {myUmkmList.length} Usaha
            </div>
            <div className="text-[11px] text-blue-700 font-semibold mt-0.5 truncate">
              {myUmkmList.some((u) => u.statusVerifikasi === 'Terverifikasi')
                ? 'Terverifikasi Desa'
                : myUmkmList.length > 0 ? 'Menunggu Verifikasi' : 'Belum Ada Usaha'}
            </div>
          </div>
        </div>

        {/* Status Pengajuan Surat */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex items-center gap-4 min-w-0 animate-card-reveal stagger-4 hover:-translate-y-1 hover:shadow-md transition-all duration-300">
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <FileText size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-slate-500 font-medium truncate">Pengajuan Surat SKU</div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {mySuratList.length} Surat
            </div>
            <div className="text-[11px] text-purple-700 font-semibold mt-0.5 truncate">
              {mySuratList.filter((s) => s.status === 'Disetujui').length} Disetujui
            </div>
          </div>
        </div>
      </div>

      {/* 3. PROFIL RINGKAS WARGA & DATA KELUARGA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kartu Profil Warga */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <UserIcon size={18} className="text-blue-600" />
              <span>Profil Kependudukan</span>
            </div>
            <button
              onClick={() => setIsMasked(!isMasked)}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer font-medium"
              title={isMasked ? 'Tampilkan NIK Lengkap' : 'Samarkan NIK'}
            >
              {isMasked ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>{isMasked ? 'Buka Masking' : 'Masking'}</span>
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Nama Lengkap</span>
              <span className="font-bold text-slate-900 text-sm">{currentWarga?.namaLengkap || currentUser.name}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
              <div className="min-w-0">
                <span className="text-slate-400 block text-[11px]">Nomor NIK</span>
                <span className="font-mono font-bold text-slate-800 break-all tabular-nums">
                  {currentWarga?.nik || currentUser.nik ? maskNik(currentWarga?.nik || currentUser.nik || '', isMasked) : 'Belum Ditautkan'}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-slate-400 block text-[11px]">No. Kartu Keluarga</span>
                <span className="font-mono font-bold text-slate-800 break-all tabular-nums">
                  {currentWarga?.noKk ? maskKk(currentWarga.noKk, isMasked) : '-'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[11px]">Hubungan KK</span>
                <span className="font-semibold text-slate-800">{currentWarga?.hubunganKeluarga || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Pekerjaan</span>
                <span className="font-semibold text-slate-800">{currentWarga?.pekerjaan || '-'}</span>
              </div>
            </div>

            <div>
              <span className="text-slate-400 block text-[11px]">Alamat Terdaftar</span>
              <span className="font-medium text-slate-700">{currentWarga?.alamat || currentUser.alamatKantor || '-'}</span>
              <div className="text-slate-500 mt-0.5">
                {currentWarga ? `RT ${currentWarga.rt} / RW ${currentWarga.rw}, ${currentWarga.dusun}` : 'Silakan lengkapi NIK pada Pengaturan Profil'}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="text-slate-500">Klasifikasi Ekonomi:</span>
              <span className="font-bold text-slate-800 px-2 py-0.5 bg-slate-100 rounded-md">
                {currentWarga?.statusKesejahteraan || 'Belum Terdata'}
              </span>
            </div>
          </div>
        </div>

        {/* Kartu UMKM Milik Warga */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Store size={18} className="text-emerald-600" />
              <span>Status Usaha & UMKM Saya ({myUmkmList.length})</span>
            </div>
            <button
              onClick={onOpenSelfRegisterUmkm}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} />
              <span>Daftar Usaha Baru</span>
            </button>
          </div>

          {myUmkmList.length === 0 ? (
            <div className="p-8 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <Store size={24} />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Belum Ada Usaha yang Didaftarkan</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  Daftarkan usaha atau rintisan UMKM Anda ke database desa untuk kemudahan pengajuan izin, Surat Keterangan Usaha (SKU), dan promosi di Katalog Desa.
                </p>
              </div>
              <button
                onClick={onOpenSelfRegisterUmkm}
                className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer inline-flex items-center gap-2"
              >
                <Plus size={14} />
                <span>Daftarkan Usaha Sekarang</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myUmkmList.map((umkm) => (
                <div
                  key={umkm.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-emerald-300 transition bg-slate-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={sanitizeSafeImageUrl(umkm.fotoTempatUrl, 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&auto=format&fit=crop&q=80')}
                      alt={umkm.namaUsaha}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-sm truncate">
                          {umkm.namaUsaha}
                        </h4>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                          umkm.statusVerifikasi === 'Terverifikasi'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : umkm.statusVerifikasi === 'Menunggu Verifikasi'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-red-100 text-red-800 border border-red-200'
                        }`}>
                          {umkm.statusVerifikasi}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {umkm.kategori} • Omzet: <span className="font-semibold text-emerald-700">{formatRupiah(umkm.omzetBulanan)}</span>/bln
                      </p>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>Legalitas: {umkm.statusLegalitas}</span>
                        {umkm.nib && <span>• NIB: {umkm.nib}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      onClick={() => onOpenSelfSubmitSku()}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-blue-700 hover:bg-blue-50 text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
                    >
                      <FileText size={14} />
                      <span>Ajukan SKU</span>
                    </button>
                    <button
                      onClick={() => onNavigateTab('warga_umkm')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-xs"
                    >
                      <span>Kelola Usaha</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. RIWAYAT PENGAJUAN SURAT KETERANGAN USAHA (SKU) & ANGGOTA KK */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Riwayat Pengajuan SKU */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <FileText size={18} className="text-purple-600" />
              <span>Status Pengajuan Surat SKU Saya</span>
            </div>
            <button
              onClick={onOpenSelfSubmitSku}
              className="text-xs text-purple-700 hover:text-purple-900 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus size={14} />
              <span>Pengajuan Baru</span>
            </button>
          </div>

          {mySuratList.length === 0 ? (
            <div className="p-6 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs space-y-2">
              <FileText size={24} className="mx-auto text-slate-400" />
              <p>Anda belum pernah mengajukan Surat Keterangan Usaha (SKU).</p>
              <button
                onClick={onOpenSelfSubmitSku}
                className="mt-1 px-3 py-1.5 rounded-lg bg-purple-600 text-white font-bold text-xs hover:bg-purple-700 cursor-pointer"
              >
                Buat Pengajuan SKU Sekarang
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {mySuratList.map((surat) => (
                <div key={surat.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{surat.namaUsaha || 'Usaha Warga'}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        surat.status === 'Disetujui'
                          ? 'bg-emerald-100 text-emerald-800'
                          : surat.status === 'Menunggu Persetujuan'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {surat.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      Keperluan: {surat.tujuanKeperluan}
                    </p>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Diajukan: {formatDateIndo(surat.tanggalPengajuan)} {surat.nomorSurat && `• No: ${surat.nomorSurat}`}
                    </div>
                  </div>

                  <div className="shrink-0">
                    {surat.status === 'Disetujui' ? (
                      <button
                        onClick={() => onViewSuratDetail(surat)}
                        className="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold flex items-center gap-1 transition cursor-pointer"
                        title="Lihat Pratinjau Surat Resmi Desa"
                      >
                        <Printer size={13} />
                        <span>Cetak SKU</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-amber-700 font-medium bg-amber-50 px-2 py-1 rounded-md">
                        Dalam Proses
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Data Keluarga (Kartu Keluarga Digital Ringkas) */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Users size={18} className="text-indigo-600" />
              <span>Anggota Keluarga Terdaftar ({familyMembers.length} Jiwa)</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 rounded-md font-bold text-slate-600">
              KK: {maskKk(currentWarga?.noKk || '', isMasked)}
            </span>
          </div>

          <div className="space-y-2.5">
            {familyMembers.map((fam) => (
              <div
                key={fam.id}
                className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <span>{fam.namaLengkap}</span>
                    {fam.nik === currentWarga?.nik && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded font-bold bg-blue-100 text-blue-800">
                        Anda
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                    NIK: {maskNik(fam.nik, isMasked)}
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-semibold text-slate-800 block">{fam.hubunganKeluarga}</span>
                  <span className="text-[10px] text-slate-400">{fam.pekerjaan}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
