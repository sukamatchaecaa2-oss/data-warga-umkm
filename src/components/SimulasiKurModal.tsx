import React, { useState, useMemo } from 'react';
import { 
  Calculator, 
  X, 
  Sparkles, 
  CheckCircle2, 
  FileText, 
  Info, 
  ArrowRight, 
  Building2, 
  Percent, 
  CreditCard,
  ShieldCheck,
  Calendar
} from 'lucide-react';
import { formatRupiah } from '../utils/masking';
import { Umkm } from '../types';

interface SimulasiKurModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplySkuForLoan: (nominal: number, tenor: number, tujuan: string) => void;
  userUmkmList?: Umkm[];
}

export const SimulasiKurModal: React.FC<SimulasiKurModalProps> = ({
  isOpen,
  onClose,
  onApplySkuForLoan,
  userUmkmList = []
}) => {
  // Loan parameters
  const [plafon, setPlafon] = useState<number>(25000000); // 25 Juta default
  const [tenorBulan, setTenorBulan] = useState<number>(24); // 24 Bulan
  const [jenisKur, setJenisKur] = useState<'super_mikro' | 'mikro' | 'kecil'>('mikro');
  const [namaBank, setNamaBank] = useState<string>('Bank BRI Unit Cilaku (Sukamaju)');

  // Bunga Subsidi Pemerintah 6% efektif per tahun
  const bungaTahunanPersen = 6.0;

  // Calculation
  const calculation = useMemo(() => {
    const rBulanan = (bungaTahunanPersen / 100) / 12;
    // Anuitas / Flat equivalent untuk KUR
    const angsuranPokokPerBulan = plafon / tenorBulan;
    const angsuranBungaPerBulan = (plafon * (bungaTahunanPersen / 100)) / 12;
    const totalAngsuranPerBulan = angsuranPokokPerBulan + angsuranBungaPerBulan;
    const totalBunga = angsuranBungaPerBulan * tenorBulan;
    const totalPengembalian = plafon + totalBunga;

    return {
      angsuranBulanan: Math.round(totalAngsuranPerBulan),
      angsuranPokok: Math.round(angsuranPokokPerBulan),
      angsuranBunga: Math.round(angsuranBungaPerBulan),
      totalBunga: Math.round(totalBunga),
      totalPengembalian: Math.round(totalPengembalian)
    };
  }, [plafon, tenorBulan]);

  if (!isOpen) return null;

  const handleApplyNow = () => {
    const tujuan = `Persyaratan Pengajuan KUR ${jenisKur.toUpperCase()} ${formatRupiah(plafon)} Tenor ${tenorBulan} Bulan di ${namaBank}`;
    onApplySkuForLoan(plafon, tenorBulan, tujuan);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Calculator size={22} />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-extrabold uppercase">
                <Percent size={11} />
                <span>Subsidi Bunga Pemerintah 6% / Tahun</span>
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                Kalkulator & Simulasi KUR Modal Usaha
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-6 mt-6">
          
          {/* Preset Buttons Plafon */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700">
                Plafon Pinjaman: <span className="text-emerald-700 text-sm font-extrabold">{formatRupiah(plafon)}</span>
              </label>
              <span className="text-[11px] text-slate-400">Min. Rp 5 Jt • Maks. Rp 100 Jt</span>
            </div>

            {/* Slider */}
            <input
              type="range"
              min={5000000}
              max={100000000}
              step={1000000}
              value={plafon}
              onChange={(e) => setPlafon(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />

            {/* Quick preset chips */}
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {[10000000, 20000000, 25000000, 50000000, 75000000, 100000000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPlafon(val)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                    plafon === val 
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' 
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {formatRupiah(val)}
                </button>
              ))}
            </div>
          </div>

          {/* Tenor / Jangka Waktu */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700">
                Jangka Waktu (Tenor): <span className="text-slate-900 font-extrabold">{tenorBulan} Bulan ({tenorBulan / 12} Tahun)</span>
              </label>
            </div>
            
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {[6, 12, 18, 24, 36, 60].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTenorBulan(t)}
                  className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer border text-center ${
                    tenorBulan === t 
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' 
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {t} Bulan
                </button>
              ))}
            </div>
          </div>

          {/* Pilihan Bank Penyalur */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Lembaga / Bank Penyalur:
              </label>
              <select
                value={namaBank}
                onChange={(e) => setNamaBank(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                <option value="Bank BRI Unit Cilaku (Sukamaju)">Bank BRI Unit Cilaku</option>
                <option value="Bank BJB KCP Cugenang">Bank BJB (BUMD Jabar)</option>
                <option value="Bank Mandiri Mikro Cianjur">Bank Mandiri Mikro</option>
                <option value="Bank BSI (Syariah) Cianjur">Bank Syariah Indonesia (BSI)</option>
                <option value="PNM Mekaar Cabang Sukamaju">PNM Mekaar (Kelompok Ibu-ibu)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kategori KUR:
              </label>
              <select
                value={jenisKur}
                onChange={(e) => setJenisKur(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                <option value="super_mikro">KUR Super Mikro (s.d Rp 10 Jt - Tanpa Agunan)</option>
                <option value="mikro">KUR Mikro (Rp 10 Jt s.d Rp 100 Jt)</option>
                <option value="kecil">KUR Kecil (Diatas Rp 100 Jt)</option>
              </select>
            </div>
          </div>

          {/* Highlight Output Hasil Angsuran */}
          <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-lg shadow-emerald-700/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-emerald-100 font-bold block">
                  Estimasi Angsuran Bulanan:
                </span>
                <div className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5">
                  {formatRupiah(calculation.angsuranBulanan)}
                  <span className="text-xs font-medium text-emerald-100"> / bulan</span>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 text-xs space-y-1 sm:text-right border border-white/15">
                <div className="text-emerald-100 text-[11px]">
                  Pokok: <span className="font-bold text-white">{formatRupiah(calculation.angsuranPokok)}</span>
                </div>
                <div className="text-emerald-100 text-[11px]">
                  Bunga Bersubsidi (6%): <span className="font-bold text-white">{formatRupiah(calculation.angsuranBunga)}</span>
                </div>
                <div className="text-emerald-200 text-[10px] pt-1 border-t border-white/20">
                  Total Bayar: {formatRupiah(calculation.totalPengembalian)}
                </div>
              </div>
            </div>
          </div>

          {/* Persyaratan Pengajuan KUR di Desa Sukamaju */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2.5">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <ShieldCheck size={16} className="text-emerald-600" />
              <span>Berkas Wajib yang Dibutuhkan untuk KUR:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>KTP Elektronik & Kartu Keluarga (KK)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0 font-bold" />
                <span className="font-bold text-slate-900">Surat Keterangan Usaha (SKU) Desa</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>Usaha Aktif Minimal 6 Bulan</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>Nomor Induk Berusaha (NIB) / Legalitas</span>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <Info size={14} className="text-slate-400 shrink-0" />
              <span>Dokumen SKU resmi dapat langsung dicetak ber-QR Code dari aplikasi ini.</span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="w-1/2 sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleApplyNow}
                className="w-1/2 sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30 transition cursor-pointer"
              >
                <FileText size={15} />
                <span>Ajukan SKU untuk KUR Ini</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
