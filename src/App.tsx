/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { DashboardStats } from './components/DashboardStats';
import { WargaManagement } from './components/WargaManagement';
import { UmkmManagement } from './components/UmkmManagement';
import { UmkmCatalog } from './components/UmkmCatalog';
import { LandingPage } from './components/LandingPage';
import { CartDrawerModal } from './components/CartDrawerModal';
import { CheckoutModal } from './components/CheckoutModal';
import { LoginModal } from './components/LoginModal';
import { GisMap } from './components/GisMap';
import { SkuGeneratorModal } from './components/SkuGeneratorModal';
import { SystemArchitectureModal } from './components/SystemArchitectureModal';
import { TemplatePickerModal } from './components/TemplatePickerModal';
import { LoginPage } from './components/LoginPage';
import { UserProfileModal } from './components/UserProfileModal';
import { WargaDashboard } from './components/WargaDashboard';
import { WargaKeluarga } from './components/WargaKeluarga';
import { WargaUmkmSelfService } from './components/WargaUmkmSelfService';
import { WargaSkuSubmission } from './components/WargaSkuSubmission';
import { PengaduanWargaView } from './components/PengaduanWargaView';
import { 
  mockUsers, 
  initialWargaList, 
  initialUmkmList, 
  initialSuratList,
  initialPengaduanList
} from './data/mockData';
import { 
  User, 
  Warga, 
  Umkm, 
  ProdukUmkm, 
  LayananSurat, 
  KopSuratConfig, 
  DEFAULT_KOP_SURAT, 
  PengaduanWarga,
  CartItem,
  PesananProduk
} from './types';
import { UiTemplateId, UI_TEMPLATES } from './types/theme';
import { exportFullLaporanExcel } from './utils/excelExporter';
import {
  hashPasswordAsync,
  sanitizeSafeImageUrl,
  sanitizeUserForStorage,
  sanitizeUsersListForStorage,
} from './utils/security';
import { 
  Palette, 
  Cpu, 
  FileSpreadsheet, 
  LogOut, 
  ShieldCheck, 
  UserCheck, 
  Building2, 
  ArrowRightLeft,
  Store,
  FileText,
  ClipboardCheck,
  SlidersHorizontal,
  ChevronDown,
  Bell,
  CheckCheck,
  CheckCircle,
  MessageSquare,
  BookOpen
} from 'lucide-react';

