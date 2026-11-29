import React, { useState, useMemo, useEffect } from 'react';
import { 
  Store, 
  Search, 
  Plus, 
  Download, 
  FileSpreadsheet,
  FileText, 
  Eye, 
  Edit3, 
  Trash2, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  X, 
  Image, 
  UserCheck, 
  TrendingUp, 
  Users, 
  Building,
  Phone,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Sun,
  Activity,
  Zap,
  Sprout,
  ShieldCheck,
  HeartHandshake,
  Award,
  Layers,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Upload
} from 'lucide-react';
import { Umkm, Warga, User, KategoriUmkm, StatusLegalitas, ProdukUmkm } from '../types';
import { formatRupiah, maskNik } from '../utils/masking';
import { compressImageFile } from '../utils/imageCompressor';
import { sanitizeSafeImageUrl, sanitizeWhatsappDigits } from '../utils/security';

export const PRESET_UMKM_IMAGES = [
  { label: 'Kopi & Kafe', url: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&auto=format&fit=crop&q=80' },
  { label: 'Warung Makan', url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80' },
  { label: 'Kerajinan Anyaman', url: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?w=800&auto=format&fit=crop&q=80' },
  { label: 'Batik & Konveksi', url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80' },
  { label: 'Bengkel Las & Mesin', url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80' },
  { label: 'Madu & Pertanian', url: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&auto=format&fit=crop&q=80' },
];

export const PRESET_PRODUCT_IMAGES = [
  { label: 'Biji Kopi Sangrai', url: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80' },
  { label: 'Kripik & Snack', url: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600&auto=format&fit=crop&q=80' },
  { label: 'Madu Alami', url: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=600&auto=format&fit=crop&q=80' },
  { label: 'Tas Anyaman', url: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?w=600&auto=format&fit=crop&q=80' },
  { label: 'Kain Batik', url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80' },
  { label: 'Minuman Botol', url: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600&auto=format&fit=crop&q=80' },
];
import { exportUmkmToCsv } from '../utils/csvExporter';
import { exportUmkmToExcel } from '../utils/excelExporter';

interface UmkmManagementProps {
  umkmList: Umkm[];
  wargaList: Warga[];
  onSaveUmkm: (umkm: Umkm) => void;
  onDeleteUmkm: (id: string) => void;
  onUpdateVerification: (id: string, status: 'Terverifikasi' | 'Ditolak') => void;
  currentUser: User;
  onOpenGenerateSkuForUmkm: (umkm: Umkm) => void;
  isMaskedNik: boolean;
}

export const UmkmManagement: React.FC<UmkmManagementProps> = ({
  umkmList,
  wargaList,
  onSaveUmkm,
  onDeleteUmkm,
  onUpdateVerification,
  currentUser,
  onOpenGenerateSkuForUmkm,
  isMaskedNik,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterKategori, setFilterKategori] = useState<string>('all');
  const [filterLegalitas, setFilterLegalitas] = useState<string>('all');
  const [filterVerifikasi, setFilterVerifikasi] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const isAdmin = currentUser.role === 'super_admin';
  const canManageUmkm = (u: Umkm) => isAdmin || (Boolean(currentUser.nik) && u.nikPemilik === currentUser.nik);
  const DEFAULT_UMKM_IMG = 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&auto=format&fit=crop&q=80';
  const DEFAULT_PROD_IMG = 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80';

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUmkm, setEditingUmkm] = useState<Umkm | null>(null);
  const [selectedDetailUmkm, setSelectedDetailUmkm] = useState<Umkm | null>(null);
  const [umkmToDelete, setUmkmToDelete] = useState<Umkm | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Multi-step form state (Steps 1 to 4)
  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 4;

  const initialForm = {
    nikPemilik: wargaList[0]?.nik || '',
    namaPemilik: wargaList[0]?.namaLengkap || '',
    namaUsaha: '',
    kategori: 'Kuliner & Makanan' as KategoriUmkm,
    deskripsi: '',
    nib: '',
    statusLegalitas: 'NIB Terverifikasi' as StatusLegalitas,
    tahunBerdiri: 2022,
    omzetBulanan: 10000000,
    jumlahTenagaKerja: 3,
    alamatUsaha: 'Jl. Raya Sukamaju No. 12',
    rt: '01',
    rw: '01',
    dusun: 'Dusun Krajan',
    latitude: -6.5952,
    longitude: 106.8166,
    noWhatsapp: '08123456789',
    instagram: '',
    fotoTempatUrl: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&auto=format&fit=crop&q=80',
    produk: [
      {
        id: 'prd_new_1',
        umkmId: '',
        namaProduk: 'Produk Unggulan 1',
        kategori: 'Olahan Makanan',
        harga: 25000,
        deskripsi: 'Produk kualitas terbaik khas desa',
        fotoUrl: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80',
        isUnggulan: true,
      },
    ] as ProdukUmkm[],
  };

  const [formData, setFormData] = useState(initialForm);

  // Categories list
  const kategoriList: KategoriUmkm[] = [
    'Kuliner & Makanan',
    'Fashion & Konveksi',
    'Kriya & Kerajinan',
    'Pertanian & Peternakan',
    'Jasa & Bengkel',
    'Perdagangan & Kelontong',
    'Digital & Percetakan',
  ];

  // Filtered UMKM
  const filteredUmkm = useMemo(() => {
    return umkmList.filter((u) => {
      const matchSearch =
        u.namaUsaha.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.namaPemilik.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.dusun.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.nib && u.nib.includes(searchTerm));

      const matchKategori = filterKategori === 'all' || u.kategori === filterKategori;
      const matchLegalitas = filterLegalitas === 'all' || u.statusLegalitas === filterLegalitas;
      const matchVerifikasi = filterVerifikasi === 'all' || u.statusVerifikasi === filterVerifikasi;

      return matchSearch && matchKategori && matchLegalitas && matchVerifikasi;
    });
  }, [umkmList, searchTerm, filterKategori, filterLegalitas, filterVerifikasi]);

  // Pagination State & Controls
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  // Reset pagination saat filter atau mode tampilan berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterKategori, filterLegalitas, filterVerifikasi, rowsPerPage, viewMode]);

  // Pagination calculations
  const totalItems = filteredUmkm.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const paginatedUmkm = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredUmkm.slice(start, start + rowsPerPage);
  }, [filteredUmkm, currentPage, rowsPerPage]);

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

  // Handle owner change in Step 1
  const handleOwnerNikChange = (nik: string) => {
    const matched = wargaList.find((w) => w.nik === nik);
    if (matched) {
      setFormData({
        ...formData,
        nikPemilik: matched.nik,
        namaPemilik: matched.namaLengkap,
        alamatUsaha: `${matched.alamat}`,
        rt: matched.rt,
        rw: matched.rw,
        dusun: matched.dusun,
        noWhatsapp: matched.noHp || formData.noWhatsapp,
      });
    } else {
      setFormData({ ...formData, nikPemilik: nik });
    }
  };

  const handleOpenAdd = () => {
    setEditingUmkm(null);
    setFormData(initialForm);
    setCurrentStep(1);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (umkm: Umkm) => {
    setEditingUmkm(umkm);
    setFormData({
      nikPemilik: umkm.nikPemilik,
      namaPemilik: umkm.namaPemilik,
      namaUsaha: umkm.namaUsaha,
      kategori: umkm.kategori,
      deskripsi: umkm.deskripsi,
      nib: umkm.nib || '',
      statusLegalitas: umkm.statusLegalitas,
      tahunBerdiri: umkm.tahunBerdiri,
      omzetBulanan: umkm.omzetBulanan,
      jumlahTenagaKerja: umkm.jumlahTenagaKerja,
      alamatUsaha: umkm.alamatUsaha,
      rt: umkm.rt,
      rw: umkm.rw,
      dusun: umkm.dusun,
      latitude: umkm.latitude,
      longitude: umkm.longitude,
      noWhatsapp: umkm.noWhatsapp,
      instagram: umkm.instagram || '',
      fotoTempatUrl: umkm.fotoTempatUrl,
      produk: umkm.produk || [],
    });
    setCurrentStep(1);
    setIsModalOpen(true);
  };

  const handleSubmitUmkm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.namaUsaha || !formData.nikPemilik || !formData.namaPemilik) {
      setToastMessage('Mohon lengkapi Nama Usaha dan Data Pemilik Warga.');
      setTimeout(() => setToastMessage(null), 4000);
      return;
    }

    const sanitizedProduk = (formData.produk || []).map((p) => ({
      ...p,
      fotoUrl: sanitizeSafeImageUrl(p.fotoUrl, DEFAULT_PROD_IMG),
    }));

    const savedRecord: Umkm = {
      id: editingUmkm ? editingUmkm.id : `umkm_${Date.now()}`,
      ...formData,
      fotoTempatUrl: sanitizeSafeImageUrl(formData.fotoTempatUrl, DEFAULT_UMKM_IMG),
      produk: sanitizedProduk,
      statusVerifikasi: editingUmkm ? editingUmkm.statusVerifikasi : 'Terverifikasi',
      skuStatus: editingUmkm ? editingUmkm.skuStatus : 'Belum Diajukan',
      createdAt: editingUmkm ? editingUmkm.createdAt : new Date().toISOString().split('T')[0],
    };

    onSaveUmkm(savedRecord);
    setIsModalOpen(false);
    setToastMessage(
      editingUmkm
        ? `Perubahan usaha "${savedRecord.namaUsaha}" dan foto produk berhasil disimpan!`
        : `UMKM "${savedRecord.namaUsaha}" berhasil didaftarkan!`
    );
    setTimeout(() => setToastMessage(null), 4000);
  };

  // State & Handlers for Editing Products inside Detail Modal
  const [editingProductInDetail, setEditingProductInDetail] = useState<{ product: ProdukUmkm; umkm: Umkm } | null>(null);
  const [isAddingProductInDetail, setIsAddingProductInDetail] = useState(false);
  const [productForm, setProductForm] = useState<ProdukUmkm>({
    id: '',
    umkmId: '',
    namaProduk: '',
    kategori: 'Kuliner & Makanan',
    harga: 25000,
    deskripsi: '',
    fotoUrl: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80',
    isUnggulan: true
  });

  const handleImageFilePick = async (file: File, callback: (base64Url: string) => void) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 800, 800, 0.82);
      callback(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          callback(e.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenEditProductInDetail = (product: ProdukUmkm, umkm: Umkm) => {
    setEditingProductInDetail({ product, umkm });
    setProductForm({ ...product });
  };

  const handleOpenAddProductInDetail = (umkm: Umkm) => {
    setIsAddingProductInDetail(true);
    setProductForm({
      id: `prd_${Date.now()}`,
      umkmId: umkm.id,
      namaProduk: '',
      kategori: umkm.kategori || 'Kuliner & Makanan',
      harga: 25000,
      deskripsi: '',
      fotoUrl: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80',
      isUnggulan: true,
    });
  };

  const handleSaveProductInDetail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetailUmkm || !productForm.namaProduk.trim()) return;
    if (!canManageUmkm(selectedDetailUmkm)) return;

    const sanitizedProd: ProdukUmkm = {
      ...productForm,
      fotoUrl: sanitizeSafeImageUrl(productForm.fotoUrl, DEFAULT_PROD_IMG),
    };

    let updatedProducts: ProdukUmkm[];
    if (editingProductInDetail) {
      updatedProducts = (selectedDetailUmkm.produk || []).map((p) =>
        p.id === sanitizedProd.id ? sanitizedProd : p
      );
    } else {
      updatedProducts = [{ ...sanitizedProd, id: sanitizedProd.id || `prd_${Date.now()}` }, ...(selectedDetailUmkm.produk || [])];
    }

    const updatedUmkm: Umkm = {
      ...selectedDetailUmkm,
      produk: updatedProducts
    };

    onSaveUmkm(updatedUmkm);
    setSelectedDetailUmkm(updatedUmkm);
    setEditingProductInDetail(null);
    setIsAddingProductInDetail(false);
    setToastMessage(`Produk usaha "${updatedUmkm.namaUsaha}" berhasil diperbarui!`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleDeleteProductInDetail = (productId: string) => {
    if (!selectedDetailUmkm) return;
    const updatedUmkm: Umkm = {
      ...selectedDetailUmkm,
      produk: (selectedDetailUmkm.produk || []).filter((p) => p.id !== productId)
    };
    onSaveUmkm(updatedUmkm);
    setSelectedDetailUmkm(updatedUmkm);
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Pendataan & Manajemen UMKM Desa</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800">
              {filteredUmkm.length} Usaha Terdaftar
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Form pendaftaran multi-step terintegrasi NIK, pelacakan legalitas NIB, dan penerbitan Surat Keterangan Usaha (SKU).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                viewMode === 'grid' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500'
              }`}
            >
              Galeri Grid
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                viewMode === 'table' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500'
              }`}
            >
              Tabel Detail
            </button>
          </div>

          <button
            onClick={() => exportUmkmToExcel(filteredUmkm)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 shadow-sm shadow-emerald-600/25 transition cursor-pointer"
            title="Unduh data UMKM dalam format Microsoft Excel"
          >
            <FileSpreadsheet size={15} />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <button
            onClick={() => exportUmkmToCsv(filteredUmkm)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
          >
            <Download size={14} />
            <span>CSV</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 shadow-sm transition cursor-pointer"
          >
            <Plus size={16} />
            <span>Registrasi UMKM Baru</span>
          </button>
        </div>
      </div>

      {/* Edukasi & Deskripsi Fitur Kelola UMKM (3 Kalimat untuk Perangkat Desa) */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50/70 to-white p-4.5 rounded-2xl border border-emerald-200/80 shadow-2xs flex items-start gap-3.5">
        <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0 shadow-xs mt-0.5">
          <Store size={18} />
        </div>
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
              Pedoman Fitur: Kelola UMKM Desa
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-200/80 text-emerald-900">
              Pemberdayaan Ekonomi
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            Sistem Kelola UMKM memudahkan perangkat desa mendata dan memantau seluruh usaha warga secara digital tanpa perlu tumpukan berkas manual. Informasi jenis usaha, jumlah tenaga kerja, hingga omzet tersaji rapi dan otomatis diperbarui setiap saat. Dengan data ini, desa dapat menyalurkan bantuan modal dan program pembinaan tepat sasaran untuk memajukan ekonomi warga.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari Nama Usaha, Nama Pemilik, NIB, atau Lokasi Dusun..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            {/* Kategori Filter */}
            <select
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Semua Kategori</option>
              {kategoriList.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            {/* Legalitas Filter */}
            <select
              value={filterLegalitas}
              onChange={(e) => setFilterLegalitas(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Semua Legalitas</option>
              <option value="NIB Terverifikasi">NIB Terverifikasi</option>
              <option value="Dalam Proses">Dalam Proses</option>
              <option value="Surat Keterangan Desa">Surat Keterangan Desa</option>
              <option value="Belum Ada Legalitas">Belum Ada Legalitas</option>
            </select>

            {/* Verifikasi Filter */}
            <select
              value={filterVerifikasi}
              onChange={(e) => setFilterVerifikasi(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Semua Status Verifikasi</option>
              <option value="Terverifikasi">Terverifikasi</option>
              <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredUmkm.length === 0 ? (
            <div className="col-span-full bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
              <Store size={40} className="mx-auto mb-2 text-slate-300" />
              <p className="font-bold text-slate-700">Tidak ada UMKM yang sesuai dengan filter.</p>
              <p className="text-xs text-slate-400">Periksa kembali kata kunci atau reset filter pencarian.</p>
            </div>
          ) : (
            paginatedUmkm.map((umkm) => (
              <div
                key={umkm.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <img
                      src={sanitizeSafeImageUrl(umkm.fotoTempatUrl, DEFAULT_UMKM_IMG)}
                      alt={umkm.namaUsaha}
                      className="w-full h-full object-cover hover:scale-105 transition duration-500"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-900/80 text-white backdrop-blur-xs">
                        {umkm.kategori}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                        umkm.statusVerifikasi === 'Terverifikasi'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}>
                        {umkm.statusVerifikasi}
                      </span>
                    </div>

                    <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] text-white/95 font-medium drop-shadow-md">
                      <span className="flex items-center gap-1">
                        <MapPin size={12} className="text-emerald-400" /> {umkm.dusun} (RT {umkm.rt}/RW {umkm.rw})
                      </span>
                      <span>Berdiri {umkm.tahunBerdiri}</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900 line-clamp-1">{umkm.namaUsaha}</h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1">{umkm.deskripsi}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Pemilik (NIK Terdaftar):</span>
                        <span className="font-bold text-slate-800">{umkm.namaPemilik}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Legalitas / NIB:</span>
                        <span className="font-semibold text-teal-700">
                          {umkm.nib || 'Surat Desa'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        <span className="text-slate-500">Estimasi Omzet:</span>
                        <span className="font-extrabold text-emerald-700">{formatRupiah(umkm.omzetBulanan)}/bln</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Serapan Kerja:</span>
                        <span className="font-bold text-slate-800">{umkm.jumlahTenagaKerja} Orang</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedDetailUmkm(umkm)}
                      className="py-2 text-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                    >
                      Detail Usaha
                    </button>
                    <button
                      onClick={() => onOpenGenerateSkuForUmkm(umkm)}
                      className="py-2 text-center rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center gap-1 border border-amber-200 transition cursor-pointer"
                      title="Terbitkan Surat Keterangan Usaha (SKU)"
                    >
                      <FileText size={13} />
                      <span>Cetak SKU</span>
                    </button>
                  </div>

                  {currentUser.role === 'super_admin' && (
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      {umkm.statusVerifikasi !== 'Terverifikasi' ? (
                        <button
                          onClick={() => onUpdateVerification(umkm.id, 'Terverifikasi')}
                          className="text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 size={13} /> Setujui Verifikasi
                        </button>
                      ) : (
                        <span className="text-emerald-700 font-medium flex items-center gap-1 text-[11px]">
                          <CheckCircle2 size={12} /> Terverifikasi Desa
                        </span>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(umkm)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                          title="Edit Data UMKM"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => setUmkmToDelete(umkm)}
                          className="p-1.5 rounded-lg text-red-400 hover:text-red-600 cursor-pointer"
                          title="Hapus Data UMKM"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[1020px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4 min-w-[200px] whitespace-nowrap">Nama Usaha & Kategori</th>
                  <th className="py-3.5 px-4 min-w-[180px] whitespace-nowrap">Nama Pemilik</th>
                  <th className="py-3.5 px-4 min-w-[140px] whitespace-nowrap">Legalitas & NIB</th>
                  <th className="py-3.5 px-4 min-w-[130px] whitespace-nowrap">Omzet / Bln</th>
                  <th className="py-3.5 px-4 min-w-[110px] whitespace-nowrap">Tenaga Kerja</th>
                  <th className="py-3.5 px-4 min-w-[150px] whitespace-nowrap">Lokasi (Dusun/RT)</th>
                  <th className="py-3.5 px-4 min-w-[120px] text-center whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 min-w-[140px] text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedUmkm.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <Store size={36} className="mx-auto mb-2 text-slate-300" />
                      <p className="font-bold text-slate-700">Tidak ada data UMKM yang cocok dengan filter.</p>
                      <p className="text-xs text-slate-400 mt-0.5">Silakan reset filter atau gunakan kata kunci lain.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedUmkm.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{u.namaUsaha}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{u.kategori}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{u.namaPemilik}</div>
                        <div className="font-mono text-[10px] text-slate-400 mt-0.5">NIK: {maskNik(u.nikPemilik, isMaskedNik)}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-700">{u.nib || '-'}</div>
                        <div className="text-[10px] text-teal-700 font-bold mt-0.5">{u.statusLegalitas}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-700 whitespace-nowrap">
                        {formatRupiah(u.omzetBulanan)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800 whitespace-nowrap">
                        {u.jumlahTenagaKerja} Orang
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800">{u.dusun}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">RT {u.rt} / RW {u.rw}</div>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          u.statusVerifikasi === 'Terverifikasi'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {u.statusVerifikasi}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedDetailUmkm(u)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                            title="Lihat Detail"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => onOpenGenerateSkuForUmkm(u)}
                            className="p-1.5 rounded-lg text-amber-600 hover:text-amber-800 hover:bg-amber-50 transition"
                            title="Terbitkan Surat Keterangan Usaha (SKU)"
                          >
                            <FileText size={15} />
                          </button>
                          {currentUser.role === 'super_admin' && (
                            <>
                              <button
                                onClick={() => handleOpenEdit(u)}
                                className="p-1.5 rounded-lg text-blue-600 hover:text-blue-800 hover:bg-blue-50 transition cursor-pointer"
                                title="Edit Data UMKM"
                              >
                                <Edit3 size={15} />
                              </button>
                              <button
                                onClick={() => setUmkmToDelete(u)}
                                className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
                                title="Hapus Data UMKM"
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Bar UMKM */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Info Total Data */}
        <div className="text-xs text-slate-500 text-center md:text-left">
          Menampilkan <span className="font-bold text-slate-900">{startItem}</span> - <span className="font-bold text-slate-900">{endItem}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> unit usaha
          {searchTerm && <span className="text-slate-400"> (difilter dari {umkmList.length} total)</span>}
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

      {/* Modal Detail UMKM */}
      {selectedDetailUmkm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedDetailUmkm.namaUsaha}</h3>
                <p className="text-xs text-slate-500">Katalog & Rincian Legalitas Usaha Desa</p>
              </div>
              <button
                onClick={() => setSelectedDetailUmkm(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="py-4 space-y-5">
              <div className="h-64 rounded-xl overflow-hidden bg-slate-100 relative group">
                <img
                  src={sanitizeSafeImageUrl(selectedDetailUmkm.fotoTempatUrl, DEFAULT_UMKM_IMG)}
                  alt={selectedDetailUmkm.namaUsaha}
                  className="w-full h-full object-cover"
                />
                {canManageUmkm(selectedDetailUmkm) && (
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedDetailUmkm;
                        setSelectedDetailUmkm(null);
                        handleOpenEdit(target);
                        setCurrentStep(3);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-slate-800 font-bold text-xs shadow-md backdrop-blur-xs flex items-center gap-1.5 transition cursor-pointer hover:text-emerald-700"
                      title="Ganti foto tempat usaha & kelola produk"
                    >
                      <Edit3 size={13} className="text-emerald-600" />
                      <span>Ganti Foto / Edit Usaha</span>
                    </button>
                  </div>
                )}
                <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-xs text-white px-3 py-1 rounded-lg text-xs font-semibold">
                  {selectedDetailUmkm.kategori}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Deskripsi Usaha</h4>
                <p className="text-sm text-slate-700 mt-1 leading-relaxed">{selectedDetailUmkm.deskripsi}</p>
              </div>

              {/* Data Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 font-medium">Pemilik Terdaftar</span>
                  <div className="font-bold text-slate-800 mt-0.5">{selectedDetailUmkm.namaPemilik}</div>
                  <div className="text-[10px] text-slate-500">NIK: {maskNik(selectedDetailUmkm.nikPemilik, isMaskedNik)}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 font-medium">Nomor Induk Berusaha</span>
                  <div className="font-bold text-teal-800 mt-0.5">{selectedDetailUmkm.nib || 'Belum Terbit'}</div>
                  <div className="text-[10px] text-teal-600 font-semibold">{selectedDetailUmkm.statusLegalitas}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 font-medium">Omzet & Pekerja</span>
                  <div className="font-extrabold text-emerald-700 mt-0.5">{formatRupiah(selectedDetailUmkm.omzetBulanan)}/bln</div>
                  <div className="text-[10px] text-slate-500">{selectedDetailUmkm.jumlahTenagaKerja} Tenaga Kerja Warga</div>
                </div>
              </div>

              {/* Products List & Management in Detail Modal */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <span>Galeri Produk & Komoditas ({selectedDetailUmkm.produk?.length || 0})</span>
                  </h4>
                  {canManageUmkm(selectedDetailUmkm) && (
                    <button
                      type="button"
                      onClick={() => handleOpenAddProductInDetail(selectedDetailUmkm)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-2xs cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Tambah Produk</span>
                    </button>
                  )}
                </div>

                {selectedDetailUmkm.produk && selectedDetailUmkm.produk.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedDetailUmkm.produk.map((prod) => (
                      <div key={prod.id} className="p-3 rounded-2xl border border-slate-200 bg-white flex gap-3 items-center justify-between shadow-2xs hover:border-emerald-300 transition">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={sanitizeSafeImageUrl(prod.fotoUrl, DEFAULT_PROD_IMG)}
                            alt={prod.namaProduk}
                            className="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0 border border-slate-100"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = DEFAULT_PROD_IMG;
                            }}
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-slate-900 truncate">{prod.namaProduk}</div>
                            <div className="text-[11px] text-slate-500 truncate">{prod.deskripsi || 'Produk UMKM desa'}</div>
                            <div className="font-extrabold text-xs text-emerald-700 mt-0.5">{formatRupiah(prod.harga)}</div>
                          </div>
                        </div>

                        {canManageUmkm(selectedDetailUmkm) && (
                          <div className="flex flex-col gap-1.5 shrink-0 pl-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditProductInDetail(prod, selectedDetailUmkm)}
                              className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 transition cursor-pointer border border-blue-200"
                              title="Edit data dan foto produk ini"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProductInDetail(prod.id)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 transition cursor-pointer border border-rose-200"
                              title="Hapus produk"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                    Belum ada produk terdaftar untuk UMKM ini. Klik "Tambah Produk" di atas untuk menambahkan.
                  </div>
                )}
              </div>

              {/* Contact and Coordinate */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-slate-400 font-medium">Alamat & Koordinat Geografis:</span>
                  <div className="font-bold text-slate-800">{selectedDetailUmkm.alamatUsaha} ({selectedDetailUmkm.dusun})</div>
                  <div className="text-[10px] text-slate-500">Lat: {selectedDetailUmkm.latitude}, Lng: {selectedDetailUmkm.longitude}</div>
                </div>

                <a
                  href={`https://wa.me/${sanitizeWhatsappDigits(selectedDetailUmkm.noWhatsapp)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 transition text-center"
                >
                  WhatsApp: {selectedDetailUmkm.noWhatsapp}
                </a>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => {
                  setSelectedDetailUmkm(null);
                  onOpenGenerateSkuForUmkm(selectedDetailUmkm);
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition flex items-center gap-1.5"
              >
                <FileText size={15} />
                <span>Buat Dokumen SKU</span>
              </button>

              <button
                onClick={() => setSelectedDetailUmkm(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit / Tambah Produk dari Detail UMKM */}
      {(editingProductInDetail || isAddingProductInDetail) && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl p-5 border border-slate-200 animate-fade-in-slide-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles size={16} className="text-emerald-600" />
                  <span>{editingProductInDetail ? 'Edit Data & Foto Produk' : 'Tambah Produk Baru'}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedDetailUmkm?.namaUsaha || 'Katalog Produk UMKM Desa'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingProductInDetail(null);
                  setIsAddingProductInDetail(false);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProductInDetail} className="py-3.5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Produk / Komoditas *
                </label>
                <input
                  type="text"
                  required
                  value={productForm.namaProduk}
                  onChange={(e) => setProductForm({ ...productForm, namaProduk: e.target.value })}
                  placeholder="Contoh: Kopi Robusta Sangrai 250gr"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={productForm.kategori}
                    onChange={(e) => setProductForm({ ...productForm, kategori: e.target.value as KategoriUmkm })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Kuliner & Makanan">Kuliner & Makanan</option>
                    <option value="Pertanian & Peternakan">Pertanian & Peternakan</option>
                    <option value="Kriya & Kerajinan">Kriya & Kerajinan</option>
                    <option value="Fashion & Konveksi">Fashion & Konveksi</option>
                    <option value="Jasa & Bengkel">Jasa & Bengkel</option>
                    <option value="Perdagangan & Toko">Perdagangan & Toko</option>
                    <option value="Digital & Percetakan">Digital & Percetakan</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Harga Jual (Rp)</span>
                    <span className="text-[10px] text-emerald-700 font-extrabold font-mono">
                      {formatRupiah(Number(productForm.harga) || 0)}
                    </span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    required
                    value={productForm.harga}
                    onChange={(e) => setProductForm({ ...productForm, harga: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Status Unggulan */}
              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between">
                <div>
                  <div className="font-bold text-amber-950 text-xs">Jadikan Komoditas Unggulan</div>
                  <div className="text-[10px] text-amber-700">Tampilkan tanda bintang di katalog dan landing page</div>
                </div>
                <input
                  type="checkbox"
                  checked={productForm.isUnggulan}
                  onChange={(e) => setProductForm({ ...productForm, isUnggulan: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                />
              </div>

              {/* Foto Produk Section with File Upload & Presets */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 text-xs">
                    Foto Produk / Komoditas
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[10px] transition shadow-2xs">
                    <Upload size={11} />
                    <span>Unggah dari Perangkat</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleImageFilePick(file, (url) => {
                            setProductForm((prev) => ({ ...prev, fotoUrl: url }));
                          });
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="flex gap-2.5 items-start">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    <img
                      src={sanitizeSafeImageUrl(productForm.fotoUrl, DEFAULT_PROD_IMG)}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80';
                      }}
                    />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <input
                      type="text"
                      value={productForm.fotoUrl}
                      onChange={(e) => setProductForm({ ...productForm, fotoUrl: e.target.value })}
                      placeholder="Atau tempelkan link URL foto produk..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-mono focus:outline-none focus:border-emerald-500"
                    />

                    {/* Presets */}
                    <div className="flex flex-wrap gap-1">
                      {PRESET_PRODUCT_IMAGES.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setProductForm({ ...productForm, fotoUrl: preset.url })}
                          className={`text-[9px] px-1.5 py-0.5 rounded border transition cursor-pointer ${
                            productForm.fotoUrl === preset.url
                              ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                              : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={2}
                  value={productForm.deskripsi}
                  onChange={(e) => setProductForm({ ...productForm, deskripsi: e.target.value })}
                  placeholder="Keterangan singkat rasa, bahan baku, berat, dan kemasan..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProductInDetail(null);
                    setIsAddingProductInDetail(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md shadow-emerald-600/30 cursor-pointer transition flex items-center gap-1.5"
                >
                  <CheckCircle2 size={14} />
                  <span>{editingProductInDetail ? 'Simpan Perubahan Produk' : 'Tambahkan Produk'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingUmkm ? 'Edit Data UMKM' : 'Pendaftaran UMKM Baru (Multi-Step Form)'}
                </h3>
                <p className="text-xs text-slate-500">
                  Langkah {currentStep} dari {totalSteps}: {
                    currentStep === 1 ? 'Data Pemilik Usaha' :
                    currentStep === 2 ? 'Detail Usaha & Legalitas NIB' :
                    currentStep === 3 ? 'Galeri Produk & Omzet' :
                    'Penandaan Lokasi Geografis (Peta)'
                  }
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Step Indicators */}
            <div className="py-4">
              <div className="grid grid-cols-4 gap-2">
                {[
                  { step: 1, label: '1. Pemilik' },
                  { step: 2, label: '2. Legalitas' },
                  { step: 3, label: '3. Produk' },
                  { step: 4, label: '4. Geotag' },
                ].map((item) => (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setCurrentStep(item.step)}
                    className={`py-1.5 rounded-lg text-xs font-bold text-center border transition ${
                      currentStep === item.step
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : currentStep > item.step
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmitUmkm} className="space-y-4">
              {/* STEP 1: DATA PEMILIK (NIK LINKED) */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/80 text-xs text-blue-900 flex items-start gap-2.5">
                    <UserCheck size={18} className="text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Verifikasi Identitas Kependudukan (NIK)</div>
                      <p className="text-[11px] text-blue-700 mt-0.5">
                        Pilih warga yang sudah terdaftar dalam sensus kependudukan desa untuk mengaitkan kepemilikan usaha secara valid.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Pilih NIK & Warga Pemilik *
                    </label>
                    <select
                      value={formData.nikPemilik}
                      onChange={(e) => handleOwnerNikChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-emerald-500"
                    >
                      {wargaList.map((w) => (
                        <option key={w.id} value={w.nik}>
                          {w.namaLengkap} — NIK: {maskNik(w.nik, isMaskedNik)} ({w.dusun})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nama Pemilik Sesuai KTP
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.namaPemilik}
                        onChange={(e) => setFormData({ ...formData, namaPemilik: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nomor WhatsApp Pemilik / Usaha *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.noWhatsapp}
                        onChange={(e) => setFormData({ ...formData, noWhatsapp: e.target.value })}
                        placeholder="Contoh: 081234567890"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Alamat KTP / Dusun
                    </label>
                    <input
                      type="text"
                      value={formData.alamatUsaha}
                      onChange={(e) => setFormData({ ...formData, alamatUsaha: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: DETAIL USAHA & LEGALITAS */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Usaha / Merek Dagang *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.namaUsaha}
                      onChange={(e) => setFormData({ ...formData, namaUsaha: e.target.value })}
                      placeholder="Contoh: Kopi Sangrai Sukamaju"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Kategori Sektor Usaha *
                      </label>
                      <select
                        value={formData.kategori}
                        onChange={(e) => setFormData({ ...formData, kategori: e.target.value as KategoriUmkm })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      >
                        {kategoriList.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Status Legalitas Usaha
                      </label>
                      <select
                        value={formData.statusLegalitas}
                        onChange={(e) => setFormData({ ...formData, statusLegalitas: e.target.value as StatusLegalitas })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      >
                        <option value="NIB Terverifikasi">NIB Terverifikasi (OSS)</option>
                        <option value="Dalam Proses">Dalam Proses Pendaftaran</option>
                        <option value="Surat Keterangan Desa">Surat Keterangan Desa (SKU)</option>
                        <option value="Belum Ada Legalitas">Belum Ada Legalitas</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nomor Induk Berusaha (NIB)
                      </label>
                      <input
                        type="text"
                        value={formData.nib}
                        onChange={(e) => setFormData({ ...formData, nib: e.target.value })}
                        placeholder="13 Digit NIB (Opsional jika belum ada)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tahun Mulai Berdiri
                      </label>
                      <input
                        type="number"
                        min={1970}
                        max={2030}
                        value={formData.tahunBerdiri}
                        onChange={(e) => setFormData({ ...formData, tahunBerdiri: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Deskripsi Profil Usaha & Keunggulan
                    </label>
                    <textarea
                      rows={3}
                      value={formData.deskripsi}
                      onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                      placeholder="Jelaskan produk utama, bahan baku lokal, proses pengolahan..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: OMZET, TENAGA KERJA & PRODUK */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Estimasi Omzet Rata-rata per Bulan (Rp) *
                      </label>
                      <input
                        type="number"
                        step={500000}
                        value={formData.omzetBulanan}
                        onChange={(e) => setFormData({ ...formData, omzetBulanan: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:border-emerald-500"
                      />
                      <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">
                        {formatRupiah(formData.omzetBulanan)}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Jumlah Tenaga Kerja (Orang) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={formData.jumlahTenagaKerja}
                        onChange={(e) => setFormData({ ...formData, jumlahTenagaKerja: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Foto Tempat Usaha dengan Upload & Preset */}
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-800">
                          Foto Tempat Usaha / Bengkel / Toko *
                        </label>
                        <span className="text-[11px] text-slate-500">
                          Unggah dari perangkat, tempelkan link URL, atau pilih foto rekomendasi.
                        </span>
                      </div>
                      
                      {/* Tombol Upload File */}
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition shrink-0 self-start sm:self-auto">
                        <Upload size={13} />
                        <span>Pilih Foto dari Perangkat</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleImageFilePick(file, (url) => {
                                setFormData((prev) => ({ ...prev, fotoTempatUrl: url }));
                              });
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 items-start">
                      {/* Preview Box */}
                      <div className="w-full sm:w-40 h-28 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 relative group">
                        {formData.fotoTempatUrl ? (
                          <img
                            src={formData.fotoTempatUrl}
                            alt="Preview Tempat Usaha"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&auto=format&fit=crop&q=80';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                            <Image size={24} className="mb-1 text-slate-300" />
                            <span>Belum Ada Foto</span>
                          </div>
                        )}
                      </div>

                      {/* URL Input & Presets */}
                      <div className="flex-1 w-full space-y-2">
                        <input
                          type="text"
                          value={formData.fotoTempatUrl}
                          onChange={(e) => setFormData({ ...formData, fotoTempatUrl: e.target.value })}
                          placeholder="Tempel tautan URL foto atau pilih dari tombol di bawah..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500 font-mono text-[11px]"
                        />

                        {/* Preset Rekomendasi */}
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 block mb-1">
                            Pilihan Cepat Foto Usaha Desa:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESET_UMKM_IMAGES.map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => setFormData({ ...formData, fotoTempatUrl: preset.url })}
                                className={`text-[10px] px-2 py-1 rounded-lg border font-semibold transition cursor-pointer ${
                                  formData.fotoTempatUrl === preset.url
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Produk & Komoditas UMKM */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">
                          Katalog Komoditas & Produk ({formData.produk.length} Produk)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Lengkapi foto, harga resmi, dan rincian produk agar langsung tampil di Katalog & Landing Page Toko Desa.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const newProd: ProdukUmkm = {
                            id: `prd_new_${Date.now()}`,
                            umkmId: editingUmkm ? editingUmkm.id : '',
                            namaProduk: `Produk Baru ${formData.produk.length + 1}`,
                            kategori: formData.kategori || 'Kuliner & Makanan',
                            harga: 25000,
                            deskripsi: 'Produk unggulan berkualitas khas Desa Sukamaju',
                            fotoUrl: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80',
                            isUnggulan: true
                          };
                          setFormData({ ...formData, produk: [...formData.produk, newProd] });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition cursor-pointer shrink-0"
                      >
                        <Plus size={13} />
                        <span>Tambah Produk</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {formData.produk.map((prod, pIdx) => (
                        <div key={prod.id || pIdx} className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                            <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] flex items-center justify-center font-bold">
                                {pIdx + 1}
                              </span>
                              <span>{prod.namaProduk || `Produk #${pIdx + 1}`}</span>
                            </span>

                            {formData.produk.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = formData.produk.filter((_, idx) => idx !== pIdx);
                                  setFormData({ ...formData, produk: updated });
                                }}
                                className="text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 size={12} />
                                <span>Hapus</span>
                              </button>
                            )}
                          </div>

                          {/* Foto Produk Row with File Upload & Presets */}
                          <div className="flex flex-col sm:flex-row gap-3 items-start bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                            <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                              <img
                                src={sanitizeSafeImageUrl(prod.fotoUrl, DEFAULT_PROD_IMG)}
                                alt={prod.namaProduk}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src =
                                    'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80';
                                }}
                              />
                            </div>

                            <div className="flex-1 w-full space-y-1.5 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-slate-700">Foto Produk:</span>
                                <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[10px] transition">
                                  <Upload size={11} />
                                  <span>Unggah Foto</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        handleImageFilePick(file, (url) => {
                                          setFormData((prev) => {
                                            const updated = [...prev.produk];
                                            updated[pIdx] = { ...updated[pIdx], fotoUrl: url };
                                            return { ...prev, produk: updated };
                                          });
                                        });
                                      }
                                    }}
                                  />
                                </label>
                              </div>

                              <input
                                type="text"
                                value={prod.fotoUrl}
                                onChange={(e) => {
                                  const newVal = e.target.value;
                                  setFormData((prev) => {
                                    const updated = [...prev.produk];
                                    updated[pIdx] = { ...updated[pIdx], fotoUrl: newVal };
                                    return { ...prev, produk: updated };
                                  });
                                }}
                                placeholder="Link URL Foto Produk..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] focus:outline-none focus:border-emerald-500 font-mono"
                              />

                              {/* Presets Foto Produk */}
                              <div className="flex flex-wrap gap-1">
                                {PRESET_PRODUCT_IMAGES.map((preset) => (
                                  <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => {
                                      setFormData((prev) => {
                                        const updated = [...prev.produk];
                                        updated[pIdx] = { ...updated[pIdx], fotoUrl: preset.url };
                                        return { ...prev, produk: updated };
                                      });
                                    }}
                                    className={`text-[9px] px-1.5 py-0.5 rounded border transition cursor-pointer ${
                                      prod.fotoUrl === preset.url
                                        ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                                        : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Data Input Fields */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Produk *</label>
                              <input
                                type="text"
                                value={prod.namaProduk}
                                onChange={(e) => {
                                  const updated = [...formData.produk];
                                  updated[pIdx] = { ...updated[pIdx], namaProduk: e.target.value };
                                  setFormData({ ...formData, produk: updated });
                                }}
                                placeholder="Nama Produk..."
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-emerald-500 font-semibold"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">Harga Resmi (Rp) *</label>
                              <input
                                type="number"
                                value={prod.harga}
                                onChange={(e) => {
                                  const updated = [...formData.produk];
                                  updated[pIdx] = { ...updated[pIdx], harga: Number(e.target.value) };
                                  setFormData({ ...formData, produk: updated });
                                }}
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-mono font-bold text-emerald-700 focus:outline-none focus:border-emerald-500"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">Kategori Produk</label>
                              <input
                                type="text"
                                value={prod.kategori}
                                onChange={(e) => {
                                  const updated = [...formData.produk];
                                  updated[pIdx] = { ...updated[pIdx], kategori: e.target.value };
                                  setFormData({ ...formData, produk: updated });
                                }}
                                placeholder="Kategori..."
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Deskripsi Singkat</label>
                            <input
                              type="text"
                              value={prod.deskripsi || ''}
                              onChange={(e) => {
                                const updated = [...formData.produk];
                                updated[pIdx] = { ...updated[pIdx], deskripsi: e.target.value };
                                setFormData({ ...formData, produk: updated });
                              }}
                              placeholder="Keterangan bahan, rasa, ukuran atau keunggulan komoditas..."
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: GEOTAGGING & LOKASI PETA */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs text-emerald-900 flex items-start gap-2.5">
                    <MapPin size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Penandaan Geotagging Presisi Peta Desa</div>
                      <p className="text-[11px] text-emerald-700 mt-0.5">
                        Tentukan titik koordinat latitude dan longitude usaha warga agar otomatis muncul di Peta GIS Desa Sukamaju.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Latitude (Garis Lintang) *
                      </label>
                      <input
                        type="number"
                        step={0.0001}
                        value={formData.latitude}
                        onChange={(e) => setFormData({ ...formData, latitude: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Longitude (Garis Bujur) *
                      </label>
                      <input
                        type="number"
                        step={0.0001}
                        value={formData.longitude}
                        onChange={(e) => setFormData({ ...formData, longitude: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Dusun</label>
                      <select
                        value={formData.dusun}
                        onChange={(e) => setFormData({ ...formData, dusun: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      >
                        <option value="Dusun Krajan">Dusun Krajan</option>
                        <option value="Dusun Mekarsari">Dusun Mekarsari</option>
                        <option value="Dusun Sukamulya">Dusun Sukamulya</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">RT</label>
                      <input
                        type="text"
                        value={formData.rt}
                        onChange={(e) => setFormData({ ...formData, rt: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">RW</label>
                      <input
                        type="text"
                        value={formData.rw}
                        onChange={(e) => setFormData({ ...formData, rw: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Alamat Lengkap Lokasi Usaha
                    </label>
                    <input
                      type="text"
                      value={formData.alamatUsaha}
                      onChange={(e) => setFormData({ ...formData, alamatUsaha: e.target.value })}
                      placeholder="Jalan, No. Bangunan, Patokan Lokasi..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Form Navigation Controls */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onClick={() => setCurrentStep(currentStep - 1)}
                      className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition flex items-center gap-1"
                    >
                      <ArrowLeft size={14} /> Sebelumnya
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
                  >
                    Batal
                  </button>

                  {editingUmkm && currentStep < totalSteps && (
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-600 shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                      title="Simpan perubahan foto & data sekarang tanpa harus ke langkah terakhir"
                    >
                      <CheckCircle2 size={14} />
                      Simpan Perubahan
                    </button>
                  )}

                  {currentStep < totalSteps ? (
                    <button
                      type="button"
                      onClick={() => setCurrentStep(currentStep + 1)}
                      className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 shadow-sm transition flex items-center gap-1 cursor-pointer"
                    >
                      Lanjut <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="px-6 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 shadow-md shadow-emerald-600/30 transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles size={14} />
                      {editingUmkm ? 'Simpan Perubahan UMKM' : 'Simpan & Terbitkan UMKM'}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-App Delete Confirmation Modal for UMKM */}
      {umkmToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Konfirmasi Hapus Data UMKM</h3>
              <p className="text-xs text-slate-500">
                Apakah Anda yakin ingin menghapus data usaha berikut dari database desa?
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-red-50/60 border border-red-100 text-xs space-y-1">
              <div className="font-extrabold text-slate-900">{umkmToDelete.namaUsaha}</div>
              <div className="text-slate-600">Pemilik: <b>{umkmToDelete.namaPemilik}</b> (NIK: {maskNik(umkmToDelete.nikPemilik, isMaskedNik)})</div>
              <div className="text-slate-500">Kategori: {umkmToDelete.kategori} • Dusun: {umkmToDelete.dusun}</div>
            </div>

            <p className="text-[11px] text-slate-400 text-center">
              Seluruh data profil usaha dan katalog produk terkait akan dihapus dari server PostgreSQL.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setUmkmToDelete(null)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteUmkm(umkmToDelete.id);
                  setUmkmToDelete(null);
                }}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition shadow-md shadow-red-600/25 cursor-pointer"
              >
                Ya, Hapus UMKM
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
