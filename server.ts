import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  clearServerFailedLogin,
  getServerLockoutSeconds,
  hashPasswordServer,
  recordServerFailedLogin,
  sanitizeUserForClient,
  signAuthToken,
  stripPrototypeKeys,
  verifyAuthToken,
  verifyPasswordServer,
} from './src/lib/serverSecurity.ts';
import { isNeonConfigured } from './src/db/index.ts';
import {
  createOrder,
  createWargaUser,
  deleteMultiplePengaduan,
  deleteMultipleProduk,
  deleteMultipleSurat,
  deleteMultipleWarga,
  deletePengaduan,
  deleteProduk,
  deleteSurat,
  deleteUmkm,
  deleteWarga,
  findUserById,
  findUserByIdentifier,
  getAppDataForUser,
  getPengaduanById,
  getPublicBootstrap,
  getSuratById,
  getUmkmById,
  importWargaBulk,
  saveKopSurat,
  updateSuratStatus,
  updateUmkmVerification,
  updateUserProfile,
  upsertPengaduan,
  upsertProduk,
  upsertSurat,
  upsertUmkm,
  upsertWarga,
  verifySuratByToken,
} from './src/db/repository.ts';
import type {
  KopSuratConfig,
  LayananSurat,
  PengaduanWarga,
  PesananProduk,
  ProdukUmkm,
  Umkm,
  User,
  Warga,
} from './src/types/index.ts';

interface AuthenticatedRequest extends Request {
  authUser?: User;
}

