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
  CreditCard,
  X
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

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
  availableUsers: User[];
  onRegisterUser?: (user: User) => void;
  wargaList: Warga[];
  checkoutNotice?: string | null;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  availableUsers,
  onRegisterUser,
  wargaList,
  checkoutNotice,
}) => {
  // Mode: 'login' | 'register'
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Form Input
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Form Registrasi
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

  if (!isOpen) return null;

  // Quick fill helper
  const handleQuickFill = (targetEmail: string, targetPass: string) => {
    setEmail(targetEmail);
    setPassword(targetPass);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetEmail = email.trim().toLowerCase();
    const targetPassword = password;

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
      setSuccessMessage(`Login berhasil! Selamat datang, ${matchedUser.name}`);

      setTimeout(() => {
        onLoginSuccess(sanitizeUserForStorage(matchedUser));
        onClose();
      }, 400);
    } catch {
      setIsLoading(false);
      setErrorMessage('Terjadi kesalahan saat memverifikasi akun.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!regNama.trim()) {
      setErrorMessage('Silakan masukkan nama lengkap Anda.');
      return;
    }
    if (!regEmail.trim() || !regEmail.includes('@')) {
      setErrorMessage('Silakan masukkan alamat Gmail yang valid.');
      return;
    }
    if (!regPassword || regPassword.length < 6) {
      setErrorMessage('Password minimal 6 karakter.');
      return;
    }

    const cleanNik = regNik.replace(/\D/g, '');
    if (cleanNik && cleanNik.length !== 16) {
      setErrorMessage('Nomor NIK harus 16 digit jika diisi.');
      return;
    }

    setIsLoading(true);

    try {
      const existingUser = availableUsers.find(
        (u) => u.email.toLowerCase() === regEmail.trim().toLowerCase()
      );

      if (existingUser) {
        setIsLoading(false);
        setErrorMessage('Alamat Gmail ini sudah terdaftar. Silakan langsung login.');
        return;
      }

      const existingNik = cleanNik && availableUsers.find((u) => u.nik === cleanNik);
      if (existingNik) {
        setIsLoading(false);
        setErrorMessage('NIK ini sudah memiliki akun terdaftar.');
        return;
      }

      const matchedWarga = cleanNik ? wargaList.find((w) => w.nik === cleanNik) : undefined;
      const passwordHash = await hashPasswordAsync(regPassword);

      const newUser: User = {
        id: `usr_${Date.now()}`,
        name: regNama.trim(),
        email: regEmail.trim().toLowerCase(),
        passwordHash,
        role: 'warga',
        phone: regPhone.trim() || '081234567890',
        nik: cleanNik || undefined,
        avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(regNama.trim())}`,
        jabatan: matchedWarga ? `Warga ${matchedWarga.dusun}` : 'Pengunjung Terdaftar Sukamaju',
        rw: matchedWarga ? matchedWarga.rw : '01',
        rt: matchedWarga ? matchedWarga.rt : '01',
      };

      if (onRegisterUser) {
        onRegisterUser(newUser);
      }

      setIsLoading(false);
      setSuccessMessage('Registrasi berhasil! Anda langsung dialihkan.');

      setTimeout(() => {
        onLoginSuccess(sanitizeUserForStorage(newUser));
        onClose();
      }, 400);
    } catch {
      setIsLoading(false);
      setErrorMessage('Gagal membuat akun baru. Silakan coba lagi.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <Building2 size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {isRegisterMode ? 'Buat Akun Baru' : 'Masuk ke Layanan Desa'}
              </h2>
              <p className="text-[11px] text-slate-500">
                SI-WARGA & UMKM Desa Digital Sukamaju
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
            title="Tutup Modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          
          {/* Checkout Notice if triggered by Buy Now / Checkout */}
          {checkoutNotice && (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 text-xs text-amber-950 flex items-center gap-2.5">
              <CreditCard size={18} className="text-amber-600 shrink-0" />
              <div className="text-[11px] font-semibold leading-relaxed">
                {checkoutNotice}
              </div>
            </div>
          )}

          {/* Mode Switcher Tabs */}
          <div className="flex p-1 bg-slate-100 rounded-2xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(false);
                setErrorMessage(null);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                !isRegisterMode ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(true);
                setErrorMessage(null);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                isRegisterMode ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buat Akun Baru
            </button>
          </div>

          {/* Feedback Banners */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-medium animate-shake">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 font-bold animate-fadeIn">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* FORM LOGIN TERPADU (ADMIN & WARGA) */}
          {!isRegisterMode ? (
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] text-emerald-900 flex items-center gap-2">
                <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Masuk dengan Gmail atau NIK terdaftar. Akses akun terdeteksi otomatis.</span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Alamat Gmail atau NIK Terdaftar *
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@gmail.com atau NIK 16 digit"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Password Akun *
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition shadow-sm shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-50"
              >
                <span>{isLoading ? 'Memverifikasi...' : 'Masuk Sekarang'}</span>
                <ArrowRight size={14} />
              </button>

              <p className="text-[10px] text-slate-400 text-center pt-1 leading-relaxed">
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
            /* FORM REGISTRASI */
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={regNama}
                  onChange={(e) => setRegNama(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    NIK (Opsional)
                  </label>
                  <input
                    type="text"
                    value={regNik}
                    onChange={(e) => setRegNik(e.target.value)}
                    placeholder="3201xxxxxxxxxxxx"
                    maxLength={16}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    No. WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Alamat Gmail *
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Password Akun *
                </label>
                <div className="relative">
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3 pr-9 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition shadow-sm shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-50"
              >
                <span>{isLoading ? 'Mendaftarkan...' : 'Buat Akun Baru'}</span>
                <ArrowRight size={14} />
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};
