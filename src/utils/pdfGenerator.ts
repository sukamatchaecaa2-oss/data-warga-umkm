import { jsPDF } from 'jspdf';
import { formatDateIndo } from './masking';
import { Umkm, Warga, KopSuratConfig } from '../types';

export interface SkuLetterData {
  nomorSurat: string;
  warga: Warga;
  umkm: Umkm;
  keperluan: string;
  tanggalSurat: string;
  pejabatNama: string;
  pejabatJabatan: string;
  pejabatNip?: string;
  desaNama: string;
  kecamatanNama: string;
  kabupatenNama: string;
  qrCodeUrl?: string;
  kopSurat?: KopSuratConfig;
}

export function generateSkuPdf(data: SkuLetterData): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let currentY = 18;

  // --- KOP SURAT ---
  const line1 = data.kopSurat?.pemerintahDaerah || `PEMERINTAH KABUPATEN ${data.kabupatenNama.toUpperCase()}`;
  const line2 = data.kopSurat?.kecamatan || `KECAMATAN ${data.kecamatanNama.toUpperCase()}`;
  const line3 = data.kopSurat?.desa || `KANTOR KEPALA DESA ${data.desaNama.toUpperCase()}`;
  const line4 = data.kopSurat?.alamat || 'Jl. Raya Sukamaju No. 12 Kode Pos 43285 Telp. (0263) 223344';
  const line5 = data.kopSurat?.kontak || 'Website: https://sukamaju.desa.id | Email: sekretariat@sukamaju.desa.id';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(line1, pageWidth / 2, currentY, { align: 'center' });
  currentY += 5;
  doc.text(line2, pageWidth / 2, currentY, { align: 'center' });
  currentY += 6;
  doc.setFontSize(13);
  doc.text(line3, pageWidth / 2, currentY, { align: 'center' });
  currentY += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);
  doc.text(line4, pageWidth / 2, currentY, { align: 'center' });
  currentY += 4;
  doc.text(line5, pageWidth / 2, currentY, { align: 'center' });
  currentY += 4;

  // Double horizontal rule
  doc.setDrawColor(20, 20, 20);
  doc.setLineWidth(0.8);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 1;
  doc.setLineWidth(0.2);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 8;

  // --- JUDUL SURAT ---
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('SURAT KETERANGAN USAHA (SKU)', pageWidth / 2, currentY, { align: 'center' });
  // Underline title
  const textWidth = doc.getTextWidth('SURAT KETERANGAN USAHA (SKU)');
  doc.setLineWidth(0.4);
  doc.line((pageWidth - textWidth) / 2, currentY + 1, (pageWidth + textWidth) / 2, currentY + 1);
  currentY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Nomor: ${data.nomorSurat}`, pageWidth / 2, currentY, { align: 'center' });
  currentY += 10;

  // --- PEMBUKA ---
  const introText = `Yang bertanda tangan di bawah ini, Kepala Desa ${data.desaNama}, Kecamatan ${data.kecamatanNama}, Kabupaten ${data.kabupatenNama}, Provinsi Jawa Barat, menerangkan dengan sebenarnya bahwa:`;
  const splitIntro = doc.splitTextToSize(introText, contentWidth);
  doc.text(splitIntro, margin, currentY);
  currentY += splitIntro.length * 5 + 4;

  // --- BIODATA WARGA / PEMOHON ---
  const leftColX = margin + 5;
  const colonX = margin + 50;
  const valColX = margin + 54;
  const lineSpacing = 5.2;

  const residentFields = [
    { label: 'Nama Lengkap', value: data.warga.namaLengkap },
    { label: 'NIK', value: data.warga.nik },
    { label: 'Tempat / Tgl Lahir', value: `${data.warga.tempatLahir}, ${formatDateIndo(data.warga.tanggalLahir)}` },
    { label: 'Jenis Kelamin', value: data.warga.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan' },
    { label: 'Agama', value: data.warga.agama },
    { label: 'Pekerjaan', value: data.warga.pekerjaan },
    { label: 'Alamat KTP', value: `${data.warga.alamat}, RT ${data.warga.rt} / RW ${data.warga.rw}, ${data.warga.dusun}` },
  ];

  doc.setFontSize(9.5);
  residentFields.forEach((field) => {
    doc.setFont('helvetica', 'normal');
    doc.text(field.label, leftColX, currentY);
    doc.text(':', colonX, currentY);
    doc.setFont('helvetica', field.label === 'Nama Lengkap' || field.label === 'NIK' ? 'bold' : 'normal');
    doc.text(field.value, valColX, currentY);
    currentY += lineSpacing;
  });

  currentY += 4;

  // --- KETERANGAN USAHA ---
  const middleText = `Menerangkan bahwa nama tersebut di atas adalah benar-benar warga penduduk Desa ${data.desaNama} dan yang bersangkutan memiliki serta mengelola kegiatan usaha sebagai berikut:`;
  const splitMiddle = doc.splitTextToSize(middleText, contentWidth);
  doc.setFont('helvetica', 'normal');
  doc.text(splitMiddle, margin, currentY);
  currentY += splitMiddle.length * 5 + 4;

  const umkmFields = [
    { label: 'Nama Usaha', value: data.umkm.namaUsaha },
    { label: 'Bidang / Sektor Usaha', value: data.umkm.kategori },
    { label: 'Nomor Induk Berusaha (NIB)', value: data.umkm.nib || 'Dalam Proses Verifikasi Pemdes' },
    { label: 'Tahun Mulai Berdiri', value: `${data.umkm.tahunBerdiri}` },
    { label: 'Jumlah Tenaga Kerja', value: `${data.umkm.jumlahTenagaKerja} Orang` },
    { label: 'Alamat Lokasi Usaha', value: `${data.umkm.alamatUsaha}, RT ${data.umkm.rt}/RW ${data.umkm.rw}` },
    { label: 'Peruntukan Dokumen', value: data.keperluan || 'Kelengkapan Pengajuan Pembiayaan KUR / Legalitas Perbankan' },
  ];

  umkmFields.forEach((field) => {
    doc.setFont('helvetica', 'normal');
    doc.text(field.label, leftColX, currentY);
    doc.text(':', colonX, currentY);
    doc.setFont('helvetica', field.label === 'Nama Usaha' ? 'bold' : 'normal');
    doc.text(field.value, valColX, currentY);
    currentY += lineSpacing;
  });

  currentY += 4;

  // --- PENUTUP ---
  const closingText = `Demikian Surat Keterangan Usaha ini kami terbitkan dan berikan kepada yang bersangkutan untuk dapat dipergunakan sebagaimana mestinya dan sesuai dengan ketentuan peraturan perundang-undangan.`;
  const splitClosing = doc.splitTextToSize(closingText, contentWidth);
  doc.setFont('helvetica', 'normal');
  doc.text(splitClosing, margin, currentY);
  currentY += splitClosing.length * 5 + 8;

  // --- TANDA TANGAN & STEMPEL ---
  const ttdX = pageWidth - margin - 65;
  doc.text(`${data.desaNama}, ${formatDateIndo(data.tanggalSurat)}`, ttdX, currentY);
  currentY += 5;
  doc.setFont('helvetica', 'bold');
  doc.text(data.pejabatJabatan.toUpperCase(), ttdX, currentY);
  currentY += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  doc.text('(Tanda Tangan & Cap Digital Resmi)', ttdX, currentY);
  currentY += 18;

  // Digital Stamp Box
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.3);
  doc.rect(ttdX - 3, currentY - 16, 68, 14);
  doc.setTextColor(37, 99, 235);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('TERVERIFIKASI SISTEM PEMDES SUKAMAJU', ttdX, currentY - 11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Kode Dokumen: SKU-${data.umkm.id.slice(0, 6).toUpperCase()}-2026`, ttdX, currentY - 6);

  currentY += 3;
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(data.pejabatNama, ttdX, currentY);
  
  const nameWidth = doc.getTextWidth(data.pejabatNama);
  doc.setLineWidth(0.3);
  doc.line(ttdX, currentY + 0.8, ttdX + nameWidth, currentY + 0.8);
  
  if (data.pejabatNip) {
    currentY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`NIP: ${data.pejabatNip}`, ttdX, currentY);
  }

  // --- FOOTER & QR VERIFICATION INFO ---
  const footerY = 278;
  doc.setDrawColor(210, 210, 210);
  doc.setLineWidth(0.2);
  doc.line(margin, footerY, pageWidth - margin, footerY);

  doc.setFontSize(7.5);
  doc.setTextColor(120, 120, 120);
  doc.text('Dokumen ini resmi diterbitkan oleh Sistem Informasi Pendataan Warga & UMKM Desa Sukamaju.', margin, footerY + 4);
  doc.text('Verifikasi keabsahan dokumen dapat dipindai secara digital melalui tautan terdaftar pada database desa.', margin, footerY + 7.5);

  // Save the PDF
  const cleanFilename = `SKU_${data.warga.namaLengkap.replace(/\s+/g, '_')}_${data.umkm.namaUsaha.replace(/\s+/g, '_')}.pdf`;
  doc.save(cleanFilename);
}
