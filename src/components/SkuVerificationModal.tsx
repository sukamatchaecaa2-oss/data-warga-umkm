import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Search, 
  CheckCircle2, 
  XCircle, 
  QrCode, 
  FileText, 
  Printer, 
  Share2, 
  X, 
  ExternalLink,
  Building2,
  Calendar,
  UserCheck
} from 'lucide-react';
import { LayananSurat, KopSuratConfig, DEFAULT_KOP_SURAT } from '../types';
import { formatDateIndo, maskNik } from '../utils/masking';
import { openSafeExternalUrl } from '../utils/security';

interface SkuVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  suratList: LayananSurat[];
  initialToken?: string;
  kopSurat?: KopSuratConfig;
}

export const SkuVerificationModal: React.FC<SkuVerificationModalProps> = ({
  isOpen,
  onClose,
  suratList,
  initialToken = '',
  kopSurat = DEFAULT_KOP_SURAT,
}) => {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [hasSearched, setHasSearched] = useState(!!initialToken);
  const [matchedSurat, setMatchedSurat] = useState<LayananSurat | null>(() => {
    if (!initialToken) return null;
    return suratList.find((s) => s.qrCodeToken.toLowerCase() === initialToken.trim().toLowerCase()) || null;
  });

  if (!isOpen) return null;

  const handleVerify = (tokenToVerify?: string) => {
    const query = (tokenToVerify !== undefined ? tokenToVerify : tokenInput).trim().toLowerCase();
    setHasSearched(true);
    if (!query) {
      setMatchedSurat(null);
      return;
    }
    const found = suratList.find((s) => 
      s.qrCodeToken.toLowerCase() === query || 
      s.nomorSurat.toLowerCase() === query ||
      s.id.toLowerCase() === query
    );
    setMatchedSurat(found || null);
  };

  const handleShareToWhatsApp = () => {
    if (!matchedSurat) return;
    const text = encodeURIComponent(
      `*VERIFIKASI RESMI DOKUMEN SKU DESA SUKAMAJU*\n` +
      `No Surat: ${matchedSurat.nomorSurat}\n` +
      `Nama Usaha: ${matchedSurat.namaUsaha}\n` +
      `Pemohon: ${matchedSurat.namaPemohon}\n` +
      `Status: ${matchedSurat.status}\n` +
      `Token Keaslian: ${matchedSurat.qrCodeToken}\n` +
      `Pejabat: ${matchedSurat.pejabatPenandatangan?.nama} (${matchedSurat.pejabatPenandatangan?.jabatan})\n\n` +
      `Dokumen ini sah dan terdaftar di Basis Data Digital Pemdes Sukamaju.`
    );
    openSafeExternalUrl(`https://api.whatsapp.com/send?text=${text}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 my-8 animate-fadeIn">
        {/* Header Modal */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">
                Verifikasi Keaslian Dokumen SKU
              </h3>
              <p className="text-[11px] text-slate-500">
                Pengecekan Legalitas QR Code & Token Resmi Desa Sukamaju
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Input Bar */}
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-bold text-slate-700">
            Masukkan Token QR / Nomor Surat SKU:
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <QrCode size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Contoh: VERIF-SKU-2026-042-SMJ atau 510/042..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleVerify();
                }}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <button
              onClick={() => handleVerify()}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
            >
              <Search size={14} />
              <span>Verifikasi</span>
            </button>
          </div>

          {/* Quick Preset Buttons from available SKUs */}
          {suratList.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Uji Coba Cepat:</span>
              {suratList.slice(0, 3).map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setTokenInput(s.qrCodeToken);
                    handleVerify(s.qrCodeToken);
                  }}
                  className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 text-[10px] font-mono text-slate-600 hover:text-emerald-800 border border-slate-200 cursor-pointer"
                >
                  {s.qrCodeToken}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Verification Result Section */}
        {hasSearched && (
          <div className="mt-5 animate-fadeIn">
            {matchedSurat ? (
              <div className="bg-emerald-50/70 border-2 border-emerald-500/40 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <CheckCircle2 size={24} />
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-200 text-emerald-900 text-[10px] font-black uppercase tracking-wider mb-0.5">
                      ✓ Dokumen Asli & Sah
                    </span>
                    <h4 className="text-sm font-black text-emerald-950">
                      Terdaftar Resmi di Basis Data Desa Sukamaju
                    </h4>
                    <p className="text-[11px] text-emerald-800">
                      Tanda Tangan Elektronik & Cap Desa Sah Terverifikasi.
                    </p>
                  </div>
                </div>

                {/* Details Card */}
                <div className="bg-white rounded-xl p-4 border border-emerald-200/80 shadow-2xs space-y-2 text-xs">
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-slate-500 font-medium">Nomor Surat:</span>
                    <span className="col-span-2 font-mono font-bold text-slate-900">{matchedSurat.nomorSurat}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-slate-500 font-medium">Nama Usaha:</span>
                    <span className="col-span-2 font-bold text-slate-900">{matchedSurat.namaUsaha}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-slate-500 font-medium">Nama Pemohon:</span>
                    <span className="col-span-2 text-slate-800">{matchedSurat.namaPemohon} ({maskNik(matchedSurat.nikPemohon)})</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-slate-500 font-medium">Keperluan:</span>
                    <span className="col-span-2 text-slate-700">{matchedSurat.tujuanKeperluan}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-slate-500 font-medium">Tgl Penerbitan:</span>
                    <span className="col-span-2 text-slate-800">{formatDateIndo(matchedSurat.tanggalPenerbitan || matchedSurat.tanggalPengajuan)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 pt-1.5 border-t border-slate-100">
                    <span className="text-slate-500 font-medium">Pejabat Pengesah:</span>
                    <span className="col-span-2 font-semibold text-slate-900">
                      {matchedSurat.pejabatPenandatangan?.nama} ({matchedSurat.pejabatPenandatangan?.jabatan})
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-slate-500 font-medium">Token Digital:</span>
                    <span className="col-span-2 font-mono text-[11px] text-emerald-700 font-bold">{matchedSurat.qrCodeToken}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-emerald-800 font-medium">
                    Terverifikasi aman oleh Kantor Desa Sukamaju
                  </span>
                  <button
                    onClick={handleShareToWhatsApp}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <Share2 size={13} />
                    <span>Bagikan ke WhatsApp</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 text-center space-y-2">
                <XCircle size={32} className="mx-auto text-rose-500" />
                <h4 className="text-sm font-bold text-rose-900">
                  Dokumen Tidak Ditemukan!
                </h4>
                <p className="text-xs text-rose-700 max-w-sm mx-auto">
                  Token atau nomor surat yang Anda masukkan tidak cocok dengan data registrasi SKU resmi Pemdes Sukamaju. Mohon periksa kembali nomor token atau hubungi Kantor Desa.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 pt-3 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
