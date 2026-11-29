import * as XLSX from 'xlsx';
import { Warga, Umkm, LayananSurat } from '../types';
import { sanitizeSpreadsheetCell } from './security';

const safeStr = (val: unknown) => sanitizeSpreadsheetCell(val);

/**
 * Ekspor Data Warga ke file format Microsoft Excel (.xlsx)
 */
export const exportWargaToExcel = (wargaList: Warga[], fileNamePrefix = 'Data_Warga_Desa_Sukamaju') => {
  const excelData = wargaList.map((w, index) => ({
    No: index + 1,
    NIK: safeStr(w.nik),
    'No KK': safeStr(w.noKk),
    'Nama Lengkap': safeStr(w.namaLengkap),
    'Tempat Lahir': safeStr(w.tempatLahir),
    'Tanggal Lahir': safeStr(w.tanggalLahir),
    'Jenis Kelamin': w.jenisKelamin === 'L' ? 'Laki-Laki' : 'Perempuan',
    Agama: safeStr(w.agama),
    Pendidikan: safeStr(w.pendidikanTerakhir),
    Pekerjaan: safeStr(w.pekerjaan),
    'Status Perkawinan': safeStr(w.statusPerkawinan),
    'Hubungan Keluarga': safeStr(w.hubunganKeluarga),
    Alamat: safeStr(w.alamat),
    RT: safeStr(w.rt),
    RW: safeStr(w.rw),
    Dusun: safeStr(w.dusun),
    'Status Kependudukan': safeStr(w.statusKependudukan),
    'Status DTKS': safeStr(w.statusKesejahteraan),
    'Kategori Bansos': safeStr(w.kategoriBansos),
    'No HP': safeStr(w.noHp || '-'),
    'Terdaftar Sejak': safeStr(w.terdaftarSejak),
  }));

  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data_Warga');

  const maxProps = Object.keys(excelData[0] || {});
  const colWidths = maxProps.map((key) => ({
    wch: Math.max(key.length + 3, 14),
  }));
  worksheet['!cols'] = colWidths;

  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `${fileNamePrefix}_${dateStr}.xlsx`);
};

/**
 * Ekspor Data UMKM ke file format Microsoft Excel (.xlsx)
 */
export const exportUmkmToExcel = (umkmList: Umkm[], fileNamePrefix = 'Data_UMKM_Desa_Sukamaju') => {
  const excelData = umkmList.map((u, index) => ({
    No: index + 1,
    'Nama Usaha': safeStr(u.namaUsaha),
    Kategori: safeStr(u.kategori),
    'Nama Pemilik': safeStr(u.namaPemilik),
    'NIK Pemilik': safeStr(u.nikPemilik),
    'Nomor NIB': safeStr(u.nib || 'Surat Desa'),
    'Status Legalitas': safeStr(u.statusLegalitas),
    'Tahun Berdiri': u.tahunBerdiri,
    'Omzet Bulanan (Rp)': u.omzetBulanan,
    'Tenaga Kerja (Orang)': u.jumlahTenagaKerja,
    'Alamat Usaha': safeStr(u.alamatUsaha),
    Dusun: safeStr(u.dusun),
    'Latitude GIS': u.latitude,
    'Longitude GIS': u.longitude,
    'No WhatsApp': safeStr(u.noWhatsapp),
    'Status Verifikasi': safeStr(u.statusVerifikasi),
    'Status SKU': safeStr(u.skuStatus || 'Belum Diajukan'),
    'Jumlah Produk': u.produk?.length || 0,
  }));

  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Katalog_UMKM');

  const maxProps = Object.keys(excelData[0] || {});
  const colWidths = maxProps.map((key) => ({
    wch: Math.max(key.length + 3, 15),
  }));
  worksheet['!cols'] = colWidths;

  const dateStr = new Date().toISOString().split('T')[0];
  try {
    XLSX.writeFile(workbook, `${fileNamePrefix}_${dateStr}.xlsx`);
  } catch (err) {
    console.warn('Excel download could not be completed automatically:', err);
  }
};

/**
 * Ekspor Laporan Komprehensif Multi-Sheet (Warga + UMKM + Surat)
 */
export const exportFullLaporanExcel = (
  wargaList: Warga[],
  umkmList: Umkm[],
  suratList: LayananSurat[]
) => {
  try {
    const workbook = XLSX.utils.book_new();

    const wargaData = wargaList.map((w, idx) => ({
      No: idx + 1,
      NIK: safeStr(w.nik),
      'No KK': safeStr(w.noKk),
      'Nama Lengkap': safeStr(w.namaLengkap),
      Pekerjaan: safeStr(w.pekerjaan),
      Dusun: safeStr(w.dusun),
      'Status DTKS': safeStr(w.statusKesejahteraan),
      Bansos: safeStr(w.kategoriBansos),
    }));
    const wsWarga = XLSX.utils.json_to_sheet(wargaData);
    XLSX.utils.book_append_sheet(workbook, wsWarga, 'Data Warga & KK');

    const umkmData = umkmList.map((u, idx) => ({
      No: idx + 1,
      'Nama Usaha': safeStr(u.namaUsaha),
      'Kategori Usaha': safeStr(u.kategori),
      'Pemilik Usaha': safeStr(u.namaPemilik),
      'Omzet Bulanan': u.omzetBulanan,
      'Tenaga Kerja': u.jumlahTenagaKerja,
      'Status Verifikasi': safeStr(u.statusVerifikasi),
      'Status Legalitas': safeStr(u.statusLegalitas),
    }));
    const wsUmkm = XLSX.utils.json_to_sheet(umkmData);
    XLSX.utils.book_append_sheet(workbook, wsUmkm, 'Potensi UMKM');

    const suratData = suratList.map((s, idx) => ({
      No: idx + 1,
      'Nomor Surat': safeStr(s.nomorSurat),
      'Jenis Surat': safeStr(s.jenisSurat),
      'Nama Pemohon': safeStr(s.namaPemohon),
      'Nama Usaha': safeStr(s.namaUsaha || '-'),
      Keperluan: safeStr(s.tujuanKeperluan),
      Status: safeStr(s.status),
      'Tanggal Pengajuan': safeStr(s.tanggalPengajuan),
    }));
    const wsSurat = XLSX.utils.json_to_sheet(suratData);
    XLSX.utils.book_append_sheet(workbook, wsSurat, 'Administrasi SKU');

    const dateStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(workbook, `Laporan_Terpadu_Desa_Sukamaju_${dateStr}.xlsx`);
  } catch (err) {
    console.warn('Excel multi-sheet export could not be completed:', err);
  }
};
