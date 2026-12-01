import { desc, eq, inArray, sql } from 'drizzle-orm';
import { getDb, type NeonDatabase } from './index.ts';
import * as schema from './schema.ts';
import {
  DEFAULT_KOP_SURAT,
  type JenisKelamin,
  type KategoriBansos,
  type KategoriPengaduan,
  type KategoriUmkm,
  type KopSuratConfig,
  type LayananSurat,
  type PengaduanWarga,
  type PesananProduk,
  type ProdukUmkm,
  type StatusKependudukan,
  type StatusKesejahteraan,
  type StatusLegalitas,
  type StatusPengaduan,
  type Umkm,
  type User,
  type UserRole,
  type Warga,
} from '../types/index.ts';
import {
  initialPengaduanList,
  initialSuratList,
  initialUmkmList,
  initialWargaList,
  mockUsers,
} from '../data/mockData.ts';
import {
  hashPasswordServer,
  sanitizeServerImageUrl,
  sanitizeUserForClient,
} from '../lib/serverSecurity.ts';

interface MemoryStore {
  initialized: boolean;
  users: User[];
  warga: Warga[];
  umkm: Umkm[];
  surat: LayananSurat[];
  pengaduan: PengaduanWarga[];
  orders: PesananProduk[];
  kopSurat: KopSuratConfig;
}

interface RepoGlobalState {
  __neonInitPromise?: Promise<void>;
  __memoryStore?: MemoryStore;
}

const globalRepo = globalThis as unknown as RepoGlobalState;

function getMemoryStore(): MemoryStore {
  if (!globalRepo.__memoryStore) {
    globalRepo.__memoryStore = {
      initialized: true,
      users: mockUsers.map((u) => {
        const { password, ...rest } = u;
        return {
          ...rest,
          passwordHash: u.passwordHash || hashPasswordServer(password || 'warga123'),
        };
      }),
      warga: structuredClone(initialWargaList),
      umkm: structuredClone(initialUmkmList),
      surat: structuredClone(initialSuratList),
      pengaduan: structuredClone(initialPengaduanList),
      orders: [],
      kopSurat: structuredClone(DEFAULT_KOP_SURAT),
    };
  }
  return globalRepo.__memoryStore;
}

function optStr(v: string | null | undefined): string | undefined {
  return v === null || v === undefined ? undefined : v;
}

function optNum(v: number | null | undefined): number | undefined {
  return v === null || v === undefined ? undefined : v;
}

function mapUserRow(row: typeof schema.users.$inferSelect): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    secondaryEmail: optStr(row.secondaryEmail),
    passwordHash: row.passwordHash,
    role: (row.role === 'super_admin' ? 'super_admin' : 'warga') as UserRole,
    phone: optStr(row.phone),
    nik: optStr(row.nik),
    avatarUrl: optStr(row.avatarUrl),
    gelarAkademik: optStr(row.gelarAkademik),
    nip: optStr(row.nip),
    idPetugas: optStr(row.idPetugas),
    divisi: optStr(row.divisi),
    wilayahPenugasan: optStr(row.wilayahPenugasan),
    tasksPendingSurat: optNum(row.tasksPendingSurat),
    tasksSurveiHariIni: optNum(row.tasksSurveiHariIni),
    jenisKelamin: (row.jenisKelamin as JenisKelamin | null) || undefined,
    tempatLahir: optStr(row.tempatLahir),
    tanggalLahir: optStr(row.tanggalLahir),
    statusKepegawaian: optStr(row.statusKepegawaian),
    jabatan: optStr(row.jabatan),
    alamatKantor: optStr(row.alamatKantor),
    rw: optStr(row.rw),
    rt: optStr(row.rt),
  };
}

function mapWargaRow(row: typeof schema.warga.$inferSelect): Warga {
  return {
    id: row.id,
    nik: row.nik,
    noKk: row.noKk,
    namaLengkap: row.namaLengkap,
    tempatLahir: row.tempatLahir,
    tanggalLahir: row.tanggalLahir,
    jenisKelamin: row.jenisKelamin as JenisKelamin,
    agama: row.agama as Warga['agama'],
    pendidikanTerakhir: row.pendidikanTerakhir,
    pekerjaan: row.pekerjaan,
    statusPerkawinan: row.statusPerkawinan as Warga['statusPerkawinan'],
    hubunganKeluarga: row.hubunganKeluarga as Warga['hubunganKeluarga'],
    alamat: row.alamat,
    rt: row.rt,
    rw: row.rw,
    dusun: row.dusun,
    statusKependudukan: row.statusKependudukan as StatusKependudukan,
    statusKesejahteraan: row.statusKesejahteraan as StatusKesejahteraan,
    kategoriBansos: row.kategoriBansos as KategoriBansos,
    noHp: optStr(row.noHp),
    terdaftarSejak: row.terdaftarSejak,
  };
}

function mapProdukRow(row: typeof schema.produkUmkm.$inferSelect): ProdukUmkm {
  return {
    id: row.id,
    umkmId: row.umkmId,
    namaProduk: row.namaProduk,
    kategori: row.kategori,
    harga: Number(row.harga),
    deskripsi: row.deskripsi,
    fotoUrl: row.fotoUrl,
    isUnggulan: Boolean(row.isUnggulan),
  };
}

function mapUmkmRow(
  row: typeof schema.umkm.$inferSelect,
  produk: ProdukUmkm[]
): Umkm {
  return {
    id: row.id,
    nikPemilik: row.nikPemilik,
    namaPemilik: row.namaPemilik,
    namaUsaha: row.namaUsaha,
    kategori: row.kategori as KategoriUmkm,
    deskripsi: row.deskripsi,
    nib: optStr(row.nib),
    statusLegalitas: row.statusLegalitas as StatusLegalitas,
    tahunBerdiri: Number(row.tahunBerdiri),
    omzetBulanan: Number(row.omzetBulanan),
    jumlahTenagaKerja: Number(row.jumlahTenagaKerja),
    alamatUsaha: row.alamatUsaha,
    rt: row.rt,
    rw: row.rw,
    dusun: row.dusun,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    noWhatsapp: row.noWhatsapp,
    instagram: optStr(row.instagram),
    fotoTempatUrl: row.fotoTempatUrl,
    produk,
    statusVerifikasi: row.statusVerifikasi as Umkm['statusVerifikasi'],
    skuStatus: (row.skuStatus as Umkm['skuStatus'] | null) || undefined,
    createdAt: row.createdAt,
  };
}

function mapSuratRow(row: typeof schema.layananSurat.$inferSelect): LayananSurat {
  return {
    id: row.id,
    nomorSurat: row.nomorSurat,
    jenisSurat: row.jenisSurat as LayananSurat['jenisSurat'],
    nikPemohon: row.nikPemohon,
    namaPemohon: row.namaPemohon,
    umkmId: optStr(row.umkmId),
    namaUsaha: optStr(row.namaUsaha),
    tujuanKeperluan: row.tujuanKeperluan,
    tanggalPengajuan: row.tanggalPengajuan,
    tanggalPenerbitan: optStr(row.tanggalPenerbitan),
    status: row.status as LayananSurat['status'],
    pejabatPenandatangan: row.pejabatPenandatangan,
    qrCodeToken: row.qrCodeToken,
    lampiranFotoUsaha: optStr(row.lampiranFotoUsaha),
    lampiranKtp: optStr(row.lampiranKtp),
    catatanPetugas: optStr(row.catatanPetugas),
    catatanPenolakan: optStr(row.catatanPenolakan),
    noWhatsapp: optStr(row.noWhatsapp),
    estimasiHari: optNum(row.estimasiHari),
  };
}

