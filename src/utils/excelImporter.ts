import * as XLSX from 'xlsx';
import { Warga, JenisKelamin, StatusKependudukan, StatusKesejahteraan, KategoriBansos } from '../types';
import { sanitizePlainObject } from './security';

export interface ParsedWargaRow {
  warga: Warga;
  isValid: boolean;
  errors: string[];
}

export interface ImportResult {
  rows: ParsedWargaRow[];
  validCount: number;
  invalidCount: number;
  totalCount: number;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMPORT_ROWS = 5000;
const MAX_CELL_CHARS = 500;
const ALLOWED_EXTENSIONS = ['.xlsx', '.xls', '.csv'];

/**
 * Normalisasi dan batasi panjang nilai teks dari Excel
 */
const cleanString = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  return String(val).trim().slice(0, MAX_CELL_CHARS);
};

/**
 * Format tanggal dari Excel serial date atau string
 */
const parseExcelDate = (val: unknown): string => {
  if (!val) return '1995-01-01';
  if (typeof val === 'number' && Number.isFinite(val)) {
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
    return '1995-01-01';
  }
  const str = cleanString(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parts = str.split(/[/.-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    } else {
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }
  return '1995-01-01';
};

/**
 * Membaca & mem-parsing file Excel/CSV menjadi array Warga tervalidasi dengan batas ukuran & proteksi objek
 */
export const parseWargaExcelFile = async (file: File): Promise<ImportResult> => {
  const lowerName = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
    throw new Error('Format file tidak didukung. Gunakan file .xlsx, .xls, atau .csv.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Ukuran file terlalu besar. Maksimal 5 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, {
          type: 'array',
          cellFormula: false,
          cellHTML: false,
          cellStyles: false,
          sheetRows: MAX_IMPORT_ROWS + 1,
        });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          resolve({ rows: [], validCount: 0, invalidCount: 0, totalCount: 0 });
          return;
        }

        const worksheet = workbook.Sheets[firstSheetName];
        const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
          defval: '',
          raw: true,
        });

        if (!rawJson || rawJson.length === 0) {
          resolve({ rows: [], validCount: 0, invalidCount: 0, totalCount: 0 });
          return;
        }

        const boundedRows = rawJson.slice(0, MAX_IMPORT_ROWS);

        const rows: ParsedWargaRow[] = boundedRows.map((unsafeRow, idx) => {
          const row = sanitizePlainObject(unsafeRow);
          const errors: string[] = [];

          const findVal = (keys: string[]): string => {
            const rowKeys = Object.keys(row);
            for (const key of keys) {
              const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
              const matchedProp = rowKeys.find(
                (k) => k.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedKey
              );
              if (
                matchedProp &&
                Object.prototype.hasOwnProperty.call(row, matchedProp) &&
                row[matchedProp] !== undefined &&
                row[matchedProp] !== ''
              ) {
                return cleanString(row[matchedProp]);
              }
            }
            return '';
          };

          const rawNik = findVal(['nik', 'noktp', 'nomorindukkependudukan']).replace(/\D/g, '');
          const rawNoKk = findVal(['nokk', 'nomorkk', 'kartukeluarga', 'no_kk']).replace(/\D/g, '');
          const rawNama = findVal(['namalengkap', 'nama', 'namapenduduk']);
          const rawTempatLahir = findVal(['tempatlahir', 'tmplahir', 'kota']) || 'Cianjur';
          const rawTglLahir = parseExcelDate(
            findVal(['tanggallahir', 'tgllahir']) || row['Tanggal Lahir'] || row['Tgl Lahir']
          );
          const rawJk = findVal(['jeniskelamin', 'jk', 'lp']).toUpperCase();
          const rawAgama = findVal(['agama']) || 'Islam';
          const rawPendidikan = findVal(['pendidikan', 'pendidikanterakhir']) || 'SMA Sederajat';
          const rawPekerjaan = findVal(['pekerjaan', 'profesi']) || 'Wiraswasta';
          const rawStatusKawin = findVal(['statusperkawinan', 'statusnikah', 'statuskawin']) || 'Kawin';
          const rawHubungan = findVal(['hubungankeluarga', 'hubungan', 'shdk']) || 'Kepala Keluarga';
          const rawAlamat = findVal(['alamat', 'alamatdomisili']) || 'Desa Sukamaju';
          const rawRt = findVal(['rt']).replace(/\D/g, '') || '01';
          const rawRw = findVal(['rw']).replace(/\D/g, '') || '01';
          const rawDusun = findVal(['dusun', 'kampung']) || 'Dusun Krajan';
          const rawStatusKependudukan = (findVal(['statuskependudukan', 'status']) || 'tetap') as StatusKependudukan;
          const rawKesejahteraan = (findVal(['statuskesejahteraan', 'kesejahteraan', 'statusdtks', 'dtks']) ||
            'Mampu (Non-Bansos)') as StatusKesejahteraan;
          const rawBansos = (findVal(['kategoribansos', 'bansos']) || 'Tidak Ada') as KategoriBansos;
          const rawNoHp = findVal(['nohp', 'telepon', 'whatsapp', 'wa']).replace(/[^\d+\-\s]/g, '');

          if (!rawNik) {
            errors.push('NIK wajib diisi');
          } else if (rawNik.length !== 16) {
            errors.push(`NIK harus 16 digit (terbaca ${rawNik.length} digit)`);
          }

          if (!rawNoKk) {
            errors.push('Nomor KK wajib diisi');
          } else if (rawNoKk.length !== 16) {
            errors.push(`No KK harus 16 digit (terbaca ${rawNoKk.length} digit)`);
          }

          if (!rawNama) {
            errors.push('Nama Lengkap wajib diisi');
          }

          const jenisKelamin: JenisKelamin = rawJk.startsWith('P') || rawJk === 'PEREMPUAN' ? 'P' : 'L';

          const warga: Warga = {
            id: `imp_${Date.now()}_${idx}`,
            nik: rawNik,
            noKk: rawNoKk,
            namaLengkap: rawNama,
            tempatLahir: rawTempatLahir,
            tanggalLahir: rawTglLahir,
            jenisKelamin,
            agama: rawAgama as Warga['agama'],
            pendidikanTerakhir: rawPendidikan,
            pekerjaan: rawPekerjaan,
            statusPerkawinan: rawStatusKawin as Warga['statusPerkawinan'],
            hubunganKeluarga: (['Kepala Keluarga', 'Istri', 'Anak', 'Orang Tua', 'Famili Lain'].includes(rawHubungan)
              ? rawHubungan
              : 'Anak') as Warga['hubunganKeluarga'],
            alamat: rawAlamat,
            rt: rawRt.padStart(2, '0').slice(-2),
            rw: rawRw.padStart(2, '0').slice(-2),
            dusun: rawDusun,
            statusKependudukan: rawStatusKependudukan,
            statusKesejahteraan: rawKesejahteraan,
            kategoriBansos: rawBansos,
            noHp: rawNoHp,
            terdaftarSejak: new Date().toISOString().split('T')[0],
          };

          return {
            warga,
            isValid: errors.length === 0,
            errors,
          };
        });

        const validCount = rows.filter((r) => r.isValid).length;
        const invalidCount = rows.filter((r) => !r.isValid).length;

        resolve({
          rows,
          validCount,
          invalidCount,
          totalCount: rows.length,
        });
      } catch (err) {
        reject(new Error(`Gagal membaca file Excel/CSV: ${err instanceof Error ? err.message : 'Format tidak valid'}`));
      }
    };

    reader.onerror = () => reject(new Error('Gagal membaca file upload.'));
    reader.readAsArrayBuffer(file);
  });
};

