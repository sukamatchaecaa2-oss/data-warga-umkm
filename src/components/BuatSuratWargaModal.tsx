import React, { useState } from 'react';
import { 
  FileText, 
  Printer, 
  X, 
  Building2, 
  CheckCircle2, 
  QrCode, 
  ShieldCheck, 
  Sparkles,
  Download,
  AlertCircle
} from 'lucide-react';
import { Warga, Umkm, LayananSurat, User } from '../types';
import { formatDateIndo, maskNik } from '../utils/masking';

interface BuatSuratWargaModalProps {
  isOpen: boolean;
  onClose: () => void;
  warga: Warga | null;
  umkmList: Umkm[];
  currentUser?: User;
  onSaveSurat?: (surat: LayananSurat) => void;
  isMasked?: boolean;
}

export type TipeSuratKeterangan = 
  | 'Surat Keterangan Usaha (SKU)' 
  | 'Surat Keterangan Domisili' 
  | 'Surat Keterangan Tidak Mampu (SKTM)' 
  | 'Surat Pengantar KTP';

export const BuatSuratWargaModal: React.FC<BuatSuratWargaModalProps> = ({
  isOpen,
  onClose,
  warga,
  umkmList,
  currentUser,
  onSaveSurat,
  isMasked = false,
}) => {
  if (!isOpen || !warga) return null;

  // Owned UMKM by this citizen
  const citizenUmkm = umkmList.filter((u) => u.nikPemilik === warga.nik);

  const [tipeSurat, setTipeSurat] = useState<TipeSuratKeterangan>(
    citizenUmkm.length > 0 ? 'Surat Keterangan Usaha (SKU)' : 'Surat Keterangan Domisili'
  );
  const [selectedUmkmId, setSelectedUmkmId] = useState<string>(citizenUmkm[0]?.id || '');
  const [namaUsahaManual, setNamaUsahaManual] = useState<string>(citizenUmkm[0]?.namaUsaha || 'Warung Kelontong Berkah');
  const [bidangUsahaManual, setBidangUsahaManual] = useState<string>(citizenUmkm[0]?.kategori || 'Perdagangan & Retail');
  const [keperluan, setKeperluan] = useState<string>('Pengajuan Tambahan Modal Usaha / KUR Perbankan');
  const [nomorSurat, setNomorSurat] = useState<string>(() => {
    const randomCode = Math.floor(100 + Math.random() * 900);
    const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const currentMonth = romanMonths[new Date().getMonth()];
    const currentYear = new Date().getFullYear();
    return `503/${randomCode}/Ds-SKM/${currentMonth}/${currentYear}`;
  });
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(true);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  const currentDateIndo = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handlePrint = () => {
    // Save to registry if not already saved
    if (onSaveSurat && !isSaved) {
      const newSurat: LayananSurat = {
        id: `srt_${Date.now()}`,
        nomorSurat,
        jenisSurat: tipeSurat,
        nikPemohon: warga.nik,
        namaPemohon: warga.namaLengkap,
        umkmId: tipeSurat === 'Surat Keterangan Usaha (SKU)' ? selectedUmkmId || undefined : undefined,
        namaUsaha: tipeSurat === 'Surat Keterangan Usaha (SKU)' ? (selectedUmkmId ? citizenUmkm.find(u => u.id === selectedUmkmId)?.namaUsaha : namaUsahaManual) : undefined,
        tujuanKeperluan: keperluan,
        tanggalPengajuan: new Date().toISOString().split('T')[0],
        tanggalPenerbitan: new Date().toISOString().split('T')[0],
        status: 'Disetujui',
        pejabatPenandatangan: {
          nama: 'Drs. H. Mulyadi',
          jabatan: 'Kepala Desa Sukamaju',
          nip: '197108151996031002',
        },
        qrCodeToken: `VERIFIED-${nomorSurat}-${Date.now().toString(36).toUpperCase()}`,
      };
      onSaveSurat(newSurat);
      setIsSaved(true);
    }
    window.print();
  };

  const handleTipeChange = (newType: TipeSuratKeterangan) => {
    setTipeSurat(newType);
    if (newType === 'Surat Keterangan Usaha (SKU)') {
      setKeperluan('Pengajuan Tambahan Modal Usaha / Pengajuan Kredit Usaha Rakyat (KUR)');
    } else if (newType === 'Surat Keterangan Domisili') {
      setKeperluan('Kelengkapan Berkas Administrasi Kependudukan & Domisili Tempat Tinggal');
    } else if (newType === 'Surat Keterangan Tidak Mampu (SKTM)') {
      setKeperluan('Permohonan Keringanan Biaya Pendidikan / Bantuan Sosial Kesejahteraan');
    } else {
      setKeperluan('Perekaman dan Pembuatan Kartu Tanda Penduduk Elektronik (KTP-el) Baru');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-5 md:p-8 select-none print:p-0 print:m-0 animate-fadeIn">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs transition-opacity print:hidden"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div 
        className="relative bg-white w-full max-w-4xl rounded-2xl md:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col my-auto max-h-[95vh] print:max-h-none print:shadow-none print:border-none print:w-full print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Header (Hidden when printing) */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <FileText size={18} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Penerbitan Surat Keterangan Warga
              </h2>
              <p className="text-xs text-slate-500">
                Pemohon: <span className="font-semibold text-slate-700">{warga.namaLengkap}</span> (NIK: {maskNik(warga.nik, isMasked)})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Printer size={14} />
              <span>Cetak / Cetak PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Options Toolbar (Hidden when printing) */}
        <div className="p-4 bg-slate-100/70 border-b border-slate-200 print:hidden space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs font-bold text-slate-600 mr-1">Pilih Jenis Surat:</span>
              <button
                type="button"
                onClick={() => handleTipeChange('Surat Keterangan Usaha (SKU)')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tipeSurat === 'Surat Keterangan Usaha (SKU)'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                SKU (Surat Usaha)
              </button>
              <button
                type="button"
                onClick={() => handleTipeChange('Surat Keterangan Domisili')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tipeSurat === 'Surat Keterangan Domisili'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Surat Domisili
              </button>
              <button
                type="button"
                onClick={() => handleTipeChange('Surat Keterangan Tidak Mampu (SKTM)')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tipeSurat === 'Surat Keterangan Tidak Mampu (SKTM)'
                    ? 'bg-purple-600 text-white shadow-2xs'
                    : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                SKTM (Tidak Mampu)
              </button>
              <button
                type="button"
                onClick={() => handleTipeChange('Surat Pengantar KTP')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tipeSurat === 'Surat Pengantar KTP'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Pengantar KTP
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 font-medium">Nomor Surat:</span>
              <input
                type="text"
                value={nomorSurat}
                onChange={(e) => setNomorSurat(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-mono w-48 text-slate-800"
              />
            </div>
          </div>

          {/* Form details if SKU */}
          {tipeSurat === 'Surat Keterangan Usaha (SKU)' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Usaha / Toko:
                </label>
                {citizenUmkm.length > 0 ? (
                  <select
                    value={selectedUmkmId}
                    onChange={(e) => {
                      setSelectedUmkmId(e.target.value);
                      const chosen = citizenUmkm.find(u => u.id === e.target.value);
                      if (chosen) {
                        setNamaUsahaManual(chosen.namaUsaha);
                        setBidangUsahaManual(chosen.kategori);
                      }
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                  >
                    {citizenUmkm.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.namaUsaha} ({u.kategori})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={namaUsahaManual}
                    onChange={(e) => setNamaUsahaManual(e.target.value)}
                    placeholder="Contoh: Warung Barokah"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                  />
                )}
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Tujuan / Keperluan Surat:
                </label>
                <input
                  type="text"
                  value={keperluan}
                  onChange={(e) => setKeperluan(e.target.value)}
                  placeholder="Contoh: Pengajuan KUR Bank BRI"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                />
              </div>
            </div>
          )}

          {tipeSurat !== 'Surat Keterangan Usaha (SKU)' && (
            <div className="pt-2 border-t border-slate-200">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Tujuan / Keperluan Surat:
              </label>
              <input
                type="text"
                value={keperluan}
                onChange={(e) => setKeperluan(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
              />
            </div>
          )}
        </div>

        {/* Printable Paper Canvas */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 print:p-8 space-y-6 text-slate-900 bg-white">
          {/* 1. Official Header (KOP SURAT RESMI DESA) */}
          <div className="border-b-2 border-black pb-3 text-center relative">
            <div className="flex items-center justify-center gap-4">
              <div className="w-16 h-16 rounded-xl border border-slate-300 flex items-center justify-center shrink-0 bg-slate-50 font-bold text-slate-600 print:border-black">
                <Building2 size={32} className="text-slate-800" />
              </div>

              <div className="text-center">
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800">
                  Pemerintah Kabupaten Cianjur • Kecamatan Cilaku
                </h3>
                <h1 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-slate-950 font-serif">
                  Pemerintah Desa Sukamaju
                </h1>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Jl. Raya Sukamaju No. 12, Kode Pos 43285 • Email: pelayanan@sukamaju.desa.id • Website: sukamaju.desa.id
                </p>
              </div>
            </div>
          </div>

          {/* 2. Document Title & Number */}
          <div className="text-center space-y-1">
            <h2 className="text-base sm:text-lg font-bold underline uppercase tracking-wide text-slate-950">
              {tipeSurat}
            </h2>
            <p className="text-xs font-mono text-slate-700">
              Nomor: {nomorSurat}
            </p>
          </div>

          {/* 3. Opening Paragraph */}
          <div className="text-xs sm:text-sm text-justify leading-relaxed text-slate-800">
            Yang bertanda tangan di bawah ini, Kepala Desa Sukamaju, Kecamatan Cilaku, Kabupaten Cianjur, menerangkan dengan sebenarnya bahwa:
          </div>

          {/* 4. Resident Identity Table */}
          <div className="border border-slate-300 rounded-xl p-4 bg-slate-50/40 text-xs sm:text-sm space-y-2.5 print:border-black print:bg-transparent">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <span className="text-slate-600 font-medium">Nama Lengkap</span>
              <span className="col-span-2 sm:col-span-3 font-bold text-slate-900">: {warga.namaLengkap}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <span className="text-slate-600 font-medium">NIK</span>
              <span className="col-span-2 sm:col-span-3 font-mono font-bold text-slate-900">: {maskNik(warga.nik, isMasked)}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <span className="text-slate-600 font-medium">Nomor KK</span>
              <span className="col-span-2 sm:col-span-3 font-mono text-slate-800">: {warga.noKk}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <span className="text-slate-600 font-medium">Tempat / Tgl Lahir</span>
              <span className="col-span-2 sm:col-span-3 text-slate-800">: {warga.tempatLahir}, {formatDateIndo(warga.tanggalLahir)}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <span className="text-slate-600 font-medium">Jenis Kelamin / Agama</span>
              <span className="col-span-2 sm:col-span-3 text-slate-800">: {warga.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'} / {warga.agama}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <span className="text-slate-600 font-medium">Pekerjaan</span>
              <span className="col-span-2 sm:col-span-3 text-slate-800">: {warga.pekerjaan}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <span className="text-slate-600 font-medium">Alamat Domisili</span>
              <span className="col-span-2 sm:col-span-3 text-slate-800">
                : {warga.alamat}, RT {warga.rt} / RW {warga.rw}, {warga.dusun}, Desa Sukamaju, Kec. Cilaku
              </span>
            </div>
          </div>

          {/* 5. Statement Body according to certificate type */}
          <div className="text-xs sm:text-sm text-justify leading-relaxed text-slate-800 space-y-3">
            {tipeSurat === 'Surat Keterangan Usaha (SKU)' && (
              <>
                <p>
                  Berdasarkan peninjauan lapangan dan catatan administrasi kantor desa, yang bersangkutan benar memiliki dan menjalankan kegiatan usaha ekonomi produktif sebagai berikut:
                </p>
                <div className="p-3 bg-amber-50/50 border border-amber-200 rounded-xl text-xs sm:text-sm space-y-1.5 print:border-black print:bg-transparent">
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    <span className="font-semibold text-slate-700">Nama Usaha</span>
                    <span className="col-span-2 sm:col-span-3 font-bold text-slate-900">: {namaUsahaManual}</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    <span className="font-semibold text-slate-700">Bidang / Jenis</span>
                    <span className="col-span-2 sm:col-span-3 text-slate-800">: {bidangUsahaManual}</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    <span className="font-semibold text-slate-700">Alamat Usaha</span>
                    <span className="col-span-2 sm:col-span-3 text-slate-800">: {warga.alamat}, {warga.dusun} RT {warga.rt}/RW {warga.rw}</span>
                  </div>
                </div>
              </>
            )}

            {tipeSurat === 'Surat Keterangan Domisili' && (
              <p>
                Berdasarkan data kependudukan, orang tersebut di atas adalah benar-benar bertempat tinggal dan berdomisili menetap di wilayah <strong>{warga.dusun}, RT {warga.rt} / RW {warga.rw}, Desa Sukamaju</strong>, Kecamatan Cilaku, Kabupaten Cianjur sampai dengan surat keterangan ini diterbitkan.
              </p>
            )}

            {tipeSurat === 'Surat Keterangan Tidak Mampu (SKTM)' && (
              <p>
                Berdasarkan verifikasi lapangan dan Data Terpadu Kesejahteraan Sosial (DTKS) Desa Sukamaju, orang tersebut tercatat dalam kelompok <strong>{warga.statusKesejahteraan}</strong> ({warga.kategoriBansos !== 'Tidak Ada' ? `Penerima Bansos: ${warga.kategoriBansos}` : 'Keluarga Berpenghasilan Rendah'}) dan benar-benar tergolong dalam keluarga kurang mampu.
              </p>
            )}

            {tipeSurat === 'Surat Pengantar KTP' && (
              <p>
                Orang tersebut di atas adalah benar warga Desa Sukamaju yang bersangkutan bermaksud untuk mengajukan permohonan perekaman dan penerbitan <strong>Kartu Tanda Penduduk Elektronik (KTP-el)</strong> di Kantor Pelayanan Kependudukan Kecamatan Cilaku.
              </p>
            )}

            <p>
              Surat keterangan ini dibuat dengan sesungguhnya atas dasar permohonan yang bersangkutan untuk keperluan: <strong>"{keperluan}"</strong>.
            </p>
            <p>
              Demikian surat keterangan ini kami berikan kepada yang bersangkutan agar dapat dipergunakan sebagaimana mestinya.
            </p>
          </div>

          {/* 6. Signature & QR Code Block */}
          <div className="pt-6 grid grid-cols-2 gap-6 text-xs sm:text-sm">
            <div className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200 bg-slate-50/50 print:border-black print:bg-transparent">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white p-1 rounded-lg border border-slate-300 flex items-center justify-center shadow-xs">
                <QrCode size={64} className="text-slate-900" />
              </div>
              <span className="text-[10px] font-mono text-slate-500 mt-2 text-center">
                Digital Signature Verification<br />Token: {nomorSurat.slice(0, 15)}
              </span>
            </div>

            <div className="text-center space-y-1">
              <p className="text-slate-700">Sukamaju, {currentDateIndo}</p>
              <p className="font-bold text-slate-900">Kepala Desa Sukamaju</p>
              <div className="h-16 flex items-center justify-center">
                <span className="text-[10px] text-emerald-700 font-bold px-2 py-1 bg-emerald-50 border border-emerald-200 rounded-md print:hidden">
                  [Tanda Tangan & Cap Digital Resmi]
                </span>
              </div>
              <p className="font-extrabold text-slate-950 underline text-sm sm:text-base">
                Drs. H. Mulyadi
              </p>
              <p className="text-[11px] font-mono text-slate-600">
                NIP. 19710815 199603 1 002
              </p>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls (Hidden when printing) */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0 print:hidden">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck size={16} className="text-emerald-600" />
            <span>Dokumen resmi siap cetak langsung atau simpan dalam format PDF.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={15} />
              <span>Cetak Dokumen Sekarang</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
