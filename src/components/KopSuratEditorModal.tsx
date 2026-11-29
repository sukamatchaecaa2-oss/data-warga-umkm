import React, { useState } from 'react';
import { 
  Building2, 
  X, 
  Check, 
  RotateCcw, 
  Sparkles, 
  ShieldCheck, 
  Printer, 
  FileText, 
  Edit3,
  MapPin,
  Phone,
  Globe,
  UserCheck
} from 'lucide-react';
import { KopSuratConfig, DEFAULT_KOP_SURAT } from '../types';

interface KopSuratEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  kopSurat: KopSuratConfig;
  onSaveKopSurat: (newConfig: KopSuratConfig) => void;
}

export const KopSuratEditorModal: React.FC<KopSuratEditorModalProps> = ({
  isOpen,
  onClose,
  kopSurat,
  onSaveKopSurat,
}) => {
  const [formData, setFormData] = useState<KopSuratConfig>(kopSurat);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Sync state if prop changes
  React.useEffect(() => {
    setFormData(kopSurat);
  }, [kopSurat]);

  if (!isOpen) return null;

  const handleChange = (field: keyof KopSuratConfig, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleResetDefault = () => {
    setFormData(DEFAULT_KOP_SURAT);
  };

  const handleApplyPreset = (preset: 'cianjur' | 'bandung' | 'bogor') => {
    if (preset === 'cianjur') {
      setFormData(DEFAULT_KOP_SURAT);
    } else if (preset === 'bandung') {
      setFormData({
        pemerintahDaerah: 'PEMERINTAH KABUPATEN BANDUNG BARAT',
        kecamatan: 'KECAMATAN LEMBANG',
        desa: 'KANTOR KEPALA DESA CIBODAS',
        alamat: 'Jl. Maribaya No. 45, Kode Pos 40391 Telp. (022) 2786123',
        kontak: 'Website: https://cibodas.desa.id | Email: pemdes@cibodas.desa.id',
        namaPejabat: 'H. Asep Supriatna, S.Sos',
        jabatanPejabat: 'Kepala Desa Cibodas',
        nipPejabat: '19790412 200501 1 008',
        logoPreset: 'pemda',
      });
    } else if (preset === 'bogor') {
      setFormData({
        pemerintahDaerah: 'PEMERINTAH KABUPATEN BOGOR',
        kecamatan: 'KECAMATAN MEGAMENDUNG',
        desa: 'KANTOR KEPALA DESA SUKAGALIH',
        alamat: 'Jl. Raya Puncak KM 72 No. 18, Kode Pos 16770 Telp. (0251) 825411',
        kontak: 'Website: https://sukagalih.desa.id | Email: kontak@sukagalih.desa.id',
        namaPejabat: 'Drs. Ridwan Hakim, M.Si',
        jabatanPejabat: 'Kepala Desa Sukagalih',
        nipPejabat: '19721105 199603 1 003',
        logoPreset: 'pemda',
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveKopSurat(formData);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shadow-xs">
              <Building2 size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Pengaturan & Editor Kop Surat Resmi
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Dapat Diedit
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Ubah identitas pemerintah daerah, kecamatan, nama desa, kontak, dan pejabat penandatangan dokumen SKU
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
            title="Tutup Modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1">
          
          {/* Quick Presets Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-600 font-semibold">
              <Sparkles size={15} className="text-amber-500" />
              <span>Contoh Format Cepat (Preset):</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleApplyPreset('cianjur')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 font-bold text-slate-700 transition cursor-pointer shadow-2xs"
              >
                Desa Sukamaju (Cianjur)
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset('bandung')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 font-bold text-slate-700 transition cursor-pointer shadow-2xs"
              >
                Desa Cibodas (Bandung Barat)
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset('bogor')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 font-bold text-slate-700 transition cursor-pointer shadow-2xs"
              >
                Desa Sukagalih (Bogor)
              </button>
              <button
                type="button"
                onClick={handleResetDefault}
                className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold text-slate-800 transition cursor-pointer flex items-center gap-1"
                title="Kembalikan ke isian default"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <form id="kop-surat-form" onSubmit={handleSave} className="space-y-5">
            
            {/* Section 1: Instansi & Wilayah */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Building2 size={14} />
                <span>1. Identitas Lembaga & Wilayah Pemerintahan</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pemerintah Kabupaten / Kota (Baris 1)
                  </label>
                  <input
                    type="text"
                    value={formData.pemerintahDaerah}
                    onChange={(e) => handleChange('pemerintahDaerah', e.target.value)}
                    required
                    placeholder="Contoh: PEMERINTAH KABUPATEN CIANJUR"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-900 uppercase focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Ditulis dengan huruf kapital formal.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kecamatan (Baris 2)
                  </label>
                  <input
                    type="text"
                    value={formData.kecamatan}
                    onChange={(e) => handleChange('kecamatan', e.target.value)}
                    required
                    placeholder="Contoh: KECAMATAN CILAKU"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-900 uppercase focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Nama kecamatan wilayah administrasi.</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Kantor Desa / Kelurahan (Baris 3 Utama)
                  </label>
                  <input
                    type="text"
                    value={formData.desa}
                    onChange={(e) => handleChange('desa', e.target.value)}
                    required
                    placeholder="Contoh: KANTOR KEPALA DESA SUKAMAJU"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Teks judul institusi terbesar pada kop surat resmi.</p>
                </div>
              </div>
            </div>

            {/* Section 2: Alamat & Kontak Resmi */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MapPin size={14} />
                <span>2. Alamat & Kontak Resmi Kantor Desa</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Lengkap & Kode Pos (Baris 4)
                  </label>
                  <input
                    type="text"
                    value={formData.alamat}
                    onChange={(e) => handleChange('alamat', e.target.value)}
                    required
                    placeholder="Contoh: Jl. Raya Sukamaju No. 12, Kode Pos 43285 Telp. (0263) 223344"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Website & Email Kedinasan (Baris 5)
                  </label>
                  <input
                    type="text"
                    value={formData.kontak}
                    onChange={(e) => handleChange('kontak', e.target.value)}
                    placeholder="Contoh: Website: https://sukamaju.desa.id | Email: sekretariat@sukamaju.desa.id"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Pejabat Penandatangan */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <UserCheck size={14} />
                <span>3. Pejabat Penandatangan Surat Keterangan Usaha</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lengkap & Gelar Pejabat
                  </label>
                  <input
                    type="text"
                    value={formData.namaPejabat}
                    onChange={(e) => handleChange('namaPejabat', e.target.value)}
                    required
                    placeholder="Contoh: Drs. H. Mulyadi, M.Si"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jabatan Pejabat
                  </label>
                  <input
                    type="text"
                    value={formData.jabatanPejabat}
                    onChange={(e) => handleChange('jabatanPejabat', e.target.value)}
                    required
                    placeholder="Contoh: Kepala Desa Sukamaju"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    NIP / NIPD Pejabat (Bisa diisi '-' jika non-ASN)
                  </label>
                  <input
                    type="text"
                    value={formData.nipPejabat}
                    onChange={(e) => handleChange('nipPejabat', e.target.value)}
                    placeholder="Contoh: 19750815 199803 1 002"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>
              </div>
            </div>

            {/* LIVE PREVIEW OF KOP SURAT */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Printer size={14} />
                  <span>Pratinjau Langsung Kop Surat (Live Preview Dokumen Resmi)</span>
                </span>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Real-time Update
                </span>
              </div>

              <div className="bg-slate-100/70 p-4 sm:p-6 rounded-2xl border border-slate-300">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs text-center space-y-1 font-serif">
                  <div className="text-xs font-bold tracking-wider text-slate-800 uppercase">
                    {formData.pemerintahDaerah || 'PEMERINTAH KABUPATEN ...'}
                  </div>
                  <div className="text-xs font-bold tracking-wider text-slate-800 uppercase">
                    {formData.kecamatan || 'KECAMATAN ...'}
                  </div>
                  <div className="text-base sm:text-lg font-black tracking-wide text-slate-950 uppercase pt-0.5">
                    {formData.desa || 'KANTOR KEPALA DESA ...'}
                  </div>
                  <div className="text-[11px] font-sans text-slate-600 pt-0.5">
                    {formData.alamat || 'Alamat kantor desa...'}
                  </div>
                  {formData.kontak && (
                    <div className="text-[10px] font-sans text-slate-500">
                      {formData.kontak}
                    </div>
                  )}

                  {/* Double rule separator */}
                  <div className="pt-3">
                    <div className="border-b-2 border-slate-950" />
                    <div className="border-b border-slate-950 mt-0.5" />
                  </div>
                </div>
              </div>
            </div>

          </form>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 text-slate-500">
            <Check size={15} className="text-emerald-600 shrink-0" />
            <span>Kop surat otomatis disimpan di peramban dan diterapkan pada cetak & PDF.</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 sm:w-auto px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              form="kop-surat-form"
              className="w-1/2 sm:w-auto px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition cursor-pointer shadow-sm shadow-emerald-600/25 flex items-center justify-center gap-1.5"
            >
              {savedSuccess ? (
                <>
                  <Check size={16} />
                  <span>Tersimpan!</span>
                </>
              ) : (
                <>
                  <Edit3 size={15} />
                  <span>Simpan Kop Surat</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
