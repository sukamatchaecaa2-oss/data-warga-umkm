import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Home, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  HeartHandshake, 
  CreditCard,
  ShieldCheck,
  Calendar,
  Info,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import { User, Warga } from '../types';
import { maskNik, maskKk, formatDateIndo } from '../utils/masking';

interface WargaKeluargaProps {
  currentUser: User;
  wargaList: Warga[];
}

export const WargaKeluarga: React.FC<WargaKeluargaProps> = ({
  currentUser,
  wargaList,
}) => {
  const [isMasked, setIsMasked] = useState(true);

  // Find citizen record strictly by logged-in user's NIK (no cross-user fallback)
  const currentWarga = currentUser.nik ? wargaList.find((w) => w.nik === currentUser.nik) : undefined;
  
  // Find family members with same No KK
  const familyMembers = currentWarga
    ? wargaList.filter((w) => w.noKk === currentWarga.noKk)
    : [];

  const kepalaKeluarga = familyMembers.find((w) => w.hubunganKeluarga === 'Kepala Keluarga') || currentWarga;

  // Pagination State & Calculations
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(5);

  const totalItems = familyMembers.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const paginatedMembers = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return familyMembers.slice(start, start + rowsPerPage);
  }, [familyMembers, currentPage, rowsPerPage]);

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(currentPage * rowsPerPage, totalItems);

  const getPaginationPages = (current: number, total: number) => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, '...', total];
    if (current >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 text-xs font-bold mb-2">
            <Users size={14} className="text-blue-600" />
            <span>Kartu Keluarga Digital (KK)</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Data Anggota Keluarga
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Informasi kependudukan resmi yang tercatat pada sistem database sensus Desa Sukamaju.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMasked(!isMasked)}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            {isMasked ? <Eye size={15} /> : <EyeOff size={15} />}
            <span>{isMasked ? 'Buka Masking NIK' : 'Tutup Masking NIK'}</span>
          </button>
        </div>
      </div>

      {/* Rincian KK Header Card */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-md grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        <div className="min-w-0 space-y-1">
          <span className="text-xs text-slate-400 block">Nomor Kartu Keluarga (KK)</span>
          <span className="font-mono text-base sm:text-lg font-bold tracking-normal text-emerald-400 block break-all tabular-nums">
            {currentWarga?.noKk ? maskKk(currentWarga.noKk, isMasked) : 'Belum Ditautkan'}
          </span>
          <span className="text-[11px] text-slate-300 block">
            Kepala Keluarga: <span className="font-semibold text-white">{kepalaKeluarga?.namaLengkap || currentUser.name}</span>
          </span>
        </div>

        <div className="min-w-0 space-y-1">
          <span className="text-xs text-slate-400 block">Alamat Kartu Keluarga</span>
          <span className="text-sm font-semibold text-white block leading-snug">
            {currentWarga?.alamat || currentUser.alamatKantor || 'Data alamat belum tertaut sensus'}
          </span>
          <span className="text-xs text-slate-400 block">
            {currentWarga ? `RT ${currentWarga.rt} / RW ${currentWarga.rw} • ${currentWarga.dusun}` : 'Hubungi Admin Desa untuk penautan NIK'}
          </span>
        </div>

        <div className="min-w-0 space-y-1">
          <span className="text-xs text-slate-400 block">Status Kesejahteraan (DTKS)</span>
          <span className="inline-block text-sm font-bold text-emerald-300 leading-snug">
            {currentWarga?.statusKesejahteraan || 'Belum Terdata'}
          </span>
          <span className="text-[11px] text-slate-300 block">
            Bantuan: {currentWarga?.kategoriBansos || 'Tidak Ada'}
          </span>
        </div>
      </div>

      {/* Tabel Anggota Keluarga */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Users size={16} className="text-blue-600" />
            <span>Daftar Anggota Keluarga ({familyMembers.length} Orang)</span>
          </h3>
          <span className="text-xs text-slate-400">Hak Akses: Read-Only Data Pribadi</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Nama Lengkap & NIK</th>
                <th className="py-3 px-4">Hubungan</th>
                <th className="py-3 px-4">Jenis Kelamin</th>
                <th className="py-3 px-4">Tempat / Tgl Lahir</th>
                <th className="py-3 px-4">Pendidikan / Pekerjaan</th>
                <th className="py-3 px-4">Status Kawin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedMembers.map((fam) => {
                const isCurrent = fam.nik === currentWarga?.nik;
                return (
                  <tr key={fam.id} className={`hover:bg-slate-50/80 transition ${isCurrent ? 'bg-blue-50/30' : ''}`}>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <span>{fam.namaLengkap}</span>
                        {isCurrent && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                            Akun Anda
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                        NIK: {maskNik(fam.nik, isMasked)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {fam.hubunganKeluarga}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        fam.jenisKelamin === 'L' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'
                      }`}>
                        {fam.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <div>{fam.tempatLahir}</div>
                      <div className="text-[11px] text-slate-400">{formatDateIndo(fam.tanggalLahir)}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <div className="font-medium">{fam.pekerjaan}</div>
                      <div className="text-[10px] text-slate-400">{fam.pendidikanTerakhir}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-slate-100 rounded-md font-medium text-slate-700 text-[11px]">
                        {fam.statusPerkawinan}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar Anggota Keluarga */}
        {familyMembers.length > 0 && (
          <div className="p-3.5 sm:p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 text-center sm:text-left">
              Menampilkan <span className="font-bold text-slate-900">{startItem}</span> - <span className="font-bold text-slate-900">{endItem}</span> dari <span className="font-bold text-slate-900">{totalItems}</span> anggota keluarga
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 mr-2">
                <span>Per hal:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 bg-white"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                  title="Halaman Pertama"
                >
                  <ChevronsLeft size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                  title="Halaman Sebelumnya"
                >
                  <ChevronLeft size={13} />
                </button>

                <div className="flex items-center gap-1 px-1">
                  {getPaginationPages(currentPage, totalPages).map((p, idx) => {
                    if (p === '...') {
                      return <span key={`dots-${idx}`} className="px-1.5 text-slate-400 text-xs">...</span>;
                    }
                    const pageNum = Number(p);
                    const isActive = pageNum === currentPage;
                    return (
                      <button
                        key={`page-${pageNum}`}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`min-w-[28px] h-7 px-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'border border-slate-200 text-slate-700 hover:bg-slate-100'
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
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                  title="Halaman Berikutnya"
                >
                  <ChevronRight size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                  title="Halaman Terakhir"
                >
                  <ChevronsRight size={13} />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 flex items-center gap-2">
          <Info size={15} className="text-slate-400 shrink-0" />
          <span>Jika terdapat kekeliruan biodata keluarga, silakan hubungi Kantor Desa Sukamaju untuk permohonan pembaruan data sensus kependudukan.</span>
        </div>
      </div>
    </div>
  );
};
