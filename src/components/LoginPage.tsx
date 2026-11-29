import React, { useState } from 'react';
import { 
  Building2, 
  Lock, 
  Mail, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle,
  ShieldCheck,
  User as UserIcon,
  CreditCard,
  Phone,
  MapPin,
  Zap
} from 'lucide-react';
import { User, Warga } from '../types';
import {
  clearFailedLogin,
  getLockoutRemainingSeconds,
  hashPasswordAsync,
  recordFailedLogin,
  sanitizeUserForStorage,
  verifyPasswordAsync,
} from '../utils/security';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
  availableUsers: User[];
  onRegisterUser?: (user: User) => void;
  wargaList: Warga[];
  onBackToLanding?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  availableUsers,
  onRegisterUser,
  wargaList,
  onBackToLanding,
}) => {
  // Mode: 'login' | 'register'
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Form Input Gmail / NIK & Password (terpadu untuk Admin & Warga)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Form Registrasi Warga Baru (jika belum punya akun)
  const [regNama, setRegNama] = useState('');
  const [regNik, setRegNik] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Feedback State
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Quick fill helper (langsung isi form)
  const handleQuickFill = (targetEmail: string, targetPass: string) => {
    setEmail(targetEmail);
    setPassword(targetPass);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  // Handle Submit Login
  const handleLoginSubmit = async (e?: React.FormEvent, customEmail?: string, customPass?: string) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetEmail = (customEmail !== undefined ? customEmail : email).trim().toLowerCase();
    const targetPassword = customPass !== undefined ? customPass : password;

    if (!targetEmail) {
      setErrorMessage('Silakan masukkan alamat Gmail atau NIK Anda.');
      return;
    }
    if (!targetPassword) {
      setErrorMessage('Silakan masukkan password akun Anda.');
      return;
    }

    const lockedSec = getLockoutRemainingSeconds(targetEmail);
    if (lockedSec > 0) {
      setErrorMessage(`Terlalu banyak percobaan login gagal. Coba lagi dalam ${lockedSec} detik.`);
      return;
    }

    setIsLoading(true);

    try {
      const matchedUser = availableUsers.find(
        (u) =>
          u.email.toLowerCase() === targetEmail ||
          u.secondaryEmail?.toLowerCase() === targetEmail ||
          (u.nik && u.nik === targetEmail)
      );

      if (!matchedUser) {
        recordFailedLogin(targetEmail);
        setIsLoading(false);
        setErrorMessage('Email/NIK atau password yang Anda masukkan salah.');
        return;
      }

      const isValid = await verifyPasswordAsync(targetPassword, matchedUser);
      if (!isValid) {
        const lockSec = recordFailedLogin(targetEmail);
        setIsLoading(false);
        setErrorMessage(
          lockSec > 0
            ? `Terlalu banyak percobaan gagal. Akun dikunci sementara selama ${lockSec} detik.`
            : 'Email/NIK atau password yang Anda masukkan salah.'
        );
        return;
      }

      clearFailedLogin(targetEmail);
      setIsLoading(false);
      onLoginSuccess(sanitizeUserForStorage(matchedUser));
    } catch {
      setIsLoading(false);
      setErrorMessage('Terjadi kesalahan saat memverifikasi akun.');
    }
  };

  // Handle Registrasi Akun Baru
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanNik = regNik.replace(/\D/g, '');

    if (!cleanEmail.includes('@')) {
      setErrorMessage('Mohon masukkan alamat Gmail yang valid.');
      return;
    }
    if (cleanNik.length !== 16) {
      setErrorMessage('Nomor NIK harus 16 digit.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMessage('Password minimal 6 karakter.');
      return;
    }

    const existing = availableUsers.find(
      (u) => u.email.toLowerCase() === cleanEmail || (cleanNik && u.nik === cleanNik)
    );
    if (existing) {
      setErrorMessage('Alamat Gmail atau NIK ini sudah terdaftar. Silakan langsung login.');
      return;
    }

    const matchedWarga = wargaList.find((w) => w.nik === cleanNik);
    const passwordHash = await hashPasswordAsync(regPassword);

    const newUser: User = {
      id: `usr_${Date.now()}`,
      name: regNama.trim() || matchedWarga?.namaLengkap || 'Warga Desa',
      email: cleanEmail,
      passwordHash,
      role: 'warga',
      nik: cleanNik,
      phone: regPhone.trim() || matchedWarga?.noHp || '081234567890',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      jabatan: 'Warga Mandiri',
      alamatKantor: matchedWarga ? `${matchedWarga.alamat}, RT ${matchedWarga.rt} / RW ${matchedWarga.rw}` : 'Desa Sukamaju',
      rw: matchedWarga?.rw || '01',
      rt: matchedWarga?.rt || '01',
    };

    if (onRegisterUser) {
      onRegisterUser(newUser);
    }

    setSuccessMessage('Pendaftaran berhasil! Silakan login dengan Gmail/NIK dan Password Anda.');
    setEmail(cleanEmail);
    setPassword('');
    setIsRegisterMode(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/40 to-teal-50/50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 font-sans select-none relative overflow-hidden">
      {/* Ambient Background Glow (Pointer-Events None) */}
      <div className="pointer-events-none absolute -top-28 -left-28 w-96 h-96 rounded-full bg-emerald-300/20 blur-3xl animate-aurora" />
      <div className="pointer-events-none absolute -bottom-28 -right-28 w-96 h-96 rounded-full bg-teal-300/20 blur-3xl animate-aurora" style={{ animationDelay: '2.5s' }} />

      {/* Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-20 animate-fade-in-slide-up">
        {onBackToLanding && (
          <div className="mb-5 flex justify-center">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-emerald-800 border border-slate-200 text-xs font-semibold shadow-2xs btn-interactive cursor-pointer group"
            >
              <ArrowRight size={13} className="rotate-180 group-hover:-translate-x-0.5 transition-transform" />
              <span>Kembali ke Toko &amp; Katalog UMKM</span>
            </button>
          </div>
        )}

        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-600 text-white shadow-md mb-4 hover:scale-105 transition-transform duration-300">
          <Building2 size={28} />
        </div>
        
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          SI-WARGA &amp; UMKM
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-500 font-medium">
          {isRegisterMode 
            ? 'Buat Akun Baru Layanan Desa Sukamaju' 
            : 'Sistem Informasi Kependudukan & UMKM Desa Sukamaju'}
        </p>
      </div>

      {/* ================= 4. KOTAK CARD FORM LOGIN (CLEAN, MODERN, SIMPLE) ================= */}
      <div className="mt-5 sm:mx-auto sm:w-full sm:max-w-md relative z-20 animate-pop-in">
        
        {/* Card Box Modern */}
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xl shadow-emerald-950/5 relative overflow-hidden">
          <div className="py-7 px-6 sm:px-8 space-y-4">

            {/* Mode Switcher Tabs (Masuk vs Daftar) */}
            <div className="p-1 rounded-2xl bg-slate-100 border border-slate-200 flex gap-1 relative">
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(false);
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
                  !isRegisterMode
                    ? 'bg-white text-emerald-800 shadow-xs border border-emerald-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Lock size={13} className={!isRegisterMode ? 'text-emerald-600' : 'text-slate-400'} />
                <span>Masuk Akun</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(true);
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
                  isRegisterMode
                    ? 'bg-white text-emerald-800 shadow-xs border border-emerald-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserIcon size={13} className={isRegisterMode ? 'text-emerald-600' : 'text-slate-400'} />
                <span>Buat Akun Baru</span>
              </button>
            </div>

            {/* Pesan Error */}
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 font-medium animate-fadeIn">
                <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Pesan Sukses */}
            {successMessage && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5 font-semibold animate-fadeIn">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* ================= FORM LOGIN TERPADU ================= */}
            {!isRegisterMode ? (
              <form onSubmit={(e) => handleLoginSubmit(e)} className="space-y-3.5">
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] text-emerald-900 flex items-center gap-2">
                  <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
                  <span>Masuk dengan Gmail atau NIK terdaftar. Akses akun terdeteksi otomatis.</span>
                </div>

                {/* Input Gmail atau NIK */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Gmail atau NIK Terdaftar
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-emerald-600 transition-colors">
                      <Mail size={16} />
                    </div>
                    <input
                      type="text"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@gmail.com atau NIK 16 digit"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition font-medium"
                    />
                  </div>
                </div>

                {/* Input Password */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Password Akun
                    </label>
                  </div>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-emerald-600 transition-colors">
                      <Lock size={16} />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password Anda"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Tombol Masuk yang Bagus, Simpel & Elegan */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/25 btn-shine-sweep btn-interactive flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-3 group"
                >
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Memverifikasi Akun...</span>
                    </div>
                  ) : (
                    <>
                      <span>Masuk ke Sistem</span>
                      <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                    </>
                  )}
                </button>

                <p className="text-[11px] text-slate-400 text-center pt-1 leading-relaxed">
                  Demo:{' '}
                  <button
                    type="button"
                    onClick={() => handleQuickFill('admin.desa.sukamaju@gmail.com', 'admin123')}
                    className="text-slate-600 hover:text-emerald-700 underline font-mono cursor-pointer"
                  >
                    admin.desa.sukamaju@gmail.com
                  </button>{' '}
                  (admin123) •{' '}
                  <button
                    type="button"
                    onClick={() => handleQuickFill('ahmad.fauzi@gmail.com', 'warga123')}
                    className="text-slate-600 hover:text-emerald-700 underline font-mono cursor-pointer"
                  >
                    ahmad.fauzi@gmail.com
                  </button>{' '}
                  (warga123)
                </p>
              </form>
            ) : (
              /* ================= FORM DAFTAR WARGA BARU ================= */
              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lengkap *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <UserIcon size={16} />
                    </div>
                    <input
                      type="text"
                      required
                      value={regNama}
                      onChange={(e) => setRegNama(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    NIK (16 Digit) *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <CreditCard size={16} />
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={regNik}
                      onChange={(e) => setRegNik(e.target.value.replace(/\D/g, ''))}
                      placeholder="320101xxxxxxxxxx"
                      className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Gmail *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail size={16} />
                    </div>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="budi.santoso@gmail.com"
                      className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    No. WhatsApp / HP
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Phone size={16} />
                    </div>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Buat Password *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock size={16} />
                    </div>
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full pl-10 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showRegPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 btn-shine-sweep btn-interactive flex items-center justify-center gap-2 cursor-pointer mt-3 group"
                >
                  <span>Buat Akun Baru</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
              </form>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

