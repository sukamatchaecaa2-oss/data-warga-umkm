import React, { useState } from 'react';
import { 
  Store, 
  Plus, 
  ShoppingBag, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Edit3, 
  Trash2,
  Phone, 
  MapPin, 
  X, 
  FileText, 
  Sparkles,
  DollarSign,
  Users,
  Upload
} from 'lucide-react';
import { User, Warga, Umkm, KategoriUmkm, StatusLegalitas, ProdukUmkm } from '../types';
import { formatRupiah, maskNik } from '../utils/masking';
import { compressImageFile } from '../utils/imageCompressor';
import { sanitizeSafeImageUrl } from '../utils/security';

interface WargaUmkmSelfServiceProps {
  currentUser: User;
  wargaList: Warga[];
  umkmList: Umkm[];
  onSaveUmkm: (umkm: Umkm) => void;
  onOpenSubmitSkuForUmkm: (umkm: Umkm) => void;
}

export const WargaUmkmSelfService: React.FC<WargaUmkmSelfServiceProps> = ({
  currentUser,
  wargaList,
  umkmList,
  onSaveUmkm,
  onOpenSubmitSkuForUmkm,
}) => {
  const currentWarga = currentUser.nik ? wargaList.find((w) => w.nik === currentUser.nik) : undefined;
  const effectiveNik = currentWarga?.nik || currentUser.nik || '';
  const myUmkmList = effectiveNik ? umkmList.filter((u) => u.nikPemilik === effectiveNik) : [];

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [selectedUmkmForProduct, setSelectedUmkmForProduct] = useState<Umkm | null>(null);

  // Form State for Pendaftaran UMKM Mandiri
  const [namaUsaha, setNamaUsaha] = useState('');
  const [kategori, setKategori] = useState<KategoriUmkm>('Kuliner & Makanan');
  const [deskripsi, setDeskripsi] = useState('');
  const [tahunBerdiri, setTahunBerdiri] = useState<number>(new Date().getFullYear());
  const [omzetBulanan, setOmzetBulanan] = useState<number>(5000000);
  const [jumlahTenagaKerja, setJumlahTenagaKerja] = useState<number>(2);
  const [nib, setNib] = useState('');
  const [statusLegalitas, setStatusLegalitas] = useState<StatusLegalitas>('Dalam Proses');
  const [noWhatsapp, setNoWhatsapp] = useState(currentWarga?.noHp || '08123456789');
  const [instagram, setInstagram] = useState('');
  const [alamatUsaha, setAlamatUsaha] = useState(currentWarga?.alamat || '');
  const [rt, setRt] = useState(currentWarga?.rt || '01');
  const [rw, setRw] = useState(currentWarga?.rw || '01');
  const [dusun, setDusun] = useState(currentWarga?.dusun || 'Dusun Krajan');
  const [fotoTempatUrl, setFotoTempatUrl] = useState(
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80'
  );

  // Form State for Tambah Produk Baru
  const [namaProduk, setNamaProduk] = useState('');
  const [kategoriProduk, setKategoriProduk] = useState('');
  const [hargaProduk, setHargaProduk] = useState<number>(25000);
  const [deskripsiProduk, setDeskripsiProduk] = useState('');
  const [fotoProdukUrl, setFotoProdukUrl] = useState(
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80'
  );

  const [formSuccessMessage, setFormSuccessMessage] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<{ product: ProdukUmkm; umkm: Umkm } | null>(null);
  const [productToDelete, setProductToDelete] = useState<{ product: ProdukUmkm; umkm: Umkm } | null>(null);

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaUsaha.trim()) return;

    const newUmkm: Umkm = {
      id: `umkm_${Date.now()}`,
      nikPemilik: effectiveNik,
      namaPemilik: currentWarga?.namaLengkap || currentUser.name,
      namaUsaha: namaUsaha.trim(),
      kategori,
      deskripsi: deskripsi.trim() || 'Usaha produktif warga Desa Sukamaju.',
      tahunBerdiri,
      omzetBulanan: Number(omzetBulanan) || 0,
      jumlahTenagaKerja: Number(jumlahTenagaKerja) || 1,
      nib: nib.trim(),
      statusLegalitas,
      noWhatsapp: noWhatsapp.trim(),
      instagram: instagram.trim(),
      alamatUsaha: alamatUsaha.trim() || currentWarga?.alamat || 'Desa Sukamaju',
      rt,
      rw,
      dusun,
      latitude: -6.5950 + (Math.random() - 0.5) * 0.01,
      longitude: 106.8160 + (Math.random() - 0.5) * 0.01,
      fotoTempatUrl: sanitizeSafeImageUrl(
        fotoTempatUrl,
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80'
      ),
      statusVerifikasi: 'Menunggu Verifikasi',
      skuStatus: 'Belum Diajukan',
      createdAt: new Date().toISOString().split('T')[0],
      produk: [],
    };

    onSaveUmkm(newUmkm);
    setIsRegisterModalOpen(false);
    setFormSuccessMessage(`Pendaftaran usaha "${namaUsaha}" berhasil diajukan! Menunggu verifikasi tim perangkat desa.`);
    setTimeout(() => setFormSuccessMessage(null), 6000);

    // Reset Form
    setNamaUsaha('');
    setDeskripsi('');
  };

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUmkmForProduct || !namaProduk.trim()) return;

    const newPrd: ProdukUmkm = {
      id: `prd_${Date.now()}`,
      umkmId: selectedUmkmForProduct.id,
      namaProduk: namaProduk.trim(),
      kategori: kategoriProduk.trim() || selectedUmkmForProduct.kategori,
      harga: Number(hargaProduk) || 0,
      deskripsi: deskripsiProduk.trim(),
      fotoUrl: sanitizeSafeImageUrl(
        fotoProdukUrl,
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80'
      ),
      isUnggulan: true,
    };

    const updatedUmkm: Umkm = {
      ...selectedUmkmForProduct,
      produk: [newPrd, ...(selectedUmkmForProduct.produk || [])],
    };

    onSaveUmkm(updatedUmkm);
    setSelectedUmkmForProduct(null);
    setNamaProduk('');
    setDeskripsiProduk('');
    setFormSuccessMessage(`Produk "${namaProduk}" berhasil ditambahkan ke katalog usaha Anda!`);
    setTimeout(() => setFormSuccessMessage(null), 5000);
  };

  const handleOpenEditProduct = (product: ProdukUmkm, umkm: Umkm) => {
    setEditingProduct({ product, umkm });
    setNamaProduk(product.namaProduk);
    setKategoriProduk(product.kategori || umkm.kategori);
    setHargaProduk(product.harga);
    setDeskripsiProduk(product.deskripsi || '');
    setFotoProdukUrl(product.fotoUrl || '');
  };

  const handleEditProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !namaProduk.trim()) return;

    const updatedPrd: ProdukUmkm = {
      ...editingProduct.product,
      namaProduk: namaProduk.trim(),
      kategori: kategoriProduk.trim() || editingProduct.umkm.kategori,
      harga: Number(hargaProduk) || 0,
      deskripsi: deskripsiProduk.trim(),
      fotoUrl: sanitizeSafeImageUrl(fotoProdukUrl, editingProduct.product.fotoUrl),
    };

    const targetUmkm = umkmList.find((u) => u.id === editingProduct.umkm.id) || editingProduct.umkm;
    const updatedUmkm: Umkm = {
      ...targetUmkm,
      produk: (targetUmkm.produk || []).map((p) =>
        p.id === updatedPrd.id ? updatedPrd : p
      ),
    };

    onSaveUmkm(updatedUmkm);
    setEditingProduct(null);
    setNamaProduk('');
    setDeskripsiProduk('');
    setFormSuccessMessage(`Produk "${updatedPrd.namaProduk}" berhasil diperbarui!`);
    setTimeout(() => setFormSuccessMessage(null), 4000);
  };

  const handleDeleteProductInUmkm = () => {
    if (!productToDelete) return;
    const { product, umkm } = productToDelete;
    const updatedUmkm: Umkm = {
      ...umkm,
      produk: (umkm.produk || []).filter((p) => p.id !== product.id),
    };
    onSaveUmkm(updatedUmkm);
    setProductToDelete(null);
    setFormSuccessMessage(`Produk "${product.namaProduk}" berhasil dihapus.`);
    setTimeout(() => setFormSuccessMessage(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 text-xs font-bold mb-2">
            <Store size={14} className="text-emerald-600" />
            <span>Pemberdayaan Ekonomi Desa</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            UMKM Saya (Layanan Mandiri Warga)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola data usaha milik Anda, daftarkan rintisan baru, dan tambahkan produk ke Katalog Desa.
          </p>
        </div>

        <button
          onClick={() => setIsRegisterModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs transition flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>Daftarkan Usaha Baru</span>
        </button>
      </div>

      {/* Success Notification */}
      {formSuccessMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-medium flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>{formSuccessMessage}</span>
          </div>
          <button onClick={() => setFormSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-900">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Daftar UMKM Warga */}
      {myUmkmList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <Store size={32} />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-base font-bold text-slate-900">Anda Belum Memiliki Usaha Terdaftar</h3>
            <p className="text-xs text-slate-500 mt-1">
              Sebagai warga Desa Sukamaju, Anda dapat mendaftarkan usaha mandiri (kuliner, kerajinan, jasa, perdagangan, dll.) untuk mendapatkan legalitas desa dan pendampingan SKU.
            </p>
          </div>
          <button
            onClick={() => setIsRegisterModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus size={16} />
            <span>Mulai Daftarkan Usaha Anda</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {myUmkmList.map((umkm) => (
            <div
              key={umkm.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
            >
              {/* Header Card UMKM */}
              <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                <div className="flex items-start sm:items-center gap-4">
                  <img
                    src={umkm.fotoTempatUrl}
                    alt={umkm.namaUsaha}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900">
                        {umkm.namaUsaha}
                      </h3>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        umkm.statusVerifikasi === 'Terverifikasi'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : umkm.statusVerifikasi === 'Menunggu Verifikasi'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-red-100 text-red-800 border border-red-200'
                      }`}>
                        {umkm.statusVerifikasi}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{umkm.kategori} • Berdiri sejak tahun {umkm.tahunBerdiri}</p>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2 max-w-2xl">{umkm.deskripsi}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => setSelectedUmkmForProduct(umkm)}
                    className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Tambah Produk</span>
                  </button>
                  <button
                    onClick={() => onOpenSubmitSkuForUmkm(umkm)}
                    className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText size={14} />
                    <span>Ajukan SKU Usaha Ini</span>
                  </button>
                </div>
              </div>

              {/* Rincian Operasional */}
              <div className="p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-white">
                <div>
                  <span className="text-slate-400 block text-[11px]">Omzet Rata-rata</span>
                  <span className="font-bold text-emerald-700 text-sm">{formatRupiah(umkm.omzetBulanan)}/bln</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Tenaga Kerja</span>
                  <span className="font-bold text-slate-800 text-sm">{umkm.jumlahTenagaKerja} Orang</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Legalitas & NIB</span>
                  <span className="font-semibold text-slate-800">{umkm.statusLegalitas}</span>
                  <div className="text-[10px] text-slate-400">{umkm.nib || 'NIB Belum Terisi'}</div>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Kontak WhatsApp</span>
                  <span className="font-mono font-medium text-slate-800">{umkm.noWhatsapp}</span>
                </div>
              </div>

              {/* Daftar Produk Usaha Ini */}
              <div className="p-5 sm:p-6 border-t border-slate-100 bg-slate-50/30">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <ShoppingBag size={14} className="text-slate-400" />
                    <span>Daftar Produk yang Dijual ({umkm.produk?.length || 0})</span>
                  </h4>
                  <button
                    onClick={() => setSelectedUmkmForProduct(umkm)}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold"
                  >
                    + Tambah Produk Baru
                  </button>
                </div>

                {!umkm.produk || umkm.produk.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
                    Belum ada produk yang didaftarkan. Klik "Tambah Produk" untuk menampilkan dagangan Anda di Katalog Desa.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {umkm.produk.map((p) => (
                      <div
                        key={p.id}
                        className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2 shadow-2xs hover:border-emerald-300 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={p.fotoUrl}
                            alt={p.namaProduk}
                            className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <h5 className="font-bold text-slate-900 text-xs truncate">{p.namaProduk}</h5>
                            <div className="text-emerald-700 font-bold text-xs">{formatRupiah(p.harga)}</div>
                            <p className="text-[10px] text-slate-400 truncate">{p.kategori}</p>
                          </div>
                        </div>

                        {/* Action buttons: Edit & Hapus */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEditProduct(p, umkm)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 transition cursor-pointer"
                            title="Edit data produk"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProductToDelete({ product: p, umkm })}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 transition cursor-pointer"
                            title="Hapus produk"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Pendaftaran UMKM Mandiri */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Store size={18} />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Formulir Pendaftaran UMKM Mandiri
                </h3>
              </div>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-blue-900 flex items-center justify-between">
                <div>
                  <span className="font-bold block">Pemilik Usaha: {currentWarga?.namaLengkap}</span>
                  <span className="text-[11px] font-mono text-blue-700">NIK: {maskNik(currentWarga?.nik || '')}</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-200 text-blue-900">
                  Data Terverifikasi
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Usaha / Merk Dagang *
                </label>
                <input
                  type="text"
                  required
                  value={namaUsaha}
                  onChange={(e) => setNamaUsaha(e.target.value)}
                  placeholder="Contoh: Kedai Kopi Sukamaju / Keripik Renyah Ibu Siti"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori Usaha</label>
                  <select
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value as KategoriUmkm)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white"
                  >
                    <option value="Kuliner & Makanan">Kuliner & Makanan</option>
                    <option value="Fashion & Konveksi">Fashion & Konveksi</option>
                    <option value="Kriya & Kerajinan">Kriya & Kerajinan</option>
                    <option value="Pertanian & Peternakan">Pertanian & Peternakan</option>
                    <option value="Jasa & Bengkel">Jasa & Bengkel</option>
                    <option value="Perdagangan & Kelontong">Perdagangan & Kelontong</option>
                    <option value="Digital & Percetakan">Digital & Percetakan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tahun Mulai Berdiri</label>
                  <input
                    type="number"
                    value={tahunBerdiri}
                    onChange={(e) => setTahunBerdiri(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estimasi Omzet / Bulan (Rp)</label>
                  <input
                    type="number"
                    value={omzetBulanan}
                    onChange={(e) => setOmzetBulanan(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jumlah Tenaga Kerja (Orang)</label>
                  <input
                    type="number"
                    value={jumlahTenagaKerja}
                    onChange={(e) => setJumlahTenagaKerja(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor NIB (Bila ada)</label>
                  <input
                    type="text"
                    value={nib}
                    onChange={(e) => setNib(e.target.value)}
                    placeholder="Contoh: 9120001234567"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor WhatsApp Usaha</label>
                  <input
                    type="text"
                    value={noWhatsapp}
                    onChange={(e) => setNoWhatsapp(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi Singkat Usaha & Produk Unggulan</label>
                <textarea
                  rows={2}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Jelaskan produk atau jasa yang ditawarkan..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Kirim Pendaftaran Usaha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Produk Baru */}
      {selectedUmkmForProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Tambah Produk Baru</h3>
                <p className="text-[11px] text-slate-500">Usaha: {selectedUmkmForProduct.namaUsaha}</p>
              </div>
              <button
                onClick={() => setSelectedUmkmForProduct(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddProductSubmit} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Produk *</label>
                <input
                  type="text"
                  required
                  value={namaProduk}
                  onChange={(e) => setNamaProduk(e.target.value)}
                  placeholder="Contoh: Kopi Robusta 250gr"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori Produk</label>
                  <input
                    type="text"
                    value={kategoriProduk}
                    onChange={(e) => setKategoriProduk(e.target.value)}
                    placeholder="Makanan / Minuman"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Harga Jual (Rp) *</label>
                  <input
                    type="number"
                    required
                    value={hargaProduk}
                    onChange={(e) => setHargaProduk(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">URL Foto Produk</label>
                <input
                  type="text"
                  value={fotoProdukUrl}
                  onChange={(e) => setFotoProdukUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi Produk</label>
                <textarea
                  rows={2}
                  value={deskripsiProduk}
                  onChange={(e) => setDeskripsiProduk(e.target.value)}
                  placeholder="Keterangan bahan, varian, atau keunggulan..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedUmkmForProduct(null)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Produk Warga */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Edit Data Produk</h3>
                  <p className="text-[11px] text-slate-500">{editingProduct.umkm.namaUsaha}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditProductSubmit} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Produk *</label>
                <input
                  type="text"
                  required
                  value={namaProduk}
                  onChange={(e) => setNamaProduk(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategori Produk</label>
                  <input
                    type="text"
                    value={kategoriProduk}
                    onChange={(e) => setKategoriProduk(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Harga Jual (Rp) *</label>
                  <input
                    type="number"
                    required
                    value={hargaProduk}
                    onChange={(e) => setHargaProduk(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-700 text-xs">Foto Produk</label>
                  <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[10px] transition">
                    <Upload size={11} />
                    <span>Unggah dari Perangkat</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImageFile(file, 800, 800, 0.82);
                            setFotoProdukUrl(compressed);
                          } catch {
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              if (ev.target?.result) setFotoProdukUrl(ev.target.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  {fotoProdukUrl && (
                    <img
                      src={fotoProdukUrl}
                      alt="Preview"
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                  )}
                  <input
                    type="text"
                    value={fotoProdukUrl}
                    onChange={(e) => setFotoProdukUrl(e.target.value)}
                    placeholder="Link URL Foto Produk..."
                    className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi Produk</label>
                <textarea
                  rows={2}
                  value={deskripsiProduk}
                  onChange={(e) => setDeskripsiProduk(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Hapus Produk Warga */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-slate-900 text-base">Hapus Produk Ini?</h3>
              <p className="text-xs text-slate-500">
                Produk <strong>"{productToDelete.product.namaProduk}"</strong> akan dihapus dari katalog usaha {productToDelete.umkm.namaUsaha}.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="w-1/2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteProductInUmkm}
                className="w-1/2 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
