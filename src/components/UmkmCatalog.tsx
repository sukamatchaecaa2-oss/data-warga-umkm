import React, { useState, useMemo, useEffect } from 'react';
import { 
  ShoppingBag, 
  Search, 
  MapPin, 
  Phone, 
  CheckCircle2, 
  Sparkles, 
  X, 
  Store,
  Edit3,
  Trash2,
  Plus,
  CheckSquare,
  Square,
  AlertTriangle,
  Check,
  Filter,
  ArrowUpDown,
  Image as ImageIcon,
  LayoutGrid,
  List,
  CheckCircle,
  Eye,
  Layers,
  ExternalLink,
  Sun,
  Activity,
  Zap,
  Sprout,
  Clock,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Upload
} from 'lucide-react';
import { Umkm, ProdukUmkm, User } from '../types';
import { formatRupiah } from '../utils/masking';
import { compressImageFile } from '../utils/imageCompressor';
import { sanitizeSafeImageUrl, sanitizeWhatsappDigits } from '../utils/security';

interface UmkmCatalogProps {
  umkmList: Umkm[];
  onNavigateToMap: (umkmId: string) => void;
  onSaveProduct?: (product: ProdukUmkm, targetUmkmId: string) => void;
  onDeleteProduct?: (productId: string, umkmId: string) => void;
  onDeleteMultipleProducts?: (productRefs: Array<{ productId: string; umkmId: string }>) => void;
  currentUser?: User;
}

// Preset photo gallery for easy selection when editing or creating products
const PHOTO_PRESETS = [
  {
    label: 'Kopi Sangrai Biji',
    url: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80',
    category: 'Kuliner & Makanan'
  },
  {
    label: 'Cold Brew Botol',
    url: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600&auto=format&fit=crop&q=80',
    category: 'Kuliner & Makanan'
  },
  {
    label: 'Kain Batik Tulis',
    url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&auto=format&fit=crop&q=80',
    category: 'Kriya & Kerajinan'
  },
  {
    label: 'Syal Selendang Tenun',
    url: 'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=600&auto=format&fit=crop&q=80',
    category: 'Fashion & Konveksi'
  },
  {
    label: 'Keripik Tempe / Olahan',
    url: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600&auto=format&fit=crop&q=80',
    category: 'Kuliner & Makanan'
  },
  {
    label: 'Madu Murni Botol',
    url: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=600&auto=format&fit=crop&q=80',
    category: 'Pertanian & Peternakan'
  },
  {
    label: 'Bengkel / Konstruksi',
    url: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=600&auto=format&fit=crop&q=80',
    category: 'Jasa & Bengkel'
  },
  {
    label: 'Busana Muslim & Jahit',
    url: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600&auto=format&fit=crop&q=80',
    category: 'Fashion & Konveksi'
  },
  {
    label: 'Percetakan & Desain',
    url: 'https://images.unsplash.com/photo-1562654501-a0ccc0fc3fb1?w=600&auto=format&fit=crop&q=80',
    category: 'Digital & Percetakan'
  }
];

