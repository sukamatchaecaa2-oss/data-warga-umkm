import React, { useState, useMemo, useEffect } from 'react';
import { 
  FileText, 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Printer, 
  X, 
  Building2, 
  QrCode, 
  Store, 
  Eye,
  ShieldCheck, 
  Send,
  Edit3,
  Trash2,
  CheckSquare,
  Square,
  AlertTriangle,
  Check,
  Search,
  Filter,
  Download,
  Share2,
  Camera,
  Image as ImageIcon,
  ArrowUpDown,
  Compass,
  FileSpreadsheet,
  CheckCircle,
  Calculator,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import { User, Warga, Umkm, LayananSurat, KopSuratConfig, DEFAULT_KOP_SURAT } from '../types';
import { maskNik, formatDateIndo } from '../utils/masking';
import { exportSuratSkuToCsv } from '../utils/csvExporter';
import { openSafeExternalUrl } from '../utils/security';
import { SkuVerificationModal } from './SkuVerificationModal';
import { SimulasiKurModal } from './SimulasiKurModal';

interface WargaSkuSubmissionProps {
  currentUser: User;
  wargaList: Warga[];
  umkmList: Umkm[];
  suratList: LayananSurat[];
  onSaveSurat: (surat: LayananSurat) => void;
  onDeleteSurat?: (id: string) => void;
  onDeleteMultipleSurat?: (ids: string[]) => void;
  initialSelectedUmkm?: Umkm | null;
  kopSurat?: KopSuratConfig;
}

const PRESET_FOTO_USAHA = [
  { label: 'Kedai Kopi & Kuliner', url: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&auto=format&fit=crop&q=80' },
  { label: 'Warung Kelontong & Sembako', url: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&auto=format&fit=crop&q=80' },
  { label: 'Keripik & Olahan Makanan', url: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=800&auto=format&fit=crop&q=80' },
  { label: 'Bengkel & Jasa Motor', url: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=800&auto=format&fit=crop&q=80' },
  { label: 'Penjahit & Konveksi', url: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&auto=format&fit=crop&q=80' },
];

export const WargaSkuSubmission: React.FC<WargaSkuSubmissionProps> = ({
  currentUser,
  wargaList,
  umkmList,
  suratList,
  onSaveSurat,
  onDeleteSurat,
  onDeleteMultipleSurat,
  initialSelectedUmkm,
  kopSurat: propKopSurat,
}) => {
  const currentWarga = currentUser.nik ? wargaList.find((w) => w.nik === currentUser.nik) : undefined;
  const effectiveNik = currentWarga?.nik || currentUser.nik || '';
  const myUmkmList = effectiveNik ? umkmList.filter((u) => u.nikPemilik === effectiveNik) : [];
  const mySuratList = effectiveNik ? suratList.filter((s) => s.nikPemohon === effectiveNik) : [];

  const activeKop: KopSuratConfig = propKopSurat || (() => {
    const saved = localStorage.getItem('si_warga_kop_surat');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return DEFAULT_KOP_SURAT;
  })();

  // Modals state
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [editingSurat, setEditingSurat] = useState<LayananSurat | null>(null);
  const [suratToDelete, setSuratToDelete] = useState<LayananSurat | null>(null);
  const [isMultiDeleteModalOpen, setIsMultiDeleteModalOpen] = useState(false);
  const [selectedSuratForPrint, setSelectedSuratForPrint] = useState<LayananSurat | null>(null);
  const [trackingSurat, setTrackingSurat] = useState<LayananSurat | null>(null);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [verificationTokenInput, setVerificationTokenInput] = useState('');
  const [previewImageModal, setPreviewImageModal] = useState<string | null>(null);
  const [isSimulasiKurOpen, setIsSimulasiKurOpen] = useState(false);

  // Multi-Selection state
  const [selectedSuratIds, setSelectedSuratIds] = useState<string[]>([]);

  // Search, Filter & Sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [sortBy, setSortBy] = useState<'terbaru' | 'terlama' | 'nama'>('terbaru');

  // Form State for New Submission
  const [selectedUmkmId, setSelectedUmkmId] = useState<string>(
    initialSelectedUmkm?.id || (myUmkmList.length > 0 ? myUmkmList[0].id : '')
  );
  const [customNamaUsaha, setCustomNamaUsaha] = useState('');
  const [tujuanKeperluan, setTujuanKeperluan] = useState('Persyaratan Pengajuan KUR Mikro Bank BRI Unit Cilaku');
  const [lampiranFoto, setLampiranFoto] = useState<string>(
    myUmkmList[0]?.fotoTempatUrl || PRESET_FOTO_USAHA[0].url
  );
  const [noWaPemohon, setNoWaPemohon] = useState(currentUser.phone || currentWarga?.noHp || '081377889900');

  // Form State for Editing Submission
  const [editUmkmId, setEditUmkmId] = useState<string>('');
  const [editCustomNamaUsaha, setEditCustomNamaUsaha] = useState('');
  const [editTujuanKeperluan, setEditTujuanKeperluan] = useState('');
  const [editLampiranFoto, setEditLampiranFoto] = useState('');
  const [editNoWa, setEditNoWa] = useState('');

  // Toast Feedback State
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Filtered & Sorted SKU Submissions
  const filteredSuratList = useMemo(() => {
    let result = mySuratList.filter((s) => {
      const matchStatus = statusFilter === 'Semua' || s.status === statusFilter;
      const matchSearch = 
        (s.namaUsaha && s.namaUsaha.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.tujuanKeperluan && s.tujuanKeperluan.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.nomorSurat && s.nomorSurat.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.namaPemohon && s.namaPemohon.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchStatus && matchSearch;
    });

    if (sortBy === 'terbaru') {
      result.sort((a, b) => new Date(b.tanggalPengajuan).getTime() - new Date(a.tanggalPengajuan).getTime());
    } else if (sortBy === 'terlama') {
      result.sort((a, b) => new Date(a.tanggalPengajuan).getTime() - new Date(b.tanggalPengajuan).getTime());
    } else if (sortBy === 'nama') {
      result.sort((a, b) => (a.namaUsaha || '').localeCompare(b.namaUsaha || ''));
    }

    return result;
  }, [mySuratList, statusFilter, searchQuery, sortBy]);

  // Pagination State & Calculations
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  // Reset pagination saat filter atau sorting berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchQuery, sortBy, rowsPerPage]);

  const totalItems = filteredSuratList.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const paginatedSuratList = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredSuratList.slice(start, start + rowsPerPage);
  }, [filteredSuratList, currentPage, rowsPerPage]);

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(currentPage * rowsPerPage, totalItems);

  const getPaginationPages = (current: number, total: number) => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (current <= 3) {
      return [1, 2, 3, 4, '...', total];
    }
    if (current >= total - 2) {
      return [1, '...', total - 3, total - 2, total - 1, total];
    }
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  // Multi-selection Handlers
  const handleToggleSelectSurat = (id: string) => {
    setSelectedSuratIds((prev) => 
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredSuratList.map((s) => s.id);
    const areAllSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedSuratIds.includes(id));
    if (areAllSelected) {
      setSelectedSuratIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      const merged = new Set([...selectedSuratIds, ...filteredIds]);
      setSelectedSuratIds(Array.from(merged));
    }
  };

  const handleClearSelection = () => {
    setSelectedSuratIds([]);
  };

  // Export CSV
  const handleExportCsv = () => {
    if (filteredSuratList.length === 0) {
      showToast('Tidak ada data pengajuan SKU untuk diekspor.', 'info');
      return;
    }
    exportSuratSkuToCsv(filteredSuratList);
    showToast(`Berhasil mengekspor ${filteredSuratList.length} data SKU ke format CSV!`);
  };

  // Submit New SKU Request
  const handleSubmitSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tujuanKeperluan.trim()) {
      showToast('Keperluan permohonan SKU wajib diisi.', 'error');
      return;
    }

    const chosenUmkm = myUmkmList.find((u) => u.id === selectedUmkmId);
    const resolvedNamaUsaha = chosenUmkm ? chosenUmkm.namaUsaha : customNamaUsaha.trim() || 'Usaha Mandiri Warga';

    const newSurat: LayananSurat = {
      id: `srt_${Date.now()}`,
      nomorSurat: `510/${String(Math.floor(100 + Math.random() * 900))}/Pem-DS/${new Date().getFullYear()}`,
      jenisSurat: 'Surat Keterangan Usaha (SKU)',
      nikPemohon: currentWarga?.nik || currentUser.nik || '3201011204880002',
      namaPemohon: currentWarga?.namaLengkap || currentUser.name,
      umkmId: chosenUmkm ? chosenUmkm.id : undefined,
      namaUsaha: resolvedNamaUsaha,
      tujuanKeperluan: tujuanKeperluan.trim(),
      tanggalPengajuan: new Date().toISOString().split('T')[0],
      status: 'Menunggu Persetujuan',
      pejabatPenandatangan: {
        nama: activeKop.namaPejabat || 'Drs. H. Mulyadi, M.Si',
        jabatan: activeKop.jabatanPejabat || 'Kepala Desa Sukamaju',
        nip: activeKop.nipPejabat || '19750815 199803 1 002',
      },
      qrCodeToken: `VERIF-SKU-${Date.now().toString().slice(-6)}-SMJ`,
      lampiranFotoUsaha: lampiranFoto,
      noWhatsapp: noWaPemohon,
      catatanPetugas: 'Berkas permohonan telah diterima dan sedang dalam antrean verifikasi Kasi Pelayanan.',
    };

    onSaveSurat(newSurat);
    setIsSubmitModalOpen(false);
    setCustomNamaUsaha('');
    showToast(`Permohonan SKU untuk "${resolvedNamaUsaha}" berhasil dikirimkan ke Kantor Desa!`);
  };

  // Open Edit Modal
  const handleOpenEdit = (surat: LayananSurat) => {
    setEditingSurat(surat);
    setEditUmkmId(surat.umkmId || '');
    setEditCustomNamaUsaha(surat.namaUsaha || '');
    setEditTujuanKeperluan(surat.tujuanKeperluan || '');
    setEditLampiranFoto(surat.lampiranFotoUsaha || PRESET_FOTO_USAHA[0].url);
    setEditNoWa(surat.noWhatsapp || currentUser.phone || '');
  };

  // Save Edit Submission
  const handleSaveEditSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSurat) return;
    if (!editTujuanKeperluan.trim()) {
      showToast('Keperluan permohonan SKU tidak boleh kosong.', 'error');
      return;
    }

    const chosenUmkm = myUmkmList.find((u) => u.id === editUmkmId);
    const resolvedNamaUsaha = chosenUmkm ? chosenUmkm.namaUsaha : editCustomNamaUsaha.trim() || editingSurat.namaUsaha;

    const updatedSurat: LayananSurat = {
      ...editingSurat,
      umkmId: chosenUmkm ? chosenUmkm.id : undefined,
      namaUsaha: resolvedNamaUsaha,
      tujuanKeperluan: editTujuanKeperluan.trim(),
      lampiranFotoUsaha: editLampiranFoto,
      noWhatsapp: editNoWa,
    };

    onSaveSurat(updatedSurat);
    setEditingSurat(null);
    showToast(`Pengajuan SKU untuk "${resolvedNamaUsaha}" berhasil diperbarui!`);
  };

  // Confirm Single Delete
  const handleConfirmSingleDelete = () => {
    if (!suratToDelete) return;
    const { id, namaUsaha } = suratToDelete;

    if (onDeleteSurat) {
      onDeleteSurat(id);
    }

    setSelectedSuratIds((prev) => prev.filter((item) => item !== id));
    if (selectedSuratForPrint && selectedSuratForPrint.id === id) {
      setSelectedSuratForPrint(null);
    }

    setSuratToDelete(null);
    showToast(`Pengajuan SKU untuk "${namaUsaha || 'usaha Anda'}" berhasil dihapus.`);
  };

  // Confirm Multi Delete
  const handleConfirmMultiDelete = () => {
    if (selectedSuratIds.length === 0) return;

    if (onDeleteMultipleSurat) {
      onDeleteMultipleSurat(selectedSuratIds);
    } else if (onDeleteSurat) {
      selectedSuratIds.forEach((id) => onDeleteSurat(id));
    }

    const count = selectedSuratIds.length;
    setSelectedSuratIds([]);
    setIsMultiDeleteModalOpen(false);
    if (selectedSuratForPrint && selectedSuratIds.includes(selectedSuratForPrint.id)) {
      setSelectedSuratForPrint(null);
    }

    showToast(`${count} berkas pengajuan SKU berhasil dihapus secara massal.`);
  };

  // Share to WhatsApp
  const handleShareToWhatsApp = (surat: LayananSurat) => {
    const text = encodeURIComponent(
      `*STATUS SURAT KETERANGAN USAHA (SKU) DESA SUKAMAJU*\n\n` +
      `Nomor Surat: ${surat.nomorSurat}\n` +
      `Nama Usaha: ${surat.namaUsaha}\n` +
      `Pemohon: ${surat.namaPemohon}\n` +
      `Status: ${surat.status}\n` +
      `Keperluan: ${surat.tujuanKeperluan}\n` +
      `Kode Token QR: ${surat.qrCodeToken}\n\n` +
      `Pengecekan keaslian: https://sukamaju.desa.id/verifikasi?token=${surat.qrCodeToken}`
    );
    openSafeExternalUrl(`https://api.whatsapp.com/send?text=${text}`);
  };

  const handlePrint = () => {
    window.print();
  };

  const isAllFilteredSelected = 
    filteredSuratList.length > 0 && 
    filteredSuratList.every((s) => selectedSuratIds.includes(s.id));

  // Quick Metrics
  const totalSku = mySuratList.length;
  const pendingSku = mySuratList.filter((s) => s.status === 'Menunggu Persetujuan').length;
  const approvedSku = mySuratList.filter((s) => s.status === 'Disetujui').length;

  return (
    <div className="space-y-6 relative pb-20">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 animate-fadeIn">
          <div className={`px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 text-xs font-bold ${
            toastMessage.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : toastMessage.type === 'info'
              ? 'bg-blue-50 text-blue-800 border-blue-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}>
            {toastMessage.type === 'error' ? (
              <AlertTriangle size={16} className="text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Header Info Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-50 text-purple-800 text-xs font-bold mb-2">
            <FileText size={14} className="text-purple-600" />
            <span>Sistem Layanan Mandiri Desa Digital</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Pengajuan Surat Keterangan Usaha (SKU)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
            Layanan resmi permohonan surat usaha dengan penandatanganan elektronik Kepala Desa, lampiran foto usaha, pelacakan proses verifikasi, serta ekspor dan validasi QR terintegrasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Cek Keaslian SKU Button */}
          <button
            type="button"
            onClick={() => {
              setVerificationTokenInput('');
              setIsVerificationModalOpen(true);
            }}
            className="px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Periksa keaslian dokumen SKU melalui Token atau QR"
          >
            <ShieldCheck size={15} className="text-emerald-600" />
            <span>Cek Keaslian</span>
          </button>

          {/* Simulasi KUR Modal Usaha Button */}
          <button
            type="button"
            onClick={() => setIsSimulasiKurOpen(true)}
            className="px-3 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold border border-amber-200 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Kalkulator simulasi pinjaman KUR Bank subsidi 6%"
          >
            <Calculator size={14} className="text-amber-700" />
            <span>Simulasi KUR</span>
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Unduh seluruh data pengajuan SKU dalam format CSV / Excel"
          >
            <Download size={14} className="text-slate-600" />
            <span>Ekspor CSV</span>
          </button>

          {/* Multi Delete Button */}
          <button
            type="button"
            onClick={() => {
              if (selectedSuratIds.length > 0) {
                setIsMultiDeleteModalOpen(true);
              } else {
                showToast('Centang kotak pada berkas yang ingin dihapus terlebih dahulu.', 'info');
              }
            }}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
              selectedSuratIds.length > 0
                ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-600 shadow-md shadow-rose-600/30'
                : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
            }`}
            title="Hapus massal berkas pengajuan terpilih"
          >
            <Trash2 size={14} className={selectedSuratIds.length > 0 ? 'text-white' : 'text-rose-600'} />
            <span>Multi Delete</span>
            {selectedSuratIds.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-white text-rose-700 text-[10px] font-black">
                {selectedSuratIds.length}
              </span>
            )}
          </button>

          {/* Buat Pengajuan Baru Button */}
          <button
            onClick={() => setIsSubmitModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-purple-600/20 transition flex items-center gap-2 cursor-pointer"
          >
            <Plus size={16} />
            <span>+ Buat Pengajuan Baru</span>
          </button>
        </div>
      </div>

      {/* Quick Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-3.5 min-w-0 animate-card-reveal stagger-1 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <FileText size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Total Diajukan
            </div>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5 whitespace-nowrap">
              {totalSku} <span className="text-xs font-semibold text-slate-500">Berkas</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-3.5 min-w-0 animate-card-reveal stagger-2 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              Menunggu Verifikasi
            </div>
            <div className="text-xl font-extrabold text-amber-700 tabular-nums mt-0.5 whitespace-nowrap">
              {pendingSku} <span className="text-xs font-semibold text-amber-600/80">Berkas</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-3.5 min-w-0 animate-card-reveal stagger-3 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              SKU Diterbitkan
            </div>
            <div className="text-xl font-extrabold text-emerald-700 tabular-nums mt-0.5 whitespace-nowrap">
              {approvedSku} <span className="text-xs font-semibold text-emerald-600/80">Sah</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center gap-3.5 min-w-0 animate-card-reveal stagger-4 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Store size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
              UMKM Terdaftar
            </div>
            <div className="text-xl font-extrabold text-blue-700 tabular-nums mt-0.5 whitespace-nowrap">
              {myUmkmList.length} <span className="text-xs font-semibold text-blue-600/80">Usaha</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter, Search & Sort Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama usaha, keperluan, atau nomor surat..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl text-xs">
            <ArrowUpDown size={13} className="text-slate-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="terbaru">Tgl Terbaru</option>
              <option value="terlama">Tgl Terlama</option>
              <option value="nama">Nama Usaha (A-Z)</option>
            </select>
          </div>

          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 shrink-0">
            {['Semua', 'Menunggu Persetujuan', 'Disetujui', 'Ditolak'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Multi-Selection Alert Banner */}
      {selectedSuratIds.length > 0 && (
        <div className="bg-purple-50 border-2 border-purple-200 p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xs animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {selectedSuratIds.length}
            </div>
            <div>
              <div className="text-xs font-extrabold text-purple-950 flex items-center gap-1.5">
                <span>{selectedSuratIds.length} Berkas SKU Dipilih</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-200 text-purple-800 text-[10px] font-bold">
                  Siap Multi Delete
                </span>
              </div>
              <div className="text-[11px] text-purple-700">
                Klik tombol "Hapus Massal" untuk menghapus berkas terpilih secara bersamaan.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearSelection}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 transition cursor-pointer"
            >
              Batal Pilihan
            </button>
            <button
              type="button"
              onClick={() => setIsMultiDeleteModalOpen(true)}
              className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/30 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Hapus Massal ({selectedSuratIds.length} Berkas)</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Table: Status Progress SKU List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <FileText size={16} className="text-purple-600" />
            <span>Riwayat & Pengajuan SKU Anda ({filteredSuratList.length})</span>
          </h3>
          <span className="text-xs text-slate-400">Verifikasi Resmi Kantor Desa Sukamaju</span>
        </div>

        {filteredSuratList.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
              <FileText size={24} />
            </div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'Semua'
                ? 'Tidak ada permohonan surat SKU yang cocok dengan filter atau pencarian Anda.'
                : 'Belum ada riwayat permohonan surat SKU. Klik tombol di bawah untuk membuat pengajuan baru.'}
            </p>
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 cursor-pointer"
            >
              Ajukan SKU Sekarang
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {/* Select All Checkbox */}
                  <th className="py-3 px-3 w-10 text-center">
                    <button
                      type="button"
                      onClick={handleSelectAllFiltered}
                      className="cursor-pointer text-purple-600 hover:text-purple-800"
                      title={isAllFilteredSelected ? 'Batal Pilih Semua' : 'Pilih Semua'}
                    >
                      {isAllFilteredSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                    </button>
                  </th>
                  <th className="py-3 px-4">Usaha & Lampiran</th>
                  <th className="py-3 px-4">Tujuan / Keperluan</th>
                  <th className="py-3 px-4">Tgl Pengajuan</th>
                  <th className="py-3 px-4">No. Surat & Token</th>
                  <th className="py-3 px-4 text-center">Status Verifikasi</th>
                  <th className="py-3 px-4 text-center">Aksi Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedSuratList.map((surat) => {
                  const isSelected = selectedSuratIds.includes(surat.id);

                  return (
                    <tr 
                      key={surat.id} 
                      className={`hover:bg-slate-50/80 transition ${
                        isSelected ? 'bg-purple-50/30' : ''
                      }`}
                    >
                      {/* Row Checkbox */}
                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleSelectSurat(surat.id)}
                          className={`w-5 h-5 rounded flex items-center justify-center transition cursor-pointer mx-auto ${
                            isSelected 
                              ? 'bg-purple-600 text-white' 
                              : 'bg-white border border-slate-300 text-slate-400 hover:border-purple-500'
                          }`}
                        >
                          {isSelected ? <Check size={13} strokeWidth={3} /> : null}
                        </button>
                      </td>

                      {/* Usaha & Lampiran Foto */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          {surat.lampiranFotoUsaha ? (
                            <button
                              type="button"
                              onClick={() => setPreviewImageModal(surat.lampiranFotoUsaha || null)}
                              className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0 hover:scale-105 transition cursor-pointer group relative"
                              title="Klik untuk melihat foto tempat usaha"
                            >
                              <img
                                src={surat.lampiranFotoUsaha}
                                alt={surat.namaUsaha}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                                <Eye size={12} />
                              </div>
                            </button>
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100">
                              <Store size={18} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{surat.namaUsaha || 'Usaha Warga'}</div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                              Pemohon: {surat.namaPemohon} ({maskNik(surat.nikPemohon)})
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Tujuan / Keperluan */}
                      <td className="py-3.5 px-4 text-slate-700 max-w-xs">
                        <p className="line-clamp-2">{surat.tujuanKeperluan}</p>
                      </td>

                      {/* Tanggal Pengajuan */}
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {formatDateIndo(surat.tanggalPengajuan)}
                      </td>

                      {/* Nomor Surat & Token QR */}
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-800">
                        {surat.status === 'Disetujui' ? (
                          <div>
                            <span className="font-bold text-emerald-800 block">{surat.nomorSurat}</span>
                            <button
                              onClick={() => {
                                setVerificationTokenInput(surat.qrCodeToken);
                                setIsVerificationModalOpen(true);
                              }}
                              className="text-[10px] text-purple-700 hover:text-purple-900 underline flex items-center gap-1 mt-0.5"
                            >
                              <QrCode size={11} />
                              <span>{surat.qrCodeToken}</span>
                            </button>
                          </div>
                        ) : (
                          <div>
                            <span className="text-slate-400 italic block">Menunggu verifikasi</span>
                            <span className="text-[10px] text-slate-400">{surat.qrCodeToken}</span>
                          </div>
                        )}
                      </td>

                      {/* Status & Stepper Button */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex flex-col items-center gap-1">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            surat.status === 'Disetujui'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : surat.status === 'Menunggu Persetujuan'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}>
                            {surat.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => setTrackingSurat(surat)}
                            className="text-[10px] font-bold text-purple-700 hover:text-purple-900 hover:underline flex items-center gap-1"
                          >
                            <Compass size={11} />
                            <span>Lacak Alur</span>
                          </button>
                        </div>
                      </td>

                      {/* Action Buttons: Edit, Delete, Cetak, Share WA */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* FITUR EDIT SKU */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(surat)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 transition cursor-pointer border border-blue-200"
                            title="Edit data permohonan SKU ini"
                          >
                            <Edit3 size={13} />
                          </button>

                          {/* FITUR SINGLE DELETE SKU */}
                          <button
                            type="button"
                            onClick={() => setSuratToDelete(surat)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 transition cursor-pointer border border-rose-200"
                            title="Hapus permohonan SKU ini"
                          >
                            <Trash2 size={13} />
                          </button>

                          {/* Bagikan ke WA */}
                          <button
                            type="button"
                            onClick={() => handleShareToWhatsApp(surat)}
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 transition cursor-pointer border border-emerald-200"
                            title="Bagikan rincian dokumen ke WhatsApp"
                          >
                            <Share2 size={13} />
                          </button>

                          {/* Cetak / Lihat SKU */}
                          {surat.status === 'Disetujui' ? (
                            <button
                              onClick={() => setSelectedSuratForPrint(surat)}
                              className="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold inline-flex items-center gap-1 transition cursor-pointer border border-purple-200"
                              title="Cetak dokumen resmi SKU"
                            >
                              <Printer size={13} />
                              <span className="hidden sm:inline">Cetak</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => setSelectedSuratForPrint(surat)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium inline-flex items-center gap-1 transition cursor-pointer border border-slate-200"
                              title="Lihat draf pengajuan"
                            >
                              <Eye size={13} />
                              <span className="hidden sm:inline">Draf</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar SKU */}
        {filteredSuratList.length > 0 && (
          <div className="bg-white p-4 sm:p-5 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Info Total Data */}
            <div className="text-xs text-slate-500 text-center md:text-left">
              Menampilkan <span className="font-bold text-slate-900">{startItem}</span> - <span className="font-bold text-slate-900">{endItem}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> permohonan SKU
              {searchQuery && <span className="text-slate-400"> (difilter dari {mySuratList.length} total)</span>}
            </div>

            {/* Rows Per Page Selector */}
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium">Tampilkan:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-purple-500 cursor-pointer shadow-2xs"
              >
                <option value={10}>10 data</option>
                <option value={25}>25 data</option>
                <option value={50}>50 data</option>
              </select>
              <span className="text-slate-400">per halaman</span>
            </div>

            {/* Navigation Page Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer shadow-2xs"
                title="Halaman Pertama"
              >
                <ChevronsLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer shadow-2xs"
                title="Halaman Sebelumnya"
              >
                <ChevronLeft size={14} />
              </button>

              <div className="flex items-center gap-1 px-1">
                {getPaginationPages(currentPage, totalPages).map((p, idx) => {
                  if (p === '...') {
                    return (
                      <span key={`dots-${idx}`} className="px-2 py-1 text-slate-400 text-xs font-bold">
                        ...
                      </span>
                    );
                  }
                  const pageNum = Number(p);
                  const isActive = pageNum === currentPage;
                  return (
                    <button
                      key={`page-${pageNum}`}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        isActive
                          ? 'bg-purple-600 text-white shadow-2xs'
                          : 'border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-2xs'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer shadow-2xs"
                title="Halaman Berikutnya"
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer shadow-2xs"
                title="Halaman Terakhir"
              >
                <ChevronsRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Multi-Delete Bar */}
      {selectedSuratIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex flex-wrap items-center gap-4 animate-bounce-subtle max-w-xl w-[92%] sm:w-auto justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-xs">
              {selectedSuratIds.length}
            </span>
            <div>
              <div className="text-xs font-bold">
                {selectedSuratIds.length} Berkas SKU Dipilih
              </div>
              <div className="text-[10px] text-slate-400">
                Tindakan cepat untuk berkas terpilih
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearSelection}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
            >
              Batal
            </button>

            <button
              onClick={() => setIsMultiDeleteModalOpen(true)}
              className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-lg shadow-rose-600/30 cursor-pointer"
            >
              <Trash2 size={14} />
              <span>Hapus Terpilih ({selectedSuratIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal 1: Form Pengajuan SKU Baru (dengan Foto Usaha & Kontak WA) */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <FileText size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Form Pengajuan Surat Keterangan Usaha (SKU)
                  </h3>
                  <p className="text-[11px] text-slate-500">Layanan mandiri dokumen ber-QR Code resmi</p>
                </div>
              </div>
              <button
                onClick={() => setIsSubmitModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitSku} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-[11px] text-slate-400 block">Pemohon (Warga):</span>
                <div className="font-bold text-slate-800">{currentWarga?.namaLengkap}</div>
                <div className="font-mono text-slate-500 text-[11px]">
                  NIK: {maskNik(currentWarga?.nik || '')} • RT {currentWarga?.rt}/RW {currentWarga?.rw}, {currentWarga?.dusun}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Pilih Usaha Milik Anda *
                </label>
                {myUmkmList.length > 0 ? (
                  <select
                    value={selectedUmkmId}
                    onChange={(e) => {
                      setSelectedUmkmId(e.target.value);
                      const chosen = myUmkmList.find(u => u.id === e.target.value);
                      if (chosen && chosen.fotoTempatUrl) {
                        setLampiranFoto(chosen.fotoTempatUrl);
                      }
                    }}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {myUmkmList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.namaUsaha} ({u.kategori})
                      </option>
                    ))}
                    <option value="custom">+ Gunakan Nama Usaha Lain</option>
                  </select>
                ) : (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px]">
                    Anda belum mendaftarkan UMKM di profil. Anda dapat mengetik nama usaha secara manual di bawah.
                  </div>
                )}
              </div>

              {(myUmkmList.length === 0 || selectedUmkmId === 'custom') && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Usaha Anda *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Warung Sembako Berkah / Bengkel Motor Jaya"
                    value={customNamaUsaha}
                    onChange={(e) => setCustomNamaUsaha(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tujuan & Keperluan Permohonan SKU *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Misal: Persyaratan pengajuan kredit usaha perbankan KUR Bank BRI, izin usaha kelurahan, atau pendaftaran kemitraan..."
                  value={tujuanKeperluan}
                  onChange={(e) => setTujuanKeperluan(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              {/* Lampiran Foto Usaha */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Lampiran Foto Usaha / Tempat Usaha (Verifikasi Lapangan)
                </label>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      placeholder="Masukkan URL foto usaha atau pilih preset..."
                      value={lampiranFoto}
                      onChange={(e) => setLampiranFoto(e.target.value)}
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                    {lampiranFoto && (
                      <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                        <img src={lampiranFoto} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  {/* Preset Foto Options */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Preset:</span>
                    {PRESET_FOTO_USAHA.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLampiranFoto(p.url)}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 font-medium border border-purple-200/60 cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* No WhatsApp untuk Notifikasi */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nomor WhatsApp Pemohon (Notifikasi Status)
                </label>
                <input
                  type="tel"
                  placeholder="08xxxxxxxxxx"
                  value={noWaPemohon}
                  onChange={(e) => setNoWaPemohon(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Send size={14} />
                  <span>Kirim Pengajuan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Form Edit Pengajuan SKU */}
      {editingSurat && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Edit Data Pengajuan SKU
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Nomor: {editingSurat.nomorSurat}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingSurat(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEditSku} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-[11px] text-slate-400 block">Pemohon Terdaftar:</span>
                <div className="font-bold text-slate-800">{editingSurat.namaPemohon}</div>
                <div className="font-mono text-slate-500 text-[11px]">
                  NIK: {maskNik(editingSurat.nikPemohon)} • Tanggal: {formatDateIndo(editingSurat.tanggalPengajuan)}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Pilih Usaha Milik Anda
                </label>
                {myUmkmList.length > 0 ? (
                  <select
                    value={editUmkmId}
                    onChange={(e) => setEditUmkmId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {myUmkmList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.namaUsaha} ({u.kategori})
                      </option>
                    ))}
                    <option value="">Gunakan Nama Usaha Kustom</option>
                  </select>
                ) : null}
              </div>

              {(!editUmkmId || myUmkmList.length === 0) && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Usaha *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nama usaha Anda..."
                    value={editCustomNamaUsaha}
                    onChange={(e) => setEditCustomNamaUsaha(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tujuan & Keperluan Permohonan SKU *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Keterangan peruntukan dokumen SKU..."
                  value={editTujuanKeperluan}
                  onChange={(e) => setEditTujuanKeperluan(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              {/* Edit Foto Usaha */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Foto Lampiran Usaha</label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={editLampiranFoto}
                    onChange={(e) => setEditLampiranFoto(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                  {editLampiranFoto && (
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                      <img src={editLampiranFoto} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

              {/* Edit No WhatsApp */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nomor WhatsApp</label>
                <input
                  type="tel"
                  value={editNoWa}
                  onChange={(e) => setEditNoWa(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSurat(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Check size={14} strokeWidth={3} />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Konfirmasi Hapus Satuan */}
      {suratToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus Pengajuan SKU Ini?
              </h3>
              <p className="text-xs text-slate-500">
                Apakah Anda yakin ingin membatalkan dan menghapus permohonan SKU ini dari daftar?
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1 text-left text-xs">
              <div className="font-extrabold text-slate-900">{suratToDelete.namaUsaha}</div>
              <div className="text-slate-600 font-medium">Keperluan: {suratToDelete.tujuanKeperluan}</div>
              <div className="text-[11px] text-slate-400 font-mono pt-1 border-t border-slate-200/60 mt-1 flex justify-between">
                <span>No: {suratToDelete.nomorSurat}</span>
                <span>Tgl: {formatDateIndo(suratToDelete.tanggalPengajuan)}</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setSuratToDelete(null)}
                className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                className="w-1/2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-md shadow-rose-600/30 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 size={14} />
                <span>Ya, Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Konfirmasi Multi Delete (Hapus Massal) */}
      {isMultiDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus {selectedSuratIds.length} Berkas Sekaligus?
              </h3>
              <p className="text-xs text-slate-500">
                Anda akan menghapus <strong>{selectedSuratIds.length} berkas pengajuan SKU</strong> secara massal. Tindakan ini akan menghapusnya dari riwayat surat Anda.
              </p>
            </div>

            {/* List Preview */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl max-h-48 overflow-y-auto space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Daftar Pengajuan yang Dipilih:
              </div>
              {selectedSuratIds.map((id) => {
                const matched = mySuratList.find((s) => s.id === id);
                if (!matched) return null;
                return (
                  <div key={id} className="text-xs py-1.5 border-b border-slate-200/60 last:border-b-0">
                    <div className="font-bold text-slate-900">{matched.namaUsaha}</div>
                    <div className="text-[11px] text-slate-500 truncate">{matched.tujuanKeperluan}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {matched.nomorSurat} • {formatDateIndo(matched.tanggalPengajuan)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsMultiDeleteModalOpen(false)}
                className="w-1/2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmMultiDelete}
                className="w-1/2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-md shadow-rose-600/30 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 size={14} />
                <span>Ya, Hapus Semua ({selectedSuratIds.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 5: Pelacakan Alur & Timeline Status SKU (Tracking Stepper) */}
      {trackingSurat && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Compass size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Pelacakan Alur Dokumen SKU
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {trackingSurat.nomorSurat}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setTrackingSurat(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Business summary */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1">
              <div className="font-bold text-slate-900 text-sm">{trackingSurat.namaUsaha}</div>
              <div className="text-slate-600">Pemohon: <b>{trackingSurat.namaPemohon}</b> ({maskNik(trackingSurat.nikPemohon)})</div>
              <div className="text-slate-500 text-[11px]">Keperluan: {trackingSurat.tujuanKeperluan}</div>
            </div>

            {/* Stepper Steps */}
            <div className="space-y-4">
              {/* Step 1 */}
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold text-xs mt-0.5 shadow-xs">
                  <Check size={14} />
                </div>
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 text-xs">1. Pengajuan Masuk ke Sistem Desa</div>
                  <p className="text-[11px] text-slate-500">
                    Diajukan secara mandiri pada tanggal {formatDateIndo(trackingSurat.tanggalPengajuan)}
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-bold text-xs mt-0.5 shadow-xs ${
                  trackingSurat.status === 'Disetujui'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-500 text-white'
                }`}>
                  {trackingSurat.status === 'Disetujui' ? <Check size={14} /> : <Clock size={14} />}
                </div>
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 text-xs">2. Verifikasi Berkas & Lapangan (Kasi Pelayanan)</div>
                  <p className="text-[11px] text-slate-500">
                    Pengecekan NIK, domisili RT/RW, dan kesesuaian unit usaha binaan warga.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-bold text-xs mt-0.5 shadow-xs ${
                  trackingSurat.status === 'Disetujui'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-500'
                }`}>
                  {trackingSurat.status === 'Disetujui' ? <Check size={14} /> : '3'}
                </div>
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 text-xs">3. Penandatanganan Elektronik (Kepala Desa)</div>
                  <p className="text-[11px] text-slate-500">
                    Otorisasi dokumen dengan Tanda Tangan Elektronik & Cap Resmi Pemdes.
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex items-start gap-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-bold text-xs mt-0.5 shadow-xs ${
                  trackingSurat.status === 'Disetujui'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-500'
                }`}>
                  {trackingSurat.status === 'Disetujui' ? <Check size={14} /> : '4'}
                </div>
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 text-xs">4. SKU Terbit & Siap Digunakan</div>
                  <p className="text-[11px] text-slate-500">
                    {trackingSurat.status === 'Disetujui'
                      ? `Dokumen telah sah diterbitkan pada ${formatDateIndo(trackingSurat.tanggalPenerbitan || trackingSurat.tanggalPengajuan)}.`
                      : 'Menunggu proses persetujuan dan tanda tangan kepala desa.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Note or Reject notice */}
            {trackingSurat.status === 'Ditolak' && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle size={15} />
                  <span>Pengajuan Ditolak oleh Perangkat Desa</span>
                </div>
                <p className="text-[11px]">
                  {trackingSurat.catatanPenolakan || 'Mohon lengkapi alamat dan foto kegiatan usaha riil sebelum mengajukan kembali.'}
                </p>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setTrackingSurat(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Tutup Pelacakan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 6: Pratinjau Foto Lampiran Usaha */}
      {previewImageModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full p-4 shadow-2xl overflow-hidden relative">
            <button
              onClick={() => setPreviewImageModal(null)}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="rounded-2xl overflow-hidden bg-slate-900 max-h-[75vh] flex items-center justify-center">
              <img src={previewImageModal} alt="Foto Tempat Usaha" className="w-full h-auto object-contain" />
            </div>
            <div className="p-2 text-center text-xs font-bold text-slate-700">
              Lampiran Foto Tempat Usaha Warga (Verifikasi Berkas SKU)
            </div>
          </div>
        </div>
      )}

      {/* Modal 7: Modal Cetak & Pratinjau Surat SKU Resmi Desa */}
      {selectedSuratForPrint && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-100 text-purple-800">
                  Pratinjau Dokumen Resmi
                </span>
                <span className="text-xs text-slate-400">
                  Status: {selectedSuratForPrint.status}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Quick Edit from Preview Modal */}
                <button
                  onClick={() => {
                    const toEdit = selectedSuratForPrint;
                    setSelectedSuratForPrint(null);
                    handleOpenEdit(toEdit);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer border border-blue-200"
                >
                  <Edit3 size={14} />
                  <span>Edit Data</span>
                </button>

                <button
                  onClick={() => handleShareToWhatsApp(selectedSuratForPrint)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition flex items-center gap-1 cursor-pointer border border-emerald-200"
                >
                  <Share2 size={14} />
                  <span>Kirim WA</span>
                </button>

                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer size={14} />
                  <span>Cetak Dokumen</span>
                </button>
                <button
                  onClick={() => setSelectedSuratForPrint(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* KERTAS RESMI SURAT KETERANGAN USAHA (SKU) */}
            <div className="mt-4 bg-white p-6 sm:p-8 border border-slate-300 rounded-xl text-slate-900 font-serif space-y-5 shadow-inner">
              {/* KOP SURAT DESA */}
              <div className="text-center border-b-2 border-slate-900 pb-4 space-y-0.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">{activeKop.pemerintahDaerah}</h3>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">{activeKop.kecamatan}</h2>
                <h1 className="text-base sm:text-lg font-black uppercase tracking-wider text-slate-950 pt-0.5">{activeKop.desa}</h1>
                <p className="text-[11px] font-sans text-slate-600 mt-0.5">
                  {activeKop.alamat}
                </p>
                {activeKop.kontak && (
                  <p className="text-[10px] font-sans text-slate-500">
                    {activeKop.kontak}
                  </p>
                )}
              </div>

              {/* JUDUL SURAT */}
              <div className="text-center space-y-1">
                <h4 className="text-sm font-bold uppercase underline tracking-wider">
                  Surat Keterangan Usaha (SKU)
                </h4>
                <p className="text-xs font-sans font-semibold text-slate-700">
                  Nomor: {selectedSuratForPrint.nomorSurat || '510/.../Pem-DS/2026'}
                </p>
              </div>

              {/* ISI SURAT */}
              <div className="text-xs font-sans leading-relaxed text-slate-800 space-y-3">
                <p>
                  Yang bertanda tangan di bawah ini, Kepala Desa Sukamaju, Kecamatan Cugenang, Kabupaten Cianjur, dengan ini menerangkan bahwa:
                </p>

                <div className="grid grid-cols-3 gap-2 pl-4 text-xs font-sans">
                  <div className="text-slate-600">Nama Lengkap</div>
                  <div className="col-span-2 font-bold">: {selectedSuratForPrint.namaPemohon}</div>

                  <div className="text-slate-600">Nomor NIK</div>
                  <div className="col-span-2 font-mono font-bold">: {selectedSuratForPrint.nikPemohon}</div>

                  <div className="text-slate-600">Alamat KTP</div>
                  <div className="col-span-2">: RT {currentWarga?.rt} / RW {currentWarga?.rw}, {currentWarga?.dusun}, Desa Sukamaju</div>

                  <div className="text-slate-600">Pekerjaan</div>
                  <div className="col-span-2">: {currentWarga?.pekerjaan}</div>
                </div>

                <p>
                  Adalah benar nama tersebut di atas merupakan warga penduduk Desa Sukamaju yang sampai saat ini memiliki dan menjalankan kegiatan usaha:
                </p>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-sans">
                  <div className="font-bold text-slate-900 text-sm">{selectedSuratForPrint.namaUsaha}</div>
                  <div className="text-slate-600 mt-0.5">Keperluan: {selectedSuratForPrint.tujuanKeperluan}</div>
                </div>

                <p>
                  Demikian Surat Keterangan Usaha ini kami terbitkan dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.
                </p>
              </div>

              {/* TANDA TANGAN & QR CODE VERIFIKASI */}
              <div className="pt-6 flex items-end justify-between font-sans text-xs">
                <div className="text-center space-y-1">
                  <div className="w-16 h-16 border border-slate-300 rounded-lg p-1 bg-white mx-auto flex items-center justify-center">
                    <QrCode size={56} className="text-slate-800" />
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 block">
                    {selectedSuratForPrint.qrCodeToken}
                  </span>
                  <span className="text-[9px] text-emerald-700 font-bold block">
                    Dokumen Sah Terverifikasi
                  </span>
                </div>

                <div className="text-center space-y-1">
                  <p>
                    {activeKop.desa.replace(/KANTOR (KEPALA )?DESA /i, '').trim() || 'Sukamaju'}, {formatDateIndo(selectedSuratForPrint.tanggalPenerbitan || selectedSuratForPrint.tanggalPengajuan)}
                  </p>
                  <p className="font-bold uppercase">{activeKop.jabatanPejabat || 'Kepala Desa'}</p>
                  <div className="h-12 flex items-center justify-center">
                    <span className="font-serif italic text-emerald-800 font-bold text-xs">
                      [Tanda Tangan & Cap Digital]
                    </span>
                  </div>
                  <p className="font-bold underline text-slate-900">
                    {activeKop.namaPejabat || selectedSuratForPrint.pejabatPenandatangan?.nama || 'Drs. H. Mulyadi, M.Si'}
                  </p>
                  {activeKop.nipPejabat && (
                    <p className="text-[10px] text-slate-500 font-mono">
                      NIP. {activeKop.nipPejabat}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 text-center print:hidden">
              <button
                onClick={() => setSelectedSuratForPrint(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 8: Sku Verification Modal */}
      <SkuVerificationModal
        isOpen={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        suratList={mySuratList}
        initialToken={verificationTokenInput}
        kopSurat={activeKop}
      />

      {/* Modal 9: Simulasi & Kalkulator KUR Modal Usaha */}
      <SimulasiKurModal
        isOpen={isSimulasiKurOpen}
        onClose={() => setIsSimulasiKurOpen(false)}
        userUmkmList={myUmkmList}
        onApplySkuForLoan={(nominal, tenor, tujuan) => {
          setTujuanKeperluan(tujuan);
          setIsSubmitModalOpen(true);
          showToast(`Kalkulasi pinjaman KUR telah disematkan pada keperluan pengajuan SKU.`);
        }}
      />
    </div>
  );
};