function resolvePort(): number {
  const idx = process.argv.indexOf('--port');
  if (idx >= 0 && process.argv[idx + 1]) {
    const parsed = Number(process.argv[idx + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const envPort = Number(process.env.PORT);
  if (Number.isFinite(envPort) && envPort > 0) return envPort;
  return 3000;
}

const PORT = resolvePort();
const IS_DEV =
  process.argv.includes('--dev') ||
  (process.env.NODE_ENV !== 'production' && !fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html')));

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi login diperlukan.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Token sesi tidak valid atau telah berakhir.' });
    return;
  }
  try {
    const user = await findUserById(payload.userId);
    if (!user) {
      res.status(401).json({ error: 'Akun pengguna tidak ditemukan.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'super_admin') {
    res.status(403).json({ error: 'Akses ditolak. Hanya Admin Desa yang diizinkan.' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // ==================== PUBLIC ROUTES ====================

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, storage: isNeonConfigured() ? 'neondb' : 'memory' });
  });

  app.get('/api/public/bootstrap', async (_req, res, next) => {
    try {
      const data = await getPublicBootstrap();
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/sku/verify', async (req, res, next) => {
    try {
      const token = typeof req.body?.qrCodeToken === 'string' ? req.body.qrCodeToken : '';
      const result = await verifySuratByToken(token);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // ==================== AUTH ROUTES ====================

  app.post('/api/auth/login', async (req, res, next) => {
    try {
      const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!identifier || !password) {
        res.status(400).json({ error: 'Email/NIK dan password wajib diisi.' });
        return;
      }

      const lockedSec = getServerLockoutSeconds(identifier);
      if (lockedSec > 0) {
        res.status(429).json({
          error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${lockedSec} detik.`,
        });
        return;
      }

      const user = await findUserByIdentifier(identifier);
      if (!user || !verifyPasswordServer(password, user.passwordHash || user.password)) {
        const lockSec = recordServerFailedLogin(identifier);
        res.status(401).json({
          error:
            lockSec > 0
              ? `Terlalu banyak percobaan gagal. Akun dikunci sementara selama ${lockSec} detik.`
              : 'Email/NIK atau password yang Anda masukkan salah.',
        });
        return;
      }

      clearServerFailedLogin(identifier);
      const token = signAuthToken(user.id, user.role);
      res.json({
        token,
        user: sanitizeUserForClient(user),
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/register', async (req, res, next) => {
    try {
      const body = stripPrototypeKeys((req.body || {}) as Record<string, unknown>);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const rawNik = typeof body.nik === 'string' ? body.nik.replace(/\D/g, '') : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

      if (!name) {
        res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
        return;
      }
      if (!email || !email.includes('@')) {
        res.status(400).json({ error: 'Alamat Gmail yang valid wajib diisi.' });
        return;
      }
      if (rawNik && rawNik.length !== 16) {
        res.status(400).json({ error: 'Nomor NIK harus 16 digit jika diisi.' });
        return;
      }
      if (!password || password.length < 6) {
        res.status(400).json({ error: 'Password minimal 6 karakter.' });
        return;
      }

      const createdUser = await createWargaUser({
        name,
        email,
        password,
        nik: rawNik || undefined,
        phone: phone || undefined,
      });

      const token = signAuthToken(createdUser.id, 'warga');
      res.status(201).json({
        token,
        user: createdUser,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'DUPLICATE_ACCOUNT') {
        res.status(409).json({
          error: 'Alamat Gmail atau NIK ini sudah terdaftar. Silakan langsung masuk.',
        });
        return;
      }
      next(err);
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: sanitizeUserForClient(req.authUser!) });
  });

  app.get('/api/app-data', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const data = await getAppDataForUser(req.authUser!);
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  // ==================== PROFILE ROUTE ====================

  app.put('/api/users/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const body = stripPrototypeKeys((req.body || {}) as Record<string, unknown>);
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

      let newPasswordHash: string | undefined;
      if (newPassword || currentPassword) {
        if (!verifyPasswordServer(currentPassword, authUser.passwordHash || authUser.password)) {
          res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
          return;
        }
        if (newPassword.length < 6) {
          res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
          return;
        }
        newPasswordHash = hashPasswordServer(newPassword);
      }

      const updatedUser = await updateUserProfile(authUser.id, {
        name: typeof body.name === 'string' ? body.name : undefined,
        email: typeof body.email === 'string' ? body.email : undefined,
        phone: typeof body.phone === 'string' ? body.phone : undefined,
        avatarUrl: typeof body.avatarUrl === 'string' ? body.avatarUrl : undefined,
        gelarAkademik: typeof body.gelarAkademik === 'string' ? body.gelarAkademik : undefined,
        nip: typeof body.nip === 'string' ? body.nip : undefined,
        jenisKelamin:
          body.jenisKelamin === 'L' || body.jenisKelamin === 'P' ? body.jenisKelamin : undefined,
        tempatLahir: typeof body.tempatLahir === 'string' ? body.tempatLahir : undefined,
        tanggalLahir: typeof body.tanggalLahir === 'string' ? body.tanggalLahir : undefined,
        statusKepegawaian:
          typeof body.statusKepegawaian === 'string' ? body.statusKepegawaian : undefined,
        jabatan: typeof body.jabatan === 'string' ? body.jabatan : undefined,
        alamatKantor: typeof body.alamatKantor === 'string' ? body.alamatKantor : undefined,
        rw: typeof body.rw === 'string' ? body.rw : undefined,
        rt: typeof body.rt === 'string' ? body.rt : undefined,
        newPasswordHash,
      });

      res.json({ user: updatedUser });
    } catch (err) {
      next(err);
    }
  });

  // ==================== WARGA ROUTES (ADMIN ONLY) ====================

  app.post('/api/warga', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const wargaData = stripPrototypeKeys((req.body || {}) as Record<string, unknown>) as unknown as Warga;
      if (!wargaData.id || !wargaData.nik || !wargaData.namaLengkap) {
        res.status(400).json({ error: 'Data warga tidak lengkap.' });
        return;
      }
      const saved = await upsertWarga(wargaData);
      res.json({ warga: saved });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/warga/:id', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      await deleteWarga(String(req.params.id));
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/warga/bulk-delete', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
      await deleteMultipleWarga(ids);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/warga/import', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const rawList = Array.isArray(req.body?.wargaList) ? req.body.wargaList : [];
      const cleanList = rawList.map((row: Record<string, unknown>) =>
        stripPrototypeKeys(row)
      ) as unknown as Warga[];
      await importWargaBulk(cleanList);
      res.json({ ok: true, count: cleanList.length });
    } catch (err) {
      next(err);
    }
  });

  // ==================== UMKM & PRODUK ROUTES ====================

  app.post('/api/umkm', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const isAdmin = authUser.role === 'super_admin';
      const umkmData = stripPrototypeKeys((req.body || {}) as Record<string, unknown>) as unknown as Umkm;

      if (!umkmData.id || !umkmData.namaUsaha) {
        res.status(400).json({ error: 'Data UMKM tidak lengkap.' });
        return;
      }

      if (!isAdmin) {
        if (!authUser.nik || umkmData.nikPemilik !== authUser.nik) {
          res.status(403).json({ error: 'Anda hanya dapat mengelola UMKM milik Anda sendiri.' });
          return;
        }
        const existing = await getUmkmById(umkmData.id);
        if (existing && existing.nikPemilik !== authUser.nik) {
          res.status(403).json({ error: 'Akses ditolak.' });
          return;
        }
        umkmData.statusVerifikasi = existing ? existing.statusVerifikasi : 'Menunggu Verifikasi';
        umkmData.skuStatus = existing ? existing.skuStatus : 'Belum Diajukan';
      }

      const saved = await upsertUmkm(umkmData);
      res.json({ umkm: saved });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/umkm/:id/verify', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const status = req.body?.status;
      if (status !== 'Terverifikasi' && status !== 'Ditolak') {
        res.status(400).json({ error: 'Status verifikasi tidak valid.' });
        return;
      }
      await updateUmkmVerification(String(req.params.id), status);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/umkm/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const id = String(req.params.id);
      if (authUser.role !== 'super_admin') {
        const existing = await getUmkmById(id);
        if (!existing || !authUser.nik || existing.nikPemilik !== authUser.nik) {
          res.status(403).json({ error: 'Akses ditolak.' });
          return;
        }
      }
      await deleteUmkm(id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/produk', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const targetUmkmId = typeof req.body?.targetUmkmId === 'string' ? req.body.targetUmkmId : '';
      const product = stripPrototypeKeys((req.body?.product || {}) as Record<string, unknown>) as unknown as ProdukUmkm;

      if (!targetUmkmId || !product.id || !product.namaProduk) {
        res.status(400).json({ error: 'Data produk tidak lengkap.' });
        return;
      }

      const parentUmkm = await getUmkmById(targetUmkmId);
      if (!parentUmkm) {
        res.status(404).json({ error: 'UMKM tidak ditemukan.' });
        return;
      }
      if (authUser.role !== 'super_admin' && (!authUser.nik || parentUmkm.nikPemilik !== authUser.nik)) {
        res.status(403).json({ error: 'Anda hanya dapat mengelola produk UMKM milik sendiri.' });
        return;
      }

      const saved = await upsertProduk(product, targetUmkmId);
      res.json({ product: saved });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/produk/:umkmId/:productId', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const umkmId = String(req.params.umkmId);
      const productId = String(req.params.productId);
      const parentUmkm = await getUmkmById(umkmId);
      if (!parentUmkm) {
        res.status(404).json({ error: 'UMKM tidak ditemukan.' });
        return;
      }
      if (authUser.role !== 'super_admin' && (!authUser.nik || parentUmkm.nikPemilik !== authUser.nik)) {
        res.status(403).json({ error: 'Akses ditolak.' });
        return;
      }
      await deleteProduk(productId, umkmId);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/produk/bulk-delete', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const refs = Array.isArray(req.body?.refs)
        ? (req.body.refs as Array<{ productId: string; umkmId: string }>)
        : [];
      const allowedRefs: Array<{ productId: string; umkmId: string }> = [];

      for (const ref of refs) {
        if (authUser.role === 'super_admin') {
          allowedRefs.push(ref);
        } else if (authUser.nik) {
          const u = await getUmkmById(ref.umkmId);
          if (u && u.nikPemilik === authUser.nik) {
            allowedRefs.push(ref);
          }
        }
      }
      await deleteMultipleProduk(allowedRefs);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // ==================== SURAT SKU ROUTES ====================

  app.post('/api/surat', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const isAdmin = authUser.role === 'super_admin';
      const suratData = stripPrototypeKeys((req.body || {}) as Record<string, unknown>) as unknown as LayananSurat;

      if (!suratData.id || !suratData.nomorSurat || !suratData.nikPemohon) {
        res.status(400).json({ error: 'Data pengajuan surat tidak lengkap.' });
        return;
      }

      if (!isAdmin) {
        if (!authUser.nik || suratData.nikPemohon !== authUser.nik) {
          res.status(403).json({ error: 'Anda hanya dapat mengajukan surat untuk NIK Anda sendiri.' });
          return;
        }
        const existing = await getSuratById(suratData.id);
        if (existing && existing.nikPemohon !== authUser.nik) {
          res.status(403).json({ error: 'Akses ditolak.' });
          return;
        }
        suratData.status = 'Menunggu Persetujuan';
      }

      const saved = await upsertSurat(suratData);
      res.json({ surat: saved });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/surat/:id/status', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const status = req.body?.status;
      if (status !== 'Disetujui' && status !== 'Ditolak') {
        res.status(400).json({ error: 'Status surat tidak valid.' });
        return;
      }
      await updateSuratStatus(String(req.params.id), status);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/surat/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const id = String(req.params.id);
      if (authUser.role !== 'super_admin') {
        const existing = await getSuratById(id);
        if (!existing || !authUser.nik || existing.nikPemohon !== authUser.nik) {
          res.status(403).json({ error: 'Akses ditolak.' });
          return;
        }
      }
      await deleteSurat(id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/surat/bulk-delete', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
      const allowedIds: string[] = [];

      for (const id of ids) {
        if (authUser.role === 'super_admin') {
          allowedIds.push(id);
        } else if (authUser.nik) {
          const existing = await getSuratById(id);
          if (existing && existing.nikPemohon === authUser.nik) {
            allowedIds.push(id);
          }
        }
      }
      await deleteMultipleSurat(allowedIds);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // ==================== PENGADUAN ROUTES ====================

  app.post('/api/pengaduan', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const isAdmin = authUser.role === 'super_admin';
      const pgdData = stripPrototypeKeys((req.body || {}) as Record<string, unknown>) as unknown as PengaduanWarga;

      if (!pgdData.id || !pgdData.judul || !pgdData.nikPelapor) {
        res.status(400).json({ error: 'Data pengaduan tidak lengkap.' });
        return;
      }

      if (!isAdmin) {
        if (!authUser.nik || pgdData.nikPelapor !== authUser.nik) {
          res.status(403).json({ error: 'Anda hanya dapat mengelola pengaduan atas nama NIK Anda sendiri.' });
          return;
        }
        const existing = await getPengaduanById(pgdData.id);
        if (existing && existing.nikPelapor !== authUser.nik) {
          res.status(403).json({ error: 'Akses ditolak.' });
          return;
        }
      }

      const saved = await upsertPengaduan(pgdData);
      res.json({ pengaduan: saved });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/pengaduan/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const id = String(req.params.id);
      if (authUser.role !== 'super_admin') {
        const existing = await getPengaduanById(id);
        if (!existing || !authUser.nik || existing.nikPelapor !== authUser.nik) {
          res.status(403).json({ error: 'Akses ditolak.' });
          return;
        }
      }
      await deletePengaduan(id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/pengaduan/bulk-delete', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
      const allowedIds: string[] = [];

      for (const id of ids) {
        if (authUser.role === 'super_admin') {
          allowedIds.push(id);
        } else if (authUser.nik) {
          const existing = await getPengaduanById(id);
          if (existing && existing.nikPelapor === authUser.nik) {
            allowedIds.push(id);
          }
        }
      }
      await deleteMultiplePengaduan(allowedIds);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // ==================== ORDERS & SETTINGS ROUTES ====================

  app.post('/api/orders', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const authUser = req.authUser!;
      const orderData = stripPrototypeKeys((req.body || {}) as Record<string, unknown>) as unknown as PesananProduk;
      if (!orderData.id || !orderData.nomorPesanan || !Array.isArray(orderData.items) || orderData.items.length === 0) {
        res.status(400).json({ error: 'Data pesanan tidak lengkap.' });
        return;
      }
      if (authUser.nik) {
        orderData.nikPembeli = authUser.nik;
      }
      const saved = await createOrder(orderData);
      res.status(201).json({ order: saved });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/settings/kop-surat', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const cfg = stripPrototypeKeys((req.body || {}) as Record<string, unknown>) as unknown as KopSuratConfig;
      if (!cfg.desa || !cfg.namaPejabat) {
        res.status(400).json({ error: 'Konfigurasi kop surat tidak lengkap.' });
        return;
      }
      const saved = await saveKopSurat(cfg);
      res.json({ kopSurat: saved });
    } catch (err) {
      next(err);
    }
  });

  // Ensure unknown /api/* routes always return structured JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // ==================== STATIC / VITE MIDDLEWARE ====================

  if (IS_DEV) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output tidak ditemukan.');
      }
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const msg = err instanceof Error ? err.message : 'Terjadi kesalahan pada server.';
    console.error('[API Error]', msg);
    if (!res.headersSent) {
      res.status(500).json({ error: msg });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SI-WARGA Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server Startup Error]', err);
  process.exit(1);
});
