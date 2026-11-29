import React, { useState, useMemo, useEffect } from 'react';
import { 
  MessageSquare, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Trash2, 
  Edit3, 
  X, 
  CheckSquare, 
  Square, 
  Check, 
  Eye, 
  User as UserIcon, 
  Send,
  Building,
  MapPin,
  Camera,
  Calendar,
  Phone,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import { PengaduanWarga, User, Warga, KategoriPengaduan, StatusPengaduan } from '../types';
import { formatDateIndo, maskNik } from '../utils/masking';
import { sanitizeSafeImageUrl } from '../utils/security';

interface PengaduanWargaViewProps {
  currentUser: User;
  wargaList: Warga[];
  pengaduanList: PengaduanWarga[];
  onSavePengaduan: (pengaduan: PengaduanWarga) => void;
  onDeletePengaduan: (id: string) => void;
  onDeleteMultiplePengaduan: (ids: string[]) => void;
  isAdmin: boolean;
}

export const PengaduanWargaView: React.FC<PengaduanWargaViewProps> = ({
  currentUser,
  wargaList,
  pengaduanList,
  onSavePengaduan,
  onDeletePengaduan,
  onDeleteMultiplePengaduan,
  isAdmin
}) => {
  const currentWarga = currentUser.nik ? wargaList.find((w) => w.nik === currentUser.nik) : undefined;

  const myReporterId = currentWarga?.nik || currentUser.nik || currentUser.id;

  // List of items visible:
  // If admin: all reports. If warga: only reports submitted by this citizen.
  const displayList = useMemo(() => {
    if (isAdmin) return pengaduanList;
    if (!myReporterId) return [];
    return pengaduanList.filter((p) => p.nikPelapor === myReporterId);
  }, [isAdmin, pengaduanList, myReporterId]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKategori, setSelectedKategori] = useState<string>('Semua');
  const [selectedStatus, setSelectedStatus] = useState<string>('Semua');

  // Multi-Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMultiDeleteModalOpen, setIsMultiDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<PengaduanWarga | null>(null);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedForDetail, setSelectedForDetail] = useState<PengaduanWarga | null>(null);
  const [editingItem, setEditingItem] = useState<PengaduanWarga | null>(null);

  // Admin Response Modal State
  const [adminResponseModal, setAdminResponseModal] = useState<PengaduanWarga | null>(null);
  const [tanggapanText, setTanggapanText] = useState('');
  const [statusTanggapan, setStatusTanggapan] = useState<StatusPengaduan>('Sedang Diproses');
  const [petugasName, setPetugasName] = useState(currentUser.name);

  // Form State for New Report
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState<KategoriPengaduan>('Infrastruktur & Jalan');
  const [isiLaporan, setIsiLaporan] = useState('');
  const [rt, setRt] = useState(currentWarga?.rt || '02');
  const [rw, setRw] = useState(currentWarga?.rw || '01');
  const [dusun, setDusun] = useState(currentWarga?.dusun || 'Dusun Krajan');
  const [fotoUrl, setFotoUrl] = useState('');
  const [noHp, setNoHp] = useState(currentUser.phone || currentWarga?.noHp || '0812-3456-7890');

  // Toast
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4500);
  };

  // Filtered List
  const filteredList = useMemo(() => {
    return displayList.filter((item) => {
      if (!item) return false;
      const q = (searchQuery || '').toLowerCase();
      const judul = item.judul || (item as any).judulLaporan || '';
      const isi = item.isiLaporan || '';
      const nama = item.namaPelapor || '';
      const tiket = item.nomorTiket || '';
      const matchSearch =
        judul.toLowerCase().includes(q) ||
        isi.toLowerCase().includes(q) ||
        nama.toLowerCase().includes(q) ||
        tiket.toLowerCase().includes(q);

      const matchKategori = selectedKategori === 'Semua' || item.kategori === selectedKategori;
      const matchStatus = selectedStatus === 'Semua' || item.status === selectedStatus;

      return matchSearch && matchKategori && matchStatus;
    });
  }, [displayList, searchQuery, selectedKategori, selectedStatus]);

  // Pagination State & Calculations
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  // Reset pagination saat filter atau query pencarian berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedKategori, selectedStatus, rowsPerPage]);

  const totalItems = filteredList.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredList.slice(start, start + rowsPerPage);
  }, [filteredList, currentPage, rowsPerPage]);

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(currentPage * rowsPerPage, totalItems);

  const getPaginationPages = (current: number, total: number) => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, '...', total];
    if (current >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  // Multi-select handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    const allFilteredIds = filteredList.map((i) => i.id);
    const areAllSelected = allFilteredIds.length > 0 && allFilteredIds.every((id) => selectedIds.includes(id));
    if (areAllSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allFilteredIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...allFilteredIds])));
    }
  };

  // Create Submit
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim() || !isiLaporan.trim()) {
      showToast('Judul dan rincian laporan wajib diisi.', 'error');
      return;
    }

    const safePhoto = fotoUrl.trim() ? sanitizeSafeImageUrl(fotoUrl.trim(), '') : '';

    const newPengaduan: PengaduanWarga = {
      id: `pgd_${Date.now()}`,
      nomorTiket: `ADU-SMJ-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`,
      nikPelapor: myReporterId,
      namaPelapor: currentWarga?.namaLengkap || currentUser.name,
      noHp: noHp.trim(),
      kategori,
      judul: judul.trim(),
      isiLaporan: isiLaporan.trim(),
      rt,
      rw,
      dusun,
      fotoUrl: safePhoto || undefined,
      tanggalLapor: new Date().toISOString().split('T')[0],
      status: 'Menunggu Verifikasi',
    };

    onSavePengaduan(newPengaduan);
    setIsCreateModalOpen(false);
    setJudul('');
    setIsiLaporan('');
    setFotoUrl('');
    showToast(`Laporan "${newPengaduan.judul}" berhasil dikirimkan ke Kantor Desa Sukamaju!`);
  };

  // Edit Submit
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const sanitizedItem: PengaduanWarga = {
      ...editingItem,
      fotoUrl: editingItem.fotoUrl ? sanitizeSafeImageUrl(editingItem.fotoUrl, '') || undefined : undefined,
    };
    onSavePengaduan(sanitizedItem);
    setEditingItem(null);
    showToast('Laporan berhasil diperbarui.');
  };

  // Admin Response Submit
  const handleAdminResponseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminResponseModal) return;

    const updated: PengaduanWarga = {
      ...adminResponseModal,
      status: statusTanggapan,
      tanggapanAdmin: tanggapanText.trim(),
      petugasPenyelesai: petugasName.trim(),
      tanggalSelesai: statusTanggapan === 'Selesai' ? new Date().toISOString().split('T')[0] : adminResponseModal.tanggalSelesai,
    };

    onSavePengaduan(updated);
    if (selectedForDetail?.id === updated.id) {
      setSelectedForDetail(updated);
    }
    setAdminResponseModal(null);
    showToast(`Tanggapan resmi untuk tiket "${updated.nomorTiket}" berhasil disimpan!`);
  };

  // Single Delete
  const handleConfirmSingleDelete = () => {
    if (!itemToDelete) return;
    onDeletePengaduan(itemToDelete.id);
    setSelectedIds((prev) => prev.filter((id) => id !== itemToDelete.id));
    if (selectedForDetail?.id === itemToDelete.id) {
      setSelectedForDetail(null);
    }
    setItemToDelete(null);
    showToast('Laporan berhasil dihapus.');
  };

  // Multi Delete
  const handleConfirmMultiDelete = () => {
    if (selectedIds.length === 0) return;
    onDeleteMultiplePengaduan(selectedIds);
    const count = selectedIds.length;
    setSelectedIds([]);
    setIsMultiDeleteModalOpen(false);
    showToast(`${count} laporan berhasil dihapus secara massal.`);
  };

  const isAllFilteredSelected =
    filteredList.length > 0 && filteredList.every((i) => selectedIds.includes(i.id));

  return (
    <div className="space-y-6 relative pb-16">
      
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

      {/* Header Info */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 text-rose-800 text-xs font-bold mb-2">
            <MessageSquare size={14} className="text-rose-600" />
            <span>Kanal Aspirasi & Pengaduan Warga Desa</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            {isAdmin ? 'Pusat Layanan Aspirasi & Pengaduan Warga' : 'Pengaduan & Aspirasi Warga'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sampaikan laporan kerusakan infrastruktur, kendala bantuan sosial, pelayanan desa, atau usulan pembangunan secara transparan.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Multi Delete button */}
          {selectedIds.length > 0 && (
            <button
              onClick={() => setIsMultiDeleteModalOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-rose-600/30 transition cursor-pointer"
            >
              <Trash2 size={14} />
              <span>Hapus Massal ({selectedIds.length})</span>
            </button>
          )}

          {/* Buat Pengaduan Baru Button */}
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-xs transition flex items-center gap-2 cursor-pointer"
          >
            <Plus size={16} />
            <span>+ Buat Laporan Baru</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs min-w-0">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block truncate">Total Laporan</span>
          <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{displayList.length}</div>
          <span className="text-[11px] text-slate-500">Seluruh kategori</span>
        </div>
        <div className="bg-amber-50/40 p-4 rounded-2xl border border-amber-200/80 shadow-xs min-w-0">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wide block truncate">Menunggu Verifikasi</span>
          <div className="text-2xl font-black text-amber-700 mt-1 tabular-nums">
            {displayList.filter((p) => p.status === 'Menunggu Verifikasi').length}
          </div>
          <span className="text-[11px] text-amber-700/80">Perlu ditindaklanjuti</span>
        </div>
        <div className="bg-blue-50/40 p-4 rounded-2xl border border-blue-200/80 shadow-xs min-w-0">
          <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wide block truncate">Sedang Diproses</span>
          <div className="text-2xl font-black text-blue-700 mt-1 tabular-nums">
            {displayList.filter((p) => p.status === 'Sedang Diproses').length}
          </div>
          <span className="text-[11px] text-blue-700/80">Dalam pengerjaan</span>
        </div>
        <div className="bg-emerald-50/40 p-4 rounded-2xl border border-emerald-200/80 shadow-xs min-w-0">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wide block truncate">Selesai Ditangani</span>
          <div className="text-2xl font-black text-emerald-700 mt-1 tabular-nums">
            {displayList.filter((p) => p.status === 'Selesai').length}
          </div>
          <span className="text-[11px] text-emerald-700/80">Tuntas terlayani</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nomor tiket, judul laporan, isi, atau nama pelapor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-rose-500"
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

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 shrink-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 hidden lg:inline">
              Status:
            </span>
            {['Semua', 'Menunggu Verifikasi', 'Sedang Diproses', 'Selesai'].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  selectedStatus === st
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Kategori Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
            Kategori:
          </span>
          {[
            'Semua',
            'Infrastruktur & Jalan',
            'Bantuan Sosial & Kesejahteraan',
            'Pelayanan Surat & Administrasi',
            'Keamanan & Ketertiban',
            'Pemberdayaan UMKM',
            'Aspirasi Musrenbang'
          ].map((kat) => (
            <button
              key={kat}
              onClick={() => setSelectedKategori(kat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                selectedKategori === kat
                  ? 'bg-slate-800 text-white border-slate-800 shadow-2xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {kat}
            </button>
          ))}
        </div>
      </div>

      {/* List of Reports */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              className="cursor-pointer text-slate-500 hover:text-rose-700"
              title={isAllFilteredSelected ? 'Batal Pilih Semua' : 'Pilih Semua'}
            >
              {isAllFilteredSelected ? (
                <CheckSquare size={16} className="text-rose-600" />
              ) : (
                <Square size={16} />
              )}
            </button>
            <h3 className="font-bold text-slate-900 text-sm">
              Daftar Aspirasi & Pengaduan Warga ({filteredList.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400">Pusat Layanan Warga Desa Sukamaju</span>
        </div>

        {filteredList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <MessageSquare size={24} />
            </div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Tidak ada laporan atau aspirasi yang cocok dengan filter pencarian.
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
            >
              Buat Pengaduan Baru
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {paginatedList.map((item) => {
              const isChecked = selectedIds.includes(item.id);

              return (
                <div 
                  key={item.id} 
                  className={`p-4 sm:p-5 flex flex-col sm:flex-row items-start justify-between gap-4 hover:bg-slate-50/80 transition ${
                    isChecked ? 'bg-rose-50/30' : ''
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={() => handleToggleSelect(item.id)}
                      className={`w-5 h-5 rounded mt-0.5 flex items-center justify-center transition cursor-pointer shrink-0 ${
                        isChecked 
                          ? 'bg-rose-600 text-white' 
                          : 'bg-white border border-slate-300 text-slate-400 hover:border-rose-500'
                      }`}
                    >
                      {isChecked ? <Check size={13} strokeWidth={3} /> : null}
                    </button>

                    {/* Content */}
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {item.nomorTiket}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {item.kategori}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'Selesai'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'Sedang Diproses'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {item.status}
                        </span>
                      </div>

                      <h4 className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug">
                        {item.judul}
                      </h4>

                      <p className="text-xs text-slate-600 line-clamp-2">
                        {item.isiLaporan}
                      </p>

                      {/* Metadata */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 pt-1">
                        <span className="flex items-center gap-1">
                          <UserIcon size={12} className="text-slate-400" />
                          <b className="text-slate-700">{item.namaPelapor}</b> ({item.dusun}, RT {item.rt}/RW {item.rw})
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar size={12} className="text-slate-400" />
                          {formatDateIndo(item.tanggalLapor)}
                        </span>
                        {item.fotoUrl && (
                          <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                            <Camera size={12} />
                            Ada Lampiran Foto
                          </span>
                        )}
                      </div>

                      {/* Tanggapan Admin Preview */}
                      {item.tanggapanAdmin && (
                        <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl text-xs text-blue-900 mt-2 space-y-1">
                          <div className="font-bold flex items-center gap-1 text-[11px] text-blue-800">
                            <Building size={13} className="text-blue-600" />
                            <span>Tanggapan Resmi Desa:</span>
                            {item.petugasPenyelesai && (
                              <span className="text-slate-500 font-normal">({item.petugasPenyelesai})</span>
                            )}
                          </div>
                          <p className="text-slate-700 text-xs italic">
                            "{item.tanggapanAdmin}"
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {/* Detail Button */}
                    <button
                      onClick={() => setSelectedForDetail(item)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer transition"
                    >
                      <Eye size={13} />
                      <span>Rincian</span>
                    </button>

                    {/* Admin Response Button */}
                    {isAdmin && (
                      <button
                        onClick={() => {
                          setAdminResponseModal(item);
                          setTanggapanText(item.tanggapanAdmin || '');
                          setStatusTanggapan(item.status);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 font-bold text-xs flex items-center gap-1 cursor-pointer transition border border-blue-200"
                        title="Beri tanggapan atau ubah status laporan"
                      >
                        <Send size={13} />
                        <span>Tanggapi</span>
                      </button>
                    )}

                    {/* Edit Button */}
                    {(!isAdmin || currentUser.role === 'super_admin') && (
                      <button
                        onClick={() => setEditingItem(item)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-600 transition cursor-pointer"
                        title="Edit laporan"
                      >
                        <Edit3 size={13} />
                      </button>
                    )}

                    {/* Delete Button */}
                    <button
                      onClick={() => setItemToDelete(item)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 transition cursor-pointer border border-rose-200"
                      title="Hapus laporan"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Bar Pengaduan */}
        {filteredList.length > 0 && (
          <div className="bg-white p-4 sm:p-5 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Info Total Data */}
            <div className="text-xs text-slate-500 text-center md:text-left">
              Menampilkan <span className="font-bold text-slate-900">{startItem}</span> - <span className="font-bold text-slate-900">{endItem}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> laporan aspirasi
              {searchQuery && <span className="text-slate-400"> (difilter dari {displayList.length} total)</span>}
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
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-rose-500 cursor-pointer shadow-2xs"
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
                          ? 'bg-rose-600 text-white shadow-2xs'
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

      {/* Modal 1: Buat Pengaduan Baru */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <MessageSquare size={18} />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Form Aspirasi & Pengaduan Warga
                </h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-[11px] text-slate-400 block">Identitas Pelapor:</span>
                <div className="font-bold text-slate-800">{currentWarga?.namaLengkap || currentUser.name}</div>
                <div className="text-[11px] text-slate-500 font-mono">
                  NIK: {maskNik(currentWarga?.nik || currentUser.nik || '')} • Wilayah: RT {rt}/RW {rw}, {dusun}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kategori Laporan *</label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as KategoriPengaduan)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:bg-white"
                >
                  <option value="Infrastruktur & Jalan">Infrastruktur & Jalan</option>
                  <option value="Bantuan Sosial & Kesejahteraan">Bantuan Sosial & Kesejahteraan</option>
                  <option value="Pelayanan Surat & Administrasi">Pelayanan Surat & Administrasi</option>
                  <option value="Keamanan & Ketertiban">Keamanan & Ketertiban</option>
                  <option value="Pemberdayaan UMKM">Pemberdayaan UMKM</option>
                  <option value="Aspirasi Musrenbang">Aspirasi Musrenbang (Pembangunan Desa)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Judul Laporan Singkat *</label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Lampu PJU Mati di RT 02 / Saluran Air Tersumbat"
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Dusun</label>
                  <input
                    type="text"
                    value={dusun}
                    onChange={(e) => setDusun(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">RT</label>
                  <input
                    type="text"
                    value={rt}
                    onChange={(e) => setRt(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">RW</label>
                  <input
                    type="text"
                    value={rw}
                    onChange={(e) => setRw(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rincian Lengkap Laporan / Usulan *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Jelaskan secara rinci kronologi kejadian, lokasi spesifik, atau usulan solusi..."
                  value={isiLaporan}
                  onChange={(e) => setIsiLaporan(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">URL Foto Bukti / Lampiran (Opsional)</label>
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/..."
                  value={fotoUrl}
                  onChange={(e) => setFotoUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Send size={14} />
                  <span>Kirim Laporan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Admin Response & Status Handler */}
      {adminResponseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Building size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Tanggapan Resmi Perangkat Desa</h3>
                  <p className="text-[11px] text-slate-500 font-mono">Tiket: {adminResponseModal.nomorTiket}</p>
                </div>
              </div>
              <button
                onClick={() => setAdminResponseModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAdminResponseSubmit} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="font-bold text-slate-900">{adminResponseModal.judul}</div>
                <div className="text-slate-600 line-clamp-2">{adminResponseModal.isiLaporan}</div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Perbarui Status Penanganan *</label>
                <select
                  value={statusTanggapan}
                  onChange={(e) => setStatusTanggapan(e.target.value as StatusPengaduan)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                  <option value="Sedang Diproses">Sedang Diproses</option>
                  <option value="Selesai">Selesai (Tuntas Ditangani)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Petugas / Jabatan yang Menangani *</label>
                <input
                  type="text"
                  required
                  value={petugasName}
                  onChange={(e) => setPetugasName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Isi Tanggapan / Tindak Lanjut Resmi *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Tuliskan tindakan yang telah atau akan diambil oleh pemerintah desa..."
                  value={tanggapanText}
                  onChange={(e) => setTanggapanText(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdminResponseModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Check size={14} strokeWidth={3} />
                  <span>Kirim Tanggapan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Rincian Detail Laporan */}
      {selectedForDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 my-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="font-mono text-xs font-bold text-slate-500">
                {selectedForDetail.nomorTiket}
              </span>
              <button
                onClick={() => setSelectedForDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                {selectedForDetail.kategori}
              </span>
              <h3 className="font-extrabold text-slate-900 text-lg mt-1">
                {selectedForDetail.judul}
              </h3>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 text-slate-600">
              <div>Pelapor: <b>{selectedForDetail.namaPelapor}</b></div>
              <div>Wilayah: {selectedForDetail.dusun}, RT {selectedForDetail.rt}/RW {selectedForDetail.rw}</div>
              <div>Tanggal Masuk: {formatDateIndo(selectedForDetail.tanggalLapor)}</div>
            </div>

            <div className="text-xs text-slate-800 leading-relaxed space-y-2">
              <div className="font-bold text-slate-700">Rincian Laporan:</div>
              <p className="bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                {selectedForDetail.isiLaporan}
              </p>
            </div>

            {selectedForDetail.fotoUrl && sanitizeSafeImageUrl(selectedForDetail.fotoUrl, '') && (
              <div>
                <div className="font-bold text-slate-700 text-xs mb-1">Lampiran Foto:</div>
                <img
                  src={sanitizeSafeImageUrl(selectedForDetail.fotoUrl, '')}
                  alt="Lampiran Pengaduan"
                  className="w-full h-48 object-cover rounded-xl border border-slate-200"
                />
              </div>
            )}

            {selectedForDetail.tanggapanAdmin && (
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
                <div className="font-bold text-blue-900">Tanggapan Resmi Desa:</div>
                <p className="text-slate-700 italic">"{selectedForDetail.tanggapanAdmin}"</p>
                {selectedForDetail.petugasPenyelesai && (
                  <div className="text-[11px] text-blue-800 pt-1 font-semibold">
                    Petugas: {selectedForDetail.petugasPenyelesai}
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 text-center border-t border-slate-100">
              <button
                onClick={() => setSelectedForDetail(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Konfirmasi Single Delete */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">Hapus Laporan Ini?</h3>
              <p className="text-xs text-slate-500">
                Laporan "{itemToDelete.judul}" akan dihapus dari riwayat.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="w-1/2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                className="w-1/2 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 5: Konfirmasi Multi Delete */}
      {isMultiDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus {selectedIds.length} Laporan Sekaligus?
              </h3>
              <p className="text-xs text-slate-500">
                Tindakan ini akan menghapus {selectedIds.length} pengaduan dari sistem desa secara permanen.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2">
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
                className="w-1/2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer"
              >
                Ya, Hapus Semua ({selectedIds.length})
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
