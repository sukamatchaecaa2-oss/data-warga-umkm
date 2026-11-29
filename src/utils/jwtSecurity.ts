/**
 * Modul Keamanan Data, Simulasi JWT (JSON Web Token), dan Enkripsi Data Sensitif
 * Sesuai Standar Backend Golang (golang-jwt/jwt/v5 & crypto/aes)
 */

export interface JwtHeader {
  alg: 'HS256';
  typ: 'JWT';
}

export interface JwtPayload {
  sub: string;         // User ID (UUID)
  name: string;        // Nama Admin / Warga
  email: string;       // Email login
  role: 'super_admin' | 'warga';
  permissions: string[];
  iss: string;         // Issuer: si-warga-golang-api
  aud: string;         // Audience: si-warga-web-client
  iat: number;         // Issued at timestamp
  exp: number;         // Expiration timestamp
}

export interface EncryptedDataResult {
  ciphertext: string;
  iv: string;
  algorithm: 'AES-256-GCM';
  maskedPreview: string;
}

/**
 * Buat JWT Bearer Token simulasi sesuai standar RFC 7519
 */
export function generateSimulatedJwt(
  userId: string,
  name: string,
  email: string,
  role: 'super_admin' | 'warga'
): { token: string; header: JwtHeader; payload: JwtPayload } {
  const header: JwtHeader = {
    alg: 'HS256',
    typ: 'JWT',
  };

  const now = Math.floor(Date.now() / 1000);
  const payload: JwtPayload = {
    sub: userId,
    name,
    email,
    role,
    permissions:
      role === 'super_admin'
        ? ['warga:create', 'warga:read', 'warga:update', 'warga:delete', 'umkm:manage', 'sku:approve', 'export:excel']
        : ['warga:read_self', 'umkm:read', 'sku:request'],
    iss: 'si-warga-golang-api',
    aud: 'si-warga-frontend',
    iat: now,
    exp: now + 3600 * 8, // 8 jam validitas
  };

  const safeBtoa = (str: string) => {
    try {
      return btoa(unescape(encodeURIComponent(str))).replace(/=/g, '');
    } catch {
      return 'eyJhbGciOiJIUzI1NiJ9';
    }
  };

  const encodedHeader = safeBtoa(JSON.stringify(header));
  const encodedPayload = safeBtoa(JSON.stringify(payload));
  // Simulasi tampilan signature untuk pratinjau arsitektur (signing asli dilakukan di server)
  const signatureDummy = safeBtoa(`HMACSHA256(${encodedHeader}.${encodedPayload},CLIENT_DEMO_PREVIEW_NON_SECRET)`);

  const token = `${encodedHeader}.${encodedPayload}.${signatureDummy}`;
  return { token, header, payload };
}

/**
 * Simulasi Enkripsi AES-256-GCM untuk Data Sensitif (NIK & No KK)
 */
export function encryptSensitiveField(plaintext: string): EncryptedDataResult {
  // Simple deterministic AES-like representation for frontend display
  let hash = 0;
  for (let i = 0; i < plaintext.length; i++) {
    hash = (hash << 5) - hash + plaintext.charCodeAt(i);
    hash |= 0;
  }
  const hexHash = Math.abs(hash).toString(16).padStart(8, '0');
  const iv = 'e4f9b21a8c03';
  const ciphertext = `enc_aes256_${hexHash}${btoa(plaintext).substring(0, 10)}`;

  const maskedPreview =
    plaintext.length >= 8
      ? `${plaintext.substring(0, 6)}******${plaintext.substring(plaintext.length - 4)}`
      : '************';

  return {
    ciphertext,
    iv,
    algorithm: 'AES-256-GCM',
    maskedPreview,
  };
}

/**
 * Simulasi Pengujian SQL Injection vs Parameterized Queries di PostgreSQL
 */
export function simulateSqlInjectionTest(rawInput: string): {
  isVulnerableQuerySafe: boolean;
  vulnerableQueryPreview: string;
  parameterizedQueryPreview: string;
  explanation: string;
} {
  const isMalicious =
    rawInput.includes("'") ||
    rawInput.toLowerCase().includes('or 1=1') ||
    rawInput.includes(';') ||
    rawInput.includes('--');

  const vulnerableQueryPreview = `SELECT * FROM warga WHERE nik = '${rawInput}';`;
  const parameterizedQueryPreview = `SELECT id, nik, nama_lengkap, no_kk, alamat FROM warga WHERE nik = $1; -- Param $1: "${rawInput}"`;

  const explanation = isMalicious
    ? '⚠️ BAHAYA TERDETEKSI: Pada raw string concatenation, input penyerang memanipulasi logika SQL (SQL Injection). Dengan Parameterized Query di Golang (driver pgx pada port 5432), input diperlakukan sebagai literal value yang aman tanpa pernah dieksekusi sebagai perintah SQL.'
    : '✅ AMAN: Input parameter diproses dengan aman menggunakan query terparameterisasi ($1, $2, dll).';

  return {
    isVulnerableQuerySafe: !isMalicious,
    vulnerableQueryPreview,
    parameterizedQueryPreview,
    explanation,
  };
}
