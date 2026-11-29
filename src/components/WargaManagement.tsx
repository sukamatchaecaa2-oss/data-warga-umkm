import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Plus, 
  Download, 
  FileSpreadsheet,
  Eye, 
  EyeOff, 
  Edit3, 
  Trash2, 
  FileText, 
  ChevronRight, 
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  ChevronUp,
  X, 
  Home, 
  Calendar, 
  CreditCard, 
  MapPin, 
  Phone, 
  CheckCircle,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Building,
  HelpCircle,
  Info,
  CheckSquare,
  Square,
  Printer,
  Upload,
  Layers,
  Crown,
  Sparkles,
  Clock,
  Sun,
  Activity,
  Zap,
  Sprout,
  HeartHandshake,
  Award,
  RotateCcw,
  Copy,
  Check
} from 'lucide-react';
import { Warga, User, StatusKependudukan, StatusKesejahteraan, KategoriBansos, Umkm, LayananSurat } from '../types';
import { maskNik, maskKk, maskPhone, formatDateIndo, calculateAge } from '../utils/masking';
import { exportWargaToCsv } from '../utils/csvExporter';
import { exportWargaToExcel } from '../utils/excelExporter';
import { ImportWargaModal } from './ImportWargaModal';
import { CetakBiodataWargaModal } from './CetakBiodataWargaModal';
import { BuatSuratWargaModal } from './BuatSuratWargaModal';

interface WargaManagementProps {
  wargaList: Warga[];
  onSaveWarga: (warga: Warga) => void;
  onDeleteWarga: (id: string) => void;
  onDeleteMultipleWarga?: (ids: string[]) => void;
  onImportWarga?: (importedList: Warga[]) => void;
  currentUser: User;
  isMaskedNik: boolean;
  setIsMaskedNik: React.Dispatch<React.SetStateAction<boolean>>;
  umkmList: Umkm[];
  onOpenCreateSkuForWarga?: (warga: Warga) => void;
  onSaveSurat?: (surat: LayananSurat) => void;
}