function mapPengaduanRow(row: typeof schema.pengaduanWarga.$inferSelect): PengaduanWarga {
  return {
    id: row.id,
    nomorTiket: row.nomorTiket,
    nikPelapor: row.nikPelapor,
    namaPelapor: row.namaPelapor,
    noHp: optStr(row.noHp),
    kategori: row.kategori as KategoriPengaduan,
    judul: row.judul,
    isiLaporan: row.isiLaporan,
    rt: row.rt,
    rw: row.rw,
    dusun: row.dusun,
    fotoUrl: optStr(row.fotoUrl),
    tanggalLapor: row.tanggalLapor,
    status: row.status as StatusPengaduan,
    tanggapanAdmin: optStr(row.tanggapanAdmin),
    tanggalSelesai: optStr(row.tanggalSelesai),
    petugasPenyelesai: optStr(row.petugasPenyelesai),
  };
}

function mapOrderRow(row: typeof schema.pesananProduk.$inferSelect): PesananProduk {
  return {
    id: row.id,
    nomorPesanan: row.nomorPesanan,
    tanggalPesanan: row.tanggalPesanan,
    namaPembeli: row.namaPembeli,
    nikPembeli: optStr(row.nikPembeli),
    noHpPembeli: row.noHpPembeli,
    alamatPengiriman: row.alamatPengiriman,
    dusunPengiriman: row.dusunPengiriman,
    catatan: optStr(row.catatan),
    metodePembayaran: row.metodePembayaran as PesananProduk['metodePembayaran'],
    metodePengiriman: row.metodePengiriman as PesananProduk['metodePengiriman'],
    items: row.items,
    totalHarga: Number(row.totalHarga),
    status: row.status as PesananProduk['status'],
  };
}

