import React from 'react';
import { 
  ShoppingBag, 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  ArrowRight, 
  Store, 
  Truck, 
  ShieldCheck,
  CreditCard
} from 'lucide-react';
import { CartItem } from '../types';
import { formatRupiah } from '../utils/masking';

interface CartDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onProceedToCheckout: () => void;
  isAuthenticated: boolean;
}

export const CartDrawerModal: React.FC<CartDrawerModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
  isAuthenticated,
}) => {
  if (!isOpen) return null;

  const totalItemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cartItems.reduce((acc, item) => acc + item.harga * item.quantity, 0);
  const ongkirEstimasi = subtotal > 0 ? (subtotal >= 100000 ? 0 : 5000) : 0;
  const grandTotal = subtotal + ongkirEstimasi;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end animate-in fade-in duration-200">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity" 
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300">
        
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <ShoppingBag size={18} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <span>Keranjang Belanja</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                  {totalItemCount} item
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">Produk UMKM binaan Desa Sukamaju</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
            title="Tutup Keranjang"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content / Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                <ShoppingBag size={30} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-slate-800">Keranjang Masih Kosong</h3>
                <p className="text-xs text-slate-500 max-w-xs">
                  Temukan beragam produk kuliner, kriya, tenun, dan hasil bumi unggulan dari warga Desa Sukamaju.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                Mulai Belanja Produk
              </button>
            </div>
          ) : (
            <>
              {/* Promo Banner / Info Pengiriman */}
              <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100 text-xs flex items-center gap-2.5 text-emerald-900">
                <Truck size={16} className="text-emerald-600 shrink-0" />
                <div className="text-[11px] leading-snug">
                  {subtotal >= 100000 ? (
                    <span className="font-bold text-emerald-800">
                      🎉 Selamat! Anda mendapatkan Gratis Ongkir wilayah Desa Sukamaju!
                    </span>
                  ) : (
                    <span>
                      Belanja <strong className="text-emerald-950 font-bold">{formatRupiah(100000 - subtotal)}</strong> lagi untuk Gratis Ongkir kurir desa!
                    </span>
                  )}
                </div>
              </div>

              {/* Items mapping */}
              <div className="space-y-2.5">
                {cartItems.map((item) => (
                  <div
                    key={item.productId}
                    className="p-3 rounded-2xl border border-slate-200/80 bg-white hover:border-slate-300 transition-all shadow-2xs flex gap-3"
                  >
                    {/* Thumbnail */}
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      <img
                        src={item.fotoUrl || 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=200&auto=format&fit=crop&q=80'}
                        alt={item.namaProduk}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=200&auto=format&fit=crop&q=80';
                        }}
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="text-xs font-bold text-slate-900 truncate" title={item.namaProduk}>
                            {item.namaProduk}
                          </h4>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId)}
                            className="text-slate-400 hover:text-rose-600 p-0.5 rounded transition cursor-pointer"
                            title="Hapus barang"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                          <Store size={10} className="text-slate-400 shrink-0" />
                          <span className="truncate">{item.namaUsaha}</span>
                          <span className="text-slate-300">·</span>
                          <span className="truncate">{item.dusun}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 mt-1 border-t border-slate-100">
                        <span className="text-xs font-extrabold text-slate-900 font-mono">
                          {formatRupiah(item.harga * item.quantity)}
                        </span>

                        {/* Quantity Stepper */}
                        <div className="flex items-center gap-1.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200/60">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.productId, -1)}
                            className="w-5 h-5 rounded-md bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center transition shadow-2xs cursor-pointer disabled:opacity-40"
                            disabled={item.quantity <= 1}
                            title="Kurangi jumlah"
                          >
                            <Minus size={11} />
                          </button>
                          <span className="text-xs font-extrabold text-slate-800 w-5 text-center font-mono">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.productId, 1)}
                            className="w-5 h-5 rounded-md bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center transition shadow-2xs cursor-pointer"
                            title="Tambah jumlah"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Clear Cart Button */}
              {cartItems.length > 0 && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 cursor-pointer transition"
                  >
                    <Trash2 size={12} />
                    <span>Kosongkan Semua Keranjang</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Drawer Footer / Checkout Button */}
        {cartItems.length > 0 && (
          <div className="p-4 bg-white border-t border-slate-200/90 space-y-3 shrink-0 shadow-lg">
            {/* Calculation Breakdown */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal ({totalItemCount} barang)</span>
                <span className="font-semibold text-slate-800 font-mono">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span className="flex items-center gap-1">
                  <span>Ongkos Kirim Kurir Desa</span>
                  {ongkirEstimasi === 0 && (
                    <span className="text-[10px] px-1.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                      Gratis
                    </span>
                  )}
                </span>
                <span className="font-semibold text-slate-800 font-mono">
                  {ongkirEstimasi === 0 ? 'Rp 0' : formatRupiah(ongkirEstimasi)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-100 flex justify-between items-baseline">
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Total Tagihan</span>
                  <span className="text-[10px] text-slate-400">Termasuk pajak & biaya kemas</span>
                </div>
                <span className="text-base font-black text-emerald-700 font-mono">
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>

            {/* Login Notice if Guest */}
            {!isAuthenticated && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center gap-2">
                <ShieldCheck size={14} className="text-amber-600 shrink-0" />
                <span>
                  Anda memesan sebagai <strong>Tamu</strong>. Anda akan diarahkan login/daftar sebelum menyelesaikan pesanan.
                </span>
              </div>
            )}

            {/* Checkout CTA */}
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm transition-all shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <span>{isAuthenticated ? 'Lanjut ke Pembayaran' : 'Login & Selesaikan Pembayaran'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
