import { Warga, Umkm, LayananSurat } from '../types';
import { sanitizeSpreadsheetCell } from './security';

const csvCell = (value: unknown): string => {
  const safe = sanitizeSpreadsheetCell(value);
  return `"${safe.replace(/"/g, '""')}"`;
};

/**
 * Trigger browser download for CSV data with UTF-8 BOM for Microsoft Excel compatibility
 */
function downloadCsv(content: string, filename: string) {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Export Citizens (Warga) data to CSV
 */
export function exportWargaToCsv(wargaList: Warga[]) {
  const headers = [
    'NIK',
    'No KK',
    'Nama Lengkap',
    'Tempat Lahir',
    'Tanggal Lahir',
    'Jenis Kelamin',
    'Agama',
    'Pendidikan Terakhir',
    'Pekerjaan',
    'Status Hubungan',
    'Alamat',
    'RT',
    'RW',
    'Dusun',
    'Status Kependudukan',
    'Status Kesejahteraan',
    'Kategori Bansos',
    'No HP',
  ];

  const rows = wargaList.map((w) => [
    csvCell(w.nik),
    csvCell(w.noKk),
    csvCell(w.namaLengkap),
    csvCell(w.tempatLahir),
    csvCell(w.tanggalLahir),
    csvCell(w.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'),
    csvCell(w.agama),
    csvCell(w.pendidikanTerakhir),
    csvCell(w.pekerjaan),
    csvCell(w.hubunganKeluarga),
    csvCell(w.alamat),
    csvCell(w.rt),
    csvCell(w.rw),
    csvCell(w.dusun),
    csvCell(w.statusKependudukan),
    csvCell(w.statusKesejahteraan),
    csvCell(w.kategoriBansos),
    csvCell(w.noHp || ''),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const dateStr = new Date().toISOString().split('T')[0];
  downloadCsv(csvContent, `Rekap_Data_Warga_Desa_${dateStr}.csv`);
}

/**
 * Export UMKM dataset to CSV
 */
export function exportUmkmToCsv(umkmList: Umkm[]) {
  const headers = [
    'ID UMKM',
    'Nama Usaha',
    'Kategori Usaha',
    'Nama Pemilik',
    'NIK Pemilik',
    'NIB',
    'Status Legalitas',
    'Tahun Berdiri',
    'Omzet Bulanan (Rp)',
    'Jumlah Tenaga Kerja',
    'Alamat Usaha',
    'RT',
    'RW',
    'Dusun',
    'Koordinat Lat',
    'Koordinat Lng',
    'WhatsApp',
    'Status Verifikasi',
  ];

  const rows = umkmList.map((u) => [
    csvCell(u.id),
    csvCell(u.namaUsaha),
    csvCell(u.kategori),
    csvCell(u.namaPemilik),
    csvCell(u.nikPemilik),
    csvCell(u.nib || '-'),
    csvCell(u.statusLegalitas),
    csvCell(u.tahunBerdiri),
    csvCell(u.omzetBulanan),
    csvCell(u.jumlahTenagaKerja),
    csvCell(u.alamatUsaha),
    csvCell(u.rt),
    csvCell(u.rw),
    csvCell(u.dusun),
    csvCell(u.latitude),
    csvCell(u.longitude),
    csvCell(u.noWhatsapp),
    csvCell(u.statusVerifikasi),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const dateStr = new Date().toISOString().split('T')[0];
  downloadCsv(csvContent, `Rekap_Data_UMKM_Desa_${dateStr}.csv`);
}

/**
 * Export Surat Keterangan Usaha (SKU) data to CSV
 */
export function exportSuratSkuToCsv(suratList: LayananSurat[]) {
  const headers = [
    'No Surat',
    'Jenis Surat',
    'Nama Pemohon',
    'NIK Pemohon',
    'Nama Usaha',
    'Tujuan & Keperluan',
    'Tanggal Pengajuan',
    'Tanggal Penerbitan',
    'Status',
    'Pejabat Penandatangan',
    'Jabatan Pejabat',
    'Token QR Verifikasi',
  ];

  const rows = suratList.map((s) => [
    csvCell(s.nomorSurat),
    csvCell(s.jenisSurat),
    csvCell(s.namaPemohon || ''),
    csvCell(s.nikPemohon),
    csvCell(s.namaUsaha || ''),
    csvCell(s.tujuanKeperluan || ''),
    csvCell(s.tanggalPengajuan || '-'),
    csvCell(s.tanggalPenerbitan || '-'),
    csvCell(s.status),
    csvCell(s.pejabatPenandatangan?.nama || '-'),
    csvCell(s.pejabatPenandatangan?.jabatan || '-'),
    csvCell(s.qrCodeToken || '-'),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const dateStr = new Date().toISOString().split('T')[0];
  downloadCsv(csvContent, `Rekap_Pengajuan_SKU_Desa_${dateStr}.csv`);
}
