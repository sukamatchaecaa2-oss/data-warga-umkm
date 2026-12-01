import {
  pgTable,
  text,
  integer,
  bigint,
  doublePrecision,
  boolean,
  jsonb,
  timestamp,
} from 'drizzle-orm/pg-core';
import type { CartItem, KopSuratConfig } from '../types/index.ts';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  secondaryEmail: text('secondary_email'),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('warga'),
  phone: text('phone'),
  nik: text('nik'),
  avatarUrl: text('avatar_url'),
  gelarAkademik: text('gelar_akademik'),
  nip: text('nip'),
  idPetugas: text('id_petugas'),
  divisi: text('divisi'),
  wilayahPenugasan: text('wilayah_penugasan'),
  tasksPendingSurat: integer('tasks_pending_surat'),
  tasksSurveiHariIni: integer('tasks_survei_hari_ini'),
  jenisKelamin: text('jenis_kelamin'),
  tempatLahir: text('tempat_lahir'),
  tanggalLahir: text('tanggal_lahir'),
  statusKepegawaian: text('status_kepegawaian'),
  jabatan: text('jabatan'),
  alamatKantor: text('alamat_kantor'),
  rw: text('rw'),
  rt: text('rt'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const warga = pgTable('warga', {
  id: text('id').primaryKey(),
  nik: text('nik').notNull().unique(),
  noKk: text('no_kk').notNull(),
  namaLengkap: text('nama_lengkap').notNull(),
  tempatLahir: text('tempat_lahir').notNull(),
  tanggalLahir: text('tanggal_lahir').notNull(),
  jenisKelamin: text('jenis_kelamin').notNull(),
  agama: text('agama').notNull(),
  pendidikanTerakhir: text('pendidikan_terakhir').notNull(),
  pekerjaan: text('pekerjaan').notNull(),
  statusPerkawinan: text('status_perkawinan').notNull(),
  hubunganKeluarga: text('hubungan_keluarga').notNull(),
  alamat: text('alamat').notNull(),
  rt: text('rt').notNull(),
  rw: text('rw').notNull(),
  dusun: text('dusun').notNull(),
  statusKependudukan: text('status_kependudukan').notNull(),
  statusKesejahteraan: text('status_kesejahteraan').notNull(),
  kategoriBansos: text('kategori_bansos').notNull(),
  noHp: text('no_hp'),
  terdaftarSejak: text('terdaftar_sejak').notNull(),
});

export const umkm = pgTable('umkm', {
  id: text('id').primaryKey(),
  nikPemilik: text('nik_pemilik').notNull(),
  namaPemilik: text('nama_pemilik').notNull(),
  namaUsaha: text('nama_usaha').notNull(),
  kategori: text('kategori').notNull(),
  deskripsi: text('deskripsi').notNull(),
  nib: text('nib'),
  statusLegalitas: text('status_legalitas').notNull(),
  tahunBerdiri: integer('tahun_berdiri').notNull(),
  omzetBulanan: bigint('omzet_bulanan', { mode: 'number' }).notNull().default(0),
  jumlahTenagaKerja: integer('jumlah_tenaga_kerja').notNull().default(1),
  alamatUsaha: text('alamat_usaha').notNull(),
  rt: text('rt').notNull(),
  rw: text('rw').notNull(),
  dusun: text('dusun').notNull(),
  latitude: doublePrecision('latitude').notNull().default(-6.595),
  longitude: doublePrecision('longitude').notNull().default(106.816),
  noWhatsapp: text('no_whatsapp').notNull(),
  instagram: text('instagram'),
  fotoTempatUrl: text('foto_tempat_url').notNull(),
  statusVerifikasi: text('status_verifikasi').notNull().default('Menunggu Verifikasi'),
  skuStatus: text('sku_status').default('Belum Diajukan'),
  createdAt: text('created_at').notNull(),
});

export const produkUmkm = pgTable('produk_umkm', {
  id: text('id').primaryKey(),
  umkmId: text('umkm_id')
    .notNull()
    .references(() => umkm.id, { onDelete: 'cascade' }),
  namaProduk: text('nama_produk').notNull(),
  kategori: text('kategori').notNull(),
  harga: bigint('harga', { mode: 'number' }).notNull().default(0),
  deskripsi: text('deskripsi').notNull(),
  fotoUrl: text('foto_url').notNull(),
  isUnggulan: boolean('is_unggulan').notNull().default(false),
});

export interface PejabatPenandatanganJson {
  nama: string;
  jabatan: string;
  nip?: string;
}

export const layananSurat = pgTable('layanan_surat', {
  id: text('id').primaryKey(),
  nomorSurat: text('nomor_surat').notNull(),
  jenisSurat: text('jenis_surat').notNull(),
  nikPemohon: text('nik_pemohon').notNull(),
  namaPemohon: text('nama_pemohon').notNull(),
  umkmId: text('umkm_id'),
  namaUsaha: text('nama_usaha'),
  tujuanKeperluan: text('tujuan_keperluan').notNull(),
  tanggalPengajuan: text('tanggal_pengajuan').notNull(),
  tanggalPenerbitan: text('tanggal_penerbitan'),
  status: text('status').notNull().default('Menunggu Persetujuan'),
  pejabatPenandatangan: jsonb('pejabat_penandatangan').$type<PejabatPenandatanganJson>().notNull(),
  qrCodeToken: text('qr_code_token').notNull(),
  lampiranFotoUsaha: text('lampiran_foto_usaha'),
  lampiranKtp: text('lampiran_ktp'),
  catatanPetugas: text('catatan_petugas'),
  catatanPenolakan: text('catatan_penolakan'),
  noWhatsapp: text('no_whatsapp'),
  estimasiHari: integer('estimasi_hari'),
});

export const pengaduanWarga = pgTable('pengaduan_warga', {
  id: text('id').primaryKey(),
  nomorTiket: text('nomor_tiket').notNull(),
  nikPelapor: text('nik_pelapor').notNull(),
  namaPelapor: text('nama_pelapor').notNull(),
  noHp: text('no_hp'),
  kategori: text('kategori').notNull(),
  judul: text('judul').notNull(),
  isiLaporan: text('isi_laporan').notNull(),
  rt: text('rt').notNull(),
  rw: text('rw').notNull(),
  dusun: text('dusun').notNull(),
  fotoUrl: text('foto_url'),
  tanggalLapor: text('tanggal_lapor').notNull(),
  status: text('status').notNull().default('Menunggu Verifikasi'),
  tanggapanAdmin: text('tanggapan_admin'),
  tanggalSelesai: text('tanggal_selesai'),
  petugasPenyelesai: text('petugas_penyelesai'),
});

export const pesananProduk = pgTable('pesanan_produk', {
  id: text('id').primaryKey(),
  nomorPesanan: text('nomor_pesanan').notNull(),
  tanggalPesanan: text('tanggal_pesanan').notNull(),
  namaPembeli: text('nama_pembeli').notNull(),
  nikPembeli: text('nik_pembeli'),
  noHpPembeli: text('no_hp_pembeli').notNull(),
  alamatPengiriman: text('alamat_pengiriman').notNull(),
  dusunPengiriman: text('dusun_pengiriman').notNull(),
  catatan: text('catatan'),
  metodePembayaran: text('metode_pembayaran').notNull(),
  metodePengiriman: text('metode_pengiriman').notNull(),
  items: jsonb('items').$type<CartItem[]>().notNull(),
  totalHarga: bigint('total_harga', { mode: 'number' }).notNull().default(0),
  status: text('status').notNull().default('Menunggu Konfirmasi'),
});

export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<KopSuratConfig>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
