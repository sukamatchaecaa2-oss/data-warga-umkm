import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileSpreadsheet, 
  Download, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  FileCheck, 
  AlertTriangle,
  Users,
  Check,
  RefreshCw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Warga } from '../types';
import { parseWargaExcelFile, downloadSampleWargaExcelTemplate, ImportResult, ParsedWargaRow } from '../utils/excelImporter';

interface ImportWargaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (importedWarga: Warga[]) => void;
}

export const ImportWargaModal: React.FC<ImportWargaModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (file: File) => {
    setSelectedFile(file);
    setIsLoading(true);
    setErrorMessage(null);
    setImportResult(null);

    try {
      const result = await parseWargaExcelFile(file);
      setImportResult(result);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal memproses file Excel/CSV.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleFileChange(file);
    }
  };

  const handleConfirmImport = () => {
    if (!importResult) return;
    const validItems = importResult.rows.filter((r) => r.isValid).map((r) => r.warga);
    if (validItems.length === 0) {
      setErrorMessage('Tidak ada data yang valid untuk diimpor.');
      return;
    }

    onImportSuccess(validItems);
    handleReset();
    onClose();
  };

  const handleReset = () => {
    setSelectedFile(null);
    setImportResult(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-5 md:p-8 select-none animate-fadeIn">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div 
        className="relative bg-white w-full max-w-4xl rounded-2xl md:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col my-auto max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Import Data Warga Massal (Excel / CSV)
              </h2>
              <p className="text-xs text-slate-500">
                Unggah file rekap kependudukan untuk memasukkan banyak warga sekaligus
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Download Template Banner */}
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Download size={16} />
              </div>
              <div>
                <div className="text-xs font-bold text-emerald-950">
                  Belum punya format file yang sesuai?
                </div>
                <div className="text-[11px] text-emerald-800">
                  Unduh format template Excel resmi Desa Sukamaju dengan kolom yang sudah terstandarisasi.
                </div>
              </div>
            </div>

            <button
              onClick={downloadSampleWargaExcelTemplate}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-100/60 text-emerald-800 border border-emerald-300 text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs"
            >
              <Download size={13} />
              <span>Unduh Contoh Template (.xlsx)</span>
            </button>
          </div>

          {/* Upload Drop Zone */}
          {!importResult && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-50/60'
                  : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFileChange(e.target.files[0]);
                  }
                }}
              />

              <div className="w-14 h-14 rounded-2xl bg-white shadow-xs border border-slate-200 flex items-center justify-center text-emerald-600">
                {isLoading ? (
                  <RefreshCw size={26} className="animate-spin text-emerald-600" />
                ) : (
                  <Upload size={26} />
                )}
              </div>

              <div>
                <div className="text-sm font-bold text-slate-800">
                  {isLoading ? 'Sedang Membaca & Memvalidasi File...' : 'Tarik & Letakkan File Excel / CSV di Sini'}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Mendukung format file <b>.xlsx, .xls, dan .csv</b> (Maksimal 10 MB)
                </p>
              </div>

              <span className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-2xs">
                Pilih File dari Komputer
              </span>
            </div>
          )}

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-red-800 text-xs">
              <AlertCircle size={18} className="shrink-0 text-red-600 mt-0.5" />
              <div>
                <div className="font-bold">Terjadi Kesalahan Saat Membaca File</div>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Import Result Preview Table */}
          {importResult && (
            <div className="space-y-4">
              {/* File Info & Statistics Bar */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-emerald-700 shrink-0">
                    <FileCheck size={20} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 truncate max-w-xs sm:max-w-md">
                      {selectedFile?.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Total {importResult.totalCount} baris data terbaca
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    ✓ {importResult.validCount} Valid
                  </span>
                  {importResult.invalidCount > 0 && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      ⚠ {importResult.invalidCount} Peringatan
                    </span>
                  )}
                  <button
                    onClick={handleReset}
                    className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    Ganti File
                  </button>
                </div>
              </div>

              {/* Data Rows Preview Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <div className="max-h-72 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3 w-10 text-center">Status</th>
                        <th className="py-2.5 px-3">Nama Lengkap</th>
                        <th className="py-2.5 px-3">NIK</th>
                        <th className="py-2.5 px-3">No. KK</th>
                        <th className="py-2.5 px-3">Wilayah</th>
                        <th className="py-2.5 px-3">Kesejahteraan & Bansos</th>
                        <th className="py-2.5 px-3">Catatan / Validasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {importResult.rows
                        .slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)
                        .map((row, idx) => {
                          const actualIdx = (currentPage - 1) * rowsPerPage + idx;
                          return (
                            <tr 
                              key={actualIdx} 
                              className={row.isValid ? 'hover:bg-slate-50/80' : 'bg-amber-50/40 hover:bg-amber-50/70'}
                            >
                              <td className="py-2 px-3 text-center">
                                {row.isValid ? (
                                  <CheckCircle2 size={16} className="text-emerald-600 mx-auto" />
                                ) : (
                                  <AlertTriangle size={16} className="text-amber-600 mx-auto" />
                                )}
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-900">
                                {row.warga.namaLengkap || '-'}
                              </td>
                              <td className="py-2 px-3 font-mono font-medium text-slate-700">
                                {row.warga.nik || '-'}
                              </td>
                              <td className="py-2 px-3 font-mono text-slate-600">
                                {row.warga.noKk || '-'}
                              </td>
                              <td className="py-2 px-3 text-slate-700">
                                RT {row.warga.rt} / RW {row.warga.rw} • {row.warga.dusun}
                              </td>
                              <td className="py-2 px-3 text-slate-700">
                                <span className="font-semibold text-slate-800">{row.warga.statusKesejahteraan}</span>
                                {row.warga.kategoriBansos !== 'Tidak Ada' && (
                                  <span className="text-[10px] text-blue-700 font-bold block">
                                    Bansos: {row.warga.kategoriBansos}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3">
                                {row.isValid ? (
                                  <span className="text-emerald-700 font-semibold text-[11px]">Siap Diimpor</span>
                                ) : (
                                  <span className="text-amber-800 font-semibold text-[11px] block">
                                    {row.errors.join(', ')}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls for Preview Table */}
                {importResult.rows.length > 5 && (
                  <div className="bg-slate-50 px-3 py-2 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                    <div>
                      Baris {(currentPage - 1) * rowsPerPage + 1} - {Math.min(currentPage * rowsPerPage, importResult.rows.length)} dari {importResult.rows.length} total
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={rowsPerPage}
                        onChange={(e) => {
                          setRowsPerPage(Number(e.target.value));
                          setCurrentPage(1);
                        }}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                      >
                        <option value={5}>5 baris</option>
                        <option value={10}>10 baris</option>
                        <option value={25}>25 baris</option>
                        <option value={50}>50 baris</option>
                      </select>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronLeft size={13} />
                        </button>
                        <span className="px-1.5 font-bold">{currentPage} / {Math.ceil(importResult.rows.length / rowsPerPage) || 1}</span>
                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.min(Math.ceil(importResult.rows.length / rowsPerPage), p + 1))}
                          disabled={currentPage >= Math.ceil(importResult.rows.length / rowsPerPage)}
                          className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronRight size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

        </div>

        {/* Bottom Actions Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition cursor-pointer"
          >
            Batal
          </button>

          {importResult && (
            <button
              onClick={handleConfirmImport}
              disabled={importResult.validCount === 0}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs ${
                importResult.validCount > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Check size={16} />
              <span>Konfirmasi & Masukkan {importResult.validCount} Data Warga</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