async function runSchemaAndSeed(db: NeonDatabase): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      secondary_email TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'warga',
      phone TEXT,
      nik TEXT,
      avatar_url TEXT,
      gelar_akademik TEXT,
      nip TEXT,
      id_petugas TEXT,
      divisi TEXT,
      wilayah_penugasan TEXT,
      tasks_pending_surat INTEGER,
      tasks_survei_hari_ini INTEGER,
      jenis_kelamin TEXT,
      tempat_lahir TEXT,
      tanggal_lahir TEXT,
      status_kepegawaian TEXT,
      jabatan TEXT,
      alamat_kantor TEXT,
      rw TEXT,
      rt TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS warga (
      id TEXT PRIMARY KEY,
      nik TEXT NOT NULL UNIQUE,
      no_kk TEXT NOT NULL,
      nama_lengkap TEXT NOT NULL,
      tempat_lahir TEXT NOT NULL,
      tanggal_lahir TEXT NOT NULL,
      jenis_kelamin TEXT NOT NULL,
      agama TEXT NOT NULL,
      pendidikan_terakhir TEXT NOT NULL,
      pekerjaan TEXT NOT NULL,
      status_perkawinan TEXT NOT NULL,
      hubungan_keluarga TEXT NOT NULL,
      alamat TEXT NOT NULL,
      rt TEXT NOT NULL,
      rw TEXT NOT NULL,
      dusun TEXT NOT NULL,
      status_kependudukan TEXT NOT NULL,
      status_kesejahteraan TEXT NOT NULL,
      kategori_bansos TEXT NOT NULL,
      no_hp TEXT,
      terdaftar_sejak TEXT NOT NULL
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS umkm (
      id TEXT PRIMARY KEY,
      nik_pemilik TEXT NOT NULL,
      nama_pemilik TEXT NOT NULL,
      nama_usaha TEXT NOT NULL,
      kategori TEXT NOT NULL,
      deskripsi TEXT NOT NULL,
      nib TEXT,
      status_legalitas TEXT NOT NULL,
      tahun_berdiri INTEGER NOT NULL,
      omzet_bulanan BIGINT NOT NULL DEFAULT 0,
      jumlah_tenaga_kerja INTEGER NOT NULL DEFAULT 1,
      alamat_usaha TEXT NOT NULL,
      rt TEXT NOT NULL,
      rw TEXT NOT NULL,
      dusun TEXT NOT NULL,
      latitude DOUBLE PRECISION NOT NULL DEFAULT -6.595,
      longitude DOUBLE PRECISION NOT NULL DEFAULT 106.816,
      no_whatsapp TEXT NOT NULL,
      instagram TEXT,
      foto_tempat_url TEXT NOT NULL,
      status_verifikasi TEXT NOT NULL DEFAULT 'Menunggu Verifikasi',
      sku_status TEXT DEFAULT 'Belum Diajukan',
      created_at TEXT NOT NULL
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS produk_umkm (
      id TEXT PRIMARY KEY,
      umkm_id TEXT NOT NULL REFERENCES umkm(id) ON DELETE CASCADE,
      nama_produk TEXT NOT NULL,
      kategori TEXT NOT NULL,
      harga BIGINT NOT NULL DEFAULT 0,
      deskripsi TEXT NOT NULL,
      foto_url TEXT NOT NULL,
      is_unggulan BOOLEAN NOT NULL DEFAULT FALSE
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS layanan_surat (
      id TEXT PRIMARY KEY,
      nomor_surat TEXT NOT NULL,
      jenis_surat TEXT NOT NULL,
      nik_pemohon TEXT NOT NULL,
      nama_pemohon TEXT NOT NULL,
      umkm_id TEXT,
      nama_usaha TEXT,
      tujuan_keperluan TEXT NOT NULL,
      tanggal_pengajuan TEXT NOT NULL,
      tanggal_penerbitan TEXT,
      status TEXT NOT NULL DEFAULT 'Menunggu Persetujuan',
      pejabat_penandatangan JSONB NOT NULL,
      qr_code_token TEXT NOT NULL,
      lampiran_foto_usaha TEXT,
      lampiran_ktp TEXT,
      catatan_petugas TEXT,
      catatan_penolakan TEXT,
      no_whatsapp TEXT,
      estimasi_hari INTEGER
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS pengaduan_warga (
      id TEXT PRIMARY KEY,
      nomor_tiket TEXT NOT NULL,
      nik_pelapor TEXT NOT NULL,
      nama_pelapor TEXT NOT NULL,
      no_hp TEXT,
      kategori TEXT NOT NULL,
      judul TEXT NOT NULL,
      isi_laporan TEXT NOT NULL,
      rt TEXT NOT NULL,
      rw TEXT NOT NULL,
      dusun TEXT NOT NULL,
      foto_url TEXT,
      tanggal_lapor TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Menunggu Verifikasi',
      tanggapan_admin TEXT,
      tanggal_selesai TEXT,
      petugas_penyelesai TEXT
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS pesanan_produk (
      id TEXT PRIMARY KEY,
      nomor_pesanan TEXT NOT NULL,
      tanggal_pesanan TEXT NOT NULL,
      nama_pembeli TEXT NOT NULL,
      nik_pembeli TEXT,
      no_hp_pembeli TEXT NOT NULL,
      alamat_pengiriman TEXT NOT NULL,
      dusun_pengiriman TEXT NOT NULL,
      catatan TEXT,
      metode_pembayaran TEXT NOT NULL,
      metode_pengiriman TEXT NOT NULL,
      items JSONB NOT NULL,
      total_harga BIGINT NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Menunggu Konfirmasi'
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  // Seed initial data only when tables are empty
  const existingUsers = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (existingUsers.length === 0) {
    await db
      .insert(schema.users)
      .values(
        mockUsers.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email.toLowerCase(),
          secondaryEmail: u.secondaryEmail?.toLowerCase() ?? null,
          passwordHash: u.passwordHash || hashPasswordServer(u.password || 'warga123'),
          role: u.role,
          phone: u.phone ?? null,
          nik: u.nik ?? null,
          avatarUrl: u.avatarUrl ?? null,
          gelarAkademik: u.gelarAkademik ?? null,
          nip: u.nip ?? null,
          idPetugas: u.idPetugas ?? null,
          divisi: u.divisi ?? null,
          wilayahPenugasan: u.wilayahPenugasan ?? null,
          tasksPendingSurat: u.tasksPendingSurat ?? null,
          tasksSurveiHariIni: u.tasksSurveiHariIni ?? null,
          jenisKelamin: u.jenisKelamin ?? null,
          tempatLahir: u.tempatLahir ?? null,
          tanggalLahir: u.tanggalLahir ?? null,
          statusKepegawaian: u.statusKepegawaian ?? null,
          jabatan: u.jabatan ?? null,
          alamatKantor: u.alamatKantor ?? null,
          rw: u.rw ?? null,
          rt: u.rt ?? null,
        }))
      )
      .onConflictDoNothing();
  }

  const existingWarga = await db.select({ id: schema.warga.id }).from(schema.warga).limit(1);
  if (existingWarga.length === 0) {
    await db
      .insert(schema.warga)
      .values(
        initialWargaList.map((w) => ({
          id: w.id,
          nik: w.nik,
          noKk: w.noKk,
          namaLengkap: w.namaLengkap,
          tempatLahir: w.tempatLahir,
          tanggalLahir: w.tanggalLahir,
          jenisKelamin: w.jenisKelamin,
          agama: w.agama,
          pendidikanTerakhir: w.pendidikanTerakhir,
          pekerjaan: w.pekerjaan,
          statusPerkawinan: w.statusPerkawinan,
          hubunganKeluarga: w.hubunganKeluarga,
          alamat: w.alamat,
          rt: w.rt,
          rw: w.rw,
          dusun: w.dusun,
          statusKependudukan: w.statusKependudukan,
          statusKesejahteraan: w.statusKesejahteraan,
          kategoriBansos: w.kategoriBansos,
          noHp: w.noHp ?? null,
          terdaftarSejak: w.terdaftarSejak,
        }))
      )
      .onConflictDoNothing();
  }

  const existingUmkm = await db.select({ id: schema.umkm.id }).from(schema.umkm).limit(1);
  if (existingUmkm.length === 0) {
    await db
      .insert(schema.umkm)
      .values(
        initialUmkmList.map((u) => ({
          id: u.id,
          nikPemilik: u.nikPemilik,
          namaPemilik: u.namaPemilik,
          namaUsaha: u.namaUsaha,
          kategori: u.kategori,
          deskripsi: u.deskripsi,
          nib: u.nib ?? null,
          statusLegalitas: u.statusLegalitas,
          tahunBerdiri: u.tahunBerdiri,
          omzetBulanan: u.omzetBulanan,
          jumlahTenagaKerja: u.jumlahTenagaKerja,
          alamatUsaha: u.alamatUsaha,
          rt: u.rt,
          rw: u.rw,
          dusun: u.dusun,
          latitude: u.latitude,
          longitude: u.longitude,
          noWhatsapp: u.noWhatsapp,
          instagram: u.instagram ?? null,
          fotoTempatUrl: u.fotoTempatUrl,
          statusVerifikasi: u.statusVerifikasi,
          skuStatus: u.skuStatus ?? 'Belum Diajukan',
          createdAt: u.createdAt,
        }))
      )
      .onConflictDoNothing();

    const allProducts = initialUmkmList.flatMap((u) =>
      (u.produk || []).map((p) => ({
        id: p.id,
        umkmId: u.id,
        namaProduk: p.namaProduk,
        kategori: p.kategori,
        harga: p.harga,
        deskripsi: p.deskripsi,
        fotoUrl: p.fotoUrl,
        isUnggulan: p.isUnggulan,
      }))
    );
    if (allProducts.length > 0) {
      await db.insert(schema.produkUmkm).values(allProducts).onConflictDoNothing();
    }
  }

  const existingSurat = await db.select({ id: schema.layananSurat.id }).from(schema.layananSurat).limit(1);
  if (existingSurat.length === 0) {
    await db
      .insert(schema.layananSurat)
      .values(
        initialSuratList.map((s) => ({
          id: s.id,
          nomorSurat: s.nomorSurat,
          jenisSurat: s.jenisSurat,
          nikPemohon: s.nikPemohon,
          namaPemohon: s.namaPemohon,
          umkmId: s.umkmId ?? null,
          namaUsaha: s.namaUsaha ?? null,
          tujuanKeperluan: s.tujuanKeperluan,
          tanggalPengajuan: s.tanggalPengajuan,
          tanggalPenerbitan: s.tanggalPenerbitan ?? null,
          status: s.status,
          pejabatPenandatangan: s.pejabatPenandatangan,
          qrCodeToken: s.qrCodeToken,
          lampiranFotoUsaha: s.lampiranFotoUsaha ?? null,
          lampiranKtp: s.lampiranKtp ?? null,
          catatanPetugas: s.catatanPetugas ?? null,
          catatanPenolakan: s.catatanPenolakan ?? null,
          noWhatsapp: s.noWhatsapp ?? null,
          estimasiHari: s.estimasiHari ?? null,
        }))
      )
      .onConflictDoNothing();
  }

  const existingPgd = await db.select({ id: schema.pengaduanWarga.id }).from(schema.pengaduanWarga).limit(1);
  if (existingPgd.length === 0) {
    await db
      .insert(schema.pengaduanWarga)
      .values(
        initialPengaduanList.map((p) => ({
          id: p.id,
          nomorTiket: p.nomorTiket,
          nikPelapor: p.nikPelapor,
          namaPelapor: p.namaPelapor,
          noHp: p.noHp ?? null,
          kategori: p.kategori,
          judul: p.judul,
          isiLaporan: p.isiLaporan,
          rt: p.rt,
          rw: p.rw,
          dusun: p.dusun,
          fotoUrl: p.fotoUrl ?? null,
          tanggalLapor: p.tanggalLapor,
          status: p.status,
          tanggapanAdmin: p.tanggapanAdmin ?? null,
          tanggalSelesai: p.tanggalSelesai ?? null,
          petugasPenyelesai: p.petugasPenyelesai ?? null,
        }))
      )
      .onConflictDoNothing();
  }

  const existingKop = await db
    .select({ key: schema.appSettings.key })
    .from(schema.appSettings)
    .where(eq(schema.appSettings.key, 'kop_surat'))
    .limit(1);
  if (existingKop.length === 0) {
    await db
      .insert(schema.appSettings)
      .values({
        key: 'kop_surat',
        value: DEFAULT_KOP_SURAT,
      })
      .onConflictDoNothing();
  }
}

export async function ensureDatabaseReady(): Promise<NeonDatabase | null> {
  const conn = getDb();
  if (!conn) {
    getMemoryStore();
    return null;
  }

  if (!globalRepo.__neonInitPromise) {
    globalRepo.__neonInitPromise = runSchemaAndSeed(conn.db).catch((err) => {
      globalRepo.__neonInitPromise = undefined;
      throw err;
    });
  }

  try {
    await globalRepo.__neonInitPromise;
    return conn.db;
  } catch (err) {
    throw new Error('Gagal menginisialisasi koneksi NeonDB.', { cause: err });
  }
}

async function listAllUmkmWithProducts(db: NeonDatabase): Promise<Umkm[]> {
  const [umkmRows, productRows] = await Promise.all([
    db.select().from(schema.umkm).orderBy(desc(schema.umkm.createdAt)),
    db.select().from(schema.produkUmkm),
  ]);
  const productMap = new Map<string, ProdukUmkm[]>();
  for (const row of productRows) {
    const mapped = mapProdukRow(row);
    const arr = productMap.get(mapped.umkmId) || [];
    arr.push(mapped);
    productMap.set(mapped.umkmId, arr);
  }
  return umkmRows.map((u) => mapUmkmRow(u, productMap.get(u.id) || []));
}

export async function getKopSurat(): Promise<KopSuratConfig> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      return getMemoryStore().kopSurat;
    }
    const rows = await db
      .select()
      .from(schema.appSettings)
      .where(eq(schema.appSettings.key, 'kop_surat'))
      .limit(1);
    return rows[0]?.value || DEFAULT_KOP_SURAT;
  } catch (err) {
    throw new Error('Gagal mengambil konfigurasi kop surat.', { cause: err });
  }
}

