export interface ApiEndpointDoc {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  summary: string;
  authRequired: boolean;
  allowedRoles: string[];
  requestPayload?: string;
  responseExample: string;
}

export const restApiSpecs: ApiEndpointDoc[] = [
  {
    method: 'GET',
    path: '/api/v1/warga',
    summary: 'Mendapatkan daftar data warga dengan filter RT/RW, bansos, dan pencarian NIK/Nama.',
    authRequired: true,
    allowedRoles: ['super_admin'],
    responseExample: `{
  "status": "success",
  "meta": { "page": 1, "per_page": 20, "total": 1248 },
  "data": [
    {
      "id": "c1f7b7e0-91a3-4889-b51c-8292cbb41091",
      "nik": "3201011204880002",
      "no_kk": "3201011204000001",
      "nama_lengkap": "Ahmad Fauzi",
      "jenis_kelamin": "L",
      "pekerjaan": "Wiraswasta",
      "alamat": "Jl. Melati No. 14",
      "rt": "02",
      "rw": "01",
      "dusun": "Dusun Krajan",
      "status_kesejahteraan": "Mampu (Non-Bansos)",
      "kategori_bansos": "Tidak Ada"
    }
  ]
}`,
  },
  {
    method: 'POST',
    path: '/api/v1/warga',
    summary: 'Pendaftaran atau input sensus data warga baru oleh admin.',
    authRequired: true,
    allowedRoles: ['super_admin'],
    requestPayload: `{
  "nik": "3201011204880002",
  "no_kk": "3201011204000001",
  "nama_lengkap": "Ahmad Fauzi",
  "tempat_lahir": "Bogor",
  "tanggal_lahir": "1988-04-12",
  "jenis_kelamin": "L",
  "agama": "Islam",
  "pekerjaan": "Wiraswasta",
  "hubungan_keluarga": "Kepala Keluarga",
  "alamat": "Jl. Melati No. 14",
  "rt": "02",
  "rw": "01",
  "dusun": "Dusun Krajan",
  "status_kependudukan": "tetap",
  "status_kesejahteraan": "Mampu (Non-Bansos)",
  "kategori_bansos": "Tidak Ada",
  "no_hp": "081377889900"
}`,
    responseExample: `{
  "status": "created",
  "message": "Data warga berhasil disimpan ke database kependudukan.",
  "data": { "id": "c1f7b7e0-91a3-4889-b51c-8292cbb41091", "nik": "3201**********0002" }
}`,
  },
  {
    method: 'GET',
    path: '/api/v1/umkm',
    summary: 'Mendapatkan katalog UMKM publik atau internal dengan filter sektor dan koordinat.',
    authRequired: false,
    allowedRoles: ['public', 'warga', 'super_admin'],
    responseExample: `{
  "status": "success",
  "total": 64,
  "data": [
    {
      "id": "umkm_1",
      "nama_usaha": "Kopi Sangrai Robusta Sukamaju",
      "kategori": "Kuliner & Makanan",
      "nama_pemilik": "Ahmad Fauzi",
      "omzet_bulanan": 18500000,
      "tenaga_kerja": 4,
      "koordinat": { "lat": -6.5952, "lng": 106.8166 },
      "no_whatsapp": "081377889900",
      "produk_unggulan_count": 2
    }
  ]
}`,
  },
  {
    method: 'POST',
    path: '/api/v1/umkm',
    summary: 'Registrasi data UMKM baru oleh pemilik usaha atau admin.',
    authRequired: true,
    allowedRoles: ['super_admin', 'warga'],
    requestPayload: `{
  "nik_pemilik": "3201011204880002",
  "nama_usaha": "Kopi Sangrai Robusta Sukamaju",
  "kategori": "Kuliner & Makanan",
  "nib": "9120004561234",
  "tahun_berdiri": 2021,
  "omzet_bulanan": 18500000,
  "jumlah_tenaga_kerja": 4,
  "alamat_usaha": "Jl. Melati No. 14",
  "rt": "02",
  "rw": "01",
  "latitude": -6.5952,
  "longitude": 106.8166,
  "no_whatsapp": "081377889900",
  "produk": [
    { "nama_produk": "Biji Robusta 250gr", "harga": 45000, "is_unggulan": true }
  ]
}`,
    responseExample: `{
  "status": "created",
  "message": "Pendaftaran UMKM berhasil dikirim dan menunggu verifikasi perangkat desa.",
  "data": { "id": "umkm_9921", "status_verifikasi": "Menunggu Verifikasi" }
}`,
  },
  {
    method: 'POST',
    path: '/api/v1/layanan-surat/sku',
    summary: 'Generate dan penerbitan Surat Keterangan Usaha (SKU) resmi dengan TTE dan QR Code.',
    authRequired: true,
    allowedRoles: ['super_admin'],
    requestPayload: `{
  "nik_pemohon": "3201011204880002",
  "umkm_id": "umkm_1",
  "keperluan": "Kelengkapan Pengajuan KUR Mikro BRI",
  "nomor_surat": "510/042/Pem-DS/IX/2026"
}`,
    responseExample: `{
  "status": "success",
  "nomor_surat": "510/042/Pem-DS/IX/2026",
  "qr_verification_token": "VERIF-SKU-2026-042-SMJ",
  "pdf_download_url": "/api/v1/layanan-surat/download/SKU-042.pdf"
}`,
  },
];