export const UmkmCatalog: React.FC<UmkmCatalogProps> = ({ 
  umkmList, 
  onNavigateToMap,
  onSaveProduct,
  onDeleteProduct,
  onDeleteMultipleProducts,
  currentUser
}) => {
  const isAdmin = currentUser?.role === 'super_admin';
  const canManageUmkm = (umkm?: Umkm | null): boolean => {
    if (!umkm || !currentUser) return false;
    if (isAdmin) return true;
    return Boolean(currentUser.nik && umkm.nikPemilik === currentUser.nik);
  };
  const manageableUmkmList = useMemo(() => {
    if (!currentUser) return [];
    if (isAdmin) return umkmList;
    if (!currentUser.nik) return [];
    return umkmList.filter((u) => u.nikPemilik === currentUser.nik);
  }, [umkmList, currentUser, isAdmin]);
  const canManageAnyProduct = manageableUmkmList.length > 0;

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

  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedDusun, setSelectedDusun] = useState<string>('Semua');
  const [onlyUnggulan, setOnlyUnggulan] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'name_asc'>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Selected product IDs for Multi-Delete (stored as composite `${productId}:::${umkmId}`)
  const [selectedProductKeys, setSelectedProductKeys] = useState<string[]>([]);
  const [isSelectionMode, setIsSelectionMode] = useState<boolean>(true);

  // Modals state
  const [selectedProductDetail, setSelectedProductDetail] = useState<{ product: ProdukUmkm; umkm: Umkm } | null>(null);
  
  // Single delete modal
  const [productToDelete, setProductToDelete] = useState<{ product: ProdukUmkm; umkm: Umkm } | null>(null);

  // Multi delete modal
  const [isMultiDeleteModalOpen, setIsMultiDeleteModalOpen] = useState(false);

  // Edit / Add modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  
  // Form state for Edit / Add
  const [editProductId, setEditProductId] = useState<string>('');
  const [editUmkmId, setEditUmkmId] = useState<string>('');
  const [editNamaProduk, setEditNamaProduk] = useState<string>('');
  const [editKategori, setEditKategori] = useState<string>('Kuliner & Makanan');
  const [editHarga, setEditHarga] = useState<number | string>(0);
  const [editDeskripsi, setEditDeskripsi] = useState<string>('');
  const [editFotoUrl, setEditFotoUrl] = useState<string>('');
  const [editIsUnggulan, setEditIsUnggulan] = useState<boolean>(true);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const categories = [
    'Semua',
    'Kuliner & Makanan',
    'Fashion & Konveksi',
    'Kriya & Kerajinan',
    'Pertanian & Peternakan',
    'Jasa & Bengkel',
    'Digital & Percetakan',
  ];

  // Flatten all products with their parent UMKM
  const allProducts = useMemo(() => {
    const list: Array<{ product: ProdukUmkm; umkm: Umkm; key: string }> = [];
    umkmList.forEach((u) => {
      if (u.produk && u.produk.length > 0) {
        u.produk.forEach((p) => {
          list.push({ product: p, umkm: u, key: `${p.id}:::${u.id}` });
        });
      }
    });
    return list;
  }, [umkmList]);

  // List of distinct dusun from umkmList
  const dusunList = useMemo(() => {
    const set = new Set<string>();
    umkmList.forEach((u) => {
      if (u.dusun) set.add(u.dusun);
    });
    return ['Semua', ...Array.from(set)];
  }, [umkmList]);

  // Filter & Sort products
  const filteredProducts = useMemo(() => {
    return allProducts
      .filter(({ product, umkm }) => {
        const matchCat = selectedCategory === 'Semua' || umkm.kategori === selectedCategory || product.kategori === selectedCategory;
        const matchDusun = selectedDusun === 'Semua' || umkm.dusun === selectedDusun;
        const matchUnggulan = !onlyUnggulan || product.isUnggulan;
        const q = (searchQuery || '').toLowerCase();
        const namaProduk = product?.namaProduk || '';
        const namaUsaha = umkm?.namaUsaha || '';
        const deskripsi = product?.deskripsi || '';
        const dusun = umkm?.dusun || '';
        const kategori = product?.kategori || '';
        const matchSearch =
          namaProduk.toLowerCase().includes(q) ||
          namaUsaha.toLowerCase().includes(q) ||
          deskripsi.toLowerCase().includes(q) ||
          dusun.toLowerCase().includes(q) ||
          kategori.toLowerCase().includes(q);

        return matchCat && matchDusun && matchUnggulan && matchSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.product.harga - b.product.harga;
        if (sortBy === 'price_desc') return b.product.harga - a.product.harga;
        if (sortBy === 'name_asc') return a.product.namaProduk.localeCompare(b.product.namaProduk);
        return 0;
      });
  }, [allProducts, selectedCategory, selectedDusun, onlyUnggulan, searchQuery, sortBy]);

  // Pagination State & Calculations
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(12);

  // Reset pagination saat filter, pencarian, atau view mode berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, selectedDusun, onlyUnggulan, searchQuery, sortBy, rowsPerPage, viewMode]);

  const totalItems = filteredProducts.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredProducts.slice(start, start + rowsPerPage);
  }, [filteredProducts, currentPage, rowsPerPage]);

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(currentPage * rowsPerPage, totalItems);

  const getPaginationPages = (current: number, total: number) => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, '...', total];
    if (current >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  // Multi-select handlers (scoped to products user is authorized to manage)
  const handleToggleSelectProduct = (key: string, umkm: Umkm) => {
    if (!canManageUmkm(umkm)) return;
    setSelectedProductKeys((prev) => 
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSelectAllFiltered = () => {
    const manageableKeys = filteredProducts.filter((p) => canManageUmkm(p.umkm)).map((p) => p.key);
    const areAllSelected = manageableKeys.length > 0 && manageableKeys.every((k) => selectedProductKeys.includes(k));
    if (areAllSelected) {
      setSelectedProductKeys((prev) => prev.filter((k) => !manageableKeys.includes(k)));
    } else {
      const newKeys = new Set([...selectedProductKeys, ...manageableKeys]);
      setSelectedProductKeys(Array.from(newKeys));
    }
  };

  const handleClearSelection = () => {
    setSelectedProductKeys([]);
  };

  // Open Edit Product Modal
  const handleOpenEditProduct = (product: ProdukUmkm, umkm: Umkm) => {
    if (!canManageUmkm(umkm)) {
      showToast('Anda hanya dapat mengubah produk milik usaha Anda sendiri.', 'error');
      return;
    }
    setModalMode('edit');
    setEditProductId(product.id);
    setEditUmkmId(umkm.id);
    setEditNamaProduk(product.namaProduk);
    setEditKategori(product.kategori || umkm.kategori);
    setEditHarga(product.harga);
    setEditDeskripsi(product.deskripsi || '');
    setEditFotoUrl(product.fotoUrl || '');
    setEditIsUnggulan(Boolean(product.isUnggulan));
    setIsEditModalOpen(true);
  };

  // Open Add Product Modal
  const handleOpenAddProduct = () => {
    if (!canManageAnyProduct) {
      showToast('Daftarkan usaha UMKM Anda terlebih dahulu untuk menambah produk.', 'error');
      return;
    }
    setModalMode('add');
    setEditProductId(`prd_${Date.now()}`);
    setEditUmkmId(manageableUmkmList[0]?.id || '');
    setEditNamaProduk('');
    setEditKategori('Kuliner & Makanan');
    setEditHarga(25000);
    setEditDeskripsi('');
    setEditFotoUrl('https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80');
    setEditIsUnggulan(true);
    setIsEditModalOpen(true);
  };

  // Save (Edit or Add) Product handler
  const handleSaveProductForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editNamaProduk.trim()) {
      showToast('Nama produk tidak boleh kosong', 'error');
      return;
    }
    if (!editUmkmId) {
      showToast('Pilih UMKM pemilik produk terlebih dahulu', 'error');
      return;
    }
    const targetUmkm = umkmList.find((u) => u.id === editUmkmId);
    if (!canManageUmkm(targetUmkm)) {
      showToast('Akses ditolak: Anda tidak memiliki izin mengelola UMKM tersebut.', 'error');
      return;
    }

    const defaultFoto = 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80';
    const savedProduct: ProdukUmkm = {
      id: editProductId || `prd_${Date.now()}`,
      umkmId: editUmkmId,
      namaProduk: editNamaProduk.trim(),
      kategori: editKategori,
      harga: Math.max(0, Number(editHarga) || 0),
      deskripsi: editDeskripsi.trim(),
      fotoUrl: sanitizeSafeImageUrl(editFotoUrl, defaultFoto),
      isUnggulan: editIsUnggulan,
    };

    if (onSaveProduct) {
      onSaveProduct(savedProduct, editUmkmId);
    }

    if (selectedProductDetail && selectedProductDetail.product.id === savedProduct.id) {
      const parentUmkm = targetUmkm || selectedProductDetail.umkm;
      setSelectedProductDetail({ product: savedProduct, umkm: parentUmkm });
    }

    setIsEditModalOpen(false);
    showToast(
      modalMode === 'add'
        ? `Produk "${savedProduct.namaProduk}" berhasil ditambahkan ke katalog!`
        : `Produk "${savedProduct.namaProduk}" berhasil diperbarui!`
    );
  };

  // Single Delete Product Confirmation
  const handleConfirmSingleDelete = () => {
    if (!productToDelete) return;
    const { product, umkm } = productToDelete;
    if (!canManageUmkm(umkm)) {
      setProductToDelete(null);
      showToast('Akses ditolak: Anda tidak dapat menghapus produk milik usaha lain.', 'error');
      return;
    }

    if (onDeleteProduct) {
      onDeleteProduct(product.id, umkm.id);
    }

    const key = `${product.id}:::${umkm.id}`;
    setSelectedProductKeys((prev) => prev.filter((k) => k !== key));

    if (selectedProductDetail && selectedProductDetail.product.id === product.id) {
      setSelectedProductDetail(null);
    }

    setProductToDelete(null);
    showToast(`Produk "${product.namaProduk}" berhasil dihapus dari katalog.`);
  };

  // Multi Delete Products Confirmation
  const handleConfirmMultiDelete = () => {
    if (selectedProductKeys.length === 0) return;

    const refs = selectedProductKeys
      .map((key) => {
        const [productId, umkmId] = key.split(':::');
        return { productId, umkmId };
      })
      .filter((r) => canManageUmkm(umkmList.find((u) => u.id === r.umkmId)));

    if (refs.length === 0) {
      setSelectedProductKeys([]);
      setIsMultiDeleteModalOpen(false);
      return;
    }

    if (onDeleteMultipleProducts) {
      onDeleteMultipleProducts(refs);
    } else if (onDeleteProduct) {
      refs.forEach((r) => onDeleteProduct(r.productId, r.umkmId));
    }

    const count = refs.length;
    setSelectedProductKeys([]);
    setIsMultiDeleteModalOpen(false);
    setSelectedProductDetail(null);
    showToast(`${count} produk berhasil dihapus secara massal dari katalog desa.`);
  };

  const manageableFiltered = filteredProducts.filter((p) => canManageUmkm(p.umkm));
  const isAllFilteredSelected =
    manageableFiltered.length > 0 &&
    manageableFiltered.every((p) => selectedProductKeys.includes(p.key));

  return (
    <div className="space-y-6 relative pb-24">
      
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
              <AlertTriangle size={16} className="text-rose-600" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-600" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Header Banner for Public Catalog */}
      <div className="relative overflow-hidden banner-sheen rounded-2xl bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-950 p-6 sm:p-7 text-white border border-emerald-500/25 shadow-md animate-enter-fade">
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl animate-aurora" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Kolom Kiri */}
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs text-emerald-200/90 font-medium">
              <span className="font-bold uppercase tracking-wider text-emerald-300">
                Katalog Produk Lokal Desa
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
                Katalog Produk &amp; Komoditas Desa
              </h1>
              <p className="text-sm text-emerald-100/85 mt-1.5 leading-relaxed">
                Kelola informasi etalase harga, foto produk komoditas, sertifikasi legalitas, serta akses pasar digital Desa Sukamaju.
              </p>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-medium">
                <Store size={14} className="text-emerald-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{umkmList.length}</span>
                <span className="text-white/80">Pelaku Usaha</span>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-medium">
                <ShoppingBag size={14} className="text-teal-300 shrink-0" />
                <span className="font-bold text-sm tabular-nums">{allProducts.length}</span>
                <span className="text-white/80">Total Produk</span>
              </div>

              <button 
                type="button"
                onClick={() => setOnlyUnggulan(!onlyUnggulan)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  onlyUnggulan 
                    ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold' 
                    : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                }`}
                title="Klik untuk filter hanya komoditas unggulan"
              >
                <Sparkles size={14} className={onlyUnggulan ? "text-slate-950 shrink-0" : "text-amber-300 shrink-0"} />
                <span className="font-bold text-sm tabular-nums">{allProducts.filter(p => p.product.isUnggulan).length}</span>
                <span>{onlyUnggulan ? 'Menampilkan Unggulan' : 'Komoditas Unggulan'}</span>
              </button>
            </div>
          </div>

          {/* Kolom Kanan: Akses Etalase */}
          <div className="w-full lg:w-80 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/20 p-4 backdrop-blur-md">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/15">
                <div>
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">Akses Etalase Produk</h2>
                  <p className="text-[11px] text-emerald-200/80">Pembaruan Real-Time</p>
                </div>
                <span className="text-[11px] text-emerald-200 font-semibold">Aktif</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {canManageAnyProduct && (
                  <button
                    type="button"
                    onClick={handleOpenAddProduct}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                    title="Tambah Produk Baru ke Etalase"
                  >
                    <Plus size={14} className="text-emerald-600 shrink-0" />
                    <span>+ Produk</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setOnlyUnggulan(!onlyUnggulan)}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap border ${
                    onlyUnggulan 
                      ? 'bg-amber-400 text-slate-950 border-amber-300' 
                      : 'bg-amber-400/90 hover:bg-amber-300 text-slate-950 border-amber-300/40'
                  }`}
                  title="Saring Produk Unggulan"
                >
                  <Sparkles size={14} className="text-slate-950 shrink-0" />
                  <span>{onlyUnggulan ? 'Semua' : 'Unggulan'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateToMap(umkmList[0]?.id || '')}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 transition-colors cursor-pointer whitespace-nowrap"
                  title="Buka Peta Sebaran UMKM"
                >
                  <MapPin size={14} className="text-emerald-300 shrink-0" />
                  <span>Peta GIS</span>
                </button>

                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
                  title="Pilih semua produk terfilter"
                >
                  <CheckSquare size={14} className="text-teal-300 shrink-0" />
                  <span>Pilih Semua</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search, Filter, and Action Controls */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        
        {/* Top Control Bar: Search + Action Buttons (Tambah Produk, Multi Delete, View Switcher) */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari produk desa, kopi, batik, camilan, madu, bengkel..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Bersihkan pencarian"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Action Buttons: Multi Delete, Tambah Produk, View Mode */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            
            {/* View Mode Toggle: Grid vs Table */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-emerald-700 shadow-xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Tampilan Grid Kartu"
              >
                <LayoutGrid size={14} />
                <span>Kartu</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-emerald-700 shadow-xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Tampilan Tabel Daftar"
              >
                <List size={14} />
                <span>Tabel</span>
              </button>
            </div>

            {/* Select All, Multi Delete & Tambah Produk (Only when user manages at least 1 UMKM) */}
            {canManageAnyProduct && (
              <>
                {/* Select All Toggle Button */}
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    isAllFilteredSelected
                      ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                  }`}
                  title={isAllFilteredSelected ? 'Batalkan pilihan semua produk' : 'Pilih semua produk yang dapat dikelola'}
                >
                  {isAllFilteredSelected ? <CheckSquare size={14} className="text-indigo-600" /> : <Square size={14} />}
                  <span>{isAllFilteredSelected ? 'Batal Semua' : 'Pilih Semua'}</span>
                </button>

                {/* Dedicated Multi Delete Button */}
                <button
                  type="button"
                  onClick={() => {
                    if (selectedProductKeys.length > 0) {
                      setIsMultiDeleteModalOpen(true);
                    } else {
                      showToast('Pilih minimal 1 produk milik Anda dengan mencentang kotak untuk Multi Delete', 'info');
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    selectedProductKeys.length > 0
                      ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-600 shadow-md shadow-rose-600/30 ring-2 ring-rose-500/20'
                      : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                  }`}
                  title="Hapus massal produk yang dicentang"
                >
                  <Trash2 size={14} className={selectedProductKeys.length > 0 ? 'text-white' : 'text-rose-600'} />
                  <span>Multi Delete</span>
                  {selectedProductKeys.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-white text-rose-700 text-[10px] font-black">
                      {selectedProductKeys.length}
                    </span>
                  )}
                </button>

                {/* Tambah Produk Button */}
                <button
                  type="button"
                  onClick={handleOpenAddProduct}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
                  title="Daftarkan produk dagangan baru ke katalog desa"
                >
                  <Plus size={15} />
                  <span>+ Tambah Produk</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Filter Pills: Kategori Usaha */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar pt-1 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 hidden sm:inline">
            Kategori:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Second Row Filters: Dusun, Sort By, and Only Unggulan */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            {/* Dusun Selector */}
            <div className="flex items-center gap-1.5 text-slate-600">
              <MapPin size={13} className="text-slate-400" />
              <span className="font-semibold">Wilayah:</span>
              <select
                value={selectedDusun}
                onChange={(e) => setSelectedDusun(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                {dusunList.map((d) => (
                  <option key={d} value={d}>
                    {d === 'Semua' ? 'Semua Dusun' : d}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-1.5 text-slate-600">
              <ArrowUpDown size={13} className="text-slate-400" />
              <span className="font-semibold">Urutkan:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="default">Rekomendasi Desa</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
                <option value="name_asc">Nama Produk (A-Z)</option>
              </select>
            </div>

            {/* Unggulan Toggle */}
            <button
              onClick={() => setOnlyUnggulan(!onlyUnggulan)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer border ${
                onlyUnggulan
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'
              }`}
            >
              <Sparkles size={12} className={onlyUnggulan ? 'text-amber-600' : 'text-slate-400'} />
              <span>Hanya Komoditas Unggulan</span>
            </button>
          </div>

          {/* Results Count */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-500">
              Menampilkan <strong>{filteredProducts.length}</strong> dari {allProducts.length} produk
            </span>
          </div>
        </div>
      </div>

      {/* Prominent Active Selection Banner (When 1 or more items selected) */}
      {canManageAnyProduct && selectedProductKeys.length > 0 && (
        <div className="bg-indigo-50 border-2 border-indigo-200 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-sm animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
              {selectedProductKeys.length}
            </div>
            <div>
              <div className="text-xs sm:text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
                <span>{selectedProductKeys.length} Produk Dipilih</span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-200 text-indigo-800 text-[10px] font-bold">
                  Siap Multi Delete
                </span>
              </div>
              <div className="text-[11px] text-indigo-700">
                Pilih "Hapus Massal" untuk menghapus semua {selectedProductKeys.length} produk sekaligus dari katalog desa.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearSelection}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 transition cursor-pointer"
            >
              Batal Pilihan
            </button>
            <button
              type="button"
              onClick={() => setIsMultiDeleteModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold shadow-md shadow-rose-600/30 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Trash2 size={14} />
              <span>Hapus Massal ({selectedProductKeys.length} Produk)</span>
            </button>
          </div>
        </div>
      )}

      {/* PRODUCTS DISPLAY: GRID VIEW OR TABLE VIEW */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <ShoppingBag size={32} />
          </div>
          <div className="space-y-1">
            <p className="font-bold text-slate-800 text-base">Tidak ada produk ditemukan</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Silakan ganti kata kunci pencarian, ubah filter kategori, atau klik tombol di bawah untuk menambahkan produk baru.
            </p>
          </div>
          {canManageAnyProduct && (
            <button
              onClick={handleOpenAddProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-xs cursor-pointer mt-2"
            >
              <Plus size={14} />
              <span>Tambah Produk Sekarang</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        
        /* ================= 1. GRID VIEW ================= */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {paginatedProducts.map(({ product, umkm, key }) => {
            const isSelected = selectedProductKeys.includes(key);

            return (
              <div
                key={key}
                className={`bg-white rounded-2xl border overflow-hidden shadow-xs hover:shadow-xl transition-all duration-200 flex flex-col justify-between group relative ${
                  isSelected 
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/15' 
                    : 'border-slate-200 hover:border-emerald-300'
                }`}
              >
                <div>
                  {/* Photo Container */}
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <img
                      src={sanitizeSafeImageUrl(product.fotoUrl, 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80')}
                      alt={product.namaProduk}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300 cursor-pointer"
                      onClick={() => setSelectedProductDetail({ product, umkm })}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80';
                      }}
                    />

                    {/* Top Left: Checkbox for Multi-Delete (Only for authorized owner/admin) + Unggulan Badge */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                      {canManageUmkm(umkm) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSelectProduct(key, umkm);
                          }}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition shadow-md cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white ring-2 ring-white shadow-indigo-600/50'
                              : 'bg-white/95 text-slate-500 hover:text-indigo-700 hover:bg-white border border-slate-300'
                          }`}
                          title={isSelected ? 'Batalkan pilihan' : 'Pilih produk untuk Hapus Massal (Multi Delete)'}
                        >
                          {isSelected ? <Check size={16} strokeWidth={3} /> : <Square size={16} />}
                        </button>
                      )}

                      {product.isUnggulan && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950 flex items-center gap-1 shadow-md">
                          <Sparkles size={11} /> Unggulan
                        </span>
                      )}
                    </div>

                    {/* Top Right: Dusun Badge + Quick Edit/Delete Icon Buttons (Only for authorized owner/admin) */}
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900/80 text-white backdrop-blur-xs shadow-xs">
                        {umkm.dusun}
                      </span>

                      {canManageUmkm(umkm) && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditProduct(product, umkm);
                            }}
                            className="w-7 h-7 rounded-lg bg-white/95 hover:bg-blue-600 hover:text-white text-blue-700 flex items-center justify-center shadow-md transition cursor-pointer border border-blue-100"
                            title="Edit data produk ini"
                          >
                            <Edit3 size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setProductToDelete({ product, umkm });
                            }}
                            className="w-7 h-7 rounded-lg bg-white/95 hover:bg-rose-600 hover:text-white text-rose-700 flex items-center justify-center shadow-md transition cursor-pointer border border-rose-100"
                            title="Hapus produk dari katalog"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Product Details Content */}
                  <div className="p-4 space-y-2">
                    <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <Store size={12} className="shrink-0" />
                      <span className="truncate" title={umkm.namaUsaha}>{umkm.namaUsaha}</span>
                    </div>

                    <h3 
                      onClick={() => setSelectedProductDetail({ product, umkm })}
                      className="font-extrabold text-sm text-slate-900 line-clamp-1 group-hover:text-emerald-700 transition cursor-pointer" 
                      title={product.namaProduk}
                    >
                      {product.namaProduk}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed" title={product.deskripsi}>
                      {product.deskripsi || 'Tidak ada deskripsi produk.'}
                    </p>

                    <div className="pt-2 flex items-baseline justify-between border-t border-slate-100">
                      <span className="text-[11px] text-slate-400">Harga:</span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {product.harga > 0 ? formatRupiah(product.harga) : 'Hubungi Penjual'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons Footer: WhatsApp, Edit, Hapus, Rincian */}
                <div className="p-4 pt-0 space-y-2">
                  {/* WhatsApp Direct Order Button */}
                  <a
                    href={`https://wa.me/${sanitizeWhatsappDigits(umkm.noWhatsapp)}?text=Halo%20${encodeURIComponent(umkm.namaUsaha)},%20saya%20tertarik%20dengan%20produk%20${encodeURIComponent(product.namaProduk)}.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/25"
                  >
                    <Phone size={13} />
                    <span>Pesan via WhatsApp</span>
                  </a>

                  {/* Action Buttons: Edit, Hapus (if authorized), Rincian */}
                  <div className={`grid gap-1.5 text-xs ${canManageUmkm(umkm) ? 'grid-cols-3' : 'grid-cols-1'}`}>
                    {canManageUmkm(umkm) && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEditProduct(product, umkm)}
                          className="py-1.5 px-1 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 font-bold transition flex items-center justify-center gap-1 cursor-pointer border border-blue-200/60"
                          title="Edit produk ini"
                        >
                          <Edit3 size={12} />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setProductToDelete({ product, umkm })}
                          className="py-1.5 px-1 rounded-lg bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 font-bold transition flex items-center justify-center gap-1 cursor-pointer border border-rose-200/60"
                          title="Hapus produk ini"
                        >
                          <Trash2 size={12} />
                          <span>Hapus</span>
                        </button>
                      </>
                    )}

                    {/* DETAIL BUTTON */}
                    <button
                      type="button"
                      onClick={() => setSelectedProductDetail({ product, umkm })}
                      className="py-1.5 px-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition text-center cursor-pointer flex items-center justify-center gap-1 border border-slate-200"
                      title="Lihat detail lengkap"
                    >
                      <Eye size={12} />
                      <span>Rincian</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      ) : (

        /* ================= 2. TABLE VIEW (Daftar Lengkap & Cepat) ================= */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-extrabold text-[11px] tracking-wider">
                  <th className="py-3 px-3 w-10 text-center">
                    {canManageAnyProduct && (
                      <button
                        type="button"
                        onClick={handleSelectAllFiltered}
                        className="cursor-pointer text-indigo-600 hover:text-indigo-800"
                        title={isAllFilteredSelected ? 'Batal Pilih Semua' : 'Pilih Semua'}
                      >
                        {isAllFilteredSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                      </button>
                    )}
                  </th>
                  <th className="py-3 px-3">Produk & Foto</th>
                  <th className="py-3 px-3">UMKM Pemilik</th>
                  <th className="py-3 px-3">Kategori</th>
                  <th className="py-3 px-3">Harga</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedProducts.map(({ product, umkm, key }) => {
                  const isSelected = selectedProductKeys.includes(key);

                  return (
                    <tr 
                      key={key} 
                      className={`hover:bg-slate-50/80 transition ${
                        isSelected ? 'bg-indigo-50/30' : ''
                      }`}
                    >
                      {/* Checkbox column */}
                      <td className="py-3 px-3 text-center">
                        {canManageUmkm(umkm) && (
                          <button
                            type="button"
                            onClick={() => handleToggleSelectProduct(key, umkm)}
                            className={`w-5 h-5 rounded flex items-center justify-center transition cursor-pointer mx-auto ${
                              isSelected 
                                ? 'bg-indigo-600 text-white' 
                                : 'bg-white border border-slate-300 text-slate-400 hover:border-indigo-500'
                            }`}
                          >
                            {isSelected ? <Check size={13} strokeWidth={3} /> : null}
                          </button>
                        )}
                      </td>

                      {/* Product Thumbnail & Name */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={sanitizeSafeImageUrl(product.fotoUrl, 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80')}
                            alt={product.namaProduk}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 cursor-pointer"
                            onClick={() => setSelectedProductDetail({ product, umkm })}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80';
                            }}
                          />
                          <div className="min-w-0">
                            <div 
                              onClick={() => setSelectedProductDetail({ product, umkm })}
                              className="font-extrabold text-slate-900 hover:text-emerald-700 cursor-pointer truncate max-w-xs"
                              title={product.namaProduk}
                            >
                              {product.namaProduk}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate max-w-xs">
                              {product.deskripsi || 'Tidak ada deskripsi'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* UMKM Pemilik */}
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800">{umkm.namaUsaha}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <MapPin size={11} className="text-slate-400" />
                          <span>{umkm.dusun}</span>
                        </div>
                      </td>

                      {/* Kategori */}
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          {product.kategori || umkm.kategori}
                        </span>
                      </td>

                      {/* Harga */}
                      <td className="py-3 px-3 font-mono font-extrabold text-slate-900">
                        {product.harga > 0 ? formatRupiah(product.harga) : 'Hubungi Penjual'}
                      </td>

                      {/* Status Unggulan */}
                      <td className="py-3 px-3 text-center">
                        {product.isUnggulan ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                            <Sparkles size={10} className="text-amber-600" /> Unggulan
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">Reguler</span>
                        )}
                      </td>

                      {/* Aksi Cepat: Edit, Hapus, Rincian */}
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {canManageUmkm(umkm) && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditProduct(product, umkm)}
                                className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 transition cursor-pointer border border-blue-200"
                                title="Edit data produk"
                              >
                                <Edit3 size={13} />
                              </button>

                              <button
                                type="button"
                                onClick={() => setProductToDelete({ product, umkm })}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 transition cursor-pointer border border-rose-200"
                                title="Hapus produk"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}

                          {/* View Detail Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedProductDetail({ product, umkm })}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer border border-slate-200"
                            title="Lihat detail rincian"
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      {filteredProducts.length > 0 && (
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Info Total Data */}
          <div className="text-xs text-slate-500 text-center md:text-left">
            Menampilkan <span className="font-bold text-slate-900">{startItem}</span> - <span className="font-bold text-slate-900">{endItem}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> produk
            {searchQuery && <span className="text-slate-400"> (difilter dari {allProducts.length} total)</span>}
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
              <option value={8}>8 produk</option>
              <option value={12}>12 produk</option>
              <option value={24}>24 produk</option>
              <option value={48}>48 produk</option>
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
                    className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-2xs ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-emerald-500/20'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-100 bg-white'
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

      {/* Floating Multi-Delete Action Bar (Appears when 1 or more items are selected) */}
      {canManageAnyProduct && selectedProductKeys.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex flex-wrap items-center gap-4 animate-bounce-subtle max-w-xl w-[92%] sm:w-auto justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs">
              {selectedProductKeys.length}
            </span>
            <div>
              <div className="text-xs font-bold">
                {selectedProductKeys.length} Produk Dipilih
              </div>
              <div className="text-[10px] text-slate-400">
                Klik tombol merah untuk Hapus Massal (Multi Delete)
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
              className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition flex items-center gap-1.5 shadow-lg shadow-rose-600/30 cursor-pointer"
            >
              <Trash2 size={14} />
              <span>Hapus Terpilih ({selectedProductKeys.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal 1: Product Detail View */}
      {selectedProductDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                <Store size={14} />
                <span>{selectedProductDetail.umkm.namaUsaha}</span>
              </span>
              <button
                onClick={() => setSelectedProductDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                title="Tutup Modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div className="h-60 rounded-2xl overflow-hidden bg-slate-100 relative">
                <img
                  src={sanitizeSafeImageUrl(selectedProductDetail.product.fotoUrl, 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80')}
                  alt={selectedProductDetail.product.namaProduk}
                  className="w-full h-full object-cover"
                />
                {selectedProductDetail.product.isUnggulan && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500 text-slate-950 flex items-center gap-1 shadow-md">
                    <Sparkles size={12} /> Produk Unggulan Desa
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{selectedProductDetail.product.namaProduk}</h3>
                <div className="text-lg font-black text-emerald-700 mt-1">
                  {selectedProductDetail.product.harga > 0 ? formatRupiah(selectedProductDetail.product.harga) : 'Hubungi Penjual'}
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed whitespace-pre-line">
                  {selectedProductDetail.product.deskripsi || 'Tidak ada deskripsi rinci untuk produk ini.'}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Pemilik Usaha:</span>
                  <span className="font-bold text-slate-800">{selectedProductDetail.umkm.namaPemilik}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Kategori:</span>
                  <span className="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                    {selectedProductDetail.product.kategori || selectedProductDetail.umkm.kategori}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Lokasi Dusun:</span>
                  <span className="font-semibold text-slate-800">{selectedProductDetail.umkm.alamatUsaha} ({selectedProductDetail.umkm.dusun})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Legalitas Usaha:</span>
                  <span className="font-semibold text-teal-700">{selectedProductDetail.umkm.statusLegalitas}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {canManageUmkm(selectedProductDetail.umkm) && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenEditProduct(selectedProductDetail.product, selectedProductDetail.umkm);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-blue-200"
                    >
                      <Edit3 size={13} /> 
                      <span>Edit Produk</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProductToDelete({ product: selectedProductDetail.product, umkm: selectedProductDetail.umkm });
                      }}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-rose-200"
                    >
                      <Trash2 size={13} /> 
                      <span>Hapus</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const id = selectedProductDetail.umkm.id;
                    setSelectedProductDetail(null);
                    onNavigateToMap(id);
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition flex items-center gap-1 cursor-pointer"
                >
                  <MapPin size={13} /> Peta
                </button>
              </div>

              <a
                href={`https://wa.me/${sanitizeWhatsappDigits(selectedProductDetail.umkm.noWhatsapp)}?text=Halo%20${encodeURIComponent(selectedProductDetail.umkm.namaUsaha)},%20saya%20tertarik%20dengan%20produk%20${encodeURIComponent(selectedProductDetail.product.namaProduk)}.`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 shadow-sm transition flex items-center gap-1.5"
              >
                <Phone size={13} /> Pesan WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Form Edit / Tambah Produk */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  {modalMode === 'add' ? <Plus size={18} /> : <Edit3 size={18} />}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {modalMode === 'add' ? 'Tambah Produk Baru ke Katalog' : 'Edit Data Produk Katalog'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {modalMode === 'add' ? 'Masukkan rincian barang / jasa yang ditawarkan' : 'Perbarui data informasi harga, foto, dan deskripsi produk'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProductForm} className="py-4 space-y-4">
              
              {/* UMKM Pemilik */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Store size={13} className="text-emerald-600" />
                  <span>UMKM Pemilik Usaha <span className="text-red-500">*</span></span>
                </label>
                <select
                  value={editUmkmId}
                  onChange={(e) => setEditUmkmId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition cursor-pointer"
                  required
                >
                  {manageableUmkmList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.namaUsaha} ({u.namaPemilik} • {u.dusun})
                    </option>
                  ))}
                </select>
              </div>

              {/* Nama Produk */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Nama Produk / Jasa <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Misal: Kopi Robusta Fine Grade 250gr..."
                  value={editNamaProduk}
                  onChange={(e) => setEditNamaProduk(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                  required
                />
              </div>

              {/* Kategori & Harga Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Kategori Produk
                  </label>
                  <select
                    value={editKategori}
                    onChange={(e) => setEditKategori(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition cursor-pointer"
                  >
                    <option value="Kuliner & Makanan">Kuliner & Makanan</option>
                    <option value="Fashion & Konveksi">Fashion & Konveksi</option>
                    <option value="Kriya & Kerajinan">Kriya & Kerajinan</option>
                    <option value="Pertanian & Peternakan">Pertanian & Peternakan</option>
                    <option value="Jasa & Bengkel">Jasa & Bengkel</option>
                    <option value="Digital & Percetakan">Digital & Percetakan</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>Harga Jual (Rp)</span>
                    <span className="text-[11px] font-extrabold text-emerald-700 font-mono">
                      {formatRupiah(Number(editHarga) || 0)}
                    </span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    placeholder="25000"
                    value={editHarga}
                    onChange={(e) => setEditHarga(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition font-mono"
                  />
                </div>
              </div>

              {/* Status Unggulan */}
              <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-amber-950">Jadikan Komoditas Unggulan Desa</div>
                    <div className="text-[10px] text-amber-700">Tampilkan tanda khusus dan prioritaskan di barisan awal</div>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editIsUnggulan}
                    onChange={(e) => setEditIsUnggulan(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              {/* Foto URL + Presets + Upload */}
              <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <ImageIcon size={13} className="text-indigo-600" />
                    <span>Foto Produk</span>
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shadow-2xs">
                    <Upload size={12} />
                    <span>Pilih Foto dari Perangkat</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImageFile(file, 800, 800, 0.82);
                            setEditFotoUrl(compressed);
                          } catch {
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              if (ev.target?.result) setEditFotoUrl(ev.target.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="flex gap-2.5 items-start">
                  <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100 relative">
                    {editFotoUrl ? (
                      <img
                        src={sanitizeSafeImageUrl(editFotoUrl, 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80')}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <ImageIcon size={20} />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      placeholder="Atau tempel tautan URL foto di sini..."
                      value={editFotoUrl}
                      onChange={(e) => setEditFotoUrl(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 bg-white focus:outline-none focus:border-emerald-500"
                    />
                    <span className="text-[10px] text-slate-400 block">
                      Unggah file foto dari HP/laptop atau gunakan tautan URL
                    </span>
                  </div>
                </div>

                {/* Preset Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar pt-1 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 shrink-0">Preset Cepat:</span>
                  {PHOTO_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setEditFotoUrl(preset.url);
                        if (modalMode === 'add') setEditKategori(preset.category);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition shrink-0 cursor-pointer ${
                        editFotoUrl === preset.url
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Deskripsi Produk */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={3}
                  placeholder="Jelaskan keunggulan, bahan baku, berat/ukuran, dan cara pemesanan produk..."
                  value={editDeskripsi}
                  onChange={(e) => setEditDeskripsi(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} strokeWidth={3} />
                  <span>{modalMode === 'add' ? 'Simpan Produk Baru' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Konfirmasi Hapus Produk (Satuan) */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-extrabold text-slate-900">
                Hapus Produk dari Katalog?
              </h3>
              <p className="text-xs text-slate-500">
                Apakah Anda yakin ingin menghapus produk ini? Produk tidak akan lagi tampil di etalase desa.
              </p>
            </div>

            {/* Product Snapshot */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3">
              <img
                src={productToDelete.product.fotoUrl}
                alt={productToDelete.product.namaProduk}
                className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-extrabold text-slate-900 truncate">
                  {productToDelete.product.namaProduk}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold truncate">
                  {productToDelete.umkm.namaUsaha}
                </div>
                <div className="text-[11px] font-mono font-bold text-slate-700">
                  {formatRupiah(productToDelete.product.harga)}
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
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
                <span>Ya, Hapus Produk</span>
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
                Hapus {selectedProductKeys.length} Produk Sekaligus?
              </h3>
              <p className="text-xs text-slate-500">
                Anda akan menghapus <strong>{selectedProductKeys.length} produk</strong> sekaligus (Multi Delete). Tindakan ini akan menghapus produk-produk terpilih secara permanen dari katalog etalase desa.
              </p>
            </div>

            {/* List preview of items to be deleted */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl max-h-48 overflow-y-auto space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Daftar Produk yang Dipilih:
              </div>
              {selectedProductKeys.map((key) => {
                const [pid, uid] = key.split(':::');
                const matched = allProducts.find((p) => p.product.id === pid && p.umkm.id === uid);
                if (!matched) return null;
                return (
                  <div key={key} className="flex items-center gap-2 text-xs py-1 border-b border-slate-100 last:border-b-0">
                    <img
                      src={matched.product.fotoUrl}
                      alt={matched.product.namaProduk}
                      className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 truncate">{matched.product.namaProduk}</div>
                      <div className="text-[10px] text-slate-500 truncate">{matched.umkm.namaUsaha}</div>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-600 shrink-0">
                      {formatRupiah(matched.product.harga)}
                    </span>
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
                <span>Ya, Hapus Semua ({selectedProductKeys.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
