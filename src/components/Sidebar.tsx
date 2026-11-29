import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Store, 
  ShoppingBag, 
  MapPin, 
  FileText, 
  Building2,
  ChevronDown,
  Palette,
  Home,
  LogOut,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  User as UserIcon,
  Settings,
  Cpu,
  MessageSquare,
  X,
  Lock
} from 'lucide-react';
import { User, UserRole } from '../types';
import { UiTemplateId, UI_TEMPLATES } from '../types/theme';
import { sanitizeSafeImageUrl } from '../utils/security';

export interface SidebarMenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  counterKey?: 'warga' | 'umkm' | 'sku' | 'pengaduan';
}

// Menu Items for Admin Desa (Super User)
export const adminMenuItems: SidebarMenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'warga', label: 'Data Warga & KK', icon: Users, counterKey: 'warga' },
  { id: 'umkm_manage', label: 'Kelola UMKM', icon: Store, counterKey: 'umkm' },
  { id: 'layanan_sku', label: 'Layanan SKU', icon: FileText, counterKey: 'sku' },
  { id: 'pengaduan', label: 'Pengaduan Warga', icon: MessageSquare, counterKey: 'pengaduan' },
  { id: 'gis_map', label: 'Peta GIS', icon: MapPin },
];

// Menu Items for Warga / Pemilik UMKM (Public User)
export const wargaMenuItems: SidebarMenuItem[] = [
  { id: 'warga_dashboard', label: 'Beranda Saya', icon: Home },
  { id: 'warga_keluarga', label: 'Data Keluarga', icon: Users },
  { id: 'warga_umkm', label: 'UMKM Saya', icon: Store, counterKey: 'umkm' },
  { id: 'warga_sku', label: 'Pengajuan SKU', icon: FileText, counterKey: 'sku' },
  { id: 'warga_pengaduan', label: 'Lapor & Aspirasi', icon: MessageSquare, counterKey: 'pengaduan' },
  { id: 'gis_map', label: 'Peta GIS', icon: MapPin },
];

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: User;
  onSwitchUser: (user: User) => void;
  onLogout?: () => void;
  onOpenProfile?: () => void;
  availableUsers: User[];
  isMaskedNik?: boolean;
  setIsMaskedNik?: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenArchitecture?: () => void;
  currentTemplateId?: UiTemplateId;
  onOpenTemplatePicker?: () => void;
  onOpenLandingCatalog?: () => void;
  wargaCount?: number;
  umkmCount?: number;
  skuCount?: number;
  pengaduanCount?: number;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onSwitchUser,
  onLogout,
  onOpenProfile,
  availableUsers,
  currentTemplateId = 'modern-emerald',
  onOpenTemplatePicker,
  onOpenLandingCatalog,
  onOpenArchitecture,
  wargaCount,
  umkmCount,
  skuCount,
  pengaduanCount,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const tmpl = UI_TEMPLATES[currentTemplateId] || UI_TEMPLATES['modern-emerald'];
  const isAdmin = currentUser?.role === 'super_admin';
  const navItems = isAdmin ? adminMenuItems : wargaMenuItems;

  const getRoleBadge = (role?: UserRole | string) => {
    switch (role) {
      case 'super_admin':
        return { label: 'Admin Desa', color: 'bg-emerald-600 text-white' };
      case 'warga':
      default:
        return { label: 'Warga / UMKM', color: 'bg-blue-600 text-white' };
    }
  };

  const currentBadge = getRoleBadge(currentUser?.role);

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden animate-fadeIn"
          onClick={onCloseMobile}
        />
      )}

      {/* Main Sidebar Element */}
      <aside
        className={`bg-white border-r border-slate-200 flex flex-col h-full shrink-0 select-none transition-all duration-300 z-50 ${
          isMobileOpen
            ? 'fixed inset-y-0 left-0 w-72 shadow-2xl md:static md:translate-x-0'
            : 'hidden md:flex'
        } ${isCollapsed ? 'md:w-20' : 'md:w-64'}`}
      >
        {/* 1. BAGIAN ATAS SIDEBAR: Logo & Nama Sistem */}
        <div className={`p-4 border-b border-slate-100 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between gap-3'}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md shrink-0 transition-transform duration-300 hover:scale-105 ${
              isAdmin
                ? (currentTemplateId === 'minimalist-clean'
                  ? 'bg-slate-900 shadow-slate-900/10'
                  : currentTemplateId === 'corporate-indigo'
                  ? 'bg-indigo-700 shadow-indigo-600/20'
                  : currentTemplateId === 'warm-amber'
                  ? 'bg-amber-600 shadow-amber-600/20'
                  : 'bg-gradient-to-tr from-emerald-600 to-teal-500 shadow-emerald-500/25 ring-2 ring-emerald-400/20')
                : 'bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-blue-600/20 ring-2 ring-blue-400/20'
            }`}>
              {isAdmin ? <Building2 size={20} /> : <UserCheck size={20} />}
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-slate-900 text-sm tracking-tight">
                    {isAdmin ? 'SI-ADMIN' : 'SI-WARGA'}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">· UMKM</span>
                </div>
                <p className="text-[11px] text-slate-500 truncate font-medium mt-0.5">
                  Desa Sukamaju
                </p>
              </div>
            )}
          </div>

          {/* Close button for mobile */}
          {isMobileOpen && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* 2. BAGIAN TENGAH SIDEBAR: Navigasi Vertikal */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {!isCollapsed && (
            <div className="px-3 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {isAdmin ? 'Menu Administrasi' : 'Layanan Warga'}
            </div>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              ((item.id === 'dashboard' || item.id === 'warga_dashboard') && (activeTab === 'dashboard' || activeTab === 'warga_dashboard')) ||
              ((item.id === 'warga' || item.id === 'warga_keluarga') && (activeTab === 'warga' || activeTab === 'warga_keluarga')) ||
              ((item.id === 'umkm_manage' || item.id === 'warga_umkm') && (activeTab === 'umkm_manage' || activeTab === 'warga_umkm')) ||
              ((item.id === 'layanan_sku' || item.id === 'warga_sku') && (activeTab === 'layanan_sku' || activeTab === 'warga_sku')) ||
              ((item.id === 'pengaduan' || item.id === 'warga_pengaduan') && (activeTab === 'pengaduan' || activeTab === 'warga_pengaduan'));

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'justify-between px-3'} py-2.5 rounded-xl transition-colors duration-150 cursor-pointer text-[13px] font-medium ${
                  isActive
                    ? (isAdmin ? `${tmpl.sidebarActiveBg} ring-1 ring-emerald-500/20 font-semibold` : 'bg-blue-600 text-white font-semibold')
                    : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900'
                }`}
              >
                <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-2.5'}`}>
                  <Icon
                    size={17}
                    className={`shrink-0 ${isActive ? (isAdmin ? tmpl.sidebarActiveText : 'text-white') : 'text-slate-400'}`}
                  />
                  {!isCollapsed && <span className="tracking-tight whitespace-nowrap">{item.label}</span>}
                </div>

                {/* Counter badges */}
                {!isCollapsed && (
                  <div className="flex items-center gap-1.5 tabular-nums">
                    {item.counterKey === 'warga' && wargaCount !== undefined && (
                      <span className={`text-[11px] px-1.5 py-0.5 rounded-md font-semibold ${
                        isActive ? 'bg-black/10 text-inherit' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {wargaCount}
                      </span>
                    )}
                    {item.counterKey === 'umkm' && umkmCount !== undefined && (
                      <span className={`text-[11px] px-1.5 py-0.5 rounded-md font-semibold ${
                        isActive ? 'bg-black/10 text-inherit' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {umkmCount}
                      </span>
                    )}
                    {item.counterKey === 'sku' && skuCount !== undefined && skuCount > 0 && (
                      <span className={`text-[11px] px-1.5 py-0.5 rounded-md font-semibold ${
                        isActive ? 'bg-black/10 text-inherit' : 'bg-purple-100 text-purple-700'
                      }`}>
                        {skuCount}
                      </span>
                    )}
                    {item.counterKey === 'pengaduan' && pengaduanCount !== undefined && pengaduanCount > 0 && (
                      <span className={`text-[11px] px-1.5 py-0.5 rounded-md font-semibold ${
                        isActive ? 'bg-black/10 text-inherit' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {pengaduanCount}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}

          {/* Section Alat & Pengaturan Sistem */}
          {!isCollapsed && (
            <div className="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Alat & Pengaturan
            </div>
          )}

          {/* Akses ke Toko & Katalog Produk Desa */}
          {onOpenLandingCatalog && (
            <button
              onClick={() => {
                onOpenLandingCatalog();
                if (onCloseMobile) onCloseMobile();
              }}
              className={`w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'justify-between px-3'} py-2.5 rounded-xl transition-all duration-200 cursor-pointer text-xs font-semibold text-emerald-800 hover:text-emerald-950 bg-emerald-50/80 hover:bg-emerald-100/90 border border-emerald-200 shadow-2xs group`}
              title="Buka Toko & Katalog Produk UMKM Desa Sukamaju"
            >
              <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-2.5 min-w-0'}`}>
                <ShoppingBag size={16} className="text-emerald-600 group-hover:scale-110 transition-transform shrink-0" />
                {!isCollapsed && (
                  <div className="text-left truncate">
                    <span className="truncate block font-bold text-emerald-950">Toko & Katalog UMKM</span>
                    <span className="text-[10px] text-emerald-700 truncate block font-medium">Halaman Utama Desa</span>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-200/80 text-emerald-900 font-bold shrink-0">
                  Toko
                </span>
              )}
            </button>
          )}

          {/* 1. Pilihan Template & Tema UI/UX */}
          {onOpenTemplatePicker && (
            <button
              onClick={() => {
                onOpenTemplatePicker();
                if (onCloseMobile) onCloseMobile();
              }}
              className={`w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'justify-between px-3'} py-2.5 rounded-xl transition-colors duration-150 cursor-pointer text-xs font-semibold text-slate-700 hover:text-indigo-950 bg-slate-50 hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-200 group`}
              title={`Kustomisasi Tema & Tampilan UI/UX (Saat ini: ${tmpl.name})`}
            >
              <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-2.5 min-w-0'}`}>
                <Palette size={16} className="text-indigo-600 shrink-0" />
                {!isCollapsed && (
                  <div className="text-left truncate">
                    <span className="truncate block font-bold text-slate-800 group-hover:text-indigo-900">Tema UI/UX</span>
                    <span className="text-[10px] text-slate-500 truncate block font-medium">{tmpl.name}</span>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <div className="flex items-center gap-1 shrink-0 pl-1">
                  <span 
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{ backgroundColor: tmpl.primaryHex }}
                  />
                  <span 
                    className="w-2.5 h-2.5 -ml-1.5 rounded-full border border-black/15"
                    style={{ backgroundColor: tmpl.accentHex }}
                  />
                </div>
              )}
            </button>
          )}
        </div>

        {/* 3. BAGIAN BAWAH SIDEBAR (Footer Sidebar): Info Akun & Logout */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/60 relative space-y-2">
          {/* User Card Button */}
          <div className="relative group">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className={`w-full flex items-center ${isCollapsed ? 'justify-center p-1.5' : 'justify-between p-2'} rounded-xl bg-white hover:bg-slate-100/90 border border-slate-200 transition text-left cursor-pointer shadow-2xs`}
              title={isCollapsed ? `${currentUser?.name || 'Pengguna'} (${currentBadge.label})` : "Klik untuk membuka opsi akun / simulasi role"}
            >
              <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-2.5 min-w-0'}`}>
                <img
                  src={sanitizeSafeImageUrl(currentUser?.avatarUrl, '/src/assets/images/avatar_ketua_rw_1790656770155.jpg')}
                  alt={currentUser?.name || 'User'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                />
                {!isCollapsed && (
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {currentUser?.name || 'Pengguna'}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate mt-0.5 font-medium">
                      {currentBadge.label}{currentUser?.rw ? ` · RW ${currentUser.rw}` : ''}
                    </div>
                  </div>
                )}
              </div>
              {!isCollapsed && <ChevronDown size={14} className="text-slate-400 shrink-0 ml-1" />}
            </button>
          </div>

          {/* Action Buttons: Profil Pengguna & Logout */}
          {!isCollapsed && (
            <div className="grid grid-cols-2 gap-1.5">
              {onOpenProfile && (
                <button
                  onClick={onOpenProfile}
                  className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl bg-indigo-50/90 hover:bg-indigo-100 text-indigo-800 text-xs font-bold border border-indigo-200/80 transition cursor-pointer"
                  title="Buka Halaman Profil Pengguna & Ketua RW"
                >
                  <UserIcon size={13} className="text-indigo-600" />
                  <span>Profil</span>
                </button>
              )}

              {onLogout && (
                <button
                  onClick={onLogout}
                  className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-700 text-xs font-bold border border-slate-200/80 transition cursor-pointer ${
                    !onOpenProfile ? 'col-span-2' : ''
                  }`}
                  title="Keluar dari sesi akun saat ini"
                >
                  <LogOut size={13} />
                  <span>Keluar</span>
                </button>
              )}
            </div>
          )}

          {/* Popover Switch RBAC Simulation & Profile */}
          {showRoleMenu && (
            <div
              className={`absolute bottom-full ${isCollapsed ? 'left-14 w-60' : 'left-3 right-3'} mb-2 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 text-slate-800 animate-fadeIn`}
              onClick={() => setShowRoleMenu(false)}
            >
              {onOpenProfile && (
                <div className="p-2 border-b border-slate-100">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowRoleMenu(false);
                      onOpenProfile();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-indigo-50/90 hover:bg-indigo-100 text-indigo-900 text-xs font-bold transition cursor-pointer"
                  >
                    <UserIcon size={14} className="text-indigo-600" />
                    <div className="text-left">
                      <div>Profil {currentUser.name}</div>
                      <div className="text-[10px] text-indigo-700/80 font-normal">Edit Informasi Pribadi & NIP</div>
                    </div>
                  </button>
                </div>
              )}

              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Daftar Akun Terdaftar</span>
                <span className="text-[9px] text-emerald-600 font-semibold">RBAC Terproteksi</span>
              </div>
              {(availableUsers || []).map((user) => {
                if (!user) return null;
                const badge = getRoleBadge(user.role);
                const isSelected = user.id === currentUser?.id;
                const isDifferentRole = user.role !== currentUser?.role;
                return (
                  <button
                    key={user.id}
                    onClick={() => onSwitchUser(user)}
                    className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-slate-50 transition cursor-pointer ${
                      isSelected ? 'bg-emerald-50/70 font-semibold' : ''
                    }`}
                    title={isDifferentRole ? `Peran berbeda: Akan diarahkan ke login ulang untuk verifikasi password` : `Beralih ke akun ${user.name}`}
                  >
                    <img
                      src={sanitizeSafeImageUrl(user.avatarUrl, '/src/assets/images/avatar_ketua_rw_1790656770155.jpg')}
                      alt={user.name || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-800 truncate flex items-center gap-1.5">
                        <span className="truncate">{user.name}</span>
                        {isDifferentRole && (
                          <Lock size={11} className="text-slate-400 shrink-0" />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {badge.label}{isDifferentRole ? ' · Perlu Login' : ''}
                      </span>
                    </div>
                    {isSelected && <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