export async function saveKopSurat(config: KopSuratConfig): Promise<KopSuratConfig> {
  try {
    const sanitized: KopSuratConfig = {
      ...config,
      logoUrl: config.logoUrl ? sanitizeServerImageUrl(config.logoUrl, '') || undefined : undefined,
    };
    const db = await ensureDatabaseReady();
    if (!db) {
      getMemoryStore().kopSurat = sanitized;
      return sanitized;
    }
    await db
      .insert(schema.appSettings)
      .values({ key: 'kop_surat', value: sanitized, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: schema.appSettings.key,
        set: { value: sanitized, updatedAt: new Date() },
      });
    return sanitized;
  } catch (err) {
    throw new Error('Gagal menyimpan konfigurasi kop surat.', { cause: err });
  }
}

export async function getPublicBootstrap(): Promise<{
  umkmList: Umkm[];
  kopSurat: KopSuratConfig;
}> {
  try {
    const db = await ensureDatabaseReady();
    const maskPublicUmkm = (list: Umkm[]): Umkm[] =>
      list.map((u) => ({
        ...u,
        nikPemilik: '',
      }));

    if (!db) {
      const store = getMemoryStore();
      return {
        umkmList: maskPublicUmkm(store.umkm),
        kopSurat: store.kopSurat,
      };
    }

    const [umkmList, kopSurat] = await Promise.all([
      listAllUmkmWithProducts(db),
      getKopSurat(),
    ]);
    return {
      umkmList: maskPublicUmkm(umkmList),
      kopSurat,
    };
  } catch (err) {
    throw new Error('Gagal memuat etalase publik.', { cause: err });
  }
}

export async function verifySuratByToken(token: string): Promise<{
  valid: boolean;
  surat?: Pick<
    LayananSurat,
    'nomorSurat' | 'jenisSurat' | 'namaPemohon' | 'namaUsaha' | 'tanggalPenerbitan' | 'status' | 'pejabatPenandatangan' | 'qrCodeToken'
  >;
}> {
  try {
    const cleanToken = token.trim();
    if (!cleanToken) return { valid: false };
    const db = await ensureDatabaseReady();
    let matched: LayananSurat | undefined;
    if (!db) {
      matched = getMemoryStore().surat.find(
        (s) => s.qrCodeToken.toLowerCase() === cleanToken.toLowerCase()
      );
    } else {
      const rows = await db
        .select()
        .from(schema.layananSurat)
        .where(eq(schema.layananSurat.qrCodeToken, cleanToken))
        .limit(1);
      if (rows[0]) matched = mapSuratRow(rows[0]);
    }
    if (!matched) return { valid: false };
    return {
      valid: matched.status === 'Disetujui',
      surat: {
        nomorSurat: matched.nomorSurat,
        jenisSurat: matched.jenisSurat,
        namaPemohon: matched.namaPemohon,
        namaUsaha: matched.namaUsaha,
        tanggalPenerbitan: matched.tanggalPenerbitan,
        status: matched.status,
        pejabatPenandatangan: matched.pejabatPenandatangan,
        qrCodeToken: matched.qrCodeToken,
      },
    };
  } catch (err) {
    throw new Error('Gagal memverifikasi token surat.', { cause: err });
  }
}

export async function findUserByIdentifier(identifier: string): Promise<User | null> {
  try {
    const clean = identifier.trim().toLowerCase();
    if (!clean) return null;
    const db = await ensureDatabaseReady();
    if (!db) {
      const found = getMemoryStore().users.find(
        (u) =>
          u.email.toLowerCase() === clean ||
          u.secondaryEmail?.toLowerCase() === clean ||
          (u.nik && u.nik === clean)
      );
      return found || null;
    }

    const rows = await db
      .select()
      .from(schema.users)
      .where(
        sql`LOWER(${schema.users.email}) = ${clean} OR LOWER(${schema.users.secondaryEmail}) = ${clean} OR ${schema.users.nik} = ${clean}`
      )
      .limit(1);
    return rows[0] ? mapUserRow(rows[0]) : null;
  } catch (err) {
    throw new Error('Gagal mencari akun pengguna.', { cause: err });
  }
}

export async function findUserById(userId: string): Promise<User | null> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      return getMemoryStore().users.find((u) => u.id === userId) || null;
    }
    const rows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);
    return rows[0] ? mapUserRow(rows[0]) : null;
  } catch (err) {
    throw new Error('Gagal mengambil profil pengguna.', { cause: err });
  }
}

