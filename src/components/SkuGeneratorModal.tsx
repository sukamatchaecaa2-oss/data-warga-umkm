import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  CheckCircle2, 
  X, 
  ShieldCheck, 
  Building, 
  QrCode, 
  Clock, 
  Sparkles, 
  Plus, 
  Search,
  ExternalLink,
  Edit3,
  Trash2,
  CheckSquare,
  Square,
  AlertTriangle,
  Check,
  Share2,
  Calculator
} from 'lucide-react';
import { Warga, Umkm, LayananSurat, User, KopSuratConfig, DEFAULT_KOP_SURAT } from '../types';
import { generateSkuPdf } from '../utils/pdfGenerator';
import { formatDateIndo, maskNik } from '../utils/masking';
import { exportSuratSkuToCsv } from '../utils/csvExporter';
import { openSafeExternalUrl } from '../utils/security';
import { KopSuratEditorModal } from './KopSuratEditorModal';
import { SkuVerificationModal } from './SkuVerificationModal';
import { SimulasiKurModal } from './SimulasiKurModal';
import confetti from 'canvas-confetti';

interface SkuGeneratorModalProps {
  wargaList: Warga[];
  umkmList: Umkm[];
  suratList: LayananSurat[];
  onSaveSurat: (surat: LayananSurat) => void;
  onUpdateSuratStatus: (id: string, status: 'Disetujui' | 'Ditolak') => void;
  onDeleteSurat?: (id: string) => void;
  onDeleteMultipleSurat?: (ids: string[]) => void;
  currentUser: User;
  initialSelectedUmkm?: Umkm | null;
  initialSelectedWarga?: Warga | null;
  kopSurat?: KopSuratConfig;
  onSaveKopSurat?: (config: KopSuratConfig) => void;
}

