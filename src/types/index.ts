export type UserRole = 'super_admin' | 'warga';

export interface User {
  id: string;
  name: string;
  email: string;
  secondaryEmail?: string;
  password?: string;
  passwordHash?: string;
  role: UserRole;
  phone?: string;
  nik?: string;
  avatarUrl?: string;
  gelarAkademik?: string;
  nip?: string;
  idPetugas?: string;
  divisi?: string;
  wilayahPenugasan?: string;
  tasksPendingSurat?: number;
  tasksSurveiHariIni?: number;
  jenisKelamin?: JenisKelamin;
  tempatLahir?: string;
  tanggalLahir?: string;
  statusKepegawaian?: string;
  jabatan?: string;
  alamatKantor?: string;
  rw?: string;
  rt?: string;
}

export type StatusKependudukan = 'tetap' | 'pindah' | 'meninggal' | 'domisili_sementara';
export type JenisKelamin = 'L' | 'P';
export type Agama = 'Islam' | 'Kristen' | 'Katolik' | 'Hindu' | 'Buddha' | 'Konghucu';
export type StatusKesejahteraan = 'Desil 1 (Sangat Miskin)' | 'Desil 2 (Miskin)' | 'Desil 3 (Hampir Miskin)' | 'Desil 4 (Rentan)' | 'Mampu (Non-Bansos)';
export type KategoriBansos = 'PKH' | 'BPNT' | 'BLT-DD' | 'BST' | 'Tidak Ada';

export interface Warga {
  id: string;
  nik: string;
  noKk: string;
  namaLengkap: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: JenisKelamin;
  agama: Agama;
  pendidikanTerakhir: string;
  pekerjaan: string;
  statusPerkawinan: 'Belum Kawin' | 'Kawin' | 'Cerai Hidup' | 'Cerai Mati';
  hubunganKeluarga: 'Kepala Keluarga' | 'Istri' | 'Anak' | 'Orang Tua' | 'Famili Lain';
  alamat: string;
  rt: string;
  rw: string;
  dusun: string;
  statusKependudukan: StatusKependudukan;
  statusKesejahteraan: StatusKesejahteraan;
  kategoriBansos: KategoriBansos;
  noHp?: string;
  terdaftarSejak: string;
}

export interface KartuKeluarga {
  noKk: string;
  namaKepalaKeluarga: string;
  alamat: string;
  rt: string;
  rw: string;
  dusun: string;
  jumlahAnggota: number;
  statusKesejahteraan: StatusKesejahteraan;
  kategoriBansos: KategoriBansos;
}

export type KategoriUmkm = 
  | 'Kuliner & Makanan'
  | 'Fashion & Konveksi'
  | 'Kriya & Kerajinan'
  | 'Pertanian & Peternakan'
  | 'Jasa & Bengkel'
  | 'Perdagangan & Kelontong'
  | 'Digital & Percetakan';

export type StatusLegalitas = 'NIB Terverifikasi' | 'Dalam Proses' | 'Surat Keterangan Desa' | 'Belum Ada Legalitas';

export interface ProdukUmkm {
  id: string;
  umkmId: string;
  namaProduk: string;
  kategori: string;
  harga: number;
  deskripsi: string;
  fotoUrl: string;
  isUnggulan: boolean;
}

export interface CartItem {
  productId: string;
  umkmId: string;
  namaProduk: string;
  harga: number;
  fotoUrl: string;
  kategori: string;
  namaUsaha: string;
  noWhatsapp: string;
  dusun: string;
  quantity: number;
}

export interface PesananProduk {
  id: string;
  nomorPesanan: string;
  tanggalPesanan: string;
  namaPembeli: string;
  nikPembeli?: string;
  noHpPembeli: string;
  alamatPengiriman: string;
  dusunPengiriman: string;
  catatan?: string;
  metodePembayaran: 'QRIS Desa Sukamaju' | 'Transfer Bank' | 'COD (Bayar di Tempat)';
  metodePengiriman: 'Kurir Desa Sukamaju' | 'Ambil di Gerai UMKM' | 'Ekspedisi Reguler';
  items: CartItem[];
  totalHarga: number;
  status: 'Menunggu Konfirmasi' | 'Diproses' | 'Dikirim' | 'Selesai';
}