export async function createWargaUser(params: {
  name: string;
  email: string;
  password: string;
  nik?: string;
  phone?: string;
}): Promise<User> {
  try {
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanNik = params.nik ? params.nik.replace(/\D/g, '') : undefined;
    const db = await ensureDatabaseReady();
    const passwordHash = hashPasswordServer(params.password);

    if (!db) {
      const store = getMemoryStore();
      const dup = store.users.find(
        (u) => u.email.toLowerCase() === cleanEmail || (cleanNik && u.nik === cleanNik)
      );
      if (dup) {
        throw new Error('DUPLICATE_ACCOUNT');
      }
      const matchedWarga = cleanNik ? store.warga.find((w) => w.nik === cleanNik) : undefined;
      const newUser: User = {
        id: `usr_${Date.now()}`,
        name: params.name.trim() || matchedWarga?.namaLengkap || 'Warga Desa',
        email: cleanEmail,
        passwordHash,
        role: 'warga',
        nik: cleanNik || undefined,
        phone: params.phone?.trim() || matchedWarga?.noHp || '081234567890',
        avatarUrl: matchedWarga
          ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
          : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(params.name.trim())}`,
        jabatan: matchedWarga ? `Warga ${matchedWarga.dusun}` : 'Warga Mandiri Desa Sukamaju',
        alamatKantor: matchedWarga
          ? `${matchedWarga.alamat}, RT ${matchedWarga.rt} / RW ${matchedWarga.rw}`
          : 'Desa Sukamaju',
        rw: matchedWarga?.rw || '01',
        rt: matchedWarga?.rt || '01',
      };
      store.users.push(newUser);
      return sanitizeUserForClient(newUser);
    }

    const existing = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(
        cleanNik
          ? sql`LOWER(${schema.users.email}) = ${cleanEmail} OR ${schema.users.nik} = ${cleanNik}`
          : sql`LOWER(${schema.users.email}) = ${cleanEmail}`
      )
      .limit(1);

    if (existing.length > 0) {
      throw new Error('DUPLICATE_ACCOUNT');
    }

    let matchedWarga: Warga | undefined;
    if (cleanNik) {
      const wRows = await db
        .select()
        .from(schema.warga)
        .where(eq(schema.warga.nik, cleanNik))
        .limit(1);
      if (wRows[0]) matchedWarga = mapWargaRow(wRows[0]);
    }

    const newRow: typeof schema.users.$inferInsert = {
      id: `usr_${Date.now()}`,
      name: params.name.trim() || matchedWarga?.namaLengkap || 'Warga Desa',
      email: cleanEmail,
      passwordHash,
      role: 'warga',
      nik: cleanNik || null,
      phone: params.phone?.trim() || matchedWarga?.noHp || '081234567890',
      avatarUrl: matchedWarga
        ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
        : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(params.name.trim())}`,
      jabatan: matchedWarga ? `Warga ${matchedWarga.dusun}` : 'Warga Mandiri Desa Sukamaju',
      alamatKantor: matchedWarga
        ? `${matchedWarga.alamat}, RT ${matchedWarga.rt} / RW ${matchedWarga.rw}`
        : 'Desa Sukamaju',
      rw: matchedWarga?.rw || '01',
      rt: matchedWarga?.rt || '01',
    };

    const [inserted] = await db.insert(schema.users).values(newRow).returning();
    return sanitizeUserForClient(mapUserRow(inserted));
  } catch (err) {
    if (err instanceof Error && err.message === 'DUPLICATE_ACCOUNT') {
      throw err;
    }
    throw new Error('Gagal mendaftarkan akun baru.', { cause: err });
  }
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<User> & { newPasswordHash?: string }
): Promise<User> {
  try {
    const db = await ensureDatabaseReady();
    const safeAvatar = patch.avatarUrl !== undefined
      ? sanitizeServerImageUrl(patch.avatarUrl, '')
      : undefined;

    if (!db) {
      const store = getMemoryStore();
      const idx = store.users.findIndex((u) => u.id === userId);
      if (idx < 0) throw new Error('USER_NOT_FOUND');
      const current = store.users[idx];
      const updated: User = {
        ...current,
        name: patch.name?.trim() || current.name,
        email: patch.email?.trim().toLowerCase() || current.email,
        phone: patch.phone ?? current.phone,
        avatarUrl: safeAvatar !== undefined ? safeAvatar || current.avatarUrl : current.avatarUrl,
        gelarAkademik: patch.gelarAkademik ?? current.gelarAkademik,
        nip: patch.nip ?? current.nip,
        jenisKelamin: patch.jenisKelamin ?? current.jenisKelamin,
        tempatLahir: patch.tempatLahir ?? current.tempatLahir,
        tanggalLahir: patch.tanggalLahir ?? current.tanggalLahir,
        statusKepegawaian: patch.statusKepegawaian ?? current.statusKepegawaian,
        jabatan: patch.jabatan ?? current.jabatan,
        alamatKantor: patch.alamatKantor ?? current.alamatKantor,
        rw: patch.rw ?? current.rw,
        rt: patch.rt ?? current.rt,
        passwordHash: patch.newPasswordHash || current.passwordHash,
      };
      store.users[idx] = updated;
      if (updated.role === 'super_admin') {
        store.kopSurat = {
          ...store.kopSurat,
          namaPejabat: updated.name,
          nipPejabat: updated.nip || store.kopSurat.nipPejabat,
        };
      }
      return sanitizeUserForClient(updated);
    }

    const existingRows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);
    const currentRow = existingRows[0];
    if (!currentRow) throw new Error('USER_NOT_FOUND');

    const [updatedRow] = await db
      .update(schema.users)
      .set({
        name: patch.name?.trim() || currentRow.name,
        email: patch.email?.trim().toLowerCase() || currentRow.email,
        phone: patch.phone !== undefined ? patch.phone : currentRow.phone,
        avatarUrl: safeAvatar !== undefined ? safeAvatar || currentRow.avatarUrl : currentRow.avatarUrl,
        gelarAkademik: patch.gelarAkademik !== undefined ? patch.gelarAkademik : currentRow.gelarAkademik,
        nip: patch.nip !== undefined ? patch.nip : currentRow.nip,
        jenisKelamin: patch.jenisKelamin !== undefined ? patch.jenisKelamin : currentRow.jenisKelamin,
        tempatLahir: patch.tempatLahir !== undefined ? patch.tempatLahir : currentRow.tempatLahir,
        tanggalLahir: patch.tanggalLahir !== undefined ? patch.tanggalLahir : currentRow.tanggalLahir,
        statusKepegawaian: patch.statusKepegawaian !== undefined ? patch.statusKepegawaian : currentRow.statusKepegawaian,
        jabatan: patch.jabatan !== undefined ? patch.jabatan : currentRow.jabatan,
        alamatKantor: patch.alamatKantor !== undefined ? patch.alamatKantor : currentRow.alamatKantor,
        rw: patch.rw !== undefined ? patch.rw : currentRow.rw,
        rt: patch.rt !== undefined ? patch.rt : currentRow.rt,
        passwordHash: patch.newPasswordHash || currentRow.passwordHash,
      })
      .where(eq(schema.users.id, userId))
      .returning();

    const mapped = mapUserRow(updatedRow);
    if (mapped.role === 'super_admin') {
      const currentKop = await getKopSurat();
      await saveKopSurat({
        ...currentKop,
        namaPejabat: mapped.name,
        nipPejabat: mapped.nip || currentKop.nipPejabat,
      });
    }
    return sanitizeUserForClient(mapped);
  } catch (err) {
    if (err instanceof Error && err.message === 'USER_NOT_FOUND') throw err;
    throw new Error('Gagal memperbarui profil pengguna.', { cause: err });
  }
}

export async function getAppDataForUser(user: User): Promise<{
  usersList: User[];
  wargaList: Warga[];
  umkmList: Umkm[];
  suratList: LayananSurat[];
  pengaduanList: PengaduanWarga[];
  ordersList: PesananProduk[];
  kopSurat: KopSuratConfig;
}> {
  try {
    const db = await ensureDatabaseReady();
    const isAdmin = user.role === 'super_admin';

    let allUsers: User[];
    let allWarga: Warga[];
    let allUmkm: Umkm[];
    let allSurat: LayananSurat[];
    let allPengaduan: PengaduanWarga[];
    let allOrders: PesananProduk[];
    let kopSurat: KopSuratConfig;

    if (!db) {
      const store = getMemoryStore();
      allUsers = store.users.map(sanitizeUserForClient);
      allWarga = store.warga;
      allUmkm = store.umkm;
      allSurat = store.surat;
      allPengaduan = store.pengaduan;
      allOrders = store.orders;
      kopSurat = store.kopSurat;
    } else {
      const [userRows, wargaRows, umkmRows, suratRows, pgdRows, orderRows, kop] = await Promise.all([
        isAdmin
          ? db.select().from(schema.users)
          : db.select().from(schema.users).where(eq(schema.users.id, user.id)),
        db.select().from(schema.warga),
        listAllUmkmWithProducts(db),
        isAdmin
          ? db.select().from(schema.layananSurat).orderBy(desc(schema.layananSurat.tanggalPengajuan))
          : user.nik
          ? db
              .select()
              .from(schema.layananSurat)
              .where(eq(schema.layananSurat.nikPemohon, user.nik))
              .orderBy(desc(schema.layananSurat.tanggalPengajuan))
          : Promise.resolve([]),
        isAdmin
          ? db.select().from(schema.pengaduanWarga).orderBy(desc(schema.pengaduanWarga.tanggalLapor))
          : user.nik
          ? db
              .select()
              .from(schema.pengaduanWarga)
              .where(eq(schema.pengaduanWarga.nikPelapor, user.nik))
              .orderBy(desc(schema.pengaduanWarga.tanggalLapor))
          : Promise.resolve([]),
        isAdmin
          ? db.select().from(schema.pesananProduk).orderBy(desc(schema.pesananProduk.tanggalPesanan))
          : user.nik
          ? db
              .select()
              .from(schema.pesananProduk)
              .where(eq(schema.pesananProduk.nikPembeli, user.nik))
              .orderBy(desc(schema.pesananProduk.tanggalPesanan))
          : Promise.resolve([]),
        getKopSurat(),
      ]);

      allUsers = userRows.map((r) => sanitizeUserForClient(mapUserRow(r)));
      allWarga = wargaRows.map(mapWargaRow);
      allUmkm = umkmRows;
      allSurat = suratRows.map(mapSuratRow);
      allPengaduan = pgdRows.map(mapPengaduanRow);
      allOrders = orderRows.map(mapOrderRow);
      kopSurat = kop;
    }

    if (isAdmin) {
      return {
        usersList: allUsers,
        wargaList: allWarga,
        umkmList: allUmkm,
        suratList: allSurat,
        pengaduanList: allPengaduan,
        ordersList: allOrders,
        kopSurat,
      };
    }

    const selfWarga = user.nik ? allWarga.find((w) => w.nik === user.nik) : undefined;
    const scopedWarga = selfWarga
      ? allWarga.filter((w) => w.noKk === selfWarga.noKk)
      : [];

    const scopedUmkm = allUmkm.map((u) =>
      user.nik && u.nikPemilik === user.nik ? u : { ...u, nikPemilik: '' }
    );

    return {
      usersList: [sanitizeUserForClient(user)],
      wargaList: scopedWarga,
      umkmList: scopedUmkm,
      suratList: allSurat.filter((s) => user.nik && s.nikPemohon === user.nik),
      pengaduanList: allPengaduan.filter((p) => user.nik && p.nikPelapor === user.nik),
      ordersList: allOrders.filter((o) => user.nik && o.nikPembeli === user.nik),
      kopSurat,
    };
  } catch (err) {
    throw new Error('Gagal memuat data aplikasi.', { cause: err });
  }
}