export const SkuGeneratorModal: React.FC<SkuGeneratorModalProps> = ({
  wargaList,
  umkmList,
  suratList,
  onSaveSurat,
  onUpdateSuratStatus,
  onDeleteSurat,
  onDeleteMultipleSurat,
  currentUser,
  initialSelectedUmkm,
  initialSelectedWarga,
  kopSurat: propKopSurat,
  onSaveKopSurat,
}) => {
  const [activeView, setActiveView] = useState<'list' | 'create'>('list');
  const [selectedSuratForPreview, setSelectedSuratForPreview] = useState<LayananSurat | null>(
    suratList[0] || null
  );

  // Kop Surat Configuration State & Persistence
  const [localKopSurat, setLocalKopSurat] = useState<KopSuratConfig>(() => {
    if (propKopSurat) return propKopSurat;
    const saved = localStorage.getItem('si_warga_kop_surat');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return DEFAULT_KOP_SURAT;
  });
  const [isKopEditorOpen, setIsKopEditorOpen] = useState(false);

  const currentKopSurat = propKopSurat || localKopSurat;

  const handleSaveKopConfig = (newConfig: KopSuratConfig) => {
    setLocalKopSurat(newConfig);
    localStorage.setItem('si_warga_kop_surat', JSON.stringify(newConfig));
    if (onSaveKopSurat) {
      onSaveKopSurat(newConfig);
    }
  };

  // Multi-selection state
  const [selectedSuratIds, setSelectedSuratIds] = useState<string[]>([]);
  const [isMultiDeleteModalOpen, setIsMultiDeleteModalOpen] = useState(false);
  const [suratToDelete, setSuratToDelete] = useState<LayananSurat | null>(null);
  const [editingSurat, setEditingSurat] = useState<LayananSurat | null>(null);

  // Edit form state
  const [editNomorSurat, setEditNomorSurat] = useState('');
  const [editNamaUsaha, setEditNamaUsaha] = useState('');
  const [editKeperluan, setEditKeperluan] = useState('');
  const [editStatus, setEditStatus] = useState<'Menunggu Persetujuan' | 'Disetujui' | 'Ditolak'>('Menunggu Persetujuan');

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [isKurModalOpen, setIsKurModalOpen] = useState(false);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const handleExportCsv = () => {
    if (suratList.length === 0) {
      showToast('Tidak ada berkas SKU untuk diekspor.', 'info');
      return;
    }
    exportSuratSkuToCsv(suratList);
    showToast(`Berhasil mengekspor ${suratList.length} berkas SKU ke CSV!`);
  };

  const handleShareToWhatsApp = (surat: LayananSurat) => {
    const text = encodeURIComponent(
      `*STATUS SURAT KETERANGAN USAHA (SKU) DESA SUKAMAJU*\n\n` +
      `Nomor Surat: ${surat.nomorSurat}\n` +
      `Nama Usaha: ${surat.namaUsaha}\n` +
      `Pemohon: ${surat.namaPemohon}\n` +
      `Status: ${surat.status}\n` +
      `Keperluan: ${surat.tujuanKeperluan}\n` +
      `Token QR: ${surat.qrCodeToken}\n\n` +
      `Pengecekan keaslian: https://sukamaju.desa.id/verifikasi?token=${surat.qrCodeToken}`
    );
    openSafeExternalUrl(`https://api.whatsapp.com/send?text=${text}`);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedSuratIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedSuratIds.length === suratList.length) {
      setSelectedSuratIds([]);
    } else {
      setSelectedSuratIds(suratList.map((s) => s.id));
    }
  };

  const handleOpenEdit = (surat: LayananSurat) => {
    setEditingSurat(surat);
    setEditNomorSurat(surat.nomorSurat);
    setEditNamaUsaha(surat.namaUsaha || '');
    setEditKeperluan(surat.tujuanKeperluan);
    setEditStatus(surat.status);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSurat) return;
    const updated: LayananSurat = {
      ...editingSurat,
      nomorSurat: editNomorSurat.trim(),
      namaUsaha: editNamaUsaha.trim(),
      tujuanKeperluan: editKeperluan.trim(),
      status: editStatus,
      tanggalPenerbitan: editStatus === 'Disetujui' && !editingSurat.tanggalPenerbitan ? new Date().toISOString().split('T')[0] : editingSurat.tanggalPenerbitan,
    };
    onSaveSurat(updated);
    if (selectedSuratForPreview?.id === updated.id) {
      setSelectedSuratForPreview(updated);
    }
    setEditingSurat(null);
    showToast(`Dokumen SKU "${updated.nomorSurat}" berhasil diperbarui!`);
  };

  const handleConfirmSingleDelete = () => {
    if (!suratToDelete) return;
    const id = suratToDelete.id;
    if (onDeleteSurat) {
      onDeleteSurat(id);
    }
    setSelectedSuratIds((prev) => prev.filter((item) => item !== id));
    if (selectedSuratForPreview?.id === id) {
      const remaining = suratList.filter((s) => s.id !== id);
      setSelectedSuratForPreview(remaining[0] || null);
    }
    setSuratToDelete(null);
    showToast(`Dokumen SKU berhasil dihapus.`);
  };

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
    const remaining = suratList.filter((s) => !selectedSuratIds.includes(s.id));
    setSelectedSuratForPreview(remaining[0] || null);
    showToast(`${count} berkas SKU berhasil dihapus secara massal.`);
  };

  // Form State for new SKU
  const defaultWarga = initialSelectedWarga || wargaList[0];
  const defaultUmkm = initialSelectedUmkm || umkmList.find((u) => u.nikPemilik === defaultWarga?.nik) || umkmList[0];

  const [selectedWargaId, setSelectedWargaId] = useState<string>(defaultWarga?.id || '');
  const [selectedUmkmId, setSelectedUmkmId] = useState<string>(defaultUmkm?.id || '');
  const [keperluan, setKeperluan] = useState('Persyaratan Pengajuan KUR Mikro Perbankan / Bantuan Legalitas');
  const [nomorSurat, setNomorSurat] = useState(`510/0${suratList.length + 43}/Pem-DS/IX/2026`);

  // Matched objects
  const currentSelectedWarga = wargaList.find((w) => w.id === selectedWargaId) || defaultWarga;
  const currentSelectedUmkm = umkmList.find((u) => u.id === selectedUmkmId) || defaultUmkm;

  // Filter UMKM owned by selected citizen if possible
  const availableUmkmForCitizen = umkmList.filter((u) => u.nikPemilik === currentSelectedWarga?.nik);

  const handleWargaChange = (wargaId: string) => {
    setSelectedWargaId(wargaId);
    const chosenW = wargaList.find((w) => w.id === wargaId);
    if (chosenW) {
      const citizenUmkm = umkmList.find((u) => u.nikPemilik === chosenW.nik);
      if (citizenUmkm) {
        setSelectedUmkmId(citizenUmkm.id);
      }
    }
  };

  const handleCreateSkuSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSelectedWarga || !currentSelectedUmkm) {
      showToast('Mohon pilih data Warga Pemohon dan UMKM yang bersangkutan.', 'error');
      return;
    }

    const newSurat: LayananSurat = {
      id: `srt_${Date.now()}`,
      nomorSurat,
      jenisSurat: 'Surat Keterangan Usaha (SKU)',
      nikPemohon: currentSelectedWarga.nik,
      namaPemohon: currentSelectedWarga.namaLengkap,
      umkmId: currentSelectedUmkm.id,
      namaUsaha: currentSelectedUmkm.namaUsaha,
      tujuanKeperluan: keperluan,
      tanggalPengajuan: new Date().toISOString().split('T')[0],
      tanggalPenerbitan: currentUser.role === 'super_admin' ? new Date().toISOString().split('T')[0] : undefined,
      status: currentUser.role === 'super_admin' ? 'Disetujui' : 'Menunggu Persetujuan',
      pejabatPenandatangan: {
        nama: currentKopSurat.namaPejabat || 'Drs. H. Mulyadi, M.Si',
        jabatan: currentKopSurat.jabatanPejabat || 'Kepala Desa Sukamaju',
        nip: currentKopSurat.nipPejabat || '19750815 199803 1 002',
      },
      qrCodeToken: `VERIF-SKU-2026-${Math.floor(100 + Math.random() * 900)}-SMJ`,
    };

    onSaveSurat(newSurat);
    setSelectedSuratForPreview(newSurat);
    setActiveView('list');

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch {}
  };

  const handleDownloadPdf = (surat: LayananSurat) => {
    const warga = wargaList.find((w) => w.nik === surat.nikPemohon) || wargaList[0];
    const umkm = (surat.umkmId ? umkmList.find((u) => u.id === surat.umkmId) : null) ||
      umkmList.find((u) => u.nikPemilik === surat.nikPemohon) ||
      umkmList[0];

    if (!warga || !umkm) {
      showToast('Data warga atau UMKM tidak ditemukan.', 'error');
      return;
    }

    const desaClean = currentKopSurat.desa.replace(/KANTOR (KEPALA )?DESA /i, '').trim() || 'Sukamaju';
    const kecClean = currentKopSurat.kecamatan.replace(/KECAMATAN /i, '').trim() || 'Cilaku';
    const kabClean = currentKopSurat.pemerintahDaerah.replace(/PEMERINTAH (KABUPATEN|KOTA) /i, '').trim() || 'Cianjur';

    generateSkuPdf({
      nomorSurat: surat.nomorSurat,
      warga,
      umkm,
      keperluan: surat.tujuanKeperluan,
      tanggalSurat: surat.tanggalPenerbitan || surat.tanggalPengajuan,
      pejabatNama: currentKopSurat.namaPejabat || surat.pejabatPenandatangan?.nama || 'Drs. H. Mulyadi, M.Si',
      pejabatJabatan: currentKopSurat.jabatanPejabat || surat.pejabatPenandatangan?.jabatan || 'Kepala Desa Sukamaju',
      pejabatNip: currentKopSurat.nipPejabat || surat.pejabatPenandatangan?.nip || '19750815 199803 1 002',
      desaNama: desaClean,
      kecamatanNama: kecClean,
      kabupatenNama: kabClean,
      kopSurat: currentKopSurat,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Layanan & Generator Surat Keterangan Usaha (SKU)</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
              Dokumen Resmi Desa
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Penerbitan SKU otomatis berbasis basis data kependudukan dan UMKM dengan Kop Surat Pemerintah Desa, TTE, dan QR Code verifikasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Cek Keaslian SKU Button */}
          <button
            onClick={() => setIsVerificationModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-850 border border-emerald-200/80 transition cursor-pointer shadow-2xs"
            title="Cek keaslian dokumen SKU melalui Token QR"
          >
            <ShieldCheck size={15} className="text-emerald-700" />
            <span>Cek Keaslian SKU</span>
          </button>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer shadow-2xs"
            title="Ekspor seluruh berkas SKU ke CSV"
          >
            <Download size={15} className="text-slate-600" />
            <span>Ekspor CSV</span>
          </button>

          {/* Simulasi KUR Button */}
          <button
            onClick={() => setIsKurModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200/80 transition cursor-pointer shadow-2xs"
            title="Kalkulator & Simulasi Pinjaman KUR Mikro Perbankan"
          >
            <Calculator size={15} className="text-blue-700" />
            <span>Simulasi KUR</span>
          </button>

          {/* Edit Kop Surat Button */}
          <button
            onClick={() => setIsKopEditorOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 transition cursor-pointer shadow-2xs"
            title="Edit Kop Surat Resmi, Nama Desa, Alamat, dan Pejabat Penandatangan"
          >
            <Edit3 size={15} className="text-amber-700" />
            <span>Edit Kop Surat</span>
          </button>

          <button
            onClick={() => setActiveView(activeView === 'list' ? 'create' : 'list')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 shadow-sm transition cursor-pointer"
          >
            {activeView === 'list' ? (
              <>
                <Plus size={16} />
                <span>Buat Pengajuan SKU Baru</span>
              </>
            ) : (
              <span>Kembali ke Daftar Surat</span>
            )}
          </button>
        </div>
      </div>

      {activeView === 'create' ? (
        /* Form View: Create New SKU */
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-3xl mx-auto space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Formulir Penerbitan Surat Keterangan Usaha (SKU)</h2>
            <p className="text-xs text-slate-500">
              Pilih data warga pemohon dan unit UMKM yang telah terdaftar di database desa
            </p>
          </div>

          <form onSubmit={handleCreateSkuSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nomor Surat Resmi *
                </label>
                <input
                  type="text"
                  required
                  value={nomorSurat}
                  onChange={(e) => setNomorSurat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Warga Pemohon (NIK Terdaftar) *
                </label>
                <select
                  value={selectedWargaId}
                  onChange={(e) => handleWargaChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-emerald-500"
                >
                  {wargaList.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.namaLengkap} — NIK: {maskNik(w.nik, false)} ({w.dusun})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Usaha / UMKM Terdaftar *
                </label>
                <select
                  value={selectedUmkmId}
                  onChange={(e) => setSelectedUmkmId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-emerald-500"
                >
                  {umkmList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.namaUsaha} — {u.kategori} (Pemilik: {u.namaPemilik})
                    </option>
                  ))}
                </select>
                {availableUmkmForCitizen.length > 0 ? (
                  <p className="text-[11px] text-emerald-700 mt-1">
                    ✓ Warga ini memiliki {availableUmkmForCitizen.length} usaha terverifikasi di database.
                  </p>
                ) : (
                  <p className="text-[11px] text-amber-700 mt-1">
                    ⚠️ Warga ini belum memiliki UMKM spesifik di database. Anda dapat memilih dari daftar UMKM atau mendaftarkan usaha baru terlebih dahulu.
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Keperluan / Peruntukan Dokumen SKU *
                </label>
                <input
                  type="text"
                  required
                  value={keperluan}
                  onChange={(e) => setKeperluan(e.target.value)}
                  placeholder="Contoh: Persyaratan Pengajuan KUR Mikro BRI / Kelengkapan Bantuan Modal Dinas"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Pejabat Penandatangan */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <span className="font-bold text-slate-700 block">Pejabat yang Bertanda Tangan:</span>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-slate-600 gap-2">
                <div>
                  <div className="font-bold text-slate-900">Drs. H. Mulyadi, M.Si</div>
                  <div className="text-[11px]">Kepala Desa Sukamaju (NIP: 19750815 199803 1 002)</div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                  Tanda Tangan Elektronik & Cap Resmi Aktif
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveView('list')}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 shadow-md shadow-emerald-600/30 transition flex items-center gap-1.5"
              >
                <Sparkles size={15} />
                <span>Terbitkan & Siapkan Dokumen</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* List & Preview View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Table / List of SKU Requests (5 Cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="cursor-pointer text-slate-500 hover:text-emerald-700"
                  title="Pilih Semua / Batal"
                >
                  {selectedSuratIds.length > 0 && selectedSuratIds.length === suratList.length ? (
                    <CheckSquare size={16} className="text-emerald-600" />
                  ) : (
                    <Square size={16} />
                  )}
                </button>
                <h2 className="text-sm font-bold text-slate-900">Riwayat & Permohonan SKU</h2>
              </div>
              <div className="flex items-center gap-2">
                {selectedSuratIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsMultiDeleteModalOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Trash2 size={12} />
                    <span>Hapus ({selectedSuratIds.length})</span>
                  </button>
                )}
                <span className="text-xs font-bold text-slate-500">{suratList.length} Berkas</span>
              </div>
            </div>

            <div className="space-y-3">
              {suratList.map((surat) => {
                const isSelected = selectedSuratForPreview?.id === surat.id;
                const isChecked = selectedSuratIds.includes(surat.id);

                return (
                  <div
                    key={surat.id}
                    onClick={() => setSelectedSuratForPreview(surat)}
                    className={`p-3.5 rounded-xl border transition cursor-pointer relative group ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/50 shadow-xs ring-1 ring-emerald-500'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSelect(surat.id);
                          }}
                          className={`w-4 h-4 rounded flex items-center justify-center transition cursor-pointer ${
                            isChecked
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-slate-300 text-slate-400 hover:border-emerald-500'
                          }`}
                        >
                          {isChecked ? <Check size={11} strokeWidth={3} /> : null}
                        </button>
                        <span className="font-mono font-bold text-slate-700">{surat.nomorSurat}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          surat.status === 'Disetujui' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {surat.status}
                        </span>

                        {/* Quick action buttons */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEdit(surat);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                          title="Edit berkas SKU"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSuratToDelete(surat);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Hapus berkas SKU"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="font-extrabold text-sm text-slate-900 line-clamp-1">{surat.namaUsaha}</div>
                    <div className="text-xs text-slate-600 mt-0.5">Pemohon: <b>{surat.namaPemohon}</b></div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">{surat.tujuanKeperluan}</div>

                    <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Diajukan: {formatDateIndo(surat.tanggalPengajuan)}</span>
                      <span className="text-emerald-700 font-bold">Lihat Format Surat →</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Document Preview & Actions (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {selectedSuratForPreview ? (
              (() => {
                const s = selectedSuratForPreview;
                const warga = wargaList.find((w) => w.nik === s.nikPemohon);
                const umkm = umkmList.find((u) => u.id === s.umkmId);

                return (
                  <div className="space-y-4">
                    {/* Top Action Bar for current document */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs text-slate-400 block">Surat Aktif:</span>
                        <span className="font-bold text-sm text-slate-900 font-mono">{s.nomorSurat}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Edit Data SKU Button */}
                        <button
                          onClick={() => handleOpenEdit(s)}
                          className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                          title="Edit rincian data permohonan SKU"
                        >
                          <Edit3 size={14} className="text-blue-700" />
                          <span>Edit SKU</span>
                        </button>

                        {/* Hapus SKU Button */}
                        <button
                          onClick={() => setSuratToDelete(s)}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                          title="Hapus dokumen SKU ini"
                        >
                          <Trash2 size={14} className="text-rose-700" />
                          <span>Hapus</span>
                        </button>

                        {/* Kirim WA Button */}
                        <button
                          onClick={() => handleShareToWhatsApp(s)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                          title="Bagikan rincian dokumen ke WhatsApp pemohon"
                        >
                          <Share2 size={14} className="text-emerald-700" />
                          <span>Kirim WA</span>
                        </button>

                        {/* Edit Kop Surat Quick Button */}
                        <button
                          onClick={() => setIsKopEditorOpen(true)}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                          title="Ubah teks dan identitas instansi pada Kop Surat resmi"
                        >
                          <Edit3 size={14} className="text-amber-700" />
                          <span>Edit Kop Surat</span>
                        </button>

                        {currentUser.role === 'super_admin' && s.status === 'Menunggu Persetujuan' && (
                          <button
                            onClick={() => onUpdateSuratStatus(s.id, 'Disetujui')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                          >
                            <CheckCircle2 size={14} /> Setujui & Tanda Tangani
                          </button>
                        )}

                        <button
                          onClick={handlePrint}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                          title="Cetak langsung menggunakan dialog printer browser"
                        >
                          <Printer size={14} />
                          <span>Cetak</span>
                        </button>

                        <button
                          onClick={() => handleDownloadPdf(s)}
                          className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-emerald-600/30 transition cursor-pointer"
                          title="Unduh file dokumen PDF resmi"
                        >
                          <Download size={14} />
                          <span>Unduh PDF Asli</span>
                        </button>
                      </div>
                    </div>

                    {/* Printable Official Indonesian Village Paper Document Canvas */}
                    <div 
                      id="printable-sku" 
                      className="bg-white p-8 sm:p-12 rounded-2xl border border-slate-300 shadow-lg text-slate-900 font-serif leading-relaxed text-xs sm:text-sm print:p-0 print:border-none print:shadow-none"
                    >
                      {/* KOP SURAT PEMDES (Dapat Diedit Secara Interaktif) */}
                      <div 
                        onClick={() => setIsKopEditorOpen(true)}
                        className="relative group text-center space-y-0.5 border-b-4 border-double border-slate-900 pb-3 mb-6 cursor-pointer hover:bg-amber-50/60 p-2.5 rounded-xl transition print:p-0 print:border-b-4 print:hover:bg-transparent"
                        title="Klik untuk mengedit data Kop Surat ini"
                      >
                        {/* Hover Overlay Hint for Screen */}
                        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-600 text-white text-[10px] font-bold shadow-xs print:hidden">
                          <Edit3 size={11} /> Edit Kop Surat
                        </div>

                        <div className="text-xs font-bold tracking-wider text-slate-800 uppercase">
                          {currentKopSurat.pemerintahDaerah}
                        </div>
                        <div className="text-xs font-bold tracking-wider text-slate-800 uppercase">
                          {currentKopSurat.kecamatan}
                        </div>
                        <div className="text-base sm:text-lg font-black tracking-wide text-slate-950 uppercase pt-0.5">
                          {currentKopSurat.desa}
                        </div>
                        <div className="text-[11px] font-sans text-slate-600 pt-0.5">
                          {currentKopSurat.alamat}
                        </div>
                        {currentKopSurat.kontak && (
                          <div className="text-[10px] font-sans text-slate-500">
                            {currentKopSurat.kontak}
                          </div>
                        )}
                      </div>

                      {/* JUDUL SURAT */}
                      <div className="text-center my-4">
                        <div className="font-bold underline text-sm sm:text-base tracking-wide uppercase">
                          SURAT KETERANGAN USAHA (SKU)
                        </div>
                        <div className="text-xs font-sans mt-0.5 font-medium text-slate-700">
                          Nomor: {s.nomorSurat}
                        </div>
                      </div>

                      {/* ISI SURAT */}
                      <div className="space-y-4 font-sans text-slate-800 text-xs sm:text-[13px] leading-relaxed">
                        <p>
                          Yang bertanda tangan di bawah ini, Kepala Desa Sukamaju, Kecamatan Cilaku, Kabupaten Cianjur, Provinsi Jawa Barat, menerangkan dengan sesungguhnya bahwa:
                        </p>

                        {/* DATA WARGA */}
                        <div className="pl-4 sm:pl-6 space-y-1.5">
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Nama Lengkap</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7 font-bold text-slate-950">{s.namaPemohon}</span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">NIK</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7 font-mono font-bold text-slate-900">{s.nikPemohon}</span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Tempat, Tgl Lahir</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7">
                              {warga ? `${warga.tempatLahir}, ${formatDateIndo(warga.tanggalLahir)}` : '-'}
                            </span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Jenis Kelamin</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7">
                              {warga?.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                            </span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Pekerjaan</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7">{warga?.pekerjaan || 'Wiraswasta'}</span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Alamat KTP</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7">{warga?.alamat || 'Desa Sukamaju'}, RT {warga?.rt || '01'}/RW {warga?.rw || '01'}</span>
                          </div>
                        </div>

                        <p>
                          Menerangkan dengan sebenarnya bahwa orang tersebut di atas adalah benar-benar penduduk Desa Sukamaju dan berdasarkan catatan lapangan memiliki dan menjalankan kegiatan usaha:
                        </p>

                        {/* DATA UMKM */}
                        <div className="pl-4 sm:pl-6 space-y-1.5">
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Nama Usaha</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7 font-bold text-slate-950">{s.namaUsaha}</span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Bidang / Jenis Usaha</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7">{umkm?.kategori || 'Perdagangan & Jasa'}</span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">NIB (Nomor Usaha)</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7 font-mono">{umkm?.nib || 'Terdaftar dalam basis data Pemdes'}</span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Alamat Tempat Usaha</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7">{umkm?.alamatUsaha || 'Desa Sukamaju'}</span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Tahun Berdiri</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7">Tahun {umkm?.tahunBerdiri || '2021'}</span>
                          </div>
                          <div className="grid grid-cols-12">
                            <span className="col-span-4 text-slate-600">Maksud & Keperluan</span>
                            <span className="col-span-1">:</span>
                            <span className="col-span-7 font-semibold text-slate-900">{s.tujuanKeperluan}</span>
                          </div>
                        </div>

                        <p>
                          Demikian Surat Keterangan Usaha (SKU) ini dibuat dan diberikan kepada yang bersangkutan untuk dapat dipergunakan sebagaimana mestinya.
                        </p>
                      </div>

                      {/* TANDA TANGAN & STEMPEL DIGITAL */}
                      <div className="mt-10 pt-4 flex items-end justify-between text-xs font-sans">
                        {/* QR Code Verifikasi */}
                        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                          <div className="w-16 h-16 bg-white p-1 rounded-lg border border-slate-300 flex items-center justify-center">
                            <QrCode size={52} className="text-slate-800" />
                          </div>
                          <div className="text-[10px] text-slate-600 space-y-0.5">
                            <div className="font-bold text-slate-900">VERIFIKASI DIGITAL</div>
                            <div>Token: {s.qrCodeToken}</div>
                            <div className="text-emerald-700 font-semibold">Tercatat di Database Desa</div>
                          </div>
                        </div>

                        {/* Signature Box */}
                        <div className="text-center space-y-1">
                          <div>
                            {currentKopSurat.desa.replace(/KANTOR (KEPALA )?DESA /i, '').trim() || 'Sukamaju'}, {formatDateIndo(s.tanggalPenerbitan || s.tanggalPengajuan)}
                          </div>
                          <div className="font-bold text-slate-900 uppercase">
                            {currentKopSurat.jabatanPejabat || s.pejabatPenandatangan?.jabatan || 'Kepala Desa Sukamaju'}
                          </div>
                          
                          {/* Stamped Badge */}
                          <div className="py-2">
                            <div className="inline-block px-3 py-1 rounded-md border-2 border-dashed border-blue-600 text-blue-700 text-[10px] font-bold">
                              TERVERIFIKASI ELEKTRONIK
                            </div>
                          </div>

                          <div className="font-bold text-slate-950 underline mt-2">
                            {currentKopSurat.namaPejabat || s.pejabatPenandatangan?.nama || 'Drs. H. Mulyadi, M.Si'}
                          </div>
                          {currentKopSurat.nipPejabat && (
                            <div className="text-[11px] text-slate-500 font-mono">
                              NIP: {currentKopSurat.nipPejabat}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
                <FileText size={40} className="mx-auto mb-2 text-slate-300" />
                <p className="font-bold text-slate-700">Pilih salah satu surat dari daftar di sebelah kiri.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Editor Kop Surat Resmi */}
      <KopSuratEditorModal
        isOpen={isKopEditorOpen}
        onClose={() => setIsKopEditorOpen(false)}
        kopSurat={currentKopSurat}
        onSaveKopSurat={handleSaveKopConfig}
      />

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

      {/* Modal Edit SKU (Admin) */}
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
                    Edit Data Berkas SKU
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Pemohon: {editingSurat.namaPemohon}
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

            <form onSubmit={handleSaveEdit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nomor Surat Resmi *</label>
                <input
                  type="text"
                  required
                  value={editNomorSurat}
                  onChange={(e) => setEditNomorSurat(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Usaha / Usaha Pemohon *</label>
                <input
                  type="text"
                  required
                  value={editNamaUsaha}
                  onChange={(e) => setEditNamaUsaha(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keperluan / Peruntukan Dokumen *</label>
                <textarea
                  rows={3}
                  required
                  value={editKeperluan}
                  onChange={(e) => setEditKeperluan(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Status Dokumen *</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="Menunggu Persetujuan">Menunggu Persetujuan</option>
                  <option value="Disetujui">Disetujui (Diterbitkan)</option>
                  <option value="Ditolak">Ditolak</option>
                </select>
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

      {/* Modal Single Delete (Admin) */}
      {suratToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus Dokumen SKU Ini?
              </h3>
              <p className="text-xs text-slate-500">
                Apakah Anda yakin ingin menghapus berkas surat SKU ini dari sistem desa?
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1 text-left text-xs">
              <div className="font-extrabold text-slate-900">{suratToDelete.namaUsaha}</div>
              <div className="text-slate-600">Pemohon: <b>{suratToDelete.namaPemohon}</b></div>
              <div className="text-[11px] text-slate-400 font-mono pt-1 border-t border-slate-200 mt-1">
                {suratToDelete.nomorSurat}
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

      {/* Modal Multi Delete (Admin) */}
      {isMultiDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus {selectedSuratIds.length} Berkas SKU Sekaligus?
              </h3>
              <p className="text-xs text-slate-500">
                Anda akan menghapus <strong>{selectedSuratIds.length} berkas SKU</strong> secara massal.
              </p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl max-h-48 overflow-y-auto space-y-2">
              {selectedSuratIds.map((id) => {
                const matched = suratList.find((s) => s.id === id);
                if (!matched) return null;
                return (
                  <div key={id} className="text-xs py-1 border-b border-slate-200 last:border-b-0">
                    <div className="font-bold text-slate-900">{matched.namaUsaha}</div>
                    <div className="text-[11px] text-slate-500">{matched.namaPemohon} • {matched.nomorSurat}</div>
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

      {/* Sku Verification Modal */}
      <SkuVerificationModal
        isOpen={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        suratList={suratList}
        kopSurat={currentKopSurat}
      />

      {/* Simulasi KUR Modal */}
      <SimulasiKurModal
        isOpen={isKurModalOpen}
        onClose={() => setIsKurModalOpen(false)}
        userUmkmList={umkmList}
        onApplySkuForLoan={(nominal, tenor, tujuan) => {
          setKeperluan(tujuan);
          setIsKurModalOpen(false);
          setActiveView('create');
          showToast(`Formulir SKU otomatis diisi dengan keperluan KUR nominal Rp ${nominal.toLocaleString('id-ID')} (${tenor} bulan).`, 'info');
        }}
      />
    </div>
  );
};