export interface Umkm {
  id: string;
  nikPemilik: string;
  namaPemilik: string;
  namaUsaha: string;
  kategori: KategoriUmkm;
  deskripsi: string;
  nib?: string;
  statusLegalitas: StatusLegalitas;
  tahunBerdiri: number;
  omzetBulanan: number;
  jumlahTenagaKerja: number;
  alamatUsaha: string;
  rt: string;
  rw: string;
  dusun: string;
  latitude: number;
  longitude: number;
  noWhatsapp: string;
  instagram?: string;
  fotoTempatUrl: string;
  produk: ProdukUmkm[];
  statusVerifikasi: 'Terverifikasi' | 'Menunggu Verifikasi' | 'Ditolak';
  skuStatus?: 'Belum Diajukan' | 'Diproses' | 'Diterbitkan';
  createdAt: string;
}

export interface LayananSurat {
  id: string;
  nomorSurat: string;
  jenisSurat: 
    | 'Surat Keterangan Usaha (SKU)' 
    | 'Surat Pengantar KTP' 
    | 'Surat Keterangan Domisili' 
    | 'Surat Keterangan Tidak Mampu (SKTM)'
    | 'Surat Pengantar SKCK'
    | 'Surat Keterangan Kelahiran'
    | 'Surat Keterangan Kematian';
  nikPemohon: string;
  namaPemohon: string;
  umkmId?: string;
  namaUsaha?: string;
  tujuanKeperluan: string;
  tanggalPengajuan: string;
  tanggalPenerbitan?: string;
  status: 'Menunggu Persetujuan' | 'Disetujui' | 'Ditolak';
  pejabatPenandatangan: {
    nama: string;
    jabatan: string;
    nip?: string;
  };
  qrCodeToken: string;
  lampiranFotoUsaha?: string;
  lampiranKtp?: string;
  catatanPetugas?: string;
  catatanPenolakan?: string;
  noWhatsapp?: string;
  estimasiHari?: number;
}

export type KategoriPengaduan = 
  | 'Infrastruktur & Jalan'
  | 'Bantuan Sosial & Kesejahteraan'
  | 'Pelayanan Surat & Administrasi'
  | 'Keamanan & Ketertiban'
  | 'Pemberdayaan UMKM'
  | 'Aspirasi Musrenbang';

export type StatusPengaduan = 'Menunggu Verifikasi' | 'Sedang Diproses' | 'Selesai';

export interface PengaduanWarga {
  id: string;
  nomorTiket: string;
  nikPelapor: string;
  namaPelapor: string;
  noHp?: string;
  kategori: KategoriPengaduan;
  judul: string;
  isiLaporan: string;
  rt: string;
  rw: string;
  dusun: string;
  fotoUrl?: string;
  tanggalLapor: string;
  status: StatusPengaduan;
  tanggapanAdmin?: string;
  tanggalSelesai?: string;
  petugasPenyelesai?: string;
}

export interface KopSuratConfig {
  pemerintahDaerah: string;
  kecamatan: string;
  desa: string;
  alamat: string;
  kontak: string;
  namaPejabat: string;
  jabatanPejabat: string;
  nipPejabat: string;
  logoUrl?: string;
  logoPreset?: 'garuda' | 'pemda' | 'none';
}

export const DEFAULT_KOP_SURAT: KopSuratConfig = {
  pemerintahDaerah: 'PEMERINTAH KABUPATEN CIANJUR',
  kecamatan: 'KECAMATAN CILAKU',
  desa: 'KANTOR KEPALA DESA SUKAMAJU',
  alamat: 'Jl. Raya Sukamaju No. 12, Kode Pos 43285 Telp. (0263) 223344',
  kontak: 'Website: https://sukamaju.desa.id | Email: sekretariat@sukamaju.desa.id',
  namaPejabat: 'Drs. H. Mulyadi, M.Si',
  jabatanPejabat: 'Kepala Desa Sukamaju',
  nipPejabat: '19750815 199803 1 002',
  logoPreset: 'pemda',
};