// ==================== WARGA CRUD ====================

export async function upsertWarga(w: Warga): Promise<Warga> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      const idx = store.warga.findIndex((item) => item.id === w.id);
      if (idx >= 0) store.warga[idx] = w;
      else store.warga.unshift(w);
      return w;
    }
    await db
      .insert(schema.warga)
      .values({
        id: w.id,
        nik: w.nik,
        noKk: w.noKk,
        namaLengkap: w.namaLengkap,
        tempatLahir: w.tempatLahir,
        tanggalLahir: w.tanggalLahir,
        jenisKelamin: w.jenisKelamin,
        agama: w.agama,
        pendidikanTerakhir: w.pendidikanTerakhir,
        pekerjaan: w.pekerjaan,
        statusPerkawinan: w.statusPerkawinan,
        hubunganKeluarga: w.hubunganKeluarga,
        alamat: w.alamat,
        rt: w.rt,
        rw: w.rw,
        dusun: w.dusun,
        statusKependudukan: w.statusKependudukan,
        statusKesejahteraan: w.statusKesejahteraan,
        kategoriBansos: w.kategoriBansos,
        noHp: w.noHp ?? null,
        terdaftarSejak: w.terdaftarSejak,
      })
      .onConflictDoUpdate({
        target: schema.warga.id,
        set: {
          nik: w.nik,
          noKk: w.noKk,
          namaLengkap: w.namaLengkap,
          tempatLahir: w.tempatLahir,
          tanggalLahir: w.tanggalLahir,
          jenisKelamin: w.jenisKelamin,
          agama: w.agama,
          pendidikanTerakhir: w.pendidikanTerakhir,
          pekerjaan: w.pekerjaan,
          statusPerkawinan: w.statusPerkawinan,
          hubunganKeluarga: w.hubunganKeluarga,
          alamat: w.alamat,
          rt: w.rt,
          rw: w.rw,
          dusun: w.dusun,
          statusKependudukan: w.statusKependudukan,
          statusKesejahteraan: w.statusKesejahteraan,
          kategoriBansos: w.kategoriBansos,
          noHp: w.noHp ?? null,
          terdaftarSejak: w.terdaftarSejak,
        },
      });
    return w;
  } catch (err) {
    throw new Error('Gagal menyimpan data warga.', { cause: err });
  }
}

export async function deleteWarga(id: string): Promise<void> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.warga = store.warga.filter((w) => w.id !== id);
      return;
    }
    await db.delete(schema.warga).where(eq(schema.warga.id, id));
  } catch (err) {
    throw new Error('Gagal menghapus data warga.', { cause: err });
  }
}

export async function deleteMultipleWarga(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const set = new Set(ids);
      const store = getMemoryStore();
      store.warga = store.warga.filter((w) => !set.has(w.id));
      return;
    }
    await db.delete(schema.warga).where(inArray(schema.warga.id, ids));
  } catch (err) {
    throw new Error('Gagal menghapus beberapa data warga.', { cause: err });
  }
}

export async function importWargaBulk(list: Warga[]): Promise<void> {
  if (list.length === 0) return;
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      const map = new Map(store.warga.map((w) => [w.nik, w]));
      list.forEach((w) => map.set(w.nik, w));
      store.warga = Array.from(map.values());
      return;
    }
    for (const w of list) {
      await db
        .insert(schema.warga)
        .values({
          id: w.id,
          nik: w.nik,
          noKk: w.noKk,
          namaLengkap: w.namaLengkap,
          tempatLahir: w.tempatLahir,
          tanggalLahir: w.tanggalLahir,
          jenisKelamin: w.jenisKelamin,
          agama: w.agama,
          pendidikanTerakhir: w.pendidikanTerakhir,
          pekerjaan: w.pekerjaan,
          statusPerkawinan: w.statusPerkawinan,
          hubunganKeluarga: w.hubunganKeluarga,
          alamat: w.alamat,
          rt: w.rt,
          rw: w.rw,
          dusun: w.dusun,
          statusKependudukan: w.statusKependudukan,
          statusKesejahteraan: w.statusKesejahteraan,
          kategoriBansos: w.kategoriBansos,
          noHp: w.noHp ?? null,
          terdaftarSejak: w.terdaftarSejak,
        })
        .onConflictDoUpdate({
          target: schema.warga.nik,
          set: {
            noKk: w.noKk,
            namaLengkap: w.namaLengkap,
            tempatLahir: w.tempatLahir,
            tanggalLahir: w.tanggalLahir,
            jenisKelamin: w.jenisKelamin,
            agama: w.agama,
            pendidikanTerakhir: w.pendidikanTerakhir,
            pekerjaan: w.pekerjaan,
            statusPerkawinan: w.statusPerkawinan,
            hubunganKeluarga: w.hubunganKeluarga,
            alamat: w.alamat,
            rt: w.rt,
            rw: w.rw,
            dusun: w.dusun,
            statusKependudukan: w.statusKependudukan,
            statusKesejahteraan: w.statusKesejahteraan,
            kategoriBansos: w.kategoriBansos,
            noHp: w.noHp ?? null,
          },
        });
    }
  } catch (err) {
    throw new Error('Gagal mengimpor data warga.', { cause: err });
  }
}

// ==================== UMKM & PRODUK CRUD ====================

export async function getUmkmById(id: string): Promise<Umkm | null> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      return getMemoryStore().umkm.find((u) => u.id === id) || null;
    }
    const rows = await db.select().from(schema.umkm).where(eq(schema.umkm.id, id)).limit(1);
    if (!rows[0]) return null;
    const prodRows = await db
      .select()
      .from(schema.produkUmkm)
      .where(eq(schema.produkUmkm.umkmId, id));
    return mapUmkmRow(rows[0], prodRows.map(mapProdukRow));
  } catch (err) {
    throw new Error('Gagal mencari data UMKM.', { cause: err });
  }
}