export const WargaManagement: React.FC<WargaManagementProps> = ({
  wargaList,
  onSaveWarga,
  onDeleteWarga,
  onDeleteMultipleWarga,
  onImportWarga,
  currentUser,
  isMaskedNik,
  setIsMaskedNik,
  umkmList,
  onOpenCreateSkuForWarga,
  onSaveSurat,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDusun, setFilterDusun] = useState<string>('all');
  const [filterRt, setFilterRt] = useState<string>('all');
  const [filterBansos, setFilterBansos] = useState<string>('all');
  const [filterKesejahteraan, setFilterKesejahteraan] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [quickSegment, setQuickSegment] = useState<'all' | 'bansos' | 'desil12' | 'umkm' | 'lansia' | 'produktif'>('all');
  const [copiedNik, setCopiedNik] = useState<string | null>(null);

  const handleCopyNik = (nik: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(nik);
    setCopiedNik(nik);
    setTimeout(() => setCopiedNik(null), 2000);
  };

  // Live ticking clock state for real-time motion
  const [liveClock, setLiveClock] = useState(() => {
    const now = new Date();
    return now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveClock(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB');
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // View Mode: 'table' vs 'kk' (Mode Kartu Keluarga Accordion)
  const [viewMode, setViewMode] = useState<'table' | 'kk'>('table');
  const [expandedKkList, setExpandedKkList] = useState<string[]>([]);

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  // Import, Print & Surat modal states
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [selectedBiodataWarga, setSelectedBiodataWarga] = useState<Warga | null>(null);
  const [selectedSuratWarga, setSelectedSuratWarga] = useState<Warga | null>(null);
  const [importSuccessToast, setImportSuccessToast] = useState<string | null>(null);

  // Multi-delete states
  const [selectedWargaIds, setSelectedWargaIds] = useState<string[]>([]);
  const [isMultiDeleteModalOpen, setIsMultiDeleteModalOpen] = useState(false);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingWarga, setEditingWarga] = useState<Warga | null>(null);
  const [selectedDetailWarga, setSelectedDetailWarga] = useState<Warga | null>(null);
  const [wargaToDelete, setWargaToDelete] = useState<Warga | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  // Form state
  const initialFormState: Omit<Warga, 'id' | 'terdaftarSejak'> = {
    nik: '',
    noKk: '',
    namaLengkap: '',
    tempatLahir: '',
    tanggalLahir: '1995-01-01',
    jenisKelamin: 'L',
    agama: 'Islam',
    pendidikanTerakhir: 'SMA Sederajat',
    pekerjaan: 'Wiraswasta',
    statusPerkawinan: 'Kawin',
    hubunganKeluarga: 'Kepala Keluarga',
    alamat: 'Jl. Raya Sukamaju No. ',
    rt: '01',
    rw: '01',
    dusun: 'Dusun Krajan',
    statusKependudukan: 'tetap',
    statusKesejahteraan: 'Mampu (Non-Bansos)',
    kategoriBansos: 'Tidak Ada',
    noHp: '',
  };

  const [formData, setFormData] = useState(initialFormState);

  // Unique lists for dropdowns
  const dusunOptions = useMemo(() => Array.from(new Set(wargaList.map((w) => w.dusun))), [wargaList]);
  const rtOptions = useMemo(() => Array.from(new Set(wargaList.map((w) => w.rt))).sort(), [wargaList]);

  // Segment stats for quick filter chips
  const segmentStats = useMemo(() => {
    let bansosCount = 0;
    let desil12Count = 0;
    let umkmCount = 0;
    let lansiaCount = 0;
    let produktifCount = 0;

    wargaList.forEach((w) => {
      if (w.kategoriBansos !== 'Tidak Ada') bansosCount++;
      if (w.statusKesejahteraan.includes('Desil 1') || w.statusKesejahteraan.includes('Desil 2')) desil12Count++;
      if (umkmList.some((u) => u.nikPemilik === w.nik)) umkmCount++;
      const age = calculateAge(w.tanggalLahir);
      if (age >= 60) lansiaCount++;
      if (age >= 18 && age <= 59) produktifCount++;
    });

    return { bansosCount, desil12Count, umkmCount, lansiaCount, produktifCount };
  }, [wargaList, umkmList]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchTerm) count++;
    if (filterDusun !== 'all') count++;
    if (filterRt !== 'all') count++;
    if (filterBansos !== 'all') count++;
    if (filterKesejahteraan !== 'all') count++;
    if (filterStatus !== 'all') count++;
    if (quickSegment !== 'all') count++;
    return count;
  }, [searchTerm, filterDusun, filterRt, filterBansos, filterKesejahteraan, filterStatus, quickSegment]);

  const handleResetAllFilters = () => {
    setSearchTerm('');
    setFilterDusun('all');
    setFilterRt('all');
    setFilterBansos('all');
    setFilterKesejahteraan('all');
    setFilterStatus('all');
    setQuickSegment('all');
  };

  // Helper Initials
  const getInitials = (name: string) => {
    if (!name) return 'W';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Filtered dataset
  const filteredWarga = useMemo(() => {
    return wargaList.filter((w) => {
      if (!w) return false;
      const q = (searchTerm || '').toLowerCase();
      const nama = w.namaLengkap || '';
      const nik = w.nik || '';
      const kk = w.noKk || '';
      const kerja = w.pekerjaan || '';
      const matchSearch =
        nama.toLowerCase().includes(q) ||
        nik.includes(searchTerm) ||
        kk.includes(searchTerm) ||
        kerja.toLowerCase().includes(q);

      const matchDusun = filterDusun === 'all' || w.dusun === filterDusun;
      const matchRt = filterRt === 'all' || w.rt === filterRt;
      const matchBansos = filterBansos === 'all' || w.kategoriBansos === filterBansos;
      const matchKesejahteraan = filterKesejahteraan === 'all' || w.statusKesejahteraan === filterKesejahteraan;
      const matchStatus = filterStatus === 'all' || w.statusKependudukan === filterStatus;

      // Quick segment filter
      let matchSegment = true;
      if (quickSegment === 'bansos') {
        matchSegment = w.kategoriBansos !== 'Tidak Ada';
      } else if (quickSegment === 'desil12') {
        matchSegment = w.statusKesejahteraan.includes('Desil 1') || w.statusKesejahteraan.includes('Desil 2');
      } else if (quickSegment === 'umkm') {
        matchSegment = umkmList.some((u) => u.nikPemilik === w.nik);
      } else if (quickSegment === 'lansia') {
        matchSegment = calculateAge(w.tanggalLahir) >= 60;
      } else if (quickSegment === 'produktif') {
        const a = calculateAge(w.tanggalLahir);
        matchSegment = a >= 18 && a <= 59;
      }

      return matchSearch && matchDusun && matchRt && matchBansos && matchKesejahteraan && matchStatus && matchSegment;
    });
  }, [wargaList, searchTerm, filterDusun, filterRt, filterBansos, filterKesejahteraan, filterStatus, quickSegment, umkmList]);

  // Grouping Kartu Keluarga (KK) untuk Mode Keluarga
  interface KeluargaGroup {
    noKk: string;
    kepalaKeluarga?: Warga;
    members: Warga[];
    alamat: string;
    rt: string;
    rw: string;
    dusun: string;
    statusKesejahteraan: string;
    kategoriBansos: string;
  }

  const keluargaGroups: KeluargaGroup[] = useMemo(() => {
    const map = new Map<string, KeluargaGroup>();
    filteredWarga.forEach((w) => {
      if (!map.has(w.noKk)) {
        map.set(w.noKk, {
          noKk: w.noKk,
          members: [],
          alamat: w.alamat,
          rt: w.rt,
          rw: w.rw,
          dusun: w.dusun,
          statusKesejahteraan: w.statusKesejahteraan,
          kategoriBansos: w.kategoriBansos,
        });
      }
      const grp = map.get(w.noKk)!;
      grp.members.push(w);
      if (w.hubunganKeluarga.toLowerCase().includes('kepala') || !grp.kepalaKeluarga) {
        if (w.hubunganKeluarga.toLowerCase().includes('kepala')) {
          grp.kepalaKeluarga = w;
          grp.statusKesejahteraan = w.statusKesejahteraan;
          grp.kategoriBansos = w.kategoriBansos;
        }
      }
    });

    map.forEach((grp) => {
      grp.members.sort((a, b) => {
        if (a.hubunganKeluarga.toLowerCase().includes('kepala')) return -1;
        if (b.hubunganKeluarga.toLowerCase().includes('kepala')) return 1;
        return 0;
      });
    });

    return Array.from(map.values());
  }, [filteredWarga]);

  // Reset pagination ke halaman 1 saat filter atau mode tampilan berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterDusun, filterRt, filterBansos, filterKesejahteraan, filterStatus, quickSegment, rowsPerPage, viewMode]);

  // Pagination calculation
  const totalTableItems = filteredWarga.length;
  const totalTablePages = Math.ceil(totalTableItems / rowsPerPage) || 1;
  const paginatedWarga = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredWarga.slice(start, start + rowsPerPage);
  }, [filteredWarga, currentPage, rowsPerPage]);

  const totalKkItems = keluargaGroups.length;
  const totalKkPages = Math.ceil(totalKkItems / rowsPerPage) || 1;
  const paginatedKeluarga = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return keluargaGroups.slice(start, start + rowsPerPage);
  }, [keluargaGroups, currentPage, rowsPerPage]);

  const totalPages = viewMode === 'table' ? totalTablePages : totalKkPages;
  const totalItems = viewMode === 'table' ? totalTableItems : totalKkItems;
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(currentPage * rowsPerPage, totalItems);

  // Accordion Toggle Handlers untuk Mode Keluarga
  const handleToggleExpandKk = (noKk: string) => {
    setExpandedKkList((prev) =>
      prev.includes(noKk) ? prev.filter((k) => k !== noKk) : [...prev, noKk]
    );
  };

  const handleExpandAllKk = () => {
    setExpandedKkList(keluargaGroups.map((g) => g.noKk));
  };

  const handleCollapseAllKk = () => {
    setExpandedKkList([]);
  };

  const handleOpenAddMemberToKk = (grp: KeluargaGroup) => {
    setEditingWarga(null);
    setFormData({
      ...initialFormState,
      noKk: grp.noKk,
      alamat: grp.alamat,
      rt: grp.rt,
      rw: grp.rw,
      dusun: grp.dusun,
      statusKesejahteraan: grp.statusKesejahteraan as any,
      kategoriBansos: grp.kategoriBansos as any,
      hubunganKeluarga: 'Anak',
    });
    setIsModalOpen(true);
  };

  const getPaginationPages = (current: number, total: number) => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (current <= 4) {
      return [1, 2, 3, 4, 5, '...', total];
    }
    if (current >= total - 3) {
      return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
    }
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  // Import Data Handler
  const handleImportSuccess = (importedList: Warga[]) => {
    if (onImportWarga) {
      onImportWarga(importedList);
    } else {
      importedList.forEach((w) => onSaveWarga(w));
    }
    setImportSuccessToast(`Berhasil mengimpor ${importedList.length} data warga dari file Excel/CSV!`);
    setTimeout(() => setImportSuccessToast(null), 4000);
  };

  const handleOpenAdd = () => {
    setEditingWarga(null);
    setFormData(initialFormState);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (warga: Warga) => {
    setEditingWarga(warga);
    setFormData({
      nik: warga.nik,
      noKk: warga.noKk,
      namaLengkap: warga.namaLengkap,
      tempatLahir: warga.tempatLahir,
      tanggalLahir: warga.tanggalLahir,
      jenisKelamin: warga.jenisKelamin,
      agama: warga.agama,
      pendidikanTerakhir: warga.pendidikanTerakhir,
      pekerjaan: warga.pekerjaan,
      statusPerkawinan: warga.statusPerkawinan,
      hubunganKeluarga: warga.hubunganKeluarga,
      alamat: warga.alamat,
      rt: warga.rt,
      rw: warga.rw,
      dusun: warga.dusun,
      statusKependudukan: warga.statusKependudukan,
      statusKesejahteraan: warga.statusKesejahteraan,
      kategoriBansos: warga.kategoriBansos,
      noHp: warga.noHp || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nik || !formData.namaLengkap || !formData.noKk) {
      setFormError('Mohon lengkapi NIK, No KK, dan Nama Lengkap.');
      return;
    }

    setFormError(null);
    const savedRecord: Warga = {
      id: editingWarga ? editingWarga.id : `wrg_${Date.now()}`,
      ...formData,
      terdaftarSejak: editingWarga ? editingWarga.terdaftarSejak : new Date().toISOString().split('T')[0],
    };

    onSaveWarga(savedRecord);
    setIsModalOpen(false);
  };

  const canEdit = currentUser.role === 'super_admin';
  const canDelete = currentUser.role === 'super_admin';

  // Multi-delete Selection Handlers
  const isAllFilteredSelected = filteredWarga.length > 0 && filteredWarga.every((w) => selectedWargaIds.includes(w.id));
  const isSomeFilteredSelected = filteredWarga.some((w) => selectedWargaIds.includes(w.id)) && !isAllFilteredSelected;

  const handleToggleSelectAll = () => {
    if (isAllFilteredSelected) {
      // Unselect all visible in current filter
      const filteredIdSet = new Set(filteredWarga.map((w) => w.id));
      setSelectedWargaIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      // Select all visible in current filter
      const currentSelectedSet = new Set(selectedWargaIds);
      filteredWarga.forEach((w) => currentSelectedSet.add(w.id));
      setSelectedWargaIds(Array.from(currentSelectedSet));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedWargaIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleClearSelection = () => {
    setSelectedWargaIds([]);
  };

  const handleConfirmMultiDelete = () => {
    if (selectedWargaIds.length === 0) return;
    if (onDeleteMultipleWarga) {
      onDeleteMultipleWarga(selectedWargaIds);
    } else {
      // Fallback single delete loop if prop not passed
      selectedWargaIds.forEach((id) => onDeleteWarga(id));
    }
    setSelectedWargaIds([]);
    setIsMultiDeleteModalOpen(false);
  };

  // Selected warga items for confirmation preview
  const selectedWargaObjects = useMemo(() => {
    return wargaList.filter((w) => selectedWargaIds.includes(w.id));
  }, [wargaList, selectedWargaIds]);

  return (
    <div className="space-y-6">
      {/* Header Banner Pendataan Warga & KK */}
      <div className="relative overflow-hidden banner-sheen rounded-2xl bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-950 p-6 sm:p-7 text-white border border-emerald-500/25 shadow-md animate-enter-fade">
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl animate-aurora" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Kolom Kiri */}
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs text-emerald-200/90 font-medium">
              <span className="font-bold uppercase tracking-wider text-emerald-300">
                Sensus Kependudukan Desa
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
                Data Penduduk &amp; Kartu Keluarga (KK)
              </h1>
              <p className="text-sm text-emerald-100/85 mt-1.5 leading-relaxed">
                Manajemen administrasi kependudukan, penelusuran status bansos DTKS, grouping KK digital, dan perlindungan privasi NIK.
              </p>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-medium">
                <Users size={14} className="text-emerald-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{filteredWarga.length}</span>
                <span className="text-white/80">Jiwa Terdata</span>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-medium">
                <Home size={14} className="text-cyan-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{keluargaGroups.length}</span>
                <span className="text-white/80">Kepala Keluarga</span>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-medium">
                <HeartHandshake size={14} className="text-amber-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{filteredWarga.filter(w => w.kategoriBansos !== 'Tidak Ada').length}</span>
                <span className="text-white/80">Penerima Bansos</span>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Aksi Kependudukan */}
          <div className="w-full lg:w-80 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/20 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/15">
                <div>
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">Aksi Kependudukan</h2>
                  <p className="text-[11px] text-emerald-200/80">Kelola Data Warga</p>
                </div>
                <span className="text-[11px] text-emerald-200 font-semibold">Aktif</span>
              </div>

              {/* Mode Tampilan Switcher */}
              <div className="mb-3 p-1 rounded-xl bg-black/25 border border-white/15 flex gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    viewMode === 'table'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                  title="Tampilan Tabel Lengkap Individu Warga"
                >
                  <Users size={13} className={viewMode === 'table' ? 'text-emerald-700' : ''} />
                  <span>Tabel Warga</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('kk')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    viewMode === 'kk'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                  title="Tampilan Dikelompokkan per Kartu Keluarga"
                >
                  <Home size={13} className={viewMode === 'kk' ? 'text-indigo-700' : ''} />
                  <span className="tabular-nums">Mode KK ({keluargaGroups.length})</span>
                </button>
              </div>

              {/* Action Buttons Grid (2x2) */}
              <div className="grid grid-cols-2 gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={handleOpenAdd}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                    title="Input Data Warga Baru"
                  >
                    <Plus size={14} className="text-emerald-600 shrink-0" />
                    <span>+ Warga</span>
                  </button>
                )}

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => setIsImportModalOpen(true)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                    title="Import data warga dari file Excel (.xlsx / .csv)"
                  >
                    <Upload size={14} className="shrink-0" />
                    <span>Import Excel</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => exportWargaToExcel(filteredWarga)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 transition-colors cursor-pointer whitespace-nowrap"
                  title="Unduh laporan warga format Microsoft Excel"
                >
                  <FileSpreadsheet size={14} className="text-emerald-300 shrink-0" />
                  <span>Ekspor Excel</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsMaskedNik(!isMaskedNik)}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    isMaskedNik
                      ? 'bg-amber-400/20 text-amber-200 border-amber-300/40 hover:bg-amber-400/30'
                      : 'bg-emerald-400/20 text-emerald-200 border-emerald-300/40 hover:bg-emerald-400/30'
                  }`}
                  title={isMaskedNik ? 'Buka samaran sensor NIK' : 'Aktifkan sensor bintang NIK'}
                >
                  {isMaskedNik ? <Eye size={14} className="shrink-0" /> : <EyeOff size={14} className="shrink-0" />}
                  <span>{isMaskedNik ? 'Buka NIK' : 'Sensor NIK'}</span>
                </button>
              </div>

              {/* Sub-baris Aksi Tambahan */}
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportWargaToCsv(filteredWarga)}
                  className="flex-1 py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 text-[11px] font-medium border border-white/15 transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
                  title="Unduh format CSV"
                >
                  <Download size={12} />
                  <span>Unduh CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowGuide(!showGuide)}
                  className="flex-1 py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 text-[11px] font-medium border border-white/15 transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
                  title="Bantuan panduan pendataan"
                >
                  <HelpCircle size={12} />
                  <span>{showGuide ? 'Tutup Info' : 'Panduan'}</span>
                </button>

                {canDelete && selectedWargaIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsMultiDeleteModalOpen(true)}
                    className="py-1.5 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
                    title="Hapus data warga yang diceklis"
                  >
                    <Trash2 size={12} />
                    <span className="tabular-nums">Hapus ({selectedWargaIds.length})</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification after Import */}
      {importSuccessToast && (
        <div className="bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between text-xs font-bold animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} />
            <span>{importSuccessToast}</span>
          </div>
          <button 
            onClick={() => setImportSuccessToast(null)}
            className="p-1 rounded-lg hover:bg-white/20 transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Beginner Guide Banner for Non-Technical Users (Pengguna Awam) */}
      {showGuide && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-5 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Info size={18} className="text-blue-600" />
              <h3 className="font-bold text-xs text-blue-950 uppercase tracking-wider">
                Panduan Praktis Pengguna Awam (Pendataan Desa)
              </h3>
            </div>
            <button onClick={() => setShowGuide(false)} className="text-blue-400 hover:text-blue-700 text-xs">
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-white rounded-xl border border-blue-100 shadow-xs">
              <div className="font-extrabold text-blue-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[11px]">1</span>
                <span>Input Data Baru</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Klik tombol hitam <b>"Tambah Warga"</b> di kanan atas untuk mengisi sensus warga baru secara lengkap.
              </p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-blue-100 shadow-xs">
              <div className="font-extrabold text-blue-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[11px]">2</span>
                <span>Ubah / Edit Data</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Klik ikon pensil biru <b>(Edit)</b> pada baris tabel warga jika ada perubahan alamat atau status bansos.
              </p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-blue-100 shadow-xs">
              <div className="font-extrabold text-blue-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[11px]">3</span>
                <span>Hapus Data</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Klik ikon tempat sampah merah <b>(Hapus)</b>. Sistem akan menampilkan konfirmasi aman sebelum menghapus.
              </p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-blue-100 shadow-xs">
              <div className="font-extrabold text-blue-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[11px]">4</span>
                <span>Cetak & Ekspor Excel</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Klik tombol hijau <b>"Ekspor Excel (.xlsx)"</b> untuk menyimpan dan membuka laporan di laptop/PC.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar: Modern, Rapi, & Semenarik Mungkin */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/90 shadow-sm space-y-4">
        
        {/* Top Header Filter Bar: Judul, Status & Quick Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <Filter size={16} />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900">Eksplorasi & Filter Penduduk</h2>
              <p className="text-[11px] text-slate-500">Pencarian cepat, filter multivariabel, dan segmentasi otomatis data warga</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Indikator Jumlah Hasil */}
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200/60 inline-flex items-center gap-1.5">
              <Users size={13} className="text-emerald-600" />
              <span>Menampilkan <strong className="text-slate-900">{filteredWarga.length}</strong> dari <strong>{wargaList.length}</strong> jiwa</span>
            </span>

            {/* Tombol Reset jika filter aktif */}
            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="px-3 py-1 rounded-full border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
                title="Kembalikan semua filter ke pengaturan awal"
              >
                <RotateCcw size={12} />
                <span>Reset ({activeFiltersCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Search Input & Dropdowns Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Main Search Input */}
          <div className="md:col-span-4 relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari Nama, NIK, No. KK, atau Pekerjaan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200/90 text-xs sm:text-sm bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 rounded-md hover:bg-slate-100"
                title="Hapus kata kunci"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Dusun Filter */}
          <div className="md:col-span-2">
            <div className="relative">
              <MapPin size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={filterDusun}
                onChange={(e) => setFilterDusun(e.target.value)}
                className="w-full pl-8 pr-7 py-2.5 rounded-xl border border-slate-200/90 text-xs font-semibold text-slate-700 bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:border-emerald-500 cursor-pointer transition appearance-none"
              >
                <option value="all">Semua Dusun</option>
                {dusunOptions.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* RT Filter */}
          <div className="md:col-span-2">
            <div className="relative">
              <Home size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={filterRt}
                onChange={(e) => setFilterRt(e.target.value)}
                className="w-full pl-8 pr-7 py-2.5 rounded-xl border border-slate-200/90 text-xs font-semibold text-slate-700 bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:border-emerald-500 cursor-pointer transition appearance-none"
              >
                <option value="all">Semua RT</option>
                {rtOptions.map((r) => (
                  <option key={r} value={r}>RT {r}</option>
                ))}
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Bansos Filter */}
          <div className="md:col-span-2">
            <div className="relative">
              <HeartHandshake size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={filterBansos}
                onChange={(e) => setFilterBansos(e.target.value)}
                className="w-full pl-8 pr-7 py-2.5 rounded-xl border border-slate-200/90 text-xs font-semibold text-slate-700 bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:border-emerald-500 cursor-pointer transition appearance-none"
              >
                <option value="all">Semua Bansos</option>
                <option value="PKH">PKH</option>
                <option value="BPNT">BPNT</option>
                <option value="BLT-DD">BLT-DD</option>
                <option value="Tidak Ada">Non-Bansos</option>
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Kesejahteraan Filter */}
          <div className="md:col-span-2">
            <div className="relative">
              <ShieldCheck size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={filterKesejahteraan}
                onChange={(e) => setFilterKesejahteraan(e.target.value)}
                className="w-full pl-8 pr-7 py-2.5 rounded-xl border border-slate-200/90 text-xs font-semibold text-slate-700 bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:border-emerald-500 cursor-pointer transition appearance-none"
              >
                <option value="all">Kesejahteraan</option>
                <option value="Desil 1 (Sangat Miskin)">Desil 1 (Sangat Miskin)</option>
                <option value="Desil 2 (Miskin)">Desil 2 (Miskin)</option>
                <option value="Desil 3 (Hampir Miskin)">Desil 3 (Hampir Miskin)</option>
                <option value="Desil 4 (Rentan)">Desil 4 (Rentan)</option>
                <option value="Mampu (Non-Bansos)">Mampu (Non-Bansos)</option>
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Quick Segment Filter Chips (Segmentasi Pintar & Menarik) */}
        <div className="pt-1 flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 uppercase tracking-wider pl-1">
            Segmentasi:
          </span>

          <button
            type="button"
            onClick={() => setQuickSegment('all')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all duration-150 shrink-0 cursor-pointer flex items-center gap-1.5 text-xs ${
              quickSegment === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Users size={12} />
            <span>Semua Warga</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${quickSegment === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'}`}>
              {wargaList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSegment('bansos')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all duration-150 shrink-0 cursor-pointer flex items-center gap-1.5 text-xs ${
              quickSegment === 'bansos'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200/60'
            }`}
          >
            <HeartHandshake size={12} />
            <span>Penerima Bansos</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${quickSegment === 'bansos' ? 'bg-white/20 text-white' : 'bg-blue-200/80 text-blue-900'}`}>
              {segmentStats.bansosCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSegment('desil12')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all duration-150 shrink-0 cursor-pointer flex items-center gap-1.5 text-xs ${
              quickSegment === 'desil12'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200/60'
            }`}
          >
            <ShieldCheck size={12} />
            <span>Prioritas Desil 1-2</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${quickSegment === 'desil12' ? 'bg-white/20 text-white' : 'bg-rose-200/80 text-rose-900'}`}>
              {segmentStats.desil12Count}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSegment('umkm')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all duration-150 shrink-0 cursor-pointer flex items-center gap-1.5 text-xs ${
              quickSegment === 'umkm'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/60'
            }`}
          >
            <Building size={12} />
            <span>Pemilik UMKM</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${quickSegment === 'umkm' ? 'bg-white/20 text-white' : 'bg-amber-200/80 text-amber-900'}`}>
              {segmentStats.umkmCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSegment('lansia')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all duration-150 shrink-0 cursor-pointer flex items-center gap-1.5 text-xs ${
              quickSegment === 'lansia'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200/60'
            }`}
          >
            <Sparkles size={12} />
            <span>Lansia (≥60 Th)</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${quickSegment === 'lansia' ? 'bg-white/20 text-white' : 'bg-purple-200/80 text-purple-900'}`}>
              {segmentStats.lansiaCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setQuickSegment('produktif')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all duration-150 shrink-0 cursor-pointer flex items-center gap-1.5 text-xs ${
              quickSegment === 'produktif'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/60'
            }`}
          >
            <Activity size={12} />
            <span>Usia Produktif (18-59 Th)</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${quickSegment === 'produktif' ? 'bg-white/20 text-white' : 'bg-emerald-200/80 text-emerald-900'}`}>
              {segmentStats.produktifCount}
            </span>
          </button>
        </div>
      </div>

      {/* Multi-Delete Floating / Top Sticky Action Bar */}
      {canDelete && selectedWargaIds.length > 0 && (
        <div className="bg-red-50 border-2 border-red-200 rounded-3xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Trash2 size={18} />
            </div>
            <div>
              <div className="text-xs font-bold text-red-950 flex items-center gap-2">
                <span>{selectedWargaIds.length} Data Warga Terpilih</span>
                <span className="text-[10px] bg-red-200/80 text-red-900 px-2 py-0.5 rounded-full font-bold">
                  Batch Multi-Delete
                </span>
              </div>
              <p className="text-[11px] text-red-700">
                Pilih aksi untuk menghapus data terpilih sekaligus secara permanen dari basis data desa.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClearSelection}
              className="px-3.5 py-2 rounded-xl border border-red-200 text-red-700 bg-white hover:bg-red-100/60 text-xs font-semibold transition cursor-pointer"
            >
              Batalkan Pilihan
            </button>
            <button
              type="button"
              onClick={() => setIsMultiDeleteModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 size={14} />
              <span>Hapus {selectedWargaIds.length} Warga Terpilih</span>
            </button>
          </div>
        </div>
      )}

      {/* Main View: Tabel Warga vs Mode Keluarga (KK) */}
      {viewMode === 'table' ? (
        /* Citizens Table: Modern, Rapi & Elegan */
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[1140px] text-left border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-slate-50 via-slate-100/70 to-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  {/* Multi-delete Checkbox Header (Super Admin only) */}
                  {canDelete && (
                    <th className="py-4 px-3.5 w-10 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={handleToggleSelectAll}
                        className="p-1 text-slate-500 hover:text-slate-900 transition cursor-pointer inline-flex items-center justify-center rounded"
                        title={isAllFilteredSelected ? 'Batalkan pilihan semua' : 'Pilih semua di halaman ini'}
                      >
                        {isAllFilteredSelected ? (
                          <CheckSquare size={17} className="text-red-600" />
                        ) : isSomeFilteredSelected ? (
                          <div className="w-4 h-4 rounded border-2 border-red-600 bg-red-100 flex items-center justify-center">
                            <div className="w-2 h-0.5 bg-red-600 rounded-xs" />
                          </div>
                        ) : (
                          <Square size={17} className="text-slate-400 hover:text-slate-600" />
                        )}
                      </button>
                    </th>
                  )}
                  <th className="py-4 px-4 min-w-[230px] whitespace-nowrap">Profil & NIK Warga</th>
                  <th className="py-4 px-4 min-w-[170px] whitespace-nowrap">No. Kartu Keluarga</th>
                  <th className="py-4 px-4 min-w-[120px] whitespace-nowrap">Usia / JK</th>
                  <th className="py-4 px-4 min-w-[160px] whitespace-nowrap">Wilayah (RT/RW)</th>
                  <th className="py-4 px-4 min-w-[170px] whitespace-nowrap">Pekerjaan & Pendidikan</th>
                  <th className="py-4 px-4 min-w-[190px] whitespace-nowrap">Kesejahteraan & Bansos</th>
                  <th className="py-4 px-4 min-w-[120px] text-center whitespace-nowrap">Status</th>
                  <th className="py-4 px-4 min-w-[180px] text-right whitespace-nowrap">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedWarga.length === 0 ? (
                  <tr>
                    <td colSpan={canDelete ? 9 : 8} className="py-16 text-center text-slate-400">
                      <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                        <Users size={28} />
                      </div>
                      <p className="font-bold text-slate-700 text-sm">Tidak ada data warga yang cocok dengan filter.</p>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                        Coba gunakan kata kunci lain atau klik tombol reset filter untuk melihat semua data kependudukan.
                      </p>
                      {activeFiltersCount > 0 && (
                        <button
                          type="button"
                          onClick={handleResetAllFilters}
                          className="mt-3 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition cursor-pointer shadow-sm"
                        >
                          Reset Semua Filter
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  paginatedWarga.map((w) => {
                    const age = calculateAge(w.tanggalLahir);
                    const ownedUmkm = umkmList.filter((u) => u.nikPemilik === w.nik);
                    const isSelected = selectedWargaIds.includes(w.id);
                    const initials = getInitials(w.namaLengkap);
                    const isMale = w.jenisKelamin === 'L';

                    return (
                      <tr 
                        key={w.id} 
                        className={`transition-colors duration-150 group ${
                          isSelected 
                            ? 'bg-red-50/60 hover:bg-red-50/90' 
                            : 'hover:bg-emerald-50/30'
                        }`}
                      >
                        {/* Checkbox column */}
                        {canDelete && (
                          <td className="py-3.5 px-3.5 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleSelectOne(w.id)}
                              className="p-1 text-slate-400 hover:text-slate-700 transition cursor-pointer inline-flex items-center justify-center rounded"
                              title={isSelected ? 'Hapus dari pilihan' : 'Pilih data ini untuk aksi massal'}
                            >
                              {isSelected ? (
                                <CheckSquare size={16} className="text-red-600" />
                              ) : (
                                <Square size={16} className="text-slate-300 hover:text-slate-500" />
                              )}
                            </button>
                          </td>
                        )}

                        {/* Profil & NIK Warga */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            {/* Avatar Squircle dengan Inisial */}
                            <div 
                              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs border ${
                                isMale
                                  ? 'bg-gradient-to-br from-blue-50 to-indigo-100 text-indigo-700 border-indigo-200/70'
                                  : 'bg-gradient-to-br from-rose-50 to-pink-100 text-rose-700 border-rose-200/70'
                              }`}
                            >
                              {initials}
                            </div>

                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 group-hover:text-emerald-800 transition flex items-center gap-1.5">
                                <span className="truncate max-w-[160px] sm:max-w-none">{w.namaLengkap}</span>
                                {ownedUmkm.length > 0 && (
                                  <span 
                                    className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200/60 inline-flex items-center gap-0.5 shrink-0"
                                    title={`Pemilik ${ownedUmkm[0].namaUsaha}`}
                                  >
                                    <Building size={9} />
                                    <span>UMKM</span>
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1 mt-0.5">
                                <span className="font-mono text-[11px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200/60">
                                  {maskNik(w.nik, isMaskedNik)}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyNik(w.nik, e)}
                                  className="p-0.5 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                                  title="Salin NIK"
                                >
                                  {copiedNik === w.nik ? (
                                    <Check size={12} className="text-emerald-600" />
                                  ) : (
                                    <Copy size={12} />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* No. Kartu Keluarga & Hubungan */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono text-slate-800 font-semibold text-xs">
                            {maskKk(w.noKk, isMaskedNik)}
                          </div>
                          <div className="text-[11px] mt-0.5 flex items-center gap-1">
                            {w.hubunganKeluarga.toLowerCase().includes('kepala') ? (
                              <span className="font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200/60 inline-flex items-center gap-0.5 text-[10px]">
                                <Crown size={10} className="text-amber-500 fill-amber-400" />
                                <span>Kepala Keluarga</span>
                              </span>
                            ) : (
                              <span className="text-slate-500">{w.hubunganKeluarga}</span>
                            )}
                          </div>
                        </td>

                        {/* Usia / JK */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-800">{age} th</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                              isMale 
                                ? 'bg-blue-50 text-blue-700 border-blue-200/80' 
                                : 'bg-rose-50 text-rose-700 border-rose-200/80'
                            }`}>
                              {isMale ? 'L' : 'P'}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {age >= 60 ? 'Lansia' : age >= 18 ? 'Produktif' : age >= 5 ? 'Anak' : 'Balita'}
                          </div>
                        </td>

                        {/* Wilayah (RT/RW) */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-800 text-xs flex items-center gap-1">
                            <MapPin size={11} className="text-emerald-600 shrink-0" />
                            <span>{w.dusun}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 bg-slate-100 inline-block px-1.5 py-0.2 rounded border border-slate-200/60">
                            RT {w.rt} / RW {w.rw}
                          </div>
                        </td>

                        {/* Pekerjaan & Pendidikan */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-slate-800 font-medium text-xs truncate max-w-[150px]">
                            {w.pekerjaan}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[150px]">
                            {w.pendidikanTerakhir}
                          </div>
                        </td>

                        {/* Kesejahteraan & Bansos */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1 items-start">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                              w.statusKesejahteraan.includes('Desil 1') ? 'bg-rose-50 text-rose-700 border-rose-200/90' :
                              w.statusKesejahteraan.includes('Desil 2') ? 'bg-orange-50 text-orange-700 border-orange-200/90' :
                              w.statusKesejahteraan.includes('Desil 3') ? 'bg-amber-50 text-amber-700 border-amber-200/90' :
                              w.statusKesejahteraan.includes('Desil 4') ? 'bg-yellow-50 text-yellow-800 border-yellow-200/90' :
                              'bg-emerald-50 text-emerald-700 border-emerald-200/90'
                            }`}>
                              {w.statusKesejahteraan.replace(/ \(.+\)/, '')}
                            </span>
                            {w.kategoriBansos !== 'Tidak Ada' && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-blue-600 text-white shadow-2xs inline-flex items-center gap-1">
                                <HeartHandshake size={10} />
                                <span>{w.kategoriBansos}</span>
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Status Kependudukan */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            w.statusKependudukan === 'tetap' 
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80' 
                              : w.statusKependudukan === 'domisili_sementara' 
                              ? 'bg-blue-50 text-blue-800 border-blue-200/80' 
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              w.statusKependudukan === 'tetap' ? 'bg-emerald-500' : 'bg-blue-500'
                            }`} />
                            <span>{w.statusKependudukan === 'tetap' ? 'Tetap' : w.statusKependudukan === 'domisili_sementara' ? 'Domisili' : w.statusKependudukan}</span>
                          </span>
                        </td>

                        {/* Aksi Cepat */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {/* View Detail */}
                            <button
                              type="button"
                              onClick={() => setSelectedDetailWarga(w)}
                              className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-2xs border border-transparent hover:border-slate-200"
                              title="Lihat Profil Lengkap Warga"
                            >
                              <Eye size={15} />
                            </button>

                            {/* Direct Cetak Biodata Warga */}
                            <button
                              type="button"
                              onClick={() => setSelectedBiodataWarga(w)}
                              className="p-1.5 rounded-xl text-blue-600 hover:text-blue-800 bg-blue-50/60 hover:bg-blue-100 hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-2xs border border-blue-200/60"
                              title="Cetak Biodata Penduduk Resmi (PDF / Print)"
                            >
                              <Printer size={15} />
                            </button>

                            {/* Direct Buatkan Surat Keterangan */}
                            <button
                              type="button"
                              onClick={() => setSelectedSuratWarga(w)}
                              className="p-1.5 rounded-xl text-emerald-600 hover:text-emerald-800 bg-emerald-50/60 hover:bg-emerald-100 hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-2xs border border-emerald-200/60"
                              title="Buatkan Surat Keterangan Resmi (SKU, Domisili, SKTM, Pengantar)"
                            >
                              <FileText size={15} />
                            </button>

                            {/* Edit */}
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(w)}
                                className="p-1.5 rounded-xl text-amber-600 hover:text-amber-800 bg-amber-50/60 hover:bg-amber-100 hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-2xs border border-amber-200/60"
                                title="Ubah / Edit Data Warga"
                              >
                                <Edit3 size={15} />
                              </button>
                            )}

                            {/* Delete (Super Admin only) */}
                            {currentUser.role === 'super_admin' && (
                              <button
                                type="button"
                                onClick={() => setWargaToDelete(w)}
                                className="p-1.5 rounded-xl text-rose-500 hover:text-rose-700 bg-rose-50/60 hover:bg-rose-100 hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-2xs border border-rose-200/60"
                                title="Hapus Data Warga"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Mode Kartu Keluarga (KK) Accordion View */
        <div className="space-y-4">
          {/* KK Toolbar */}
          <div className="bg-indigo-50/70 border border-indigo-100 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                <Home size={18} />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-indigo-950 flex items-center gap-2">
                  <span>Mode Kartu Keluarga (KK)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-200/80 text-indigo-900 font-extrabold">
                    {keluargaGroups.length} KK Terdaftar
                  </span>
                </h3>
                <p className="text-[11px] text-indigo-700">
                  Data kependudukan dikelompokkan bertingkat per Nomor KK dengan susunan Kepala Keluarga dan anggota.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExpandAllKk}
                className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-900 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <ChevronDown size={14} />
                <span>Buka Semua</span>
              </button>
              <button
                type="button"
                onClick={handleCollapseAllKk}
                className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-900 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <ChevronUp size={14} />
                <span>Tutup Semua</span>
              </button>
            </div>
          </div>

          {paginatedKeluarga.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
              <Home size={40} className="mx-auto mb-2 text-slate-300" />
              <p className="font-semibold text-slate-600">Tidak ada data Kartu Keluarga yang cocok dengan filter.</p>
              <p className="text-xs text-slate-400 mt-1">Coba ubah filter wilayah RT/RW atau kata kunci pencarian.</p>
            </div>
          ) : (
            paginatedKeluarga.map((grp) => {
              const isExpanded = expandedKkList.includes(grp.noKk);
              const kepala = grp.kepalaKeluarga;

              return (
                <div
                  key={grp.noKk}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all duration-200"
                >
                  {/* KK Card Header (Clickable Accordion) */}
                  <div
                    className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition ${
                      isExpanded ? 'bg-indigo-50/40 border-b border-indigo-100' : 'hover:bg-slate-50/80'
                    }`}
                    onClick={() => handleToggleExpandKk(grp.noKk)}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0 shadow-2xs">
                        <Home size={22} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs sm:text-sm font-bold text-slate-900">
                            No. KK: {maskKk(grp.noKk, isMaskedNik)}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-200">
                            {grp.members.length} Anggota Keluarga
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                          <div className="flex items-center gap-1 font-semibold text-slate-900">
                            <Crown size={14} className="text-amber-500 fill-amber-400" />
                            <span>Kepala Keluarga: <span className="text-indigo-950 font-extrabold">{kepala ? kepala.namaLengkap : '(Belum Ditentukan)'}</span></span>
                          </div>
                          <span className="text-slate-300 hidden sm:inline">•</span>
                          <span className="text-slate-500">
                            {grp.alamat}, RT {grp.rt}/RW {grp.rw}, {grp.dusun}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Badges & Actions */}
                    <div 
                      className="flex flex-wrap items-center gap-2.5 justify-between lg:justify-end shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          grp.statusKesejahteraan.includes('Desil 1') ? 'bg-red-100 text-red-800' :
                          grp.statusKesejahteraan.includes('Desil 2') ? 'bg-orange-100 text-orange-800' :
                          grp.statusKesejahteraan.includes('Desil 3') ? 'bg-amber-100 text-amber-800' :
                          grp.statusKesejahteraan.includes('Desil 4') ? 'bg-yellow-100 text-yellow-800' :
                          'bg-emerald-100 text-emerald-800'
                        }`}>
                          {grp.statusKesejahteraan.replace(/ \(.+\)/, '')}
                        </span>

                        {grp.kategoriBansos !== 'Tidak Ada' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-900 border border-blue-200">
                            {grp.kategoriBansos}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {/* Cetak Biodata Kepala KK */}
                        {kepala && (
                          <button
                            type="button"
                            onClick={() => setSelectedBiodataWarga(kepala)}
                            className="p-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition text-xs font-bold flex items-center gap-1 cursor-pointer"
                            title="Cetak Biodata Kepala Keluarga"
                          >
                            <Printer size={14} />
                            <span className="hidden sm:inline">Cetak KK</span>
                          </button>
                        )}

                        {/* Tambah Anggota ke KK ini */}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleOpenAddMemberToKk(grp)}
                            className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition text-xs font-bold flex items-center gap-1 cursor-pointer"
                            title="Tambah Anggota Baru ke Nomor KK Ini"
                          >
                            <Plus size={14} />
                            <span className="hidden sm:inline">Tambah Anggota</span>
                          </button>
                        )}

                        {/* Expand / Collapse Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleExpandKk(grp.noKk)}
                          className={`p-2 rounded-xl transition cursor-pointer flex items-center justify-center ${
                            isExpanded 
                              ? 'bg-indigo-600 text-white shadow-xs' 
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                          title={isExpanded ? 'Tutup Rincian KK' : 'Buka Rincian Anggota KK'}
                        >
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Members Table */}
                  {isExpanded && (
                    <div className="p-4 sm:p-5 bg-white overflow-x-auto animate-fadeIn">
                      <table className="w-full min-w-[980px] text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            <th className="py-2.5 px-3 w-8 text-center">No</th>
                            <th className="py-2.5 px-3 min-w-[200px]">Nama Lengkap & NIK</th>
                            <th className="py-2.5 px-3 min-w-[150px]">Hubungan Keluarga</th>
                            <th className="py-2.5 px-3 min-w-[100px]">Usia / JK</th>
                            <th className="py-2.5 px-3 min-w-[150px]">Tempat & Tanggal Lahir</th>
                            <th className="py-2.5 px-3 min-w-[130px]">Pekerjaan</th>
                            <th className="py-2.5 px-3 min-w-[110px]">Pendidikan</th>
                            <th className="py-2.5 px-3 text-center min-w-[100px]">Status</th>
                            <th className="py-2.5 px-3 text-right min-w-[160px]">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {grp.members.map((m, idx) => {
                            const mAge = calculateAge(m.tanggalLahir);
                            const isKepala = m.hubunganKeluarga.toLowerCase().includes('kepala');
                            const isIstri = m.hubunganKeluarga.toLowerCase().includes('istri');
                            const ownedUmkm = umkmList.filter((u) => u.nikPemilik === m.nik);

                            return (
                              <tr key={m.id} className="hover:bg-indigo-50/30 transition">
                                <td className="py-3 px-3 text-center text-slate-400 font-mono font-medium">
                                  {idx + 1}
                                </td>
                                <td className="py-3 px-3">
                                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                    <span>{m.namaLengkap}</span>
                                    {isKepala && (
                                      <Crown size={13} className="text-amber-500 fill-amber-400 shrink-0" />
                                    )}
                                    {ownedUmkm.length > 0 && (
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 shrink-0">
                                        UMKM
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-mono text-[11px] text-slate-500">
                                    NIK: {maskNik(m.nik, isMaskedNik)}
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                    isKepala 
                                      ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                                      : isIstri 
                                      ? 'bg-pink-100 text-pink-900 border border-pink-200' 
                                      : 'bg-slate-100 text-slate-700'
                                  }`}>
                                    {m.hubunganKeluarga}
                                  </span>
                                </td>
                                <td className="py-3 px-3">
                                  <span className="font-semibold text-slate-800">{mAge} th</span>
                                  <span className="text-slate-300 mx-1">•</span>
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    m.jenisKelamin === 'L' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'
                                  }`}>
                                    {m.jenisKelamin === 'L' ? 'L' : 'P'}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-slate-700">
                                  <div>{m.tempatLahir}</div>
                                  <div className="text-[11px] text-slate-400">{formatDateIndo(m.tanggalLahir)}</div>
                                </td>
                                <td className="py-3 px-3 text-slate-800 font-medium">
                                  {m.pekerjaan}
                                </td>
                                <td className="py-3 px-3 text-slate-600">
                                  {m.pendidikanTerakhir}
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    m.statusKependudukan === 'tetap' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                                  }`}>
                                    {m.statusKependudukan === 'tetap' ? 'Tetap' : m.statusKependudukan}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    {/* Detail */}
                                    <button
                                      type="button"
                                      onClick={() => setSelectedDetailWarga(m)}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                                      title="Lihat Profil Lengkap"
                                    >
                                      <Eye size={14} />
                                    </button>
                                    {/* Cetak Biodata */}
                                    <button
                                      type="button"
                                      onClick={() => setSelectedBiodataWarga(m)}
                                      className="p-1.5 rounded-lg text-blue-600 hover:text-blue-800 hover:bg-blue-50 transition cursor-pointer"
                                      title="Cetak Biodata Penduduk (PDF/Print)"
                                    >
                                      <Printer size={14} />
                                    </button>
                                    {/* Buat Surat */}
                                    <button
                                      type="button"
                                      onClick={() => setSelectedSuratWarga(m)}
                                      className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 transition cursor-pointer"
                                      title="Buatkan Surat Keterangan Resmi (SKU, Domisili, SKTM, Pengantar)"
                                    >
                                      <FileText size={14} />
                                    </button>
                                    {/* Edit */}
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEdit(m)}
                                        className="p-1.5 rounded-lg text-amber-600 hover:text-amber-800 hover:bg-amber-50 transition cursor-pointer"
                                        title="Edit Data Warga"
                                      >
                                        <Edit3 size={14} />
                                      </button>
                                    )}
                                    {/* Delete */}
                                    {currentUser.role === 'super_admin' && (
                                      <button
                                        type="button"
                                        onClick={() => setWargaToDelete(m)}
                                        className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
                                        title="Hapus Data Warga"
                                      >
                                        <Trash2 size={14} />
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
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Pagination & Total Data Control (Bagian Bawah Tabel) */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Info Total Data */}
        <div className="text-xs text-slate-500 text-center md:text-left">
          Menampilkan <span className="font-bold text-slate-900">{startItem}</span> - <span className="font-bold text-slate-900">{endItem}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> {viewMode === 'table' ? 'data warga' : 'kartu keluarga'}
          {searchTerm && <span className="text-slate-400"> (difilter dari {wargaList.length} total)</span>}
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
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-emerald-500 cursor-pointer shadow-2xs"
          >
            <option value={10}>10 data</option>
            <option value={25}>25 data</option>
            <option value={50}>50 data</option>
            <option value={100}>100 data</option>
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
                      ? 'bg-emerald-600 text-white shadow-2xs'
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

      {/* Modal Detail Warga */}
      {selectedDetailWarga && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Profil Penduduk Terdaftar</h3>
                <p className="text-xs text-slate-500">Nomor Induk Kependudukan & Riwayat Terpadu</p>
              </div>
              <button
                onClick={() => setSelectedDetailWarga(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase">Nama Lengkap</div>
                  <div className="text-base font-extrabold text-slate-900">{selectedDetailWarga.namaLengkap}</div>
                  <div className="font-mono text-xs text-slate-600 mt-0.5">
                    NIK: {maskNik(selectedDetailWarga.nik, isMaskedNik)}
                  </div>
                </div>
                <div className="text-right sm:text-right">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    selectedDetailWarga.statusKesejahteraan.includes('Desil 1') ? 'bg-red-100 text-red-800' :
                    selectedDetailWarga.statusKesejahteraan.includes('Desil 2') ? 'bg-orange-100 text-orange-800' :
                    selectedDetailWarga.statusKesejahteraan.includes('Desil 3') ? 'bg-amber-100 text-amber-800' :
                    'bg-emerald-100 text-emerald-800'
                  }`}>
                    {selectedDetailWarga.statusKesejahteraan}
                  </span>
                  <div className="text-xs text-slate-500 mt-1">Bansos: {selectedDetailWarga.kategoriBansos}</div>
                </div>
              </div>

              {/* Grid detail */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                  <span className="text-slate-400 font-medium">Nomor Kartu Keluarga</span>
                  <div className="font-bold text-slate-800 mt-0.5">{maskKk(selectedDetailWarga.noKk, isMaskedNik)}</div>
                </div>
                <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                  <span className="text-slate-400 font-medium">Hubungan dalam Keluarga</span>
                  <div className="font-bold text-slate-800 mt-0.5">{selectedDetailWarga.hubunganKeluarga}</div>
                </div>
                <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                  <span className="text-slate-400 font-medium">Tempat, Tanggal Lahir</span>
                  <div className="font-bold text-slate-800 mt-0.5">
                    {selectedDetailWarga.tempatLahir}, {formatDateIndo(selectedDetailWarga.tanggalLahir)} ({calculateAge(selectedDetailWarga.tanggalLahir)} tahun)
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                  <span className="text-slate-400 font-medium">Jenis Kelamin / Agama</span>
                  <div className="font-bold text-slate-800 mt-0.5">
                    {selectedDetailWarga.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'} / {selectedDetailWarga.agama}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                  <span className="text-slate-400 font-medium">Pekerjaan / Pendidikan</span>
                  <div className="font-bold text-slate-800 mt-0.5">
                    {selectedDetailWarga.pekerjaan} ({selectedDetailWarga.pendidikanTerakhir})
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                  <span className="text-slate-400 font-medium">Nomor Kontak / WhatsApp</span>
                  <div className="font-bold text-slate-800 mt-0.5">
                    {maskPhone(selectedDetailWarga.noHp, isMaskedNik)}
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 text-xs">
                <span className="text-slate-400 font-medium">Alamat Domisili KTP</span>
                <div className="font-bold text-slate-800 mt-0.5">
                  {selectedDetailWarga.alamat}, RT {selectedDetailWarga.rt} / RW {selectedDetailWarga.rw}, {selectedDetailWarga.dusun}, Desa Sukamaju
                </div>
              </div>

              {/* Linked UMKM */}
              {(() => {
                const linkedUmkm = umkmList.filter((u) => u.nikPemilik === selectedDetailWarga.nik);
                if (linkedUmkm.length === 0) return null;
                return (
                  <div className="pt-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-2">
                      Usaha / UMKM yang Dikelola:
                    </span>
                    <div className="space-y-2">
                      {linkedUmkm.map((umkm) => (
                        <div key={umkm.id} className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center justify-between">
                          <div>
                            <div className="font-extrabold text-xs text-emerald-900">{umkm.namaUsaha}</div>
                            <div className="text-[11px] text-emerald-700">{umkm.kategori} • NIB: {umkm.nib || 'Dalam Proses'}</div>
                          </div>
                          {onOpenCreateSkuForWarga && (
                            <button
                              onClick={() => {
                                setSelectedDetailWarga(null);
                                onOpenCreateSkuForWarga(selectedDetailWarga);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition"
                            >
                              Buat SKU
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBiodataWarga(selectedDetailWarga);
                    setSelectedDetailWarga(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-blue-200"
                >
                  <Printer size={14} />
                  <span>Cetak Biodata</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSuratWarga(selectedDetailWarga);
                    setSelectedDetailWarga(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-emerald-200"
                >
                  <FileText size={14} />
                  <span>Buatkan Surat</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDetailWarga(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Add / Edit Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingWarga ? 'Edit Data Warga' : 'Form Input Pendataan Warga Baru'}
                </h3>
                <p className="text-xs text-slate-500">
                  Data tersinkronisasi otomatis dengan statistik kependudukan dan DTKS desa
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="py-4 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold animate-fadeIn">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* NIK */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    NIK (16 Digit) *
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    required
                    value={formData.nik}
                    onChange={(e) => setFormData({ ...formData, nik: e.target.value.replace(/\D/g, '') })}
                    placeholder="320101xxxxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                {/* No KK */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    No. Kartu Keluarga (KK) *
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    required
                    value={formData.noKk}
                    onChange={(e) => setFormData({ ...formData, noKk: e.target.value.replace(/\D/g, '') })}
                    placeholder="320101xxxxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                {/* Nama Lengkap */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lengkap (Sesuai KTP) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.namaLengkap}
                    onChange={(e) => setFormData({ ...formData, namaLengkap: e.target.value })}
                    placeholder="Contoh: Ahmad Fauzi"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                {/* Tempat & Tanggal Lahir */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tempat Lahir
                  </label>
                  <input
                    type="text"
                    value={formData.tempatLahir}
                    onChange={(e) => setFormData({ ...formData, tempatLahir: e.target.value })}
                    placeholder="Kota / Kabupaten"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={formData.tanggalLahir}
                    onChange={(e) => setFormData({ ...formData, tanggalLahir: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Jenis Kelamin & Agama */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={formData.jenisKelamin}
                    onChange={(e) => setFormData({ ...formData, jenisKelamin: e.target.value as 'L' | 'P' })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Agama
                  </label>
                  <select
                    value={formData.agama}
                    onChange={(e) => setFormData({ ...formData, agama: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Islam">Islam</option>
                    <option value="Kristen">Kristen</option>
                    <option value="Katolik">Katolik</option>
                    <option value="Hindu">Hindu</option>
                    <option value="Buddha">Buddha</option>
                    <option value="Konghucu">Konghucu</option>
                  </select>
                </div>

                {/* Pekerjaan & Pendidikan */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pekerjaan
                  </label>
                  <input
                    type="text"
                    value={formData.pekerjaan}
                    onChange={(e) => setFormData({ ...formData, pekerjaan: e.target.value })}
                    placeholder="Wiraswasta / Petani / Karyawan"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pendidikan Terakhir
                  </label>
                  <select
                    value={formData.pendidikanTerakhir}
                    onChange={(e) => setFormData({ ...formData, pendidikanTerakhir: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Tidak/Belum Sekolah">Tidak/Belum Sekolah</option>
                    <option value="SD Sederajat">SD Sederajat</option>
                    <option value="SMP Sederajat">SMP Sederajat</option>
                    <option value="SMA Sederajat">SMA Sederajat</option>
                    <option value="D3/Diploma">D3/Diploma</option>
                    <option value="S1/Sarjana">S1/Sarjana</option>
                    <option value="S2/Magister">S2/Magister</option>
                  </select>
                </div>

                {/* Wilayah RT RW Dusun */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Dusun
                  </label>
                  <select
                    value={formData.dusun}
                    onChange={(e) => setFormData({ ...formData, dusun: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Dusun Krajan">Dusun Krajan</option>
                    <option value="Dusun Mekarsari">Dusun Mekarsari</option>
                    <option value="Dusun Sukamulya">Dusun Sukamulya</option>
                  </select>
                </div>

                <div className="flex gap-2">
                  <div className="w-1/2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">RT</label>
                    <input
                      type="text"
                      maxLength={3}
                      value={formData.rt}
                      onChange={(e) => setFormData({ ...formData, rt: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="w-1/2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">RW</label>
                    <input
                      type="text"
                      maxLength={3}
                      value={formData.rw}
                      onChange={(e) => setFormData({ ...formData, rw: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Alamat */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Lengkap / Jalan
                  </label>
                  <input
                    type="text"
                    value={formData.alamat}
                    onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Kesejahteraan & Bansos */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Klasifikasi Kesejahteraan (Desil)
                  </label>
                  <select
                    value={formData.statusKesejahteraan}
                    onChange={(e) => setFormData({ ...formData, statusKesejahteraan: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Desil 1 (Sangat Miskin)">Desil 1 (Sangat Miskin)</option>
                    <option value="Desil 2 (Miskin)">Desil 2 (Miskin)</option>
                    <option value="Desil 3 (Hampir Miskin)">Desil 3 (Hampir Miskin)</option>
                    <option value="Desil 4 (Rentan)">Desil 4 (Rentan)</option>
                    <option value="Mampu (Non-Bansos)">Mampu (Non-Bansos)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori Bantuan Sosial (Bansos)
                  </label>
                  <select
                    value={formData.kategoriBansos}
                    onChange={(e) => setFormData({ ...formData, kategoriBansos: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Tidak Ada">Tidak Ada (Non-Bansos)</option>
                    <option value="PKH">Program Keluarga Harapan (PKH)</option>
                    <option value="BPNT">Bantuan Pangan Non Tunai (BPNT)</option>
                    <option value="BLT-DD">BLT Dana Desa (BLT-DD)</option>
                    <option value="BST">Bantuan Sosial Tunai (BST)</option>
                  </select>
                </div>

                {/* Status Kependudukan & No HP */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Kependudukan
                  </label>
                  <select
                    value={formData.statusKependudukan}
                    onChange={(e) => setFormData({ ...formData, statusKependudukan: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="tetap">Penduduk Tetap</option>
                    <option value="domisili_sementara">Domisili Sementara</option>
                    <option value="pindah">Pindah Keluar</option>
                    <option value="meninggal">Meninggal Dunia</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor WhatsApp / HP
                  </label>
                  <input
                    type="text"
                    value={formData.noHp}
                    onChange={(e) => setFormData({ ...formData, noHp: e.target.value })}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 shadow-sm transition"
                >
                  Simpan Data Warga
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-App Delete Confirmation Modal (Safe for Beginners / Pengguna Awam) */}
      {wargaToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Konfirmasi Hapus Data Warga</h3>
              <p className="text-xs text-slate-500">
                Apakah Anda yakin ingin menghapus data kependudukan berikut dari database?
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-red-50/60 border border-red-100 text-xs space-y-1">
              <div className="font-extrabold text-slate-900">{wargaToDelete.namaLengkap}</div>
              <div className="font-mono text-slate-600">NIK: {wargaToDelete.nik}</div>
              <div className="text-slate-500">Dusun: {wargaToDelete.dusun} (RT {wargaToDelete.rt}/RW {wargaToDelete.rw})</div>
            </div>

            <p className="text-[11px] text-slate-400 text-center">
              Tindakan ini akan menghapus data secara permanen dari server PostgreSQL.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setWargaToDelete(null)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteWarga(wargaToDelete.id);
                  setWargaToDelete(null);
                }}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition shadow-md shadow-red-600/25 cursor-pointer"
              >
                Ya, Hapus Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App BATCH MULTI-DELETE Confirmation Modal */}
      {isMultiDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200 animate-fadeIn">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-sm">
              <Trash2 size={28} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900">
                Konfirmasi Multi-Delete ({selectedWargaIds.length} Data)
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Apakah Anda benar-benar yakin ingin menghapus <strong className="text-red-600">{selectedWargaIds.length} data warga</strong> yang telah Anda pilih sekaligus?
              </p>
            </div>

            {/* List Preview of Citizens to Delete */}
            <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-2xl border border-red-200/80 bg-red-50/40 p-2 space-y-1">
              {selectedWargaObjects.map((item, idx) => (
                <div key={item.id} className="p-2 flex items-center justify-between text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 truncate block">
                      {idx + 1}. {item.namaLengkap}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      NIK: {maskNik(item.nik, isMaskedNik)} • {item.dusun}
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-white text-slate-600 border border-slate-200 shrink-0">
                    RT {item.rt}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] flex items-start gap-2">
              <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Peringatan Keamanan:</strong> Tindakan multi-delete bersifat permanen. Seluruh data kependudukan yang terpilih akan dihapus dari sistem dan laporan rekapitulasi.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsMultiDeleteModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmMultiDelete}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shadow-md shadow-red-600/30 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={15} />
                <span>Hapus {selectedWargaIds.length} Data Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Modal Import Data Excel / CSV */}
      <ImportWargaModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={handleImportSuccess}
      />

      {/* 2. Modal Cetak Biodata / Dokumen Resmi Warga */}
      <CetakBiodataWargaModal
        isOpen={!!selectedBiodataWarga}
        onClose={() => setSelectedBiodataWarga(null)}
        warga={selectedBiodataWarga}
        currentUser={currentUser}
        isMasked={isMaskedNik}
      />

      {/* 3. Modal Buat Surat Keterangan (SKU, Domisili, SKTM, Pengantar KTP) */}
      <BuatSuratWargaModal
        isOpen={!!selectedSuratWarga}
        onClose={() => setSelectedSuratWarga(null)}
        warga={selectedSuratWarga}
        umkmList={umkmList}
        currentUser={currentUser}
        onSaveSurat={onSaveSurat}
        isMasked={isMaskedNik}
      />
    </div>
  );
};
