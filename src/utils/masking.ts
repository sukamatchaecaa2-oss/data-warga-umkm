/**
 * Masking helper for sensitive national identity numbers (NIK)
 * Example: 3201011508890001 -> 3201**********0001
 */
export function maskNik(nik: string, isMasked: boolean = true): string {
  if (!nik) return '-';
  if (!isMasked) return nik;
  const clean = nik.replace(/\s+/g, '');
  if (clean.length <= 8) return '********';
  
  const prefix = clean.slice(0, 4);
  const suffix = clean.slice(-4);
  const middleMask = '*'.repeat(Math.max(4, clean.length - 8));
  return `${prefix}${middleMask}${suffix}`;
}

/**
 * Masking helper for Kartu Keluarga (KK)
 */
export function maskKk(noKk: string, isMasked: boolean = true): string {
  if (!noKk) return '-';
  if (!isMasked) return noKk;
  const clean = noKk.replace(/\s+/g, '');
  if (clean.length <= 8) return '********';
  
  const prefix = clean.slice(0, 4);
  const suffix = clean.slice(-4);
  const middleMask = '*'.repeat(Math.max(4, clean.length - 8));
  return `${prefix}${middleMask}${suffix}`;
}

/**
 * Masking phone number (e.g. 08123456789 -> 0812****6789)
 */
export function maskPhone(phone?: string, isMasked: boolean = true): string {
  if (!phone) return '-';
  if (!isMasked) return phone;
  if (phone.length <= 7) return phone;
  return `${phone.slice(0, 4)}****${phone.slice(-4)}`;
}

/**
 * Format Indonesian Rupiah currency
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format Indonesian Date (e.g., 14 Agustus 2024)
 */
export function formatDateIndo(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateStr;
  }
}

/**
 * Calculate age from birth date string
 */
export function calculateAge(birthDateStr: string): number {
  if (!birthDateStr) return 0;
  const birth = new Date(birthDateStr);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}
