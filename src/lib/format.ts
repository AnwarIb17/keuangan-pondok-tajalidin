const pad = (n: number) => String(n).padStart(2, '0');

/** Ubah angka menjadi format Rupiah, contoh: "Rp 1.250.000". */
export function rupiah(value: number): string {
  const n = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp ${new Intl.NumberFormat('id-ID').format(Math.abs(n))}`;
}

/** Format angka dengan pemisah ribuan, contoh: "1.250.000". */
export function thousands(value: number): string {
  if (!value) return '';
  return new Intl.NumberFormat('id-ID').format(Math.round(value));
}

/** Ubah "YYYY-MM-DD" menjadi "27 Desember 2026". */
export function formatDate(isoDate: string): string {
  if (!isoDate) return '-';
  const date = parseISODate(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

/** "YYYY-MM-DD" -> Date lokal (tanpa geser zona waktu). */
export function parseISODate(isoDate: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Tanggal hari ini dalam format "YYYY-MM-DD" (waktu lokal perangkat). */
export function todayISO(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Periode bulan berjalan, format "YYYY-MM". */
export function currentPeriod(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** Geser periode bulan sejumlah delta (boleh negatif). */
export function shiftPeriod(period: string, delta: number): string {
  const [y, m] = period.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  return currentPeriod(date);
}

/** "2026-12" -> "Desember 2026". */
export function monthLabel(period: string): string {
  const [y, m] = period.split('-').map(Number);
  if (!y || !m) return period;
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
}

/** Tanggal panjang hari ini, contoh: "Minggu, 27 Desember 2026". */
export function todayLong(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
