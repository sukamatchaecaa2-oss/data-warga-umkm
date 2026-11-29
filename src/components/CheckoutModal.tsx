import React, { useState } from 'react';
import { 
  CheckCircle2, 
  X, 
  ShoppingBag, 
  Truck, 
  CreditCard, 
  Phone, 
  MapPin, 
  FileText, 
  ArrowRight, 
  Store, 
  Check, 
  QrCode, 
  Banknote, 
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { CartItem, User, PesananProduk } from '../types';
import { formatRupiah } from '../utils/masking';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  currentUser: User;
  onCompleteOrder: (order: PesananProduk) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  currentUser,
  onCompleteOrder,
}) => {
  // Form State
  const [namaPembeli, setNamaPembeli] = useState(currentUser?.name || '');
  const [noHp, setNoHp] = useState(currentUser?.phone || '081234567890');
  const [dusun, setDusun] = useState('Dusun Krajan');
  const [alamatLengkap, setAlamatLengkap] = useState(currentUser?.alamatKantor || 'RT 02 / RW 01, Desa Sukamaju');
  const [catatan, setCatatan] = useState('');
  const [metodePembayaran, setMetodePembayaran] = useState<'QRIS Desa Sukamaju' | 'Transfer Bank' | 'COD (Bayar di Tempat)'>('QRIS Desa Sukamaju');
  const [metodePengiriman, setMetodePengiriman] = useState<'Kurir Desa Sukamaju' | 'Ambil di Gerai UMKM' | 'Ekspedisi Reguler'>('Kurir Desa Sukamaju');
  
  // Completed Order State for Success View
  const [createdOrder, setCreatedOrder] = useState<PesananProduk | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync user details when modal opens
  React.useEffect(() => {
    if (isOpen) {
      if (currentUser?.name) setNamaPembeli(currentUser.name);
      if (currentUser?.phone) setNoHp(currentUser.phone);
      if (currentUser?.alamatKantor) setAlamatLengkap(currentUser.alamatKantor);
      setCreatedOrder(null);
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const subtotal = cartItems.reduce((acc, item) => acc + item.harga * item.quantity, 0);
  const ongkir = metodePengiriman === 'Ambil di Gerai UMKM' ? 0 : (subtotal >= 100000 ? 0 : 5000);
  const totalBayar = subtotal + ongkir;

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPembeli.trim() || !noHp.trim()) return;

    setIsSubmitting(true);

    const randomInvoice = `INV-SKM-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(new Date().getDate()).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
    
    const newOrder: PesananProduk = {
      id: `ord_${Date.now()}`,
      nomorPesanan: randomInvoice,
      tanggalPesanan: new Date().toISOString().split('T')[0],
      namaPembeli,
      nikPembeli: currentUser.nik,
      noHpPembeli: noHp,
      alamatPengiriman: alamatLengkap,
      dusunPengiriman: dusun,
      catatan,
      metodePembayaran,
      metodePengiriman,
      items: [...cartItems],
      totalHarga: totalBayar,
      status: 'Menunggu Konfirmasi',
    };

    setTimeout(() => {
      setCreatedOrder(newOrder);
      setIsSubmitting(false);
      onCompleteOrder(newOrder);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        
        {/* Header Modal */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <CreditCard size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {createdOrder ? 'Pesanan Berhasil Dibuat!' : 'Konfirmasi & Checkout Pesanan'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {createdOrder ? 'Invoice resmi & rincian pembayaran' : 'Isi alamat pengiriman dan pilih metode pembayaran'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
            title="Tutup Modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          
          {createdOrder ? (
            /* SUCCESS VIEW */
            <div className="text-center space-y-5 py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-inner animate-bounce-subtle">
                <CheckCircle2 size={36} />
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900">Terima Kasih, {createdOrder.namaPembeli}!</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Pesanan produk UMKM Anda telah berhasil dicatat ke sistem Pasar Digital Sukamaju.
                </p>
              </div>

              {/* Invoice Pill */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl max-w-md mx-auto text-left space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Nomor Invoice:</span>
                  <span className="font-mono font-extrabold text-indigo-700">{createdOrder.nomorPesanan}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Total Pembayaran:</span>
                  <span className="font-mono font-black text-emerald-700 text-sm">{formatRupiah(createdOrder.totalHarga)}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Metode Pembayaran:</span>
                  <span className="font-bold text-slate-800">{createdOrder.metodePembayaran}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Pengiriman:</span>
                  <span className="font-bold text-slate-800">{createdOrder.metodePengiriman}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/62${(createdOrder.items[0]?.noWhatsapp || '08123456789').replace(/\D/g, '').replace(/^0/, '')}?text=Halo%20Penjual%20UMKM%20Sukamaju,%20saya%20telah%20membuat%20pesanan%20dengan%20No%20Invoice%20${encodeURIComponent(createdOrder.nomorPesanan)}%20total%20${encodeURIComponent(formatRupiah(createdOrder.totalHarga))}.%20Mohon%20segera%20diproses.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm shadow-emerald-600/30"
                >
                  <Phone size={14} />
                  <span>Konfirmasi via WhatsApp Penjual</span>
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer"
                >
                  Selesai & Tutup
                </button>
              </div>
            </div>
          ) : (
            /* CHECKOUT FORM VIEW */
            <form onSubmit={handleSubmitOrder} className="space-y-4">
              
              {/* Data Pembeli Section */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <MapPin size={14} className="text-emerald-600" />
                  <span>1. Informasi Pemesan & Alamat Kirim</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Nama Lengkap Pemesan *</label>
                    <input
                      type="text"
                      required
                      value={namaPembeli}
                      onChange={(e) => setNamaPembeli(e.target.value)}
                      placeholder="Masukkan nama Anda"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Nomor WhatsApp / HP *</label>
                    <input
                      type="tel"
                      required
                      value={noHp}
                      onChange={(e) => setNoHp(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Wilayah Dusun</label>
                    <select
                      value={dusun}
                      onChange={(e) => setDusun(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500 font-semibold"
                    >
                      <option value="Dusun Krajan">Dusun Krajan (Pusat Desa)</option>
                      <option value="Dusun Mekarsari">Dusun Mekarsari</option>
                      <option value="Dusun Sukamulya">Dusun Sukamulya</option>
                      <option value="Luar Desa Sukamaju">Luar Wilayah Desa Sukamaju</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">Alamat Detail / RT / RW *</label>
                    <input
                      type="text"
                      required
                      value={alamatLengkap}
                      onChange={(e) => setAlamatLengkap(e.target.value)}
                      placeholder="Contoh: Jl. Mawar No. 12 RT 03/RW 02"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Catatan Pesanan (Opsional)</label>
                  <input
                    type="text"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Tolong titipkan di pos satpam atau jangan terlalu pedas"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Opsi Pengiriman & Pembayaran */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Metode Pengiriman */}
                <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Truck size={14} className="text-emerald-600" />
                    <span>2. Opsi Pengiriman</span>
                  </h3>

                  <div className="space-y-1.5 text-xs">
                    {[
                      { id: 'Kurir Desa Sukamaju', label: 'Kurir Desa Sukamaju', desc: 'Langsung antar ke rumah (1-3 jam)', fee: subtotal >= 100000 ? 'Gratis' : 'Rp 5.000' },
                      { id: 'Ambil di Gerai UMKM', label: 'Ambil di Gerai UMKM', desc: 'Ambil langsung di tempat pengrajin', fee: 'Gratis' },
                      { id: 'Ekspedisi Reguler', label: 'Ekspedisi Reguler', desc: 'JNE / J&T (Untuk kiriman ke luar kota)', fee: 'Rp 12.000' }
                    ].map((m) => (
                      <label
                        key={m.id}
                        onClick={() => setMetodePengiriman(m.id as any)}
                        className={`flex items-start justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                          metodePengiriman === m.id
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs">{m.label}</div>
                          <div className="text-[10px] text-slate-500 font-normal">{m.desc}</div>
                        </div>
                        <span className="text-[11px] font-mono shrink-0 font-bold text-emerald-700">{m.fee}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Metode Pembayaran */}
                <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard size={14} className="text-emerald-600" />
                    <span>3. Metode Pembayaran</span>
                  </h3>

                  <div className="space-y-1.5 text-xs">
                    {[
                      { id: 'QRIS Desa Sukamaju', label: 'QRIS Desa Sukamaju', desc: 'BCA, Mandiri, BRI, GoPay, OVO, ShopeePay' },
                      { id: 'COD (Bayar di Tempat)', label: 'COD (Bayar Tunai di Tempat)', desc: 'Bayar saat kurir mengantarkan pesanan' },
                      { id: 'Transfer Bank', label: 'Transfer Bank Kas Desa', desc: 'Rekening BRI/BNI Kas Operasional Sukamaju' },
                    ].map((p) => (
                      <label
                        key={p.id}
                        onClick={() => setMetodePembayaran(p.id as any)}
                        className={`flex items-start justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                          metodePembayaran === p.id
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60'
                        }`}
                      >
                        <div>
                          <div className="text-xs">{p.label}</div>
                          <div className="text-[10px] text-slate-500 font-normal">{p.desc}</div>
                        </div>
                        <div className="shrink-0 pt-0.5">
                          {metodePembayaran === p.id ? (
                            <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                              <Check size={10} className="stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-slate-300" />
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Rincian Ringkas Barang */}
              <div className="p-3 bg-white rounded-2xl border border-slate-200 space-y-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Produk yang Dipesan ({cartItems.length} jenis)
                </span>
                <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                  {cartItems.map((item) => (
                    <div key={item.productId} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-b-0">
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <img src={item.fotoUrl} alt={item.namaProduk} className="w-7 h-7 rounded-lg object-cover shrink-0 border" />
                        <span className="truncate font-medium text-slate-800">{item.namaProduk}</span>
                        <span className="text-slate-400 font-mono">x{item.quantity}</span>
                      </div>
                      <span className="font-mono font-bold text-slate-900 shrink-0">
                        {formatRupiah(item.harga * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total & Submit Button */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
                <div className="text-left w-full sm:w-auto">
                  <span className="text-[11px] text-slate-500 block">Total Tagihan Pembayaran:</span>
                  <span className="text-lg font-black text-emerald-700 font-mono">
                    {formatRupiah(totalBayar)}
                  </span>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-1/2 sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-1/2 sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span>{isSubmitting ? 'Memproses...' : 'Buat Pesanan Sekarang'}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