export async function upsertUmkm(u: Umkm): Promise<Umkm> {
  try {
    const safeFoto = sanitizeServerImageUrl(
      u.fotoTempatUrl,
      'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&auto=format&fit=crop&q=80'
    );
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      const idx = store.umkm.findIndex((item) => item.id === u.id);
      const next = { ...u, fotoTempatUrl: safeFoto };
      if (idx >= 0) store.umkm[idx] = next;
      else store.umkm.unshift(next);
      return next;
    }

    await db
      .insert(schema.umkm)
      .values({
        id: u.id,
        nikPemilik: u.nikPemilik,
        namaPemilik: u.namaPemilik,
        namaUsaha: u.namaUsaha,
        kategori: u.kategori,
        deskripsi: u.deskripsi,
        nib: u.nib ?? null,
        statusLegalitas: u.statusLegalitas,
        tahunBerdiri: u.tahunBerdiri,
        omzetBulanan: u.omzetBulanan,
        jumlahTenagaKerja: u.jumlahTenagaKerja,
        alamatUsaha: u.alamatUsaha,
        rt: u.rt,
        rw: u.rw,
        dusun: u.dusun,
        latitude: u.latitude,
        longitude: u.longitude,
        noWhatsapp: u.noWhatsapp,
        instagram: u.instagram ?? null,
        fotoTempatUrl: safeFoto,
        statusVerifikasi: u.statusVerifikasi,
        skuStatus: u.skuStatus ?? 'Belum Diajukan',
        createdAt: u.createdAt,
      })
      .onConflictDoUpdate({
        target: schema.umkm.id,
        set: {
          nikPemilik: u.nikPemilik,
          namaPemilik: u.namaPemilik,
          namaUsaha: u.namaUsaha,
          kategori: u.kategori,
          deskripsi: u.deskripsi,
          nib: u.nib ?? null,
          statusLegalitas: u.statusLegalitas,
          tahunBerdiri: u.tahunBerdiri,
          omzetBulanan: u.omzetBulanan,
          jumlahTenagaKerja: u.jumlahTenagaKerja,
          alamatUsaha: u.alamatUsaha,
          rt: u.rt,
          rw: u.rw,
          dusun: u.dusun,
          latitude: u.latitude,
          longitude: u.longitude,
          noWhatsapp: u.noWhatsapp,
          instagram: u.instagram ?? null,
          fotoTempatUrl: safeFoto,
          statusVerifikasi: u.statusVerifikasi,
          skuStatus: u.skuStatus ?? 'Belum Diajukan',
        },
      });

    if (Array.isArray(u.produk) && u.produk.length > 0) {
      for (const p of u.produk) {
        await db
          .insert(schema.produkUmkm)
          .values({
            id: p.id,
            umkmId: u.id,
            namaProduk: p.namaProduk,
            kategori: p.kategori,
            harga: p.harga,
            deskripsi: p.deskripsi,
            fotoUrl: sanitizeServerImageUrl(p.fotoUrl, safeFoto),
            isUnggulan: p.isUnggulan,
          })
          .onConflictDoNothing();
      }
    }

    return { ...u, fotoTempatUrl: safeFoto };
  } catch (err) {
    throw new Error('Gagal menyimpan data UMKM.', { cause: err });
  }
}

export async function deleteUmkm(id: string): Promise<void> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.umkm = store.umkm.filter((u) => u.id !== id);
      return;
    }
    await db.delete(schema.umkm).where(eq(schema.umkm.id, id));
  } catch (err) {
    throw new Error('Gagal menghapus data UMKM.', { cause: err });
  }
}

export async function updateUmkmVerification(
  id: string,
  statusVerifikasi: 'Terverifikasi' | 'Ditolak'
): Promise<void> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.umkm = store.umkm.map((u) => (u.id === id ? { ...u, statusVerifikasi } : u));
      return;
    }
    await db
      .update(schema.umkm)
      .set({ statusVerifikasi })
      .where(eq(schema.umkm.id, id));
  } catch (err) {
    throw new Error('Gagal memperbarui status verifikasi UMKM.', { cause: err });
  }
}

export async function upsertProduk(product: ProdukUmkm, targetUmkmId: string): Promise<ProdukUmkm> {
  try {
    const safeFoto = sanitizeServerImageUrl(
      product.fotoUrl,
      'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&auto=format&fit=crop&q=80'
    );
    const sanitizedProduct: ProdukUmkm = {
      ...product,
      umkmId: targetUmkmId,
      fotoUrl: safeFoto,
    };
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.umkm = store.umkm.map((u) => {
        if (u.id === targetUmkmId) {
          const prods = u.produk || [];
          const idx = prods.findIndex((p) => p.id === sanitizedProduct.id);
          const nextProds =
            idx >= 0
              ? prods.map((p, i) => (i === idx ? sanitizedProduct : p))
              : [sanitizedProduct, ...prods];
          return { ...u, produk: nextProds };
        }
        return { ...u, produk: (u.produk || []).filter((p) => p.id !== sanitizedProduct.id) };
      });
      return sanitizedProduct;
    }

    await db
      .insert(schema.produkUmkm)
      .values({
        id: sanitizedProduct.id,
        umkmId: targetUmkmId,
        namaProduk: sanitizedProduct.namaProduk,
        kategori: sanitizedProduct.kategori,
        harga: sanitizedProduct.harga,
        deskripsi: sanitizedProduct.deskripsi,
        fotoUrl: safeFoto,
        isUnggulan: sanitizedProduct.isUnggulan,
      })
      .onConflictDoUpdate({
        target: schema.produkUmkm.id,
        set: {
          umkmId: targetUmkmId,
          namaProduk: sanitizedProduct.namaProduk,
          kategori: sanitizedProduct.kategori,
          harga: sanitizedProduct.harga,
          deskripsi: sanitizedProduct.deskripsi,
          fotoUrl: safeFoto,
          isUnggulan: sanitizedProduct.isUnggulan,
        },
      });
    return sanitizedProduct;
  } catch (err) {
    throw new Error('Gagal menyimpan produk UMKM.', { cause: err });
  }
}

export async function deleteProduk(productId: string, umkmId: string): Promise<void> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.umkm = store.umkm.map((u) =>
        u.id === umkmId
          ? { ...u, produk: (u.produk || []).filter((p) => p.id !== productId) }
          : u
      );
      return;
    }
    await db.delete(schema.produkUmkm).where(eq(schema.produkUmkm.id, productId));
  } catch (err) {
    throw new Error('Gagal menghapus produk UMKM.', { cause: err });
  }
}

export async function deleteMultipleProduk(
  refs: Array<{ productId: string; umkmId: string }>
): Promise<void> {
  const ids = refs.map((r) => r.productId).filter(Boolean);
  if (ids.length === 0) return;
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const idSet = new Set(ids);
      const store = getMemoryStore();
      store.umkm = store.umkm.map((u) => ({
        ...u,
        produk: (u.produk || []).filter((p) => !idSet.has(p.id)),
      }));
      return;
    }
    await db.delete(schema.produkUmkm).where(inArray(schema.produkUmkm.id, ids));
  } catch (err) {
    throw new Error('Gagal menghapus beberapa produk UMKM.', { cause: err });
  }
}

// ==================== SURAT SKU CRUD ====================

export async function getSuratById(id: string): Promise<LayananSurat | null> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      return getMemoryStore().surat.find((s) => s.id === id) || null;
    }
    const rows = await db
      .select()
      .from(schema.layananSurat)
      .where(eq(schema.layananSurat.id, id))
      .limit(1);
    return rows[0] ? mapSuratRow(rows[0]) : null;
  } catch (err) {
    throw new Error('Gagal mencari data surat.', { cause: err });
  }
}

export async function upsertSurat(s: LayananSurat): Promise<LayananSurat> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      const idx = store.surat.findIndex((item) => item.id === s.id);
      if (idx >= 0) store.surat[idx] = s;
      else store.surat.unshift(s);
      if (s.umkmId && s.status === 'Disetujui') {
        store.umkm = store.umkm.map((u) =>
          u.id === s.umkmId ? { ...u, skuStatus: 'Diterbitkan' } : u
        );
      }
      return s;
    }

    await db
      .insert(schema.layananSurat)
      .values({
        id: s.id,
        nomorSurat: s.nomorSurat,
        jenisSurat: s.jenisSurat,
        nikPemohon: s.nikPemohon,
        namaPemohon: s.namaPemohon,
        umkmId: s.umkmId ?? null,
        namaUsaha: s.namaUsaha ?? null,
        tujuanKeperluan: s.tujuanKeperluan,
        tanggalPengajuan: s.tanggalPengajuan,
        tanggalPenerbitan: s.tanggalPenerbitan ?? null,
        status: s.status,
        pejabatPenandatangan: s.pejabatPenandatangan,
        qrCodeToken: s.qrCodeToken,
        lampiranFotoUsaha: s.lampiranFotoUsaha ?? null,
        lampiranKtp: s.lampiranKtp ?? null,
        catatanPetugas: s.catatanPetugas ?? null,
        catatanPenolakan: s.catatanPenolakan ?? null,
        noWhatsapp: s.noWhatsapp ?? null,
        estimasiHari: s.estimasiHari ?? null,
      })
      .onConflictDoUpdate({
        target: schema.layananSurat.id,
        set: {
          nomorSurat: s.nomorSurat,
          jenisSurat: s.jenisSurat,
          nikPemohon: s.nikPemohon,
          namaPemohon: s.namaPemohon,
          umkmId: s.umkmId ?? null,
          namaUsaha: s.namaUsaha ?? null,
          tujuanKeperluan: s.tujuanKeperluan,
          tanggalPengajuan: s.tanggalPengajuan,
          tanggalPenerbitan: s.tanggalPenerbitan ?? null,
          status: s.status,
          pejabatPenandatangan: s.pejabatPenandatangan,
          qrCodeToken: s.qrCodeToken,
          lampiranFotoUsaha: s.lampiranFotoUsaha ?? null,
          lampiranKtp: s.lampiranKtp ?? null,
          catatanPetugas: s.catatanPetugas ?? null,
          catatanPenolakan: s.catatanPenolakan ?? null,
          noWhatsapp: s.noWhatsapp ?? null,
          estimasiHari: s.estimasiHari ?? null,
        },
      });

    if (s.umkmId && s.status === 'Disetujui') {
      await db
        .update(schema.umkm)
        .set({ skuStatus: 'Diterbitkan' })
        .where(eq(schema.umkm.id, s.umkmId));
    }

    return s;
  } catch (err) {
    throw new Error('Gagal menyimpan layanan surat.', { cause: err });
  }
}

