import type {
  KopSuratConfig,
  LayananSurat,
  PengaduanWarga,
  PesananProduk,
  ProdukUmkm,
  Umkm,
  User,
  Warga,
} from '../types';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }

  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  let payload: unknown = null;
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    if (response.status === 404 && !contentType.includes('application/json')) {
      throw new Error(
        'Server backend API belum merespons (404). Silakan muat ulang halaman atau pastikan server berjalan.'
      );
    }
    const errMsg =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : `Permintaan gagal (${response.status}).`;
    throw new Error(errMsg);
  }

  return payload as T;
}

export interface AppDataResponse {
  usersList: User[];
  wargaList: Warga[];
  umkmList: Umkm[];
  suratList: LayananSurat[];
  pengaduanList: PengaduanWarga[];
  ordersList: PesananProduk[];
  kopSurat: KopSuratConfig;
}

export const apiClient = {
  getPublicBootstrap(): Promise<{ umkmList: Umkm[]; kopSurat: KopSuratConfig }> {
    return apiRequest('/api/public/bootstrap');
  },

  verifySuratToken(qrCodeToken: string): Promise<{
    valid: boolean;
    surat?: Partial<LayananSurat>;
  }> {
    return apiRequest('/api/sku/verify', {
      method: 'POST',
      body: JSON.stringify({ qrCodeToken }),
    });
  },

  login(identifier: string, password: string): Promise<{ token: string; user: User }> {
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
  },

  register(data: {
    name: string;
    email: string;
    password: string;
    nik?: string;
    phone?: string;
  }): Promise<{ token: string; user: User }> {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getAppData(): Promise<AppDataResponse> {
    return apiRequest('/api/app-data');
  },

  updateProfile(
    patch: Partial<User> & { currentPassword?: string; newPassword?: string }
  ): Promise<{ user: User }> {
    return apiRequest('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },

  saveWarga(warga: Warga): Promise<{ warga: Warga }> {
    return apiRequest('/api/warga', {
      method: 'POST',
      body: JSON.stringify(warga),
    });
  },

  deleteWarga(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/warga/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  deleteMultipleWarga(ids: string[]): Promise<{ ok: boolean }> {
    return apiRequest('/api/warga/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  importWarga(wargaList: Warga[]): Promise<{ ok: boolean; count: number }> {
    return apiRequest('/api/warga/import', {
      method: 'POST',
      body: JSON.stringify({ wargaList }),
    });
  },

  saveUmkm(umkm: Umkm): Promise<{ umkm: Umkm }> {
    return apiRequest('/api/umkm', {
      method: 'POST',
      body: JSON.stringify(umkm),
    });
  },

  verifyUmkm(id: string, status: 'Terverifikasi' | 'Ditolak'): Promise<{ ok: boolean }> {
    return apiRequest(`/api/umkm/${encodeURIComponent(id)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteUmkm(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/umkm/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  saveProduct(product: ProdukUmkm, targetUmkmId: string): Promise<{ product: ProdukUmkm }> {
    return apiRequest('/api/produk', {
      method: 'POST',
      body: JSON.stringify({ product, targetUmkmId }),
    });
  },

  deleteProduct(productId: string, umkmId: string): Promise<{ ok: boolean }> {
    return apiRequest(
      `/api/produk/${encodeURIComponent(umkmId)}/${encodeURIComponent(productId)}`,
      { method: 'DELETE' }
    );
  },

  deleteMultipleProducts(refs: Array<{ productId: string; umkmId: string }>): Promise<{ ok: boolean }> {
    return apiRequest('/api/produk/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ refs }),
    });
  },

  saveSurat(surat: LayananSurat): Promise<{ surat: LayananSurat }> {
    return apiRequest('/api/surat', {
      method: 'POST',
      body: JSON.stringify(surat),
    });
  },

  updateSuratStatus(id: string, status: 'Disetujui' | 'Ditolak'): Promise<{ ok: boolean }> {
    return apiRequest(`/api/surat/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteSurat(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/surat/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  deleteMultipleSurat(ids: string[]): Promise<{ ok: boolean }> {
    return apiRequest('/api/surat/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  savePengaduan(pengaduan: PengaduanWarga): Promise<{ pengaduan: PengaduanWarga }> {
    return apiRequest('/api/pengaduan', {
      method: 'POST',
      body: JSON.stringify(pengaduan),
    });
  },

  deletePengaduan(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/pengaduan/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  deleteMultiplePengaduan(ids: string[]): Promise<{ ok: boolean }> {
    return apiRequest('/api/pengaduan/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  createOrder(order: PesananProduk): Promise<{ order: PesananProduk }> {
    return apiRequest('/api/orders', {
      method: 'POST',
      body: JSON.stringify(order),
    });
  },

  saveKopSurat(config: KopSuratConfig): Promise<{ kopSurat: KopSuratConfig }> {
    return apiRequest('/api/settings/kop-surat', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },
};