export default function App() {
  const GUEST_USER: User = {
    id: 'guest',
    name: 'Pengunjung',
    email: '',
    role: 'warga',
  };

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('si_warga_is_authenticated') === 'true';
  });
  const [currentUser, setCurrentUser] = useState<User>(() => {
    if (localStorage.getItem('si_warga_is_authenticated') !== 'true') {
      return GUEST_USER;
    }
    const saved = localStorage.getItem('si_warga_current_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as User;
        // Authoritative role/identity validation against stored/seed users list
        const savedUsersRaw = localStorage.getItem('si_warga_users');
        const authoritativeList: User[] = savedUsersRaw ? JSON.parse(savedUsersRaw) : mockUsers;
        const authoritativeUser = authoritativeList.find((u) => u.id === parsed.id);
        if (authoritativeUser) {
          return sanitizeUserForStorage({
            ...parsed,
            role: authoritativeUser.role,
            nik: authoritativeUser.nik,
          });
        }
      } catch {}
    }
    return GUEST_USER;
  });
  
  // Navigation State
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Storefront Landing vs Dashboard View State
  const [currentView, setCurrentView] = useState<'landing' | 'dashboard'>(() => {
    const isAuth = localStorage.getItem('si_warga_is_authenticated') === 'true';
    if (!isAuth) return 'landing'; // Pengunjung baru / tamu langsung diarahkan ke Landing Page Toko
    const saved = localStorage.getItem('si_warga_current_view');
    return saved === 'landing' ? 'landing' : 'dashboard';
  });

  // Shopping Cart State & Persistence
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('si_warga_cart');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  // Orders State & Persistence
  const [ordersList, setOrdersList] = useState<PesananProduk[]>(() => {
    const saved = localStorage.getItem('si_warga_orders');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  // Cart & Checkout Modals State
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginCheckoutNotice, setLoginCheckoutNotice] = useState<string | null>(null);
  const [pendingCheckoutAfterLogin, setPendingCheckoutAfterLogin] = useState<boolean>(false);

  // Cart helper functions
  const saveCart = (newItems: CartItem[]) => {
    setCartItems(newItems);
    try {
      localStorage.setItem('si_warga_cart', JSON.stringify(newItems));
    } catch {}
  };

  const handleAddToCart = (product: ProdukUmkm, umkm: Umkm) => {
    const existingIndex = cartItems.findIndex((it) => it.productId === product.id);
    let updated: CartItem[];
    if (existingIndex >= 0) {
      updated = cartItems.map((it, idx) => 
        idx === existingIndex ? { ...it, quantity: it.quantity + 1 } : it
      );
    } else {
      const newItem: CartItem = {
        productId: product.id,
        umkmId: umkm.id,
        namaProduk: product.namaProduk,
        harga: product.harga,
        fotoUrl: product.fotoUrl,
        kategori: product.kategori,
        namaUsaha: umkm.namaUsaha,
        noWhatsapp: umkm.noWhatsapp,
        dusun: umkm.dusun,
        quantity: 1,
      };
      updated = [newItem, ...cartItems];
    }
    saveCart(updated);
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    const updated = cartItems
      .map((it) => {
        if (it.productId === productId) {
          const newQty = it.quantity + delta;
          return newQty > 0 ? { ...it, quantity: newQty } : null;
        }
        return it;
      })
      .filter(Boolean) as CartItem[];
    saveCart(updated);
  };

  const handleRemoveCartItem = (productId: string) => {
    const updated = cartItems.filter((it) => it.productId !== productId);
    saveCart(updated);
  };

  const handleClearCart = () => {
    saveCart([]);
  };

  const handleBuyNow = (product: ProdukUmkm, umkm: Umkm) => {
    // Add item to cart if not present
    const existing = cartItems.find((it) => it.productId === product.id);
    if (!existing) {
      handleAddToCart(product, umkm);
    }

    if (isAuthenticated) {
      setIsCheckoutOpen(true);
    } else {
      setLoginCheckoutNotice(`🔐 Silakan masuk atau daftarkan akun Anda untuk menyelesaikan pembelian "${product.namaProduk}".`);
      setPendingCheckoutAfterLogin(true);
      setIsLoginModalOpen(true);
    }
  };

  const handleProceedToCheckoutFromCart = () => {
    if (cartItems.length === 0) return;
    setIsCartOpen(false);

    if (isAuthenticated) {
      setIsCheckoutOpen(true);
    } else {
      setLoginCheckoutNotice('🔐 Silakan masuk atau daftarkan akun Anda untuk melanjutkan proses pembayaran keranjang belanja.');
      setPendingCheckoutAfterLogin(true);
      setIsLoginModalOpen(true);
    }
  };

  const handleCompleteOrder = (newOrder: PesananProduk) => {
    const updated = [newOrder, ...ordersList];
    setOrdersList(updated);
    try {
      localStorage.setItem('si_warga_orders', JSON.stringify(updated));
    } catch {}
    saveCart([]);
  };

  // UI/UX Template State & LocalStorage Persistence
  const [currentTemplateId, setCurrentTemplateId] = useState<UiTemplateId>(() => {
    const saved = localStorage.getItem('si_warga_theme_id') as UiTemplateId;
    return saved && UI_TEMPLATES[saved] ? saved : 'modern-emerald';
  });
  const [fontSizeMode, setFontSizeMode] = useState<'normal' | 'large'>(() => {
    return (localStorage.getItem('si_warga_font_size') as 'normal' | 'large') || 'normal';
  });
  const [densityMode, setDensityMode] = useState<'comfortable' | 'compact'>(() => {
    return (localStorage.getItem('si_warga_density') as 'comfortable' | 'compact') || 'comfortable';
  });
  const [isTemplatePickerOpen, setIsTemplatePickerOpen] = useState<boolean>(false);

  const handleSelectTemplate = (id: UiTemplateId) => {
    setCurrentTemplateId(id);
    localStorage.setItem('si_warga_theme_id', id);
  };

  const handleToggleFontSize = (mode: 'normal' | 'large') => {
    setFontSizeMode(mode);
    localStorage.setItem('si_warga_font_size', mode);
  };

  const handleToggleDensity = (mode: 'comfortable' | 'compact') => {
    setDensityMode(mode);
    localStorage.setItem('si_warga_density', mode);
  };

  // Kop Surat Configuration State & Persistence
  const [kopSurat, setKopSurat] = useState<KopSuratConfig>(() => {
    const saved = localStorage.getItem('si_warga_kop_surat');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return DEFAULT_KOP_SURAT;
  });

  const handleSaveKopSurat = (newConfig: KopSuratConfig) => {
    if (!isAuthenticated || currentUser.role !== 'super_admin') return;
    setKopSurat(newConfig);
    localStorage.setItem('si_warga_kop_surat', JSON.stringify(newConfig));
  };

  // User Profile Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState<boolean>(false);
  const [usersList, setUsersList] = useState<User[]>(() => {
    const saved = localStorage.getItem('si_warga_users');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return mockUsers;
  });

  // Migrate any unhashed seed passwords in localStorage to salted PBKDF2-SHA256 hashes
  useEffect(() => {
    let cancelled = false;
    const needsMigration = usersList.some((u) => u.password && !u.passwordHash);
    if (!needsMigration) return;

    (async () => {
      const migrated = await Promise.all(
        usersList.map(async (u) => {
          if (u.password && !u.passwordHash) {
            const passwordHash = await hashPasswordAsync(u.password);
            const { password: _removed, ...rest } = u;
            return { ...rest, passwordHash };
          }
          return sanitizeUserForStorage(u, true);
        })
      );
      if (cancelled) return;
      setUsersList(migrated);
      try {
        localStorage.setItem('si_warga_users', JSON.stringify(sanitizeUsersListForStorage(migrated)));
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [usersList]);

  const handleSaveUserProfile = (updatedUser: User) => {
    if (!isAuthenticated || updatedUser.id !== currentUser.id) return;
    // Never allow client profile update to escalate its own role
    const safeSessionUser = sanitizeUserForStorage({ ...updatedUser, role: currentUser.role });
    setCurrentUser(safeSessionUser);
    try {
      localStorage.setItem('si_warga_current_user', JSON.stringify(safeSessionUser));
    } catch {}
    setUsersList((prev) => {
      const next = prev.map((u) =>
        u.id === updatedUser.id
          ? sanitizeUserForStorage({ ...updatedUser, role: u.role }, true)
          : u
      );
      try {
        localStorage.setItem('si_warga_users', JSON.stringify(sanitizeUsersListForStorage(next)));
      } catch {}
      return next;
    });

    // If the updated user is super_admin, sync with Kop Surat official signer
    if (currentUser.role === 'super_admin') {
      setKopSurat((prev) => {
        const nextKop = {
          ...prev,
          namaPejabat: safeSessionUser.name,
          nipPejabat: safeSessionUser.nip || prev.nipPejabat,
        };
        try {
          localStorage.setItem('si_warga_kop_surat', JSON.stringify(nextKop));
        } catch {}
        return nextKop;
      });
    }
  };

  // Privacy & System Modals
  const [isMaskedNik, setIsMaskedNik] = useState<boolean>(true);
  const [isArchitectureModalOpen, setIsArchitectureModalOpen] = useState<boolean>(false);

  // Sidebar responsive collapse & mobile drawer states
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsMobileSidebarOpen((prev) => !prev);
    } else {
      setIsSidebarCollapsed((prev) => !prev);
    }
  };

  // Core Data States
  const [wargaList, setWargaList] = useState<Warga[]>(() => {
    const saved = localStorage.getItem('si_warga_warga');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return initialWargaList;
  });

  const [umkmList, setUmkmList] = useState<Umkm[]>(() => {
    const saved = localStorage.getItem('si_warga_umkm');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return initialUmkmList;
  });

  const [suratList, setSuratList] = useState<LayananSurat[]>(initialSuratList);
  const [pengaduanList, setPengaduanList] = useState<PengaduanWarga[]>(() => {
    const saved = localStorage.getItem('si_warga_pengaduan');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return initialPengaduanList;
  });

  useEffect(() => {
    try {
      localStorage.setItem('si_warga_warga', JSON.stringify(wargaList));
    } catch {}
  }, [wargaList]);

  useEffect(() => {
    try {
      localStorage.setItem('si_warga_umkm', JSON.stringify(umkmList));
    } catch {}
  }, [umkmList]);

  useEffect(() => {
    try {
      localStorage.setItem('si_warga_pengaduan', JSON.stringify(pengaduanList));
    } catch {}
  }, [pengaduanList]);

  // Dynamic context for SKU & Map shortcuts
  const [prefilledSkuWarga, setPrefilledSkuWarga] = useState<Warga | null>(null);
  const [prefilledSkuUmkm, setPrefilledSkuUmkm] = useState<Umkm | null>(null);
  const [focusedMapUmkmId, setFocusedMapUmkmId] = useState<string | undefined>(undefined);

  const tmpl = UI_TEMPLATES[currentTemplateId] || UI_TEMPLATES['modern-emerald'];
  const isAdmin = currentUser.role === 'super_admin';

  // Notification Center State (Unconditionally declared hooks)
  const [isNotifOpen, setIsNotifOpen] = useState<boolean>(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('si_warga_read_notifs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  const activeNotifications = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      desc: string;
      time: string;
      tab: string;
      type: 'sku' | 'pengaduan' | 'umkm';
    }> = [];

    if (isAdmin) {
      // Pending SKU submissions
      suratList
        .filter((s) => s.status === 'Menunggu Persetujuan')
        .slice(0, 4)
        .forEach((s) => {
          list.push({
            id: `sku-${s.id}`,
            title: 'Pengajuan SKU Perlu Verifikasi',
            desc: `${s.namaPemohon} mengajukan SKU untuk ${s.namaUsaha || 'Usaha'}`,
            time: 'Perlu TTE',
            tab: 'layanan_sku',
            type: 'sku',
          });
        });

      // Pending citizen reports
      pengaduanList
        .filter((p) => p.status === 'Menunggu Verifikasi')
        .slice(0, 4)
        .forEach((p) => {
          list.push({
            id: `pgd-${p.id}`,
            title: `Laporan: ${p.kategori}`,
            desc: p.judul,
            time: 'Perlu Cek',
            tab: 'pengaduan',
            type: 'pengaduan',
          });
        });

      // Registered UMKM
      umkmList.slice(0, 3).forEach((u) => {
        list.push({
          id: `umkm-${u.id}`,
          title: 'UMKM Terdaftar',
          desc: `${u.namaUsaha} di RW ${u.rw} (${u.kategori})`,
          time: 'Aktif',
          tab: 'umkm_manage',
          type: 'umkm',
        });
      });
    } else {
      // For Warga
      const mySurat = suratList.filter((s) => s.nikPemohon === currentUser.nik);
      mySurat.forEach((s) => {
        if (s.status === 'Disetujui') {
          list.push({
            id: `sku-approved-${s.id}`,
            title: 'Surat SKU Diterbitkan! 🎉',
            desc: `Surat untuk ${s.namaUsaha} telah disetujui Kepala Desa`,
            time: 'Terbit',
            tab: 'warga_sku',
            type: 'sku',
          });
        } else if (s.status === 'Menunggu Persetujuan') {
          list.push({
            id: `sku-pending-${s.id}`,
            title: 'Proses Verifikasi Berkas SKU',
            desc: `Permohonan nomor ${s.nomorSurat} sedang dalam pemeriksaan`,
            time: 'Diproses',
            tab: 'warga_sku',
            type: 'sku',
          });
        }
      });

      const myPgd = pengaduanList.filter((p) => p.nikPelapor === currentUser.nik);
      myPgd.forEach((p) => {
        list.push({
          id: `pgd-warga-${p.id}`,
          title: `Status Laporan: ${p.status}`,
          desc: p.judul,
          time: p.status,
          tab: 'warga_pengaduan',
          type: 'pengaduan',
        });
      });
    }

    return list;
  }, [isAdmin, suratList, pengaduanList, umkmList, currentUser.nik]);

  const unreadCount = activeNotifications.filter((n) => !readNotifIds.includes(n.id)).length;

  const handleMarkAllNotifsRead = () => {
    const allIds = activeNotifications.map((n) => n.id);
    setReadNotifIds(allIds);
    localStorage.setItem('si_warga_read_notifs', JSON.stringify(allIds));
  };

  // Handle Switch User (e.g. between Admin and Warga)
  const handleSwitchUser = (selectedUser: User) => {
    if (!selectedUser || !isAuthenticated) return;
    // Proteksi RBAC Ketat: User tidak bisa langsung beralih ke Admin, dan Admin tidak bisa langsung beralih ke User tanpa login
    if (selectedUser.role !== currentUser.role) {
      handleLogout();
      return;
    }
    const safeSessionUser = sanitizeUserForStorage(selectedUser);
    setCurrentUser(safeSessionUser);
    try {
      localStorage.setItem('si_warga_current_user', JSON.stringify(safeSessionUser));
    } catch {}
    if (selectedUser.role === 'warga') {
      setActiveTab('warga_dashboard');
    } else {
      setActiveTab('dashboard');
    }
  };

  // Handle Login
  const handleLoginSuccess = (user: User) => {
    if (!user) return;
    const safeSessionUser = sanitizeUserForStorage(user);
    setCurrentUser(safeSessionUser);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('si_warga_is_authenticated', 'true');
      localStorage.setItem('si_warga_current_user', JSON.stringify(safeSessionUser));
    } catch {}
    
    setIsLoginModalOpen(false);
    setLoginCheckoutNotice(null);

    // If login was triggered by checkout / buy now:
    if (pendingCheckoutAfterLogin) {
      setPendingCheckoutAfterLogin(false);
      setIsCheckoutOpen(true);
      setCurrentView('landing');
      try {
        localStorage.setItem('si_warga_current_view', 'landing');
      } catch {}
    } else {
      if (user.role === 'warga') {
        setActiveTab('warga_dashboard');
      } else {
        setActiveTab('dashboard');
      }
      setCurrentView('dashboard');
      try {
        localStorage.setItem('si_warga_current_view', 'dashboard');
      } catch {}
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(GUEST_USER);
    try {
      localStorage.removeItem('si_warga_is_authenticated');
      localStorage.removeItem('si_warga_current_user');
      localStorage.setItem('si_warga_current_view', 'landing');
    } catch {}
    setCurrentView('landing');
  };

  // Handle Register New Warga Account (always enforce least-privilege 'warga' role)
  const handleRegisterUser = (newUser: User) => {
    const safeUser = sanitizeUserForStorage({ ...newUser, role: 'warga' }, true);
    setUsersList((prev) => {
      const next = [...prev, safeUser];
      try {
        localStorage.setItem('si_warga_users', JSON.stringify(sanitizeUsersListForStorage(next)));
      } catch {}
      return next;
    });
  };

  // Toggle role securely by logging out to let user authenticate with designated credentials
  const handleQuickToggleRole = () => {
    handleLogout();
  };

  // Warga CRUD handlers (Admin-only)
  const handleSaveWarga = (savedWarga: Warga) => {
    if (!isAuthenticated || !isAdmin) return;
    setWargaList((prev) => {
      const idx = prev.findIndex((w) => w.id === savedWarga.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = savedWarga;
        return next;
      }
      return [savedWarga, ...prev];
    });
  };

  const handleDeleteWarga = (id: string) => {
    if (!isAuthenticated || !isAdmin) return;
    setWargaList((prev) => prev.filter((w) => w.id !== id));
  };

  const handleDeleteMultipleWarga = (ids: string[]) => {
    if (!isAuthenticated || !isAdmin) return;
    const idSet = new Set(ids);
    setWargaList((prev) => prev.filter((w) => !idSet.has(w.id)));
  };

  const handleImportWarga = (importedWargaList: Warga[]) => {
    if (!isAuthenticated || !isAdmin) return;
    setWargaList((prev) => {
      const nikMap = new Map(prev.map((w) => [w.nik, w]));
      importedWargaList.forEach((w) => {
        nikMap.set(w.nik, w);
      });
      return Array.from(nikMap.values());
    });
  };

  // UMKM CRUD handlers (Admin or owning citizen)
  const handleSaveUmkm = (savedUmkm: Umkm) => {
    if (!isAuthenticated) return;
    if (!isAdmin) {
      if (!currentUser.nik || savedUmkm.nikPemilik !== currentUser.nik) return;
    }
    setUmkmList((prev) => {
      const idx = prev.findIndex((u) => u.id === savedUmkm.id);
      if (idx >= 0) {
        if (!isAdmin && prev[idx].nikPemilik !== currentUser.nik) return prev;
        const next = [...prev];
        next[idx] = isAdmin
          ? savedUmkm
          : { ...savedUmkm, statusVerifikasi: prev[idx].statusVerifikasi, skuStatus: prev[idx].skuStatus };
        return next;
      }
      const initialRecord = isAdmin
        ? savedUmkm
        : { ...savedUmkm, statusVerifikasi: 'Menunggu Verifikasi' as const, skuStatus: 'Belum Diajukan' as const };
      return [initialRecord, ...prev];
    });
  };

  const handleDeleteUmkm = (id: string) => {
    if (!isAuthenticated) return;
    setUmkmList((prev) =>
      prev.filter((u) => {
        if (u.id !== id) return true;
        return !(isAdmin || (currentUser.nik && u.nikPemilik === currentUser.nik));
      })
    );
  };

  // Product CRUD handlers for Katalog Produk (Admin or owning UMKM)
  const handleSaveProduct = (product: ProdukUmkm, targetUmkmId: string) => {
    if (!isAuthenticated) return;
    setUmkmList((prev) => {
      const targetUmkm = prev.find((u) => u.id === targetUmkmId);
      if (!targetUmkm) return prev;
      if (!isAdmin && (!currentUser.nik || targetUmkm.nikPemilik !== currentUser.nik)) return prev;

      return prev.map((u) => {
        if (u.id === targetUmkmId) {
          const currentProds = u.produk || [];
          const idx = currentProds.findIndex((p) => p.id === product.id);
          let newProds: ProdukUmkm[];
          if (idx >= 0) {
            newProds = [...currentProds];
            newProds[idx] = { ...product, umkmId: targetUmkmId };
          } else {
            newProds = [{ ...product, umkmId: targetUmkmId }, ...currentProds];
          }
          return { ...u, produk: newProds };
        }
        if (
          u.id !== targetUmkmId &&
          (isAdmin || (currentUser.nik && u.nikPemilik === currentUser.nik)) &&
          u.produk &&
          u.produk.some((p) => p.id === product.id)
        ) {
          return {
            ...u,
            produk: u.produk.filter((p) => p.id !== product.id),
          };
        }
        return u;
      });
    });
  };

  const handleDeleteProduct = (productId: string, umkmId: string) => {
    if (!isAuthenticated) return;
    setUmkmList((prev) =>
      prev.map((u) => {
        if (u.id === umkmId) {
          if (!isAdmin && (!currentUser.nik || u.nikPemilik !== currentUser.nik)) return u;
          return {
            ...u,
            produk: (u.produk || []).filter((p) => p.id !== productId),
          };
        }
        return u;
      })
    );
  };

  const handleDeleteMultipleProducts = (productRefs: Array<{ productId: string; umkmId: string }>) => {
    if (!isAuthenticated) return;
    const deleteMap = new Map<string, Set<string>>();
    productRefs.forEach(({ productId, umkmId }) => {
      if (!deleteMap.has(umkmId)) deleteMap.set(umkmId, new Set());
      deleteMap.get(umkmId)!.add(productId);
    });

    setUmkmList((prev) =>
      prev.map((u) => {
        if (deleteMap.has(u.id)) {
          if (!isAdmin && (!currentUser.nik || u.nikPemilik !== currentUser.nik)) return u;
          const toDelete = deleteMap.get(u.id)!;
          return {
            ...u,
            produk: (u.produk || []).filter((p) => !toDelete.has(p.id)),
          };
        }
        return u;
      })
    );
  };

  const handleUpdateVerification = (id: string, status: 'Terverifikasi' | 'Ditolak') => {
    if (!isAuthenticated || !isAdmin) return;
    setUmkmList((prev) =>
      prev.map((u) => (u.id === id ? { ...u, statusVerifikasi: status } : u))
    );
  };

  // Surat SKU handlers
  const handleSaveSurat = (newSurat: LayananSurat) => {
    if (!isAuthenticated) return;
    if (!isAdmin && (!currentUser.nik || newSurat.nikPemohon !== currentUser.nik)) return;
    const sanitizedSurat: LayananSurat = isAdmin
      ? newSurat
      : { ...newSurat, status: 'Menunggu Persetujuan' };

    setSuratList((prev) => {
      const exists = prev.some((s) => s.id === sanitizedSurat.id);
      if (exists) {
        return prev.map((s) => {
          if (s.id !== sanitizedSurat.id) return s;
          if (!isAdmin && s.nikPemohon !== currentUser.nik) return s;
          return sanitizedSurat;
        });
      }
      return [sanitizedSurat, ...prev];
    });
    if (isAdmin && sanitizedSurat.umkmId && sanitizedSurat.status === 'Disetujui') {
      setUmkmList((prev) =>
        prev.map((u) =>
          u.id === sanitizedSurat.umkmId ? { ...u, skuStatus: 'Diterbitkan' } : u
        )
      );
    }
  };

  const handleDeleteSurat = (id: string) => {
    if (!isAuthenticated) return;
    setSuratList((prev) =>
      prev.filter((s) => {
        if (s.id !== id) return true;
        return !(isAdmin || (currentUser.nik && s.nikPemohon === currentUser.nik));
      })
    );
  };

  const handleDeleteMultipleSurat = (ids: string[]) => {
    if (!isAuthenticated) return;
    const idSet = new Set(ids);
    setSuratList((prev) =>
      prev.filter((s) => {
        if (!idSet.has(s.id)) return true;
        return !(isAdmin || (currentUser.nik && s.nikPemohon === currentUser.nik));
      })
    );
  };

  // Pengaduan Warga Handlers
  const handleSavePengaduan = (newPgd: PengaduanWarga) => {
    if (!isAuthenticated) return;
    if (!isAdmin && (!currentUser.nik || newPgd.nikPelapor !== currentUser.nik)) return;
    setPengaduanList((prev) => {
      const exists = prev.some((p) => p.id === newPgd.id);
      if (exists) {
        return prev.map((p) => {
          if (p.id !== newPgd.id) return p;
          if (!isAdmin && p.nikPelapor !== currentUser.nik) return p;
          return newPgd;
        });
      }
      return [newPgd, ...prev];
    });
  };

  const handleDeletePengaduan = (id: string) => {
    if (!isAuthenticated) return;
    setPengaduanList((prev) =>
      prev.filter((p) => {
        if (p.id !== id) return true;
        return !(isAdmin || (currentUser.nik && p.nikPelapor === currentUser.nik));
      })
    );
  };

  const handleDeleteMultiplePengaduan = (ids: string[]) => {
    if (!isAuthenticated) return;
    const setIds = new Set(ids);
    setPengaduanList((prev) =>
      prev.filter((p) => {
        if (!setIds.has(p.id)) return true;
        return !(isAdmin || (currentUser.nik && p.nikPelapor === currentUser.nik));
      })
    );
  };

  const handleUpdateSuratStatus = (id: string, status: 'Disetujui' | 'Ditolak') => {
    if (!isAuthenticated || !isAdmin) return;
    setSuratList((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              status,
              tanggalPenerbitan: status === 'Disetujui' ? new Date().toISOString().split('T')[0] : s.tanggalPenerbitan,
            }
          : s
      )
    );
  };

  const handleOpenSkuForWarga = (warga: Warga) => {
    setPrefilledSkuWarga(warga);
    const relatedUmkm = umkmList.find((u) => u.nikPemilik === warga.nik);
    setPrefilledSkuUmkm(relatedUmkm || null);
    setActiveTab('layanan_sku');
  };

  const handleOpenSkuForUmkm = (umkm: Umkm) => {
    setPrefilledSkuUmkm(umkm);
    const relatedW = wargaList.find((w) => w.nik === umkm.nikPemilik);
    setPrefilledSkuWarga(relatedW || null);
    setActiveTab(isAdmin ? 'layanan_sku' : 'warga_sku');
  };

  const handleNavigateToMap = (umkmId: string) => {
    setFocusedMapUmkmId(umkmId);
    setActiveTab('gis_map');
  };

  const handleExportFullLaporan = () => {
    if (!isAuthenticated || !isAdmin) return;
    exportFullLaporanExcel(wargaList, umkmList, suratList);
  };

  // Calculate counter for badges
  const myUmkmCount = umkmList.filter((u) => u.nikPemilik === currentUser.nik).length;
  const mySkuCount = suratList.filter((s) => s.nikPemohon === currentUser.nik).length;
  const pendingPengaduanCount = isAdmin 
    ? pengaduanList.filter((p) => p.status === 'Menunggu Verifikasi').length 
    : pengaduanList.filter((p) => p.nikPelapor === currentUser.nik && p.status === 'Sedang Diproses').length;

  const getHeaderTitle = (tab: string) => {
    switch (tab) {
      case 'dashboard':
      case 'warga_dashboard':
        return isAdmin 
          ? { title: 'Dashboard', subtitle: 'Pemerintah Desa Sukamaju • Kec. Cilaku' }
          : { title: 'Dashboard Warga', subtitle: 'Portal Layanan Mandiri Desa Sukamaju' };
      case 'warga':
      case 'warga_keluarga':
        return isAdmin
          ? { title: 'Data Warga & KK', subtitle: 'Pencatatan Kependudukan Desa Sukamaju' }
          : { title: 'Data Keluarga', subtitle: 'Pencatatan Anggota Kartu Keluarga (KK)' };
      case 'umkm_manage':
      case 'warga_umkm':
        return isAdmin
          ? { title: 'Data & Legalitas UMKM', subtitle: 'Pendataan Usaha Mikro & Legalitas NIB Desa' }
          : { title: 'Kelola UMKM Saya', subtitle: 'Pendaftaran Usaha, Produk & Omzet Usaha' };
      case 'katalog':
        return {
          title: 'Katalog Produk Desa',
          subtitle: 'Etalase Komoditas & Produk Unggulan Warga Desa Sukamaju'
        };
      case 'layanan_sku':
      case 'warga_sku':
        return isAdmin
          ? { title: 'Layanan Surat SKU', subtitle: 'Penerbitan Surat Keterangan Usaha Resmi' }
          : { title: 'Pengajuan SKU', subtitle: 'Permohonan Surat Usaha Mandiri Ber-QR' };
      case 'pengaduan':
      case 'warga_pengaduan':
        return isAdmin
          ? { title: 'Pengaduan Warga', subtitle: 'Pusat Aspirasi & Laporan Fasilitas Desa' }
          : { title: 'Lapor & Aspirasi', subtitle: 'Pengaduan Layanan & Usulan Pembangunan' };
      case 'gis_map':
        return {
          title: 'Peta GIS UMKM',
          subtitle: 'Pemetaan Spasial Titik Usaha & Potensi RW'
        };
      default:
        return isAdmin 
          ? { title: 'Dashboard', subtitle: 'Pemerintah Desa Sukamaju • Kec. Cilaku' }
          : { title: 'Dashboard Warga', subtitle: 'Portal Layanan Mandiri Desa Sukamaju' };
    }
  };

  const currentHeaderInfo = getHeaderTitle(activeTab);

  const handleNotificationClick = (notif: { id: string; tab: string }) => {
    if (!readNotifIds.includes(notif.id)) {
      const updated = [...readNotifIds, notif.id];
      setReadNotifIds(updated);
      try {
        localStorage.setItem('si_warga_read_notifs', JSON.stringify(updated));
      } catch {}
    }

    // Resolve target tab dynamically according to current role so screen never goes blank
    let targetTab = notif.tab;
    if (isAdmin) {
      if (targetTab === 'warga_sku') targetTab = 'layanan_sku';
      if (targetTab === 'warga_pengaduan') targetTab = 'pengaduan';
      if (targetTab === 'warga_umkm') targetTab = 'umkm_manage';
      if (targetTab === 'warga_dashboard') targetTab = 'dashboard';
      if (targetTab === 'warga_keluarga') targetTab = 'warga';
    } else {
      if (targetTab === 'layanan_sku') targetTab = 'warga_sku';
      if (targetTab === 'pengaduan') targetTab = 'warga_pengaduan';
      if (targetTab === 'umkm_manage') targetTab = 'warga_umkm';
      if (targetTab === 'dashboard') targetTab = 'warga_dashboard';
      if (targetTab === 'warga') targetTab = 'warga_keluarga';
    }

    setActiveTab(targetTab);
    setIsNotifOpen(false);
  };

  // 1. LANDING PAGE VIEW (Halaman Awal & Seluruh Katalog Produk UMKM untuk Pengunjung & Warga)
  if (currentView === 'landing') {
    return (
      <div className={`min-h-screen bg-slate-50 text-slate-800 ${tmpl.fontClass} ${fontSizeMode === 'large' ? 'text-[15px]' : ''}`}>
        <LandingPage
          umkmList={umkmList}
          currentUser={currentUser}
          isAuthenticated={isAuthenticated}
          cartItems={cartItems}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenLogin={() => {
            setLoginCheckoutNotice(null);
            setPendingCheckoutAfterLogin(false);
            setIsLoginModalOpen(true);
          }}
          onNavigateToDashboard={() => {
            if (isAuthenticated) {
              setCurrentView('dashboard');
              try {
                localStorage.setItem('si_warga_current_view', 'dashboard');
              } catch {}
            } else {
              setLoginCheckoutNotice('Silakan masuk untuk mengakses Dashboard Layanan Desa Sukamaju.');
              setIsLoginModalOpen(true);
            }
          }}
          onOpenTemplatePicker={() => setIsTemplatePickerOpen(true)}
          onLogout={handleLogout}
        />

        {/* Shopping Cart Drawer Modal */}
        <CartDrawerModal
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cartItems={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveCartItem}
          onClearCart={handleClearCart}
          onProceedToCheckout={handleProceedToCheckoutFromCart}
          isAuthenticated={isAuthenticated}
        />

        {/* Checkout Modal */}
        <CheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cartItems={cartItems}
          currentUser={currentUser}
          onCompleteOrder={handleCompleteOrder}
        />

        {/* Unified Login & Register Modal for Guest Checkout */}
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => {
            setIsLoginModalOpen(false);
            setPendingCheckoutAfterLogin(false);
            setLoginCheckoutNotice(null);
          }}
          onLoginSuccess={handleLoginSuccess}
          availableUsers={usersList}
          onRegisterUser={handleRegisterUser}
          wargaList={wargaList}
          checkoutNotice={loginCheckoutNotice}
        />

        {/* UI/UX Template & Theme Picker Modal */}
        <TemplatePickerModal
          isOpen={isTemplatePickerOpen}
          onClose={() => setIsTemplatePickerOpen(false)}
          currentTemplateId={currentTemplateId}
          onSelectTemplate={handleSelectTemplate}
          fontSizeMode={fontSizeMode}
          onToggleFontSize={handleToggleFontSize}
          densityMode={densityMode}
          onToggleDensity={handleToggleDensity}
        />
      </div>
    );
  }

  // 2. DASHBOARD VIEW: Jika user belum login, tampilkan Unified Login Page dengan tombol kembali ke Toko
  if (!isAuthenticated) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        availableUsers={usersList}
        onRegisterUser={handleRegisterUser}
        wargaList={wargaList}
        onBackToLanding={() => {
          setCurrentView('landing');
          try {
            localStorage.setItem('si_warga_current_view', 'landing');
          } catch {}
        }}
      />
    );
  }

  return (
    <div className={`flex h-screen overflow-hidden bg-slate-50 text-slate-800 ${tmpl.fontClass} ${fontSizeMode === 'large' ? 'text-[15px]' : ''}`}>
      
      {/* 1. SIDEBAR NAVIGASI KIRI */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onSwitchUser={handleSwitchUser}
        onLogout={handleLogout}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        availableUsers={usersList}
        isMaskedNik={isMaskedNik}
        setIsMaskedNik={setIsMaskedNik}
        onOpenArchitecture={() => setIsArchitectureModalOpen(true)}
        currentTemplateId={currentTemplateId}
        onOpenTemplatePicker={() => setIsTemplatePickerOpen(true)}
        onOpenLandingCatalog={() => {
          setCurrentView('landing');
          try {
            localStorage.setItem('si_warga_current_view', 'landing');
          } catch {}
        }}
        wargaCount={isAdmin ? wargaList.length : undefined}
        umkmCount={isAdmin ? umkmList.length : myUmkmCount}
        skuCount={isAdmin ? suratList.filter((s) => s.status === 'Menunggu Persetujuan').length : mySkuCount}
        pengaduanCount={pendingPengaduanCount}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* 2. KONTEN UTAMA & HEADER BAR */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        
        {/* Top Header Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 shrink-0 flex items-center justify-between gap-3">
          
          {/* Header Title & Hamburger Button */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={handleToggleSidebar}
              className="w-10 h-10 rounded-xl bg-slate-100/90 hover:bg-slate-200/80 active:scale-95 transition-colors flex flex-col items-center justify-center gap-[4px] cursor-pointer border border-slate-200/80 shrink-0"
              title={isSidebarCollapsed ? "Perbesar Sidebar" : "Kecilkan Sidebar"}
              aria-label="Menu Navigasi Sidebar"
            >
              <span className="w-4 h-[2px] bg-slate-800 rounded-full"></span>
              <span className="w-4 h-[2px] bg-slate-800 rounded-full"></span>
              <span className="w-4 h-[2px] bg-slate-800 rounded-full"></span>
            </button>

            <div className="flex flex-col min-w-0">
              <h1 className="font-bold text-slate-900 text-sm sm:text-base lg:text-lg tracking-tight leading-tight truncate">
                {currentHeaderInfo.title}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-tight truncate mt-0.5">
                {currentHeaderInfo.subtitle}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">

            {/* Notification Bell Button */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsNotifOpen(!isNotifOpen);
                  if (isHeaderMenuOpen) setIsHeaderMenuOpen(false);
                }}
                className="w-10 h-10 rounded-xl bg-slate-100/90 hover:bg-slate-200/80 active:scale-95 transition-colors flex items-center justify-center cursor-pointer border border-slate-200/80 relative text-slate-700 hover:text-slate-900 shrink-0"
                title="Pemberitahuan & Notifikasi Desa"
                aria-label="Pemberitahuan"
              >
                <Bell size={18} className="text-slate-700" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1 min-w-[18px] h-[18px] bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {isNotifOpen && (
                <div 
                  className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 p-0 z-50 animate-fadeIn overflow-hidden"
                >
                  <div className="p-3.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">Pemberitahuan</span>
                      {unreadCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                          {unreadCount} baru
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                          Semua terbaca
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllNotifsRead}
                        className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck size={13} />
                        <span>Tandai Semua Dibaca</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {activeNotifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500 space-y-1">
                        <CheckCircle size={24} className="mx-auto text-emerald-500 mb-1" />
                        <p className="font-bold text-slate-700">Tidak ada notifikasi baru</p>
                        <p className="text-[11px] text-slate-400">Semua aktivitas sistem dalam keadaan lancar.</p>
                      </div>
                    ) : (
                      activeNotifications.map((notif) => {
                        const isRead = readNotifIds.includes(notif.id);
                        return (
                          <div
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`p-3.5 hover:bg-slate-50/90 transition cursor-pointer flex items-start gap-3 ${
                              !isRead ? 'bg-indigo-50/40' : ''
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              notif.type === 'sku'
                                ? 'bg-purple-100 text-purple-700'
                                : notif.type === 'pengaduan'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}>
                              {notif.type === 'sku' ? (
                                <FileText size={16} />
                              ) : notif.type === 'pengaduan' ? (
                                <MessageSquare size={16} />
                              ) : (
                                <Store size={16} />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className={`text-xs font-bold truncate ${!isRead ? 'text-slate-900 font-black' : 'text-slate-700'}`}>
                                  {notif.title}
                                </span>
                                <span className="text-[10px] text-slate-400 font-medium shrink-0">
                                  {notif.time}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                                {notif.desc}
                              </p>
                            </div>
                            {!isRead && (
                              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1.5"></span>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="p-2.5 bg-slate-50/80 border-t border-slate-100 text-center">
                    <button
                      onClick={() => setIsNotifOpen(false)}
                      className="text-xs text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Ekspor Laporan Excel Lengkap (.xlsx) untuk Admin */}
            {isAdmin && (
              <button
                onClick={handleExportFullLaporan}
                className="h-10 flex items-center gap-1.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Unduh seluruh rekapitulasi data ke Microsoft Excel (.xlsx)"
              >
                <FileSpreadsheet size={15} className="shrink-0" />
                <span className="hidden md:inline">Rekap Excel</span>
              </button>
            )}

            {/* Quick Button ke Toko & Katalog UMKM (Halaman Awal) */}
            <button
              onClick={() => {
                setCurrentView('landing');
                try {
                  localStorage.setItem('si_warga_current_view', 'landing');
                } catch {}
              }}
              className="h-10 flex items-center gap-1.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Kunjungi Toko UMKM & Halaman Awal Desa Sukamaju"
            >
              <Store size={15} className="text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">Toko UMKM</span>
            </button>

            {/* Menu Dropdown Ringkas */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsHeaderMenuOpen(!isHeaderMenuOpen);
                  if (isNotifOpen) setIsNotifOpen(false);
                }}
                className={`h-10 flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isHeaderMenuOpen
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100/90 hover:bg-slate-200/80 text-slate-700 border border-slate-200/80'
                }`}
                title="Buka menu cepat: Profil, Ganti Tema & Keluar"
              >
                <SlidersHorizontal size={14} className={isHeaderMenuOpen ? 'text-white' : 'text-slate-600'} />
                <span className="hidden sm:inline">Menu</span>
                <ChevronDown size={12} className={`transition-transform duration-150 ${isHeaderMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Popover Menu Dropdown */}
              {isHeaderMenuOpen && (
                <div 
                  className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-fadeIn divide-y divide-slate-100"
                  onClick={() => setIsHeaderMenuOpen(false)}
                >
                  {/* Profil Pengguna Item */}
                  <div className="p-2 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setIsProfileModalOpen(true)}
                      className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition cursor-pointer flex-1"
                    >
                      <img
                        src={sanitizeSafeImageUrl(currentUser.avatarUrl, '/src/assets/images/avatar_ketua_rw_1790656770155.jpg')}
                        alt={currentUser.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{currentUser.name}</div>
                        <div className="text-[11px] text-indigo-600 font-semibold">Lihat Profil Akun</div>
                      </div>
                    </button>
                  </div>

                  <div className="py-1 space-y-0.5">
                    <button
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setCurrentView('landing');
                        try {
                          localStorage.setItem('si_warga_current_view', 'landing');
                        } catch {}
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-emerald-50 text-xs font-semibold text-slate-700 hover:text-emerald-900 transition cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2">
                        <Store size={14} className="text-emerald-600" />
                        <span>Toko UMKM (Halaman Awal)</span>
                      </div>
                    </button>

                    <button
                      onClick={() => setIsTemplatePickerOpen(true)}
                      className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-amber-50 text-xs font-semibold text-slate-700 hover:text-amber-900 transition cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2">
                        <Palette size={14} className="text-amber-600" />
                        <span>Ganti Tema UI</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: tmpl.primaryHex }}
                        />
                        <span className="text-[11px] text-slate-500 font-medium truncate max-w-[85px]">{tmpl.name}</span>
                      </div>
                    </button>
                  </div>

                  {/* Single clean Logout / Switch Account Item */}
                  <div className="pt-1">
                    <button
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-rose-50 text-xs font-semibold text-rose-600 transition cursor-pointer text-left"
                      title="Keluar dari sesi atau ganti akun Admin / Warga"
                    >
                      <div className="flex items-center gap-2">
                        <LogOut size={14} />
                        <span>Keluar / Ganti Akun</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {currentUser.role === 'super_admin' ? 'Admin' : 'Warga'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Content Views */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-50/60">
          <div key={activeTab} className="max-w-7xl mx-auto space-y-6 animate-fade-in-slide-up">
            
            {/* 1. DASHBOARD VIEW (Unified for both admin and warga) */}
            {(activeTab === 'dashboard' || activeTab === 'warga_dashboard') && (
              isAdmin ? (
                <DashboardStats
                  wargaList={wargaList}
                  umkmList={umkmList}
                  suratList={suratList}
                  currentUser={currentUser}
                  onNavigateTab={setActiveTab}
                  onOpenAddWarga={() => setActiveTab('warga')}
                  onOpenAddUmkm={() => setActiveTab('umkm_manage')}
                  onOpenGenerateSku={() => setActiveTab('layanan_sku')}
                  currentTemplate={tmpl}
                  onOpenTemplatePicker={() => setIsTemplatePickerOpen(true)}
                  onSelectTemplate={handleSelectTemplate}
                />
              ) : (
                <WargaDashboard
                  currentUser={currentUser}
                  wargaList={wargaList}
                  umkmList={umkmList}
                  suratList={suratList}
                  onNavigateTab={setActiveTab}
                  onOpenSelfRegisterUmkm={() => setActiveTab('warga_umkm')}
                  onOpenSelfSubmitSku={() => setActiveTab('warga_sku')}
                  onViewSuratDetail={() => setActiveTab('warga_sku')}
                  currentTemplate={tmpl}
                  onOpenTemplatePicker={() => setIsTemplatePickerOpen(true)}
                  onSelectTemplate={handleSelectTemplate}
                />
              )
            )}

            {/* 2. WARGA / KELUARGA VIEW */}
            {(activeTab === 'warga' || activeTab === 'warga_keluarga') && (
              isAdmin ? (
                <WargaManagement
                  wargaList={wargaList}
                  onSaveWarga={handleSaveWarga}
                  onDeleteWarga={handleDeleteWarga}
                  onDeleteMultipleWarga={handleDeleteMultipleWarga}
                  onImportWarga={handleImportWarga}
                  currentUser={currentUser}
                  isMaskedNik={isMaskedNik}
                  setIsMaskedNik={setIsMaskedNik}
                  umkmList={umkmList}
                  onOpenCreateSkuForWarga={handleOpenSkuForWarga}
                  onSaveSurat={handleSaveSurat}
                />
              ) : (
                <WargaKeluarga
                  currentUser={currentUser}
                  wargaList={wargaList}
                />
              )
            )}

            {/* 3. UMKM VIEW */}
            {(activeTab === 'umkm_manage' || activeTab === 'warga_umkm') && (
              isAdmin ? (
                <UmkmManagement
                  umkmList={umkmList}
                  wargaList={wargaList}
                  onSaveUmkm={handleSaveUmkm}
                  onDeleteUmkm={handleDeleteUmkm}
                  onUpdateVerification={handleUpdateVerification}
                  currentUser={currentUser}
                  onOpenGenerateSkuForUmkm={handleOpenSkuForUmkm}
                  isMaskedNik={isMaskedNik}
                />
              ) : (
                <WargaUmkmSelfService
                  currentUser={currentUser}
                  wargaList={wargaList}
                  umkmList={umkmList}
                  onSaveUmkm={handleSaveUmkm}
                  onOpenSubmitSkuForUmkm={handleOpenSkuForUmkm}
                />
              )
            )}

            {/* 3.5. KATALOG PRODUK VIEW */}
            {activeTab === 'katalog' && (
              <UmkmCatalog
                umkmList={umkmList}
                onNavigateToMap={(umkmId) => {
                  setFocusedMapUmkmId(umkmId);
                  setActiveTab('gis_map');
                }}
                onSaveProduct={handleSaveProduct}
                onDeleteProduct={handleDeleteProduct}
                onDeleteMultipleProducts={handleDeleteMultipleProducts}
                currentUser={currentUser}
              />
            )}

            {/* 4. LAYANAN SURAT SKU VIEW */}
            {(activeTab === 'layanan_sku' || activeTab === 'warga_sku') && (
              isAdmin ? (
                <SkuGeneratorModal
                  wargaList={wargaList}
                  umkmList={umkmList}
                  suratList={suratList}
                  onSaveSurat={handleSaveSurat}
                  onUpdateSuratStatus={handleUpdateSuratStatus}
                  onDeleteSurat={handleDeleteSurat}
                  onDeleteMultipleSurat={handleDeleteMultipleSurat}
                  currentUser={currentUser}
                  initialSelectedUmkm={prefilledSkuUmkm}
                  initialSelectedWarga={prefilledSkuWarga}
                />
              ) : (
                <WargaSkuSubmission
                  currentUser={currentUser}
                  wargaList={wargaList}
                  umkmList={umkmList}
                  suratList={suratList}
                  onSaveSurat={handleSaveSurat}
                  onDeleteSurat={handleDeleteSurat}
                  onDeleteMultipleSurat={handleDeleteMultipleSurat}
                  initialSelectedUmkm={prefilledSkuUmkm}
                />
              )
            )}

            {/* 5. PENGADUAN WARGA VIEW */}
            {(activeTab === 'pengaduan' || activeTab === 'warga_pengaduan') && (
              <PengaduanWargaView
                currentUser={currentUser}
                wargaList={wargaList}
                pengaduanList={pengaduanList}
                onSavePengaduan={handleSavePengaduan}
                onDeletePengaduan={handleDeletePengaduan}
                onDeleteMultiplePengaduan={handleDeleteMultiplePengaduan}
                isAdmin={isAdmin}
              />
            )}

            {/* 6. PETA GIS SPASIAL (Shared) */}
            {activeTab === 'gis_map' && (
              <GisMap
                umkmList={umkmList}
                selectedUmkmId={focusedMapUmkmId}
                onOpenAddUmkmWithCoords={() => {
                  setActiveTab(isAdmin ? 'umkm_manage' : 'warga_umkm');
                }}
              />
            )}

            {/* 7. SAFE FALLBACK (Guarantees content NEVER goes blank if unknown tab is received) */}
            {activeTab !== 'dashboard' &&
              activeTab !== 'warga_dashboard' &&
              activeTab !== 'warga' &&
              activeTab !== 'warga_keluarga' &&
              activeTab !== 'umkm_manage' &&
              activeTab !== 'warga_umkm' &&
              activeTab !== 'katalog' &&
              activeTab !== 'layanan_sku' &&
              activeTab !== 'warga_sku' &&
              activeTab !== 'pengaduan' &&
              activeTab !== 'warga_pengaduan' &&
              activeTab !== 'gis_map' && (
                isAdmin ? (
                  <DashboardStats
                    wargaList={wargaList}
                    umkmList={umkmList}
                    suratList={suratList}
                    currentUser={currentUser}
                    onNavigateTab={setActiveTab}
                    onOpenAddWarga={() => setActiveTab('warga')}
                    onOpenAddUmkm={() => setActiveTab('umkm_manage')}
                    onOpenGenerateSku={() => setActiveTab('layanan_sku')}
                    currentTemplate={tmpl}
                    onOpenTemplatePicker={() => setIsTemplatePickerOpen(true)}
                    onSelectTemplate={handleSelectTemplate}
                  />
                ) : (
                  <WargaDashboard
                    currentUser={currentUser}
                    wargaList={wargaList}
                    umkmList={umkmList}
                    suratList={suratList}
                    onNavigateTab={setActiveTab}
                    onOpenSelfRegisterUmkm={() => setActiveTab('warga_umkm')}
                    onOpenSelfSubmitSku={() => setActiveTab('warga_sku')}
                    onViewSuratDetail={() => setActiveTab('warga_sku')}
                    currentTemplate={tmpl}
                    onOpenTemplatePicker={() => setIsTemplatePickerOpen(true)}
                    onSelectTemplate={handleSelectTemplate}
                  />
                )
              )}

          </div>
        </main>
      </div>

      {/* Database Schema & REST API Architecture Specification Modal */}
      <SystemArchitectureModal
        isOpen={isArchitectureModalOpen}
        onClose={() => setIsArchitectureModalOpen(false)}
        currentUser={currentUser}
      />

      {/* UI/UX Template & Theme Picker Modal */}
      <TemplatePickerModal
        isOpen={isTemplatePickerOpen}
        onClose={() => setIsTemplatePickerOpen(false)}
        currentTemplateId={currentTemplateId}
        onSelectTemplate={handleSelectTemplate}
        fontSizeMode={fontSizeMode}
        onToggleFontSize={handleToggleFontSize}
        densityMode={densityMode}
        onToggleDensity={handleToggleDensity}
      />

      {/* Shopping Cart Drawer Modal */}
      <CartDrawerModal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onProceedToCheckout={handleProceedToCheckoutFromCart}
        isAuthenticated={isAuthenticated}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cartItems}
        currentUser={currentUser}
        onCompleteOrder={handleCompleteOrder}
      />

      {/* Unified Login & Register Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          setPendingCheckoutAfterLogin(false);
          setLoginCheckoutNotice(null);
        }}
        onLoginSuccess={handleLoginSuccess}
        availableUsers={usersList}
        onRegisterUser={handleRegisterUser}
        wargaList={wargaList}
        checkoutNotice={loginCheckoutNotice}
      />

      {/* User Profile Modal (Ketua RW & Administrator) */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUser={currentUser}
        onSaveUser={handleSaveUserProfile}
        onLogout={handleLogout}
        onSwitchUser={handleSwitchUser}
        availableUsers={usersList}
      />
    </div>
  );
}