export async function updateSuratStatus(
  id: string,
  status: 'Disetujui' | 'Ditolak'
): Promise<void> {
  try {
    const tanggalPenerbitan =
      status === 'Disetujui' ? new Date().toISOString().split('T')[0] : undefined;
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.surat = store.surat.map((s) =>
        s.id === id
          ? {
              ...s,
              status,
              tanggalPenerbitan: tanggalPenerbitan || s.tanggalPenerbitan,
            }
          : s
      );
      return;
    }

    const existing = await getSuratById(id);
    if (!existing) return;
    await db
      .update(schema.layananSurat)
      .set({
        status,
        tanggalPenerbitan: tanggalPenerbitan || existing.tanggalPenerbitan || null,
      })
      .where(eq(schema.layananSurat.id, id));

    if (existing.umkmId && status === 'Disetujui') {
      await db
        .update(schema.umkm)
        .set({ skuStatus: 'Diterbitkan' })
        .where(eq(schema.umkm.id, existing.umkmId));
    }
  } catch (err) {
    throw new Error('Gagal memperbarui status surat.', { cause: err });
  }
}

export async function deleteSurat(id: string): Promise<void> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.surat = store.surat.filter((s) => s.id !== id);
      return;
    }
    await db.delete(schema.layananSurat).where(eq(schema.layananSurat.id, id));
  } catch (err) {
    throw new Error('Gagal menghapus surat.', { cause: err });
  }
}

export async function deleteMultipleSurat(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const set = new Set(ids);
      const store = getMemoryStore();
      store.surat = store.surat.filter((s) => !set.has(s.id));
      return;
    }
    await db.delete(schema.layananSurat).where(inArray(schema.layananSurat.id, ids));
  } catch (err) {
    throw new Error('Gagal menghapus beberapa surat.', { cause: err });
  }
}

// ==================== PENGADUAN CRUD ====================

export async function getPengaduanById(id: string): Promise<PengaduanWarga | null> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      return getMemoryStore().pengaduan.find((p) => p.id === id) || null;
    }
    const rows = await db
      .select()
      .from(schema.pengaduanWarga)
      .where(eq(schema.pengaduanWarga.id, id))
      .limit(1);
    return rows[0] ? mapPengaduanRow(rows[0]) : null;
  } catch (err) {
    throw new Error('Gagal mencari data pengaduan.', { cause: err });
  }
}

export async function upsertPengaduan(p: PengaduanWarga): Promise<PengaduanWarga> {
  try {
    const safeFoto = p.fotoUrl ? sanitizeServerImageUrl(p.fotoUrl, '') || undefined : undefined;
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      const idx = store.pengaduan.findIndex((item) => item.id === p.id);
      const next = { ...p, fotoUrl: safeFoto };
      if (idx >= 0) store.pengaduan[idx] = next;
      else store.pengaduan.unshift(next);
      return next;
    }

    await db
      .insert(schema.pengaduanWarga)
      .values({
        id: p.id,
        nomorTiket: p.nomorTiket,
        nikPelapor: p.nikPelapor,
        namaPelapor: p.namaPelapor,
        noHp: p.noHp ?? null,
        kategori: p.kategori,
        judul: p.judul,
        isiLaporan: p.isiLaporan,
        rt: p.rt,
        rw: p.rw,
        dusun: p.dusun,
        fotoUrl: safeFoto ?? null,
        tanggalLapor: p.tanggalLapor,
        status: p.status,
        tanggapanAdmin: p.tanggapanAdmin ?? null,
        tanggalSelesai: p.tanggalSelesai ?? null,
        petugasPenyelesai: p.petugasPenyelesai ?? null,
      })
      .onConflictDoUpdate({
        target: schema.pengaduanWarga.id,
        set: {
          nomorTiket: p.nomorTiket,
          nikPelapor: p.nikPelapor,
          namaPelapor: p.namaPelapor,
          noHp: p.noHp ?? null,
          kategori: p.kategori,
          judul: p.judul,
          isiLaporan: p.isiLaporan,
          rt: p.rt,
          rw: p.rw,
          dusun: p.dusun,
          fotoUrl: safeFoto ?? null,
          tanggalLapor: p.tanggalLapor,
          status: p.status,
          tanggapanAdmin: p.tanggapanAdmin ?? null,
          tanggalSelesai: p.tanggalSelesai ?? null,
          petugasPenyelesai: p.petugasPenyelesai ?? null,
        },
      });
    return { ...p, fotoUrl: safeFoto };
  } catch (err) {
    throw new Error('Gagal menyimpan pengaduan warga.', { cause: err });
  }
}

export async function deletePengaduan(id: string): Promise<void> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.pengaduan = store.pengaduan.filter((p) => p.id !== id);
      return;
    }
    await db.delete(schema.pengaduanWarga).where(eq(schema.pengaduanWarga.id, id));
  } catch (err) {
    throw new Error('Gagal menghapus pengaduan.', { cause: err });
  }
}

export async function deleteMultiplePengaduan(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const set = new Set(ids);
      const store = getMemoryStore();
      store.pengaduan = store.pengaduan.filter((p) => !set.has(p.id));
      return;
    }
    await db.delete(schema.pengaduanWarga).where(inArray(schema.pengaduanWarga.id, ids));
  } catch (err) {
    throw new Error('Gagal menghapus beberapa pengaduan.', { cause: err });
  }
}

// ==================== PESANAN PRODUK CRUD ====================

export async function createOrder(order: PesananProduk): Promise<PesananProduk> {
  try {
    const db = await ensureDatabaseReady();
    if (!db) {
      const store = getMemoryStore();
      store.orders.unshift(order);
      return order;
    }

    await db.insert(schema.pesananProduk).values({
      id: order.id,
      nomorPesanan: order.nomorPesanan,
      tanggalPesanan: order.tanggalPesanan,
      namaPembeli: order.namaPembeli,
      nikPembeli: order.nikPembeli ?? null,
      noHpPembeli: order.noHpPembeli,
      alamatPengiriman: order.alamatPengiriman,
      dusunPengiriman: order.dusunPengiriman,
      catatan: order.catatan ?? null,
      metodePembayaran: order.metodePembayaran,
      metodePengiriman: order.metodePengiriman,
      items: order.items,
      totalHarga: order.totalHarga,
      status: order.status,
    });
    return order;
  } catch (err) {
    throw new Error('Gagal menyimpan pesanan produk.', { cause: err });
  }
}