/**
 * Mengunduh file template Excel (.xlsx) kosong dengan baris contoh
 */
export const downloadSampleWargaExcelTemplate = () => {
  const sampleData = [
    {
      'NIK (16 Digit)': '3201011508900001',
      'No KK (16 Digit)': '3201010101900001',
      'Nama Lengkap': 'Budi Santoso',
      'Tempat Lahir': 'Cianjur',
      'Tanggal Lahir (YYYY-MM-DD)': '1990-05-15',
      'Jenis Kelamin (L/P)': 'L',
      Agama: 'Islam',
      'Pendidikan Terakhir': 'SMA Sederajat',
      Pekerjaan: 'Petani',
      'Status Perkawinan': 'Kawin',
      'Hubungan Keluarga': 'Kepala Keluarga',
      Alamat: 'Jl. Desa No. 10',
      RT: '01',
      RW: '01',
      Dusun: 'Dusun Krajan',
      'Status Kependudukan': 'tetap',
      'Status Kesejahteraan': 'Desil 2 (Miskin)',
      'Kategori Bansos': 'PKH',
      'No HP': '081234567890',
    },
    {
      'NIK (16 Digit)': '3201015609920002',
      'No KK (16 Digit)': '3201010101900001',
      'Nama Lengkap': 'Siti Maryam',
      'Tempat Lahir': 'Cianjur',
      'Tanggal Lahir (YYYY-MM-DD)': '1992-09-16',
      'Jenis Kelamin (L/P)': 'P',
      Agama: 'Islam',
      'Pendidikan Terakhir': 'SMP Sederajat',
      Pekerjaan: 'Mengurus Rumah Tangga',
      'Status Perkawinan': 'Kawin',
      'Hubungan Keluarga': 'Istri',
      Alamat: 'Jl. Desa No. 10',
      RT: '01',
      RW: '01',
      Dusun: 'Dusun Krajan',
      'Status Kependudukan': 'tetap',
      'Status Kesejahteraan': 'Desil 2 (Miskin)',
      'Kategori Bansos': 'PKH',
      'No HP': '081298765432',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template_Warga');

  worksheet['!cols'] = [
    { wch: 20 },
    { wch: 20 },
    { wch: 25 },
    { wch: 15 },
    { wch: 18 },
    { wch: 12 },
    { wch: 12 },
    { wch: 18 },
    { wch: 20 },
    { wch: 16 },
    { wch: 18 },
    { wch: 25 },
    { wch: 8 },
    { wch: 8 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 15 },
    { wch: 15 },
  ];

  XLSX.writeFile(workbook, 'Template_Import_Data_Warga_Desa.xlsx');
};
