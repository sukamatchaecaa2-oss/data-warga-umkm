export const postgresSchemaSql = `-- ====================================================================
-- SISTEM INFORMASI PENDATAAN WARGA & KATALOG UMKM DESA (SI-WARGA)
-- Production PostgreSQL / NeonDB Database Schema DDL
-- Tech Stack: Golang (Fiber/Gin) + NeonDB (PostgreSQL 16) + React/Tailwind
-- Modules: Kependudukan, UMKM & GIS, Persuratan, Pengaduan, APBDes, Audit Log
-- ====================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis"; -- Geospatial GIS coordinate indexing

-- 2. ENUM TYPES
CREATE TYPE user_role_enum AS ENUM ('super_admin', 'warga');
CREATE TYPE status_kependudukan_enum AS ENUM ('tetap', 'pindah', 'meninggal', 'domisili_sementara');
CREATE TYPE jenis_kelamin_enum AS ENUM ('L', 'P');
CREATE TYPE agama_enum AS ENUM ('Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu');
CREATE TYPE status_kesejahteraan_enum AS ENUM (
  'Desil 1 (Sangat Miskin)',
  'Desil 2 (Miskin)',
  'Desil 3 (Hampir Miskin)',
  'Desil 4 (Rentan)',
  'Mampu (Non-Bansos)'
);
CREATE TYPE kategori_bansos_enum AS ENUM ('PKH', 'BPNT', 'BLT-DD', 'BST', 'Tidak Ada');
CREATE TYPE status_verifikasi_enum AS ENUM ('Menunggu Verifikasi', 'Terverifikasi', 'Ditolak');
CREATE TYPE status_legalitas_enum AS ENUM (
  'NIB Terverifikasi',
  'Dalam Proses',
  'Surat Keterangan Desa',
  'Belum Ada Legalitas'
);
CREATE TYPE jenis_surat_enum AS ENUM (
  'Surat Keterangan Usaha (SKU)',
  'Surat Keterangan Domisili',
  'Surat Keterangan Tidak Mampu (SKTM)',
  'Surat Pengantar KTP / KK',
  'Surat Keterangan Belum Menikah',
  'Surat Keterangan Kematian'
);
CREATE TYPE status_surat_enum AS ENUM ('Menunggu Persetujuan', 'Disetujui', 'Ditolak');
CREATE TYPE status_pengaduan_enum AS ENUM ('Diajukan', 'Diverifikasi', 'Sedang Diproses', 'Selesai', 'Ditolak');
CREATE TYPE kategori_pengaduan_enum AS ENUM ('Fasilitas Umum', 'Bansos', 'Keamanan & Ketertiban', 'Layanan Kantor Desa', 'Lainnya');
CREATE TYPE jenis_apbdes_enum AS ENUM ('Pendapatan', 'Belanja', 'Pembiayaan');
CREATE TYPE audit_action_enum AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'EXPORT', 'LOGIN', 'LOGOUT');

-- 3. USERS TABLE (Authentication & RBAC)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nama_lengkap VARCHAR(255) NOT NULL,
  role user_role_enum NOT NULL DEFAULT 'warga',
  phone_number VARCHAR(20),
  nik_referensi CHAR(16),
  nip_petugas VARCHAR(50),
  jabatan VARCHAR(100),
  avatar_url TEXT,
  rw_tugas VARCHAR(5),
  rt_tugas VARCHAR(5),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. KELUARGA TABLE (Kartu Keluarga)
CREATE TABLE keluarga (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  no_kk CHAR(16) UNIQUE NOT NULL,
  nama_kepala_keluarga VARCHAR(255) NOT NULL,
  alamat TEXT NOT NULL,
  rt VARCHAR(5) NOT NULL,
  rw VARCHAR(5) NOT NULL,
  dusun VARCHAR(100) NOT NULL,
  kode_pos VARCHAR(10) DEFAULT '43285',
  status_kesejahteraan status_kesejahteraan_enum NOT NULL DEFAULT 'Mampu (Non-Bansos)',
  kategori_bansos kategori_bansos_enum NOT NULL DEFAULT 'Tidak Ada',
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 5. WARGA TABLE (Data Individu Kependudukan)
CREATE TABLE warga (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nik CHAR(16) UNIQUE NOT NULL,
  no_kk CHAR(16) NOT NULL REFERENCES keluarga(no_kk) ON UPDATE CASCADE ON DELETE RESTRICT,
  nama_lengkap VARCHAR(255) NOT NULL,
  jenis_kelamin jenis_kelamin_enum NOT NULL,
  tempat_lahir VARCHAR(100) NOT NULL,
  tanggal_lahir DATE NOT NULL,
  agama agama_enum NOT NULL DEFAULT 'Islam',
  pendidikan_terakhir VARCHAR(50) NOT NULL,
  pekerjaan VARCHAR(100) NOT NULL,
  status_perkawinan VARCHAR(50) NOT NULL,
  hubungan_keluarga VARCHAR(50) NOT NULL,
  status_kependudukan status_kependudukan_enum NOT NULL DEFAULT 'tetap',
  alamat TEXT NOT NULL,
  rt VARCHAR(5) NOT NULL,
  rw VARCHAR(5) NOT NULL,
  dusun VARCHAR(100) NOT NULL,
  status_kesejahteraan status_kesejahteraan_enum NOT NULL DEFAULT 'Mampu (Non-Bansos)',
  kategori_bansos kategori_bansos_enum NOT NULL DEFAULT 'Tidak Ada',
  nomor_hp VARCHAR(20),
  email VARCHAR(255),
  foto_ktp_url TEXT,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. UMKM TABLE (Usaha Mikro, Kecil & Menengah)
CREATE TABLE umkm (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nama_usaha VARCHAR(255) NOT NULL,
  nama_pemilik VARCHAR(255) NOT NULL,
  nik_pemilik CHAR(16) NOT NULL,
  warga_id UUID REFERENCES warga(id) ON DELETE SET NULL,
  kategori_usaha VARCHAR(100) NOT NULL,
  alamat_usaha TEXT NOT NULL,
  rt VARCHAR(5) NOT NULL,
  rw VARCHAR(5) NOT NULL,
  dusun VARCHAR(100) NOT NULL,
  nomor_wa VARCHAR(20) NOT NULL,
  deskripsi_usaha TEXT,
  omzet_per_bulan NUMERIC(15, 2) NOT NULL DEFAULT 0,
  jumlah_karyawan INT DEFAULT 1,
  nomor_nib VARCHAR(50),
  status_legalitas status_legalitas_enum NOT NULL DEFAULT 'Surat Keterangan Desa',
  nomor_sku VARCHAR(100),
  status_verifikasi status_verifikasi_enum NOT NULL DEFAULT 'Terverifikasi',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  geom GEOMETRY(Point, 4326),
  foto_usaha_url TEXT,
  social_media JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. PRODUK_UMKM TABLE (Katalog Produk UMKM)
CREATE TABLE produk_umkm (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  umkm_id UUID NOT NULL REFERENCES umkm(id) ON DELETE CASCADE,
  nama_produk VARCHAR(255) NOT NULL,
  kategori_produk VARCHAR(100) NOT NULL,
  harga NUMERIC(15, 2) NOT NULL DEFAULT 0,
  satuan VARCHAR(50) DEFAULT 'pcs',
  deskripsi_produk TEXT,
  foto_produk_url TEXT,
  is_unggulan BOOLEAN DEFAULT FALSE,
  is_tersedia BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. LAYANAN_SURAT TABLE (SKU, Domisili, SKTM, dll.)
CREATE TABLE layanan_surat (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nomor_surat VARCHAR(100) UNIQUE NOT NULL,
  jenis_surat jenis_surat_enum NOT NULL DEFAULT 'Surat Keterangan Usaha (SKU)',
  warga_id UUID REFERENCES warga(id) ON DELETE RESTRICT,
  nik_pemohon CHAR(16) NOT NULL,
  nama_pemohon VARCHAR(255) NOT NULL,
  umkm_id UUID REFERENCES umkm(id) ON DELETE SET NULL,
  nama_usaha VARCHAR(255),
  tujuan_keperluan TEXT NOT NULL,
  lampiran_berkas JSONB DEFAULT '[]'::jsonb,
  tanggal_pengajuan DATE NOT NULL DEFAULT CURRENT_DATE,
  tanggal_penerbitan DATE,
  status status_surat_enum NOT NULL DEFAULT 'Menunggu Persetujuan',
  catatan_petugas TEXT,
  pejabat_penandatangan_nama VARCHAR(255) NOT NULL,
  pejabat_penandatangan_jabatan VARCHAR(100) NOT NULL,
  pejabat_penandatangan_nip VARCHAR(50),
  qr_code_token VARCHAR(255) UNIQUE NOT NULL,
  file_pdf_url TEXT,
  disetujui_oleh UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 9. PENGADUAN_WARGA TABLE (Aspirasi & Pengaduan)
CREATE TABLE pengaduan_warga (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nomor_tiket VARCHAR(50) UNIQUE NOT NULL,
  nik_pelapor CHAR(16) NOT NULL,
  nama_pelapor VARCHAR(255) NOT NULL,
  nomor_telepon VARCHAR(20) NOT NULL,
  kategori kategori_pengaduan_enum NOT NULL,
  judul_pengaduan VARCHAR(255) NOT NULL,
  isi_laporan TEXT NOT NULL,
  lokasi_kejadian TEXT NOT NULL,
  rt VARCHAR(5),
  rw VARCHAR(5),
  foto_bukti_url TEXT,
  is_anonim BOOLEAN DEFAULT FALSE,
  status status_pengaduan_enum NOT NULL DEFAULT 'Diajukan',
  tanggapan_petugas TEXT,
  ditugaskan_ke UUID REFERENCES users(id) ON DELETE SET NULL,
  tanggal_penyelesaian TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 10. BERITA_DESA TABLE (Berita, Pengumuman & Agenda)
CREATE TABLE berita_desa (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judul VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  ringkasan TEXT NOT NULL,
  konten_html TEXT NOT NULL,
  kategori VARCHAR(50) NOT NULL DEFAULT 'Berita',
  thumbnail_url TEXT,
  tanggal_kegiatan DATE,
  lokasi_kegiatan VARCHAR(255),
  is_published BOOLEAN DEFAULT TRUE,
  views_count INT DEFAULT 0,
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 11. APBDES_ANGGARAN TABLE (Transparansi Keuangan Desa)
CREATE TABLE apbdes_anggaran (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tahun_anggaran INT NOT NULL,
  jenis_anggaran jenis_apbdes_enum NOT NULL,
  kode_rekening VARCHAR(50) NOT NULL,
  bidang VARCHAR(100) NOT NULL,
  uraian_anggaran VARCHAR(255) NOT NULL,
  anggaran_rp NUMERIC(18, 2) NOT NULL DEFAULT 0,
  realisasi_rp NUMERIC(18, 2) NOT NULL DEFAULT 0,
  persentase_realisasi NUMERIC(5, 2) GENERATED ALWAYS AS (
    CASE WHEN anggaran_rp > 0 THEN ROUND((realisasi_rp / anggaran_rp) * 100, 2) ELSE 0 END
  ) STORED,
  sumber_dana VARCHAR(50) NOT NULL DEFAULT 'Dana Desa (DDS)',
  keterangan TEXT,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 12. AUDIT_LOGS TABLE (System Audit Trail)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  user_name VARCHAR(255) NOT NULL,
  user_role VARCHAR(50) NOT NULL,
  action audit_action_enum NOT NULL,
  entity VARCHAR(50) NOT NULL,
  entity_id VARCHAR(100),
  ip_address VARCHAR(45),
  user_agent TEXT,
  payload_sebelum JSONB,
  payload_sesudah JSONB,
  keterangan TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ====================================================================
-- INDEXES & PERFORMANCE OPTIMIZATIONS
-- ====================================================================

-- Kependudukan Indexes
CREATE INDEX idx_warga_nik ON warga(nik);
CREATE INDEX idx_warga_no_kk ON warga(no_kk);
CREATE INDEX idx_warga_nama ON warga USING gin(to_tsvector('indonesian', nama_lengkap));
CREATE INDEX idx_warga_wilayah ON warga(rt, rw, dusun);
CREATE INDEX idx_warga_bansos ON warga(status_kesejahteraan, kategori_bansos);
CREATE INDEX idx_keluarga_no_kk ON keluarga(no_kk);

-- UMKM & GIS Spatial Indexes
CREATE INDEX idx_umkm_nama ON umkm USING gin(to_tsvector('indonesian', nama_usaha));
CREATE INDEX idx_umkm_kategori ON umkm(kategori_usaha);
CREATE INDEX idx_umkm_pemilik ON umkm(nik_pemilik);
CREATE INDEX idx_umkm_geo ON umkm USING gist(geom);
CREATE INDEX idx_produk_umkm_id ON produk_umkm(umkm_id);

-- Persuratan & Pengaduan Indexes
CREATE INDEX idx_surat_nomor ON layanan_surat(nomor_surat);
CREATE INDEX idx_surat_nik ON layanan_surat(nik_pemohon);
CREATE INDEX idx_surat_status ON layanan_surat(status);
CREATE INDEX idx_pengaduan_tiket ON pengaduan_warga(nomor_tiket);
CREATE INDEX idx_pengaduan_status ON pengaduan_warga(status);

-- Keuangan & Audit Indexes
CREATE INDEX idx_apbdes_tahun ON apbdes_anggaran(tahun_anggaran, jenis_anggaran);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_user ON audit_logs(user_id);

-- Auto compute spatial geom point trigger
CREATE OR REPLACE FUNCTION update_umkm_geom()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.geom = ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_umkm_geom_update
BEFORE INSERT OR UPDATE ON umkm
FOR EACH ROW EXECUTE FUNCTION update_umkm_geom();
`;
