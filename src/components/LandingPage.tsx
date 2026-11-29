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
  Filter, 
  ArrowUpDown, 
  Eye, 
  Building2, 
  User as UserIcon, 
  ArrowRight, 
  Plus, 
  Truck, 
  ShieldCheck, 
  CreditCard,
  Heart,
  ChevronDown,
  LogOut,
  Palette,
  Edit3,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import { Umkm, ProdukUmkm, User, CartItem } from '../types';
import { formatRupiah } from '../utils/masking';
import { sanitizeSafeImageUrl, sanitizeWhatsappDigits } from '../utils/security';

const DEFAULT_PRODUCT_IMAGE = 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80';

interface LandingPageProps {
  umkmList: Umkm[];
  currentUser?: User;
  isAuthenticated: boolean;
  cartItems: CartItem[];
  onAddToCart: (product: ProdukUmkm, umkm: Umkm) => void;
  onBuyNow: (product: ProdukUmkm, umkm: Umkm) => void;
  onOpenCart: () => void;
  onOpenLogin: () => void;
  onNavigateToDashboard?: () => void;
  onOpenTemplatePicker?: () => void;
  onLogout?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  umkmList,
  currentUser,
  isAuthenticated,
  cartItems,
  onAddToCart,
  onBuyNow,
  onOpenCart,
  onOpenLogin,
  onNavigateToDashboard,
  onOpenTemplatePicker,
  onLogout,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedDusun, setSelectedDusun] = useState<string>('Semua');
  const [onlyUnggulan, setOnlyUnggulan] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'name_asc'>('default');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Detail Modal State
  const [selectedProductDetail, setSelectedProductDetail] = useState<{ product: ProdukUmkm; umkm: Umkm } | null>(null);

  // Added to cart feedback toast
  const [addedToast, setAddedToast] = useState<string | null>(null);

  // Extract all products with their parent UMKM
  const allProductsWithUmkm = useMemo(() => {
    const list: Array<{ product: ProdukUmkm; umkm: Umkm }> = [];
    umkmList.forEach((umkm) => {
      (umkm.produk || []).forEach((prod) => {
        list.push({ product: prod, umkm });
      });
    });
    return list;
  }, [umkmList]);

  // Extract category options
  const categoryOptions = useMemo(() => {
    const cats = new Set<string>();
    allProductsWithUmkm.forEach((item) => {
      if (item.product.kategori) cats.add(item.product.kategori);
      if (item.umkm.kategori) cats.add(item.umkm.kategori);
    });
    return ['Semua', ...Array.from(cats)];
  }, [allProductsWithUmkm]);

  // Extract dusun options
  const dusunOptions = useMemo(() => {
    const setDus = new Set<string>();
    umkmList.forEach((u) => {
      if (u.dusun) setDus.add(u.dusun);
    });
    return ['Semua', ...Array.from(setDus)];
  }, [umkmList]);

  // Filtered and Sorted Products
  const filteredProducts = useMemo(() => {
    let result = allProductsWithUmkm.filter(({ product, umkm }) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = product.namaProduk.toLowerCase().includes(q);
        const matchDesc = (product.deskripsi || '').toLowerCase().includes(q);
        const matchUmkm = umkm.namaUsaha.toLowerCase().includes(q);
        const matchKat = (product.kategori || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc && !matchUmkm && !matchKat) return false;
      }

      // Category
      if (selectedCategory !== 'Semua') {
        const catMatch = product.kategori === selectedCategory || umkm.kategori === selectedCategory;
        if (!catMatch) return false;
      }

      // Dusun
      if (selectedDusun !== 'Semua' && umkm.dusun !== selectedDusun) {
        return false;
      }

      // Unggulan
      if (onlyUnggulan && !product.isUnggulan) {
        return false;
      }

      return true;
    });

    // Sorting
    if (sortBy === 'price_asc') {
      result.sort((a, b) => a.product.harga - b.product.harga);
    } else if (sortBy === 'price_desc') {
      result.sort((a, b) => b.product.harga - a.product.harga);
    } else if (sortBy === 'name_asc') {
      result.sort((a, b) => a.product.namaProduk.localeCompare(b.product.namaProduk));
    }

    return result;
  }, [allProductsWithUmkm, searchQuery, selectedCategory, selectedDusun, onlyUnggulan, sortBy]);

  // View Mode & Pagination State
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(8);

  // Reset pagination saat filter atau viewMode berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedDusun, onlyUnggulan, sortBy, rowsPerPage, viewMode]);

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

  const handleAddToCartWithFeedback = (product: ProdukUmkm, umkm: Umkm) => {
    onAddToCart(product, umkm);
    setAddedToast(`"${product.namaProduk}" berhasil dimasukkan ke keranjang!`);
    setTimeout(() => {
      setAddedToast(null);
    }, 2400);
  };

  const totalCartCount = cartItems.reduce((acc, it) => acc + it.quantity, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      
      {/* 1. TOP NAVBAR LANDING PAGE */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          
          {/* Logo & Village Name */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Store size={20} className="stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 block truncate">
                PASAR UMKM SUKAMAJU
              </span>
              <p className="text-[11px] text-slate-500 font-medium truncate hidden sm:block">
                Katalog Produk &amp; Komoditas Warga Desa Sukamaju
              </p>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="h-10 relative px-3 sm:px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer border border-slate-200 whitespace-nowrap shrink-0"
              title="Buka Keranjang Belanja"
            >
              <div className="relative">
                <ShoppingBag size={17} className="text-emerald-700" />
                {totalCartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {totalCartCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline tabular-nums">
                Keranjang{totalCartCount > 0 ? ` (${totalCartCount})` : ''}
              </span>
            </button>

            {onOpenTemplatePicker && (
              <button
                type="button"
                onClick={onOpenTemplatePicker}
                className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold text-xs transition-colors border border-slate-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title="Ganti Tema UI & Desain"
              >
                <Palette size={15} className="text-amber-600" />
                <span className="hidden md:inline">Tema UI</span>
              </button>
            )}

            {isAuthenticated && currentUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onNavigateToDashboard}
                  className="h-10 px-3.5 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Building2 size={15} />
                  <span>Dashboard Desa</span>
                  <ArrowRight size={13} className="hidden sm:inline" />
                </button>

                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-semibold text-xs transition-colors border border-slate-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    title={`Keluar dari akun (${currentUser.name})`}
                  >
                    <LogOut size={14} />
                    <span className="hidden lg:inline">Keluar</span>
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <UserIcon size={14} />
                <span>Masuk / Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Toast Notification Banner */}
      {addedToast && (
        <div className="fixed top-20 right-4 z-50 bg-emerald-700 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-top-2 duration-200 border border-emerald-500">
          <CheckCircle2 size={16} className="text-emerald-300 shrink-0" />
          <span>{addedToast}</span>
        </div>
      )}

      {/* 2. HERO BANNER SECTION */}
      <section className="relative overflow-hidden banner-sheen bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950 text-white py-12 sm:py-16 px-4 sm:px-6">
        {/* Ambient Aurora Glow Orbs (Non-interactive) */}
        <div className="pointer-events-none absolute -top-24 -left-20 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl animate-aurora" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-teal-300/15 blur-3xl animate-aurora" style={{ animationDelay: '3s' }} />

        <div className="max-w-4xl mx-auto text-center space-y-5 relative z-10 animate-fade-in-slide-up">
          
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            Pemberdayaan Ekonomi Lokal · Desa Sukamaju
          </p>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl mx-auto">
            Pusat Produk Unggulan &amp; UMKM Desa Sukamaju
          </h1>

          <p className="text-sm sm:text-base text-emerald-100/90 max-w-2xl mx-auto leading-relaxed">
            Belanja langsung dari petani, pengrajin batik, dan pelaku usaha lokal Sukamaju. Terverifikasi pemerintah desa untuk menggerakkan ekonomi warga.
          </p>

          {/* Quick Search in Hero */}
          <div className="max-w-xl mx-auto pt-2">
            <div className="relative flex items-center">
              <Search size={18} className="absolute left-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kopi, batik, keripik, madu, atau nama UMKM..."
                className="w-full pl-11 pr-24 py-3.5 rounded-2xl bg-white text-slate-900 text-xs sm:text-sm font-medium shadow-lg focus:outline-none focus:ring-4 focus:ring-emerald-500/30 transition placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-16 text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
                  title="Hapus kata kunci"
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="button"
                className="absolute right-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs btn-shine-sweep btn-interactive cursor-pointer"
              >
                Cari
              </button>
            </div>
          </div>

          {/* Clean Trust Strip */}
          <div className="pt-5 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto text-left">
            <div className="flex items-center gap-2.5">
              <Store size={18} className="text-emerald-300 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white tabular-nums">{umkmList.length} UMKM</div>
                <div className="text-[11px] text-emerald-200/75">Warga Binaan</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <ShieldCheck size={18} className="text-emerald-300 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Legalitas NIB</div>
                <div className="text-[11px] text-emerald-200/75">Terverifikasi Desa</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Truck size={18} className="text-emerald-300 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Kurir Desa</div>
                <div className="text-[11px] text-emerald-200/75">Antar Cepat</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <CreditCard size={18} className="text-emerald-300 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">QRIS &amp; COD</div>
                <div className="text-[11px] text-emerald-200/75">Bayar Mudah</div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. KATALOG PRODUK SECTION */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex-1 w-full space-y-6">
        
        {/* Section Header & Filters Bar */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-4">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                <span>Eksplorasi Katalog Komoditas</span>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  ({filteredProducts.length} produk)
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih produk langsung, masukkan keranjang, atau klik Beli Sekarang untuk checkout.
              </p>
            </div>

            {/* Quick Sort, Dusun, and View Mode Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Filter Dusun */}
              <div className="relative">
                <select
                  value={selectedDusun}
                  onChange={(e) => setSelectedDusun(e.target.value)}
                  className="pl-3 pr-7 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-500 cursor-pointer appearance-none"
                >
                  {dusunOptions.map((dus) => (
                    <option key={dus} value={dus}>
                      {dus === 'Semua' ? 'Semua Dusun' : dus}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              {/* Urutan Harga */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="pl-3 pr-7 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-500 cursor-pointer appearance-none"
                >
                  <option value="default">Urutan Standar</option>
                  <option value="price_asc">Harga Terendah</option>
                  <option value="price_desc">Harga Tertinggi</option>
                  <option value="name_asc">Nama Produk (A-Z)</option>
                </select>
                <ArrowUpDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              {/* View Mode Toggle: Grid vs Table */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white text-emerald-700 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Tampilan Grid Kartu"
                >
                  <LayoutGrid size={13} />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white text-emerald-700 shadow-2xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Tampilan Tabel Komoditas"
                >
                  <List size={13} />
                  <span className="hidden sm:inline">Tabel</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Pills Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            {categoryOptions.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer shrink-0 text-xs ${
                  selectedCategory === cat
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}

            {/* Toggle Unggulan */}
            <button
              type="button"
              onClick={() => setOnlyUnggulan(!onlyUnggulan)}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer shrink-0 text-xs flex items-center gap-1.5 ${
                onlyUnggulan
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <span>⭐ Produk Unggulan</span>
            </button>
          </div>

        </div>

        {/* Products Display (Grid vs Table) */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
              <Search size={28} />
            </div>
            <h3 className="text-base font-extrabold text-slate-800">Tidak ada produk yang cocok</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Coba sesuaikan kata kunci pencarian Anda atau kembalikan kategori ke "Semua".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
                setSelectedDusun('Semua');
                setOnlyUnggulan(false);
              }}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold transition cursor-pointer"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* ================= 1. GRID VIEW ================= */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {paginatedProducts.map(({ product, umkm }, idx) => (
              <div
                key={product.id}
                className={`bg-white rounded-2xl border border-slate-200/90 overflow-hidden animate-card-reveal stagger-${(idx % 8) + 1} hover:shadow-xl hover:-translate-y-1.5 hover:border-emerald-300/70 transition-all duration-300 ease-out flex flex-col justify-between group`}
              >
                {/* Product Photo Container */}
                <div className="relative aspect-4/3 bg-slate-100 overflow-hidden">
                  <img
                    src={sanitizeSafeImageUrl(product.fotoUrl, DEFAULT_PRODUCT_IMAGE)}
                    alt={product.namaProduk}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_IMAGE;
                    }}
                  />

                  {/* Maximum 1 subtle tag on image */}
                  {product.isUnggulan && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500 text-white shadow-xs">
                      Unggulan
                    </span>
                  )}

                  {/* Detail View Quick Button */}
                  <button
                    type="button"
                    onClick={() => setSelectedProductDetail({ product, umkm })}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow-sm flex items-center justify-center opacity-90 group-hover:opacity-100 group-hover:scale-105 btn-interactive cursor-pointer"
                    title="Lihat rincian produk"
                  >
                    <Eye size={14} />
                  </button>
                </div>

                {/* Card Content Details */}
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] text-slate-500 font-medium truncate">
                      {product.kategori || umkm.kategori} · {umkm.dusun}
                    </div>

                    <h3 
                      onClick={() => setSelectedProductDetail({ product, umkm })}
                      className="font-bold text-sm sm:text-[15px] text-slate-900 mt-1 line-clamp-1 hover:text-emerald-700 transition cursor-pointer"
                      title={product.namaProduk}
                    >
                      {product.namaProduk}
                    </h3>

                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {umkm.namaUsaha}
                    </p>
                  </div>

                  {/* Price Row */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-baseline justify-between">
                    <span className="text-[11px] text-slate-400 font-medium">Harga</span>
                    <span className="text-[15px] font-extrabold text-slate-900 font-mono tabular-nums">
                      {product.harga > 0 ? formatRupiah(product.harga) : 'Hubungi Penjual'}
                    </span>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddToCartWithFeedback(product, umkm)}
                    className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold btn-interactive flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                    title="Masukkan ke Keranjang"
                  >
                    <Plus size={14} className="text-emerald-700 shrink-0" />
                    <span>Keranjang</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBuyNow(product, umkm)}
                    className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold btn-shine-sweep btn-interactive flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap group/btn"
                    title="Beli sekarang & langsung checkout"
                  >
                    <span>Beli</span>
                    <ArrowRight size={13} className="shrink-0 group-hover/btn:translate-x-0.5 transition-transform" />
                  </button>
                </div>

              </div>
            ))}
          </div>
        ) : (
          /* ================= 2. TABLE VIEW ================= */
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[11px] tracking-wider">
                    <th className="py-3.5 px-4">Komoditas &amp; Foto</th>
                    <th className="py-3.5 px-4">UMKM &amp; Wilayah</th>
                    <th className="py-3.5 px-4">Kategori</th>
                    <th className="py-3.5 px-4">Harga Satuan</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-center">Aksi Belanja</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedProducts.map(({ product, umkm }) => (
                    <tr key={product.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={sanitizeSafeImageUrl(product.fotoUrl, DEFAULT_PRODUCT_IMAGE)}
                            alt={product.namaProduk}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0 cursor-pointer"
                            onClick={() => setSelectedProductDetail({ product, umkm })}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_IMAGE;
                            }}
                          />
                          <div className="min-w-0">
                            <div 
                              onClick={() => setSelectedProductDetail({ product, umkm })}
                              className="font-bold text-slate-900 hover:text-emerald-700 cursor-pointer truncate max-w-xs"
                              title={product.namaProduk}
                            >
                              {product.namaProduk}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate max-w-xs">
                              {product.deskripsi || 'Produk resmi UMKM warga desa'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{umkm.namaUsaha}</div>
                        <div className="text-[11px] text-slate-500">{umkm.dusun}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-600 font-medium">
                        {product.kategori || umkm.kategori}
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-slate-900 text-sm tabular-nums">
                        {product.harga > 0 ? formatRupiah(product.harga) : 'Hubungi UMKM'}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        {product.isUnggulan ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-200">
                            ⭐ Unggulan
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">Reguler</span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAddToCartWithFeedback(product, umkm)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition flex items-center gap-1 cursor-pointer"
                            title="Tambah ke Keranjang"
                          >
                            <Plus size={13} className="text-emerald-600" />
                            <span>+ Keranjang</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onBuyNow(product, umkm)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition flex items-center gap-1 cursor-pointer shadow-xs shadow-emerald-600/30"
                            title="Beli Sekarang & Checkout Langsung"
                          >
                            <span>Beli Sekarang</span>
                            <ArrowRight size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedProductDetail({ product, umkm })}
                            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                            title="Lihat Rincian"
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. PAGINATION BAR FOR LANDING PAGE */}
        {filteredProducts.length > 0 && (
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Info Total Data */}
            <div className="text-xs text-slate-500 text-center md:text-left">
              Menampilkan <span className="font-bold text-slate-900">{startItem}</span> - <span className="font-bold text-slate-900">{endItem}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> produk komoditas desa
              {searchQuery && <span className="text-slate-400"> (difilter dari {allProductsWithUmkm.length} total)</span>}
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
                <option value={16}>16 produk</option>
                <option value={24}>24 produk</option>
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

      </main>

      {/* 4. PRODUCT DETAIL MODAL */}
      {selectedProductDetail && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-enter-fade">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl p-5 sm:p-6 border border-slate-200 space-y-4 animate-pop-in">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Rincian Produk UMKM Desa
              </span>
              <button
                onClick={() => setSelectedProductDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Photo */}
            <div className="rounded-2xl overflow-hidden aspect-video bg-slate-100 border border-slate-200 relative">
              <img
                src={sanitizeSafeImageUrl(selectedProductDetail.product.fotoUrl, DEFAULT_PRODUCT_IMAGE)}
                alt={selectedProductDetail.product.namaProduk}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_IMAGE;
                }}
              />
              {selectedProductDetail.product.isUnggulan && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500 text-white shadow-sm">
                  Komoditas Unggulan
                </span>
              )}
            </div>

            {/* Information */}
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                  {selectedProductDetail.product.namaProduk}
                </h3>
                <span className="text-base font-extrabold text-emerald-700 font-mono tabular-nums shrink-0">
                  {formatRupiah(selectedProductDetail.product.harga)}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {selectedProductDetail.product.deskripsi || 'Produk unggulan berkualitas asli warga Desa Sukamaju.'}
              </p>
            </div>

            {/* Seller Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Store size={14} className="text-emerald-600" />
                <span>Diproduksi oleh: {selectedProductDetail.umkm.namaUsaha}</span>
              </div>
              <div className="text-[11px] text-slate-500 space-y-1">
                <div>Pemilik: <strong>{selectedProductDetail.umkm.namaPemilik}</strong></div>
                <div>Lokasi: {selectedProductDetail.umkm.alamatUsaha}, {selectedProductDetail.umkm.dusun}</div>
                <div>Status Legalitas: <strong className="text-emerald-700">{selectedProductDetail.umkm.statusLegalitas}</strong></div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <a
                  href={`https://wa.me/${sanitizeWhatsappDigits(selectedProductDetail.umkm.noWhatsapp)}?text=Halo%20${encodeURIComponent(selectedProductDetail.umkm.namaUsaha)},%20saya%20tertarik%20dengan%20produk%20${encodeURIComponent(selectedProductDetail.product.namaProduk)}.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <Phone size={14} className="text-emerald-600" />
                  <span>Chat Penjual</span>
                </a>

                {(currentUser?.role === 'super_admin' || (currentUser?.nik && currentUser.nik === selectedProductDetail.umkm.nikPemilik)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductDetail(null);
                      if (onNavigateToDashboard) onNavigateToDashboard();
                    }}
                    className="px-3 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border border-blue-200"
                    title="Kelola data dan foto produk di dashboard"
                  >
                    <Edit3 size={13} />
                    <span>Edit Produk</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    handleAddToCartWithFeedback(selectedProductDetail.product, selectedProductDetail.umkm);
                    setSelectedProductDetail(null);
                  }}
                  className="w-1/2 sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  + Keranjang
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const prod = selectedProductDetail.product;
                    const umk = selectedProductDetail.umkm;
                    setSelectedProductDetail(null);
                    onBuyNow(prod, umk);
                  }}
                  className="w-1/2 sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition cursor-pointer"
                >
                  Beli Sekarang
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 5. FOOTER */}
      <footer className="bg-white border-t border-slate-200/90 py-8 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto space-y-2">
          <div className="font-extrabold text-slate-800">
            Sistem Informasi Pelayanan Warga &amp; Pemberdayaan UMKM Desa Sukamaju
          </div>
          <p className="text-[11px] text-slate-400">
            Kecamatan Cilaku · Kabupaten Cianjur · Jawa Barat
          </p>
        </div>
      </footer>

    </div>
  );
};
