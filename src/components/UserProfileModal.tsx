import React, { useState, useEffect, useRef } from 'react';
import {
  User as UserIcon,
  Phone,
  ShieldCheck,
  Clock,
  CheckCircle2,
  X,
  LogOut,
  Calendar,
  MapPin,
  Briefcase,
  Award,
  CreditCard,
  Save,
  Mail,
  Lock,
  Building2,
  Laptop,
  Check,
  AlertCircle,
  Camera,
  Upload,
  RotateCcw,
  Link2,
  ArrowRightLeft,
} from 'lucide-react';
import { User, JenisKelamin } from '../types';
import { sanitizeSafeImageUrl } from '../utils/security';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onSaveUser: (
    updatedUser: User,
    passwordChange?: { currentPassword: string; newPassword: string }
  ) => Promise<void> | void;
  onLogout?: () => void;
  onSwitchUser?: (user: User) => void;
  availableUsers?: User[];
}

const DEFAULT_ADMIN_AVATAR = '/src/assets/images/avatar_ketua_rw_1790656770155.jpg';
const DEFAULT_WARGA_AVATAR =
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80';

const resizeAvatarImage = (file: File, maxSize = 400): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
};

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSaveUser,
  onLogout,
  onSwitchUser,
  availableUsers = [],
}) => {
  const isAdmin = currentUser.role === 'super_admin';
  const isWarga = currentUser.role === 'warga';
  const fallbackAvatar = isAdmin ? DEFAULT_ADMIN_AVATAR : DEFAULT_WARGA_AVATAR;

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<'pribadi' | 'kontak' | 'keamanan' | 'aktivitas' | 'izin'>('pribadi');

  // Form states initialized dynamically based on currentUser
  const [avatarUrl, setAvatarUrl] = useState('');
  const [showAvatarUrlInput, setShowAvatarUrlInput] = useState(false);
  const [avatarUrlDraft, setAvatarUrlDraft] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [gelarAkademik, setGelarAkademik] = useState('');
  const [nip, setNip] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<JenisKelamin>('L');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [statusKepegawaian, setStatusKepegawaian] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [alamatKantor, setAlamatKantor] = useState('');
  const [rw, setRw] = useState('');
  const [rt, setRt] = useState('');
  const [jabatan, setJabatan] = useState('');

  // Keamanan State
  const [passwordLama, setPasswordLama] = useState('');
  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('');
  const [is2FaEnabled, setIs2FaEnabled] = useState(true);

  // Feedback State
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const lastOpenedUserIdRef = useRef<string | null>(null);

  // Synchronize internal state when modal opens or active user changes
  useEffect(() => {
    if (!isOpen || !currentUser) return;

    setAvatarUrl(currentUser.avatarUrl || fallbackAvatar);
    setAvatarUrlDraft(currentUser.avatarUrl || '');
    setNamaLengkap(currentUser.name || '');
    setGelarAkademik(currentUser.gelarAkademik || (isAdmin ? 'M.Si' : ''));
    setNip(currentUser.nip || (isAdmin ? 'NIP-003-37332700' : ''));
    setJenisKelamin(currentUser.jenisKelamin || 'L');
    setTempatLahir(currentUser.tempatLahir || (isWarga ? 'Bogor' : 'Bandung'));
    setTanggalLahir(currentUser.tanggalLahir || (isWarga ? '1988-04-12' : '1975-08-15'));
    setStatusKepegawaian(currentUser.statusKepegawaian || (isWarga ? 'Wiraswasta' : 'PNS'));
    setPhone(currentUser.phone || (isWarga ? '0813-7788-9900' : '0812-3456-7890'));
    setEmail(currentUser.email || (isWarga ? 'ahmad.fauzi@gmail.com' : 'kades@sukamaju.desa.id'));
    setAlamatKantor(
      currentUser.alamatKantor ||
        (isAdmin ? 'Kantor Balai Desa Sukamaju, Jl. Raya Sukamaju No. 12' : 'Desa Sukamaju, Kec. Cilaku')
    );
    setRw(currentUser.rw || '01');
    setRt(currentUser.rt || '02');
    setJabatan(currentUser.jabatan || (isWarga ? 'Warga & Pelaku UMKM' : 'Admin Desa & Ketua RW 01'));

    if (lastOpenedUserIdRef.current !== currentUser.id) {
      setActiveTab('pribadi');
      lastOpenedUserIdRef.current = currentUser.id;
    }

    setErrorMessage(null);
    setShowAvatarUrlInput(false);
  }, [isOpen, currentUser, isAdmin, isWarga, fallbackAvatar]);

  useEffect(() => {
    if (!isOpen) {
      lastOpenedUserIdRef.current = null;
      setSaveSuccessMessage(null);
      setErrorMessage(null);
      setPasswordLama('');
      setPasswordBaru('');
      setKonfirmasiPassword('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setErrorMessage(null);
    setSaveSuccessMessage(msg);
    setTimeout(() => {
      setSaveSuccessMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const buildUpdatedUser = (overrides: Partial<User> = {}): User => ({
    ...currentUser,
    avatarUrl: avatarUrl || fallbackAvatar,
    name: namaLengkap.trim() || currentUser.name,
    gelarAkademik: gelarAkademik.trim(),
    nip: nip.trim(),
    jenisKelamin,
    tempatLahir: tempatLahir.trim(),
    tanggalLahir,
    statusKepegawaian: statusKepegawaian.trim(),
    phone: phone.trim(),
    email: email.trim(),
    alamatKantor: alamatKantor.trim(),
    rw: rw.trim(),
    rt: rt.trim(),
    jabatan: jabatan.trim(),
    ...overrides,
  });

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!namaLengkap.trim()) {
      setErrorMessage('Nama lengkap tidak boleh kosong.');
      return;
    }
    try {
      const updatedUser = buildUpdatedUser();
      await onSaveUser(updatedUser);
      showToast('Profil pengguna berhasil diperbarui!');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }

    try {
      const compressedDataUrl = await resizeAvatarImage(file, 400);
      setAvatarUrl(compressedDataUrl);
      setAvatarUrlDraft(compressedDataUrl);
      await onSaveUser(buildUpdatedUser({ avatarUrl: compressedDataUrl }));
      showToast('Foto profil berhasil diperbarui!');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal memproses foto profil.');
    }
  };

  const handleApplyAvatarUrl = async () => {
    const safeUrl = sanitizeSafeImageUrl(avatarUrlDraft, '');
    if (!safeUrl) {
      setErrorMessage('Masukkan URL gambar HTTP/HTTPS yang valid.');
      return;
    }
    try {
      setAvatarUrl(safeUrl);
      setAvatarUrlDraft(safeUrl);
      setShowAvatarUrlInput(false);
      await onSaveUser(buildUpdatedUser({ avatarUrl: safeUrl }));
      showToast('Foto profil berhasil diperbarui!');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal memperbarui foto profil.');
    }
  };

  const handleResetAvatar = async () => {
    try {
      setAvatarUrl(fallbackAvatar);
      setAvatarUrlDraft('');
      setShowAvatarUrlInput(false);
      await onSaveUser(buildUpdatedUser({ avatarUrl: fallbackAvatar }));
      showToast('Foto profil dikembalikan ke bawaan.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal mereset foto profil.');
    }
  };

  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const hasPasswordChange = passwordLama || passwordBaru || konfirmasiPassword;
    if (hasPasswordChange) {
      if (!passwordLama) {
        setErrorMessage('Masukkan kata sandi saat ini terlebih dahulu.');
        return;
      }
      if (passwordBaru.length < 6) {
        setErrorMessage('Kata sandi baru minimal 6 karakter.');
        return;
      }
      if (passwordBaru !== konfirmasiPassword) {
        setErrorMessage('Konfirmasi kata sandi baru tidak cocok.');
        return;
      }
      try {
        await onSaveUser(buildUpdatedUser(), {
          currentPassword: passwordLama,
          newPassword: passwordBaru,
        });
        setPasswordLama('');
        setPasswordBaru('');
        setKonfirmasiPassword('');
        showToast('Kata sandi & pengaturan keamanan berhasil diperbarui!');
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Kata sandi saat ini tidak sesuai.');
      }
      return;
    }

    showToast('Pengaturan keamanan akun berhasil disimpan!');
  };

  const getRoleDetails = () => {
    if (isAdmin) {
      return {
        label: 'Admin Desa',
        badgeClass: 'bg-emerald-600 text-white',
      };
    }
    return {
      label: 'Warga / UMKM',
      badgeClass: 'bg-blue-600 text-white',
    };
  };

  const roleInfo = getRoleDetails();

  const navItems: {
    id: 'pribadi' | 'kontak' | 'keamanan' | 'aktivitas' | 'izin';
    label: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'pribadi',
      label: 'Informasi Pribadi',
      subtitle: 'Foto profil, identitas diri, dan wilayah',
      icon: <UserIcon size={15} />,
    },
    {
      id: 'kontak',
      label: 'Kontak & Alamat',
      subtitle: 'Nomor WhatsApp, email, dan alamat lengkap',
      icon: <Phone size={15} />,
    },
    {
      id: 'keamanan',
      label: 'Akun & Keamanan',
      subtitle: 'Kata sandi, verifikasi 2 langkah, dan sesi aktif',
      icon: <ShieldCheck size={15} />,
    },
    {
      id: 'aktivitas',
      label: 'Riwayat Aktivitas',
      subtitle: 'Catatan aktivitas terbaru pada sistem desa',
      icon: <Clock size={15} />,
    },
    {
      id: 'izin',
      label: 'Izin & Hak Akses',
      subtitle: `Daftar hak akses akun (${roleInfo.label})`,
      icon: <CheckCircle2 size={15} />,
    },
  ];

  const currentNav = navItems.find((item) => item.id === activeTab) || navItems[0];
  const displayAvatar = avatarUrl || fallbackAvatar;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 select-none animate-fadeIn">
      {/* Hidden shared file input for avatar upload */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarFileChange}
      />

      {/* Clean Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Main Modal Container */}
      <div
        className="relative bg-white w-full max-w-4xl rounded-2xl md:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col md:flex-row h-[90vh] sm:h-[84vh] max-h-[720px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Floating Toast Notification */}
        {saveSuccessMessage && (
          <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold whitespace-nowrap animate-fadeIn">
            <CheckCircle2 size={15} />
            <span>{saveSuccessMessage}</span>
          </div>
        )}

        {/* ================= LEFT SIDEBAR (Overview & Navigation) ================= */}
        <aside className="w-full md:w-72 bg-slate-50/90 border-b md:border-b-0 md:border-r border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-y-auto shrink-0 max-h-[38vh] md:max-h-none">
          <div className="space-y-4">
            {/* Profile Overview Card */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative shrink-0 group">
                  <img
                    src={displayAvatar}
                    alt={namaLengkap}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = fallbackAvatar;
                    }}
                    className="w-14 h-14 rounded-full object-cover border-2 border-emerald-100 shadow-2xs bg-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white border-2 border-white flex items-center justify-center shadow-sm transition cursor-pointer"
                    title="Ubah Foto Profil"
                  >
                    <Camera size={11} />
                  </button>
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-slate-900 leading-snug truncate" title={namaLengkap}>
                    {namaLengkap || 'Pengguna'}
                  </h2>
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${roleInfo.badgeClass}`}>
                      {roleInfo.label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-400">Wilayah</span>
                <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-[140px]">
                  {isAdmin ? `RW ${rw || '01'} / RT ${rt || '02'}` : `RT ${rt || '02'} / RW ${rw || '01'}`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (onLogout) {
                    onClose();
                    onLogout();
                  }
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs font-bold rounded-xl border border-slate-200 hover:border-rose-200 transition cursor-pointer"
              >
                <LogOut size={13} />
                <span>Keluar (Logout)</span>
              </button>
            </div>

            {/* Navigation Tabs */}
            <nav className="space-y-1">
              <div className="px-2 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Pengaturan Profil
              </div>
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setErrorMessage(null);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer text-left ${
                      isActive
                        ? 'bg-white text-emerald-900 shadow-2xs border border-emerald-200/80'
                        : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition ${
                        isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200/60 text-slate-500'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Account Switcher */}
          {availableUsers.length > 1 && onSwitchUser && (
            <div className="pt-3 border-t border-slate-200/80">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <ArrowRightLeft size={11} />
                  <span>Ganti Akun</span>
                </span>
                <span className="text-[9px] text-emerald-600 font-semibold normal-case">Terproteksi</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {availableUsers.map((u) => {
                  const isSelected = u.id === currentUser.id;
                  const isDifferentRole = u.role !== currentUser.role;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onSwitchUser(u)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-bold transition text-center truncate cursor-pointer ${
                        isSelected
                          ? 'bg-slate-800 text-white'
                          : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                      title={
                        isDifferentRole
                          ? `Akun ${u.name} memiliki peran berbeda. Diperlukan login ulang.`
                          : `Buka profil ${u.name}`
                      }
                    >
                      {u.name.split(' ')[0]} {isDifferentRole ? '🔒' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>

        {/* ================= RIGHT MAIN CONTENT ================= */}
        <div className="flex-1 flex flex-col min-w-0 bg-white overflow-hidden">
          {/* Clean Non-Truncated Header */}
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white shrink-0">
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {currentNav.label}
              </h1>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {currentNav.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
              title="Tutup Profil"
            >
              <X size={18} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-medium">
                <AlertCircle size={15} className="text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* ================= TAB 1: INFORMASI PRIBADI ================= */}
            {activeTab === 'pribadi' && (
              <form onSubmit={handleSave} className="space-y-5">
                {/* Edit Foto Profil Card */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={displayAvatar}
                        alt={namaLengkap}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = fallbackAvatar;
                        }}
                        className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-sm bg-slate-200 shrink-0"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">Foto Profil Akun</div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Unggah foto JPG/PNG atau gunakan tautan gambar untuk foto profil Anda.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                      >
                        <Upload size={13} />
                        <span>Unggah Foto</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowAvatarUrlInput((prev) => !prev)}
                        className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Link2 size={13} />
                        <span>URL</span>
                      </button>

                      {avatarUrl && avatarUrl !== fallbackAvatar && (
                        <button
                          type="button"
                          onClick={handleResetAvatar}
                          className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 transition cursor-pointer"
                          title="Reset ke foto bawaan"
                        >
                          <RotateCcw size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {showAvatarUrlInput && (
                    <div className="pt-2 border-t border-slate-200/80 flex items-center gap-2">
                      <input
                        type="url"
                        value={avatarUrlDraft}
                        onChange={(e) => setAvatarUrlDraft(e.target.value)}
                        placeholder="https://contoh.com/foto-profil.jpg"
                        className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                      />
                      <button
                        type="button"
                        onClick={handleApplyAvatarUrl}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer shrink-0"
                      >
                        Terapkan
                      </button>
                    </div>
                  )}
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <UserIcon size={13} className="text-emerald-600" />
                      <span>Nama Lengkap (Sesuai KTP)</span>
                    </label>
                    <input
                      type="text"
                      value={namaLengkap}
                      onChange={(e) => setNamaLengkap(e.target.value)}
                      placeholder="Contoh: Drs. H. Mulyadi, M.Si"
                      className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Award size={13} className="text-emerald-600" />
                      <span>Gelar Akademik</span>
                    </label>
                    <input
                      type="text"
                      value={gelarAkademik}
                      onChange={(e) => setGelarAkademik(e.target.value)}
                      placeholder="Contoh: M.Si, S.Sos (Opsional)"
                      className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <CreditCard size={13} className="text-emerald-600" />
                      <span>{isAdmin ? 'NIP / ID Petugas' : 'NIK (16 Digit)'}</span>
                    </label>
                    <input
                      type="text"
                      value={nip}
                      onChange={(e) => setNip(e.target.value)}
                      placeholder={isAdmin ? 'NIP-003-37332700' : '320101xxxxxxxxxx'}
                      className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition font-mono"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <UserIcon size={13} className="text-emerald-600" />
                      <span>Jenis Kelamin</span>
                    </label>
                    <div className="flex items-center gap-6 pt-0.5">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="jenisKelamin"
                          value="L"
                          checked={jenisKelamin === 'L'}
                          onChange={() => setJenisKelamin('L')}
                          className="w-4 h-4 accent-emerald-600"
                        />
                        <span className="text-xs font-semibold text-slate-800">Laki-laki</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="jenisKelamin"
                          value="P"
                          checked={jenisKelamin === 'P'}
                          onChange={() => setJenisKelamin('P')}
                          className="w-4 h-4 accent-emerald-600"
                        />
                        <span className="text-xs font-semibold text-slate-800">Perempuan</span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <MapPin size={13} className="text-emerald-600" />
                      <span>Tempat Lahir</span>
                    </label>
                    <input
                      type="text"
                      value={tempatLahir}
                      onChange={(e) => setTempatLahir(e.target.value)}
                      placeholder="Contoh: Bandung"
                      className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Calendar size={13} className="text-emerald-600" />
                      <span>Tanggal Lahir</span>
                    </label>
                    <input
                      type="date"
                      value={tanggalLahir}
                      onChange={(e) => setTanggalLahir(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Briefcase size={13} className="text-emerald-600" />
                      <span>{isAdmin ? 'Status Kepegawaian' : 'Pekerjaan / Bidang Usaha'}</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(isAdmin
                        ? ['PNS', 'Perangkat RW / Desa', 'Non-PNS / Honorer', 'Tokoh Masyarakat']
                        : ['Wiraswasta', 'Pelaku UMKM', 'Karyawan Swasta', 'Petani / Pedagang']
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusKepegawaian(st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                            statusKepegawaian === st
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* RW & RT */}
                  <div className="sm:col-span-2 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Building2 size={13} className="text-emerald-600" />
                        <span>{isAdmin ? 'Wilayah Kepemimpinan Setempat' : 'Wilayah Domisili Warga'}</span>
                      </span>
                      <span className="text-[11px] text-slate-500">Desa Sukamaju, Cianjur</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Rukun Warga (RW)</label>
                        <input
                          type="text"
                          value={rw}
                          onChange={(e) => setRw(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                          placeholder="01"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Rukun Tetangga (RT)</label>
                        <input
                          type="text"
                          value={rt}
                          onChange={(e) => setRt(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                          placeholder="02"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
                  >
                    <Save size={15} />
                    <span>Simpan Perubahan</span>
                  </button>
                </div>
              </form>
            )}

            {/* ================= TAB 2: KONTAK & ALAMAT ================= */}
            {activeTab === 'kontak' && (
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Phone size={13} className="text-emerald-600" />
                    <span>Nomor Telepon / WhatsApp</span>
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 0812-3456-7890"
                    className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Mail size={13} className="text-emerald-600" />
                    <span>Alamat Email</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@sukamaju.desa.id"
                    className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Building2 size={13} className="text-emerald-600" />
                    <span>{isAdmin ? 'Jabatan Struktural' : 'Peran / Keterangan Usaha'}</span>
                  </label>
                  <input
                    type="text"
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <MapPin size={13} className="text-emerald-600" />
                    <span>{isAdmin ? 'Alamat Kantor Balai / Pos Pelayanan' : 'Alamat Lengkap Domisili'}</span>
                  </label>
                  <textarea
                    rows={3}
                    value={alamatKantor}
                    onChange={(e) => setAlamatKantor(e.target.value)}
                    placeholder="Alamat lengkap..."
                    className="w-full px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
                  >
                    <Save size={15} />
                    <span>Simpan Perubahan Kontak</span>
                  </button>
                </div>
              </form>
            )}

            {/* ================= TAB 3: AKUN & KEAMANAN ================= */}
            {activeTab === 'keamanan' && (
              <form onSubmit={handleSaveSecurity} className="space-y-5">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-700">
                      <ShieldCheck size={20} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Verifikasi 2 Langkah (2FA)</div>
                      <div className="text-[11px] text-slate-500">
                        Meningkatkan keamanan akun dari akses tidak sah.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIs2FaEnabled(!is2FaEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      is2FaEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                        is2FaEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                    <Lock size={14} className="text-emerald-600" />
                    <span>Ubah Kata Sandi Akun</span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Kata Sandi Saat Ini
                      </label>
                      <input
                        type="password"
                        value={passwordLama}
                        onChange={(e) => setPasswordLama(e.target.value)}
                        placeholder="Masukkan kata sandi saat ini"
                        className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                          Kata Sandi Baru
                        </label>
                        <input
                          type="password"
                          value={passwordBaru}
                          onChange={(e) => setPasswordBaru(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                          Konfirmasi Kata Sandi Baru
                        </label>
                        <input
                          type="password"
                          value={konfirmasiPassword}
                          onChange={(e) => setKonfirmasiPassword(e.target.value)}
                          placeholder="Ulangi kata sandi baru"
                          className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                    <Laptop size={14} className="text-slate-500" />
                    <span>Sesi Perangkat Aktif</span>
                  </div>
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 truncate">Perangkat Saat Ini</div>
                        <div className="text-[11px] text-slate-400">Desa Sukamaju, Jawa Barat</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md shrink-0">
                      Aktif
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
                  >
                    <Save size={15} />
                    <span>Simpan Pengaturan Keamanan</span>
                  </button>
                </div>
              </form>
            )}

            {/* ================= TAB 4: RIWAYAT AKTIVITAS ================= */}
            {activeTab === 'aktivitas' && (
              <div className="space-y-3">
                {[
                  {
                    action: isAdmin
                      ? 'Penerbitan Surat Keterangan Usaha (SKU)'
                      : 'Pembaruan Data Profil & Usaha UMKM',
                    detail: isAdmin
                      ? 'SKU No. 503/001/SKU/V/2026 untuk usaha Kopi Puntang Mandiri'
                      : `Pembaruan informasi akun dan katalog usaha oleh ${namaLengkap}`,
                    time: 'Hari ini, 09:15 WIB',
                    status: 'Berhasil',
                    badgeColor: 'bg-emerald-100 text-emerald-800',
                  },
                  {
                    action: isAdmin
                      ? 'Pembaruan Format Kop Surat Resmi Desa'
                      : 'Pengajuan Surat Keterangan Usaha (SKU)',
                    detail: isAdmin
                      ? 'Pemerintah Kabupaten Cianjur, Kecamatan Cilaku, Kantor Desa Sukamaju'
                      : 'Verifikasi kelengkapan berkas SKU melalui layanan desa digital',
                    time: 'Kemarin, 16:40 WIB',
                    status: 'Tersimpan',
                    badgeColor: 'bg-slate-200 text-slate-800',
                  },
                  {
                    action: 'Verifikasi Legalitas & Lokasi Usaha',
                    detail: 'Validasi data NIB dan titik lokasi pada peta layanan desa',
                    time: '2 hari lalu, 11:20 WIB',
                    status: 'Terverifikasi',
                    badgeColor: 'bg-emerald-100 text-emerald-800',
                  },
                ].map((log, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900">{log.action}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{log.detail}</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-mono">{log.time}</div>
                    </div>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold shrink-0 ${log.badgeColor}`}>
                      {log.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* ================= TAB 5: IZIN & HAK AKSES ================= */}
            {activeTab === 'izin' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(isAdmin
                  ? [
                      {
                        title: 'Kelola Data Kependudukan & KK',
                        desc: 'Menambah, menyunting, dan mencari data warga se-Desa Sukamaju.',
                      },
                      {
                        title: 'Penerbitan Surat Keterangan Usaha (SKU)',
                        desc: 'Menyetujui dan menandatangani surat resmi SKU ber-QR Code.',
                      },
                      {
                        title: 'Kustomisasi Kop Surat Resmi Desa',
                        desc: 'Mengubah kop surat, nama pejabat penandatangan, NIP, dan logo.',
                      },
                      {
                        title: 'Verifikasi Legalitas & Peta UMKM',
                        desc: 'Validasi NIB dan pembaruan koordinat lokasi UMKM.',
                      },
                    ]
                  : [
                      {
                        title: 'Akses Profil & Data Pribadi',
                        desc: 'Mengubah foto profil, kontak, dan biodata akun Anda.',
                      },
                      {
                        title: 'Pengajuan Surat Keterangan Usaha (SKU)',
                        desc: 'Mengajukan permohonan dan mengunduh surat SKU resmi desa.',
                      },
                      {
                        title: 'Kelola Toko & Produk UMKM',
                        desc: 'Menambahkan serta memperbarui katalog produk usaha desa.',
                      },
                      {
                        title: 'Riwayat Pesanan & Transaksi',
                        desc: 'Memantau status pesanan produk dari katalog desa.',
                      },
                    ]
                ).map((perm, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl border border-slate-200/90 bg-slate-50 flex items-start gap-3"
                  >
                    <div className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Check size={12} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{perm.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{perm.desc}</div>
                      <div className="mt-1.5">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                          Aktif
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
