import React from 'react';
import { Printer, X, ShieldCheck, CheckCircle2, QrCode, Building2 } from 'lucide-react';
import { Warga, User } from '../types';
import { formatDateIndo, calculateAge, maskNik, maskKk } from '../utils/masking';

interface CetakBiodataWargaModalProps {
  isOpen: boolean;
  onClose: () => void;
  warga: Warga | null;
  currentUser?: User;
  isMasked?: boolean;
}

export const CetakBiodataWargaModal: React.FC<CetakBiodataWargaModalProps> = ({
  isOpen,
  onClose,
  warga,
  currentUser,
  isMasked = false,
}) => {
  if (!isOpen || !warga) return null;

  const age = calculateAge(warga.tanggalLahir);
  const printDate = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-5 md:p-8 select-none print:p-0 print:m-0 animate-fadeIn">
      {/* Backdrop (hidden in print) */}
      <div 
        className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs transition-opacity print:hidden"
        onClick={onClose}
      />

      {/* Modal Dialog Container */}
      <div 
        className="relative bg-white w-full max-w-3xl rounded-2xl md:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col my-auto max-h-[95vh] print:max-h-none print:shadow-none print:border-none print:w-full print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar (Hidden when printing) */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <Printer size={18} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Pratinjau Cetak Biodata Kependudukan
              </h2>
              <p className="text-xs text-slate-500">
                Dokumen resmi data warga terverifikasi Desa Sukamaju
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Printer size={14} />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Paper Canvas */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 print:p-8 space-y-6 text-slate-900 bg-white">
          
          {/* 1. Official Header (KOP SURAT RESMI DESA) */}
          <div className="border-b-2 border-black pb-3 text-center relative">
            <div className="flex items-center justify-center gap-4">
              {/* Logo Pemda */}
              <div className="w-16 h-16 rounded-xl border border-slate-300 flex items-center justify-center shrink-0 bg-slate-50 font-bold text-slate-600">
                <Building2 size={32} className="text-slate-700" />
              </div>

              <div className="text-center">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Pemerintah Kabupaten Cianjur • Kecamatan Cilaku
                </h3>
                <h1 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-slate-950 font-serif">
                  Pemerintah Desa Sukamaju
                </h1>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Jl. Raya Sukamaju No. 12, Kode Pos 43285 • Email: kantor@sukamaju.desa.id • Website: sukamaju.desa.id
                </p>
              </div>
            </div>
          </div>

          {/* Double line under kop */}
          <div className="border-b border-black -mt-4 mb-4" />

          {/* Title Document */}
          <div className="text-center space-y-1">
            <h2 className="text-base font-bold uppercase tracking-wide underline underline-offset-4 decoration-1">
              Lembar Biodata Penduduk Warga
            </h2>
            <p className="text-xs text-slate-600 font-mono">
              Nomor Registrasi: BIO/470/{warga.nik.slice(-6)}/IX/{new Date().getFullYear()}
            </p>
          </div>

          {/* 2. Main Content Data Table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
            <div className="bg-slate-100 px-4 py-2 font-bold text-slate-800 border-b border-slate-300 flex items-center justify-between">
              <span>I. IDENTITAS KEPENDUDUKAN & KARTU KELUARGA</span>
              <span className="text-[10px] font-mono text-slate-600">Terdaftar Resmi</span>
            </div>

            <table className="w-full divide-y divide-slate-200">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="w-1/3 py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Nomor Induk Kependudukan (NIK)</td>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-900 text-sm">
                    {isMasked ? maskNik(warga.nik) : warga.nik}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Nomor Kartu Keluarga (No. KK)</td>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-900">
                    {isMasked ? maskKk(warga.noKk) : warga.noKk}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Nama Lengkap Penduduk</td>
                  <td className="py-2.5 px-4 font-bold text-slate-950 uppercase tracking-wide">
                    {warga.namaLengkap}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Tempat, Tanggal Lahir (Usia)</td>
                  <td className="py-2.5 px-4 text-slate-800">
                    {warga.tempatLahir}, {formatDateIndo(warga.tanggalLahir)} ({age} Tahun)
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Jenis Kelamin</td>
                  <td className="py-2.5 px-4 text-slate-800 font-medium">
                    {warga.jenisKelamin === 'L' ? 'Laki-Laki' : 'Perempuan'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Agama / Kepercayaan</td>
                  <td className="py-2.5 px-4 text-slate-800">{warga.agama}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Pendidikan Terakhir</td>
                  <td className="py-2.5 px-4 text-slate-800">{warga.pendidikanTerakhir}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Pekerjaan Utama</td>
                  <td className="py-2.5 px-4 text-slate-800 font-semibold">{warga.pekerjaan}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Status Perkawinan</td>
                  <td className="py-2.5 px-4 text-slate-800">{warga.statusPerkawinan}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Kedudukan Dalam Keluarga</td>
                  <td className="py-2.5 px-4 text-slate-900 font-bold">{warga.hubunganKeluarga}</td>
                </tr>
              </tbody>
            </table>

            <div className="bg-slate-100 px-4 py-2 font-bold text-slate-800 border-t border-b border-slate-300">
              II. DOMISILI, BANSOS & KONTAK
            </div>

            <table className="w-full divide-y divide-slate-200">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="w-1/3 py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Alamat Tempat Tinggal</td>
                  <td className="py-2.5 px-4 text-slate-800">{warga.alamat}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Rukun Tetangga / Rukun Warga</td>
                  <td className="py-2.5 px-4 text-slate-800 font-mono">RT {warga.rt} / RW {warga.rw}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Dusun / Lingkungan</td>
                  <td className="py-2.5 px-4 text-slate-800">{warga.dusun}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Status Kependudukan</td>
                  <td className="py-2.5 px-4 text-slate-800 uppercase font-semibold">{warga.statusKependudukan}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Status Kesejahteraan (DTKS)</td>
                  <td className="py-2.5 px-4 text-slate-900 font-bold">{warga.statusKesejahteraan}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Bantuan Sosial (Bansos)</td>
                  <td className="py-2.5 px-4 text-blue-800 font-bold">{warga.kategoriBansos}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-600 bg-slate-50/50">Nomor Telepon / HP</td>
                  <td className="py-2.5 px-4 text-slate-800 font-mono">{warga.noHp || '-'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 3. Signature & Official Stamp Section */}
          <div className="pt-6 grid grid-cols-2 gap-8 text-xs">
            {/* Left: QR Code Verification */}
            <div className="border border-slate-200 rounded-xl p-3 flex items-center gap-3 bg-slate-50/50">
              <div className="w-16 h-16 bg-white border border-slate-300 rounded-lg flex items-center justify-center shrink-0">
                <QrCode size={48} className="text-slate-800" />
              </div>
              <div className="space-y-0.5 text-[11px] text-slate-600 leading-tight">
                <div className="font-bold text-slate-900 flex items-center gap-1">
                  <ShieldCheck size={13} className="text-emerald-600" />
                  <span>Keabsahan Data Sah</span>
                </div>
                <p>Dokumen diterbitkan melalui Sistem Informasi SI-WARGA & UMKM Desa Sukamaju.</p>
                <p className="font-mono text-[10px] text-slate-400">Verifikasi ID: REG-{warga.nik.slice(-4)}-2026</p>
              </div>
            </div>

            {/* Right: Signature Kepala Desa */}
            <div className="text-center space-y-1">
              <p className="text-slate-600">Sukamaju, {printDate}</p>
              <p className="font-bold text-slate-900 uppercase">Kepala Desa Sukamaju</p>
              
              {/* Space for stamp/signature */}
              <div className="h-16 flex items-center justify-center">
                <div className="text-[10px] font-bold text-indigo-700/60 uppercase tracking-widest border border-dashed border-indigo-200 px-3 py-1 rounded">
                  [ Tanda Tangan & Cap Sah ]
                </div>
              </div>

              <div className="font-bold text-slate-950 underline underline-offset-2">
                Drs. H. Mulyadi, M.Si
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                NIP. NIP-003-37332700
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Action Footer (Hidden when printing) */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0 print:hidden">
          <div className="text-xs text-slate-500">
            Gunakan opsi printer browser untuk mencetak langsung ke kertas A4 atau menyimpannya sebagai file PDF.
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition cursor-pointer"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
