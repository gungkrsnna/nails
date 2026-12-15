// Alamat backend API. Saat development (npm run dev) memakai proxy lokal,
// saat build/production default ke https://n.latelierabali.com
// (bisa ditimpa dengan environment variable VITE_API_URL di Vercel).
const DEFAULT_API = import.meta.env.DEV ? '' : 'https://n.latelierabali.com';
const BASE = (import.meta.env.VITE_API_URL ?? DEFAULT_API).replace(/\/$/, '');
const TOKEN_KEY = 'nail_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Tidak bisa terhubung ke server');
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    setToken(null);
    window.dispatchEvent(new Event('auth-expired'));
  }
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');
  return data;
}

// ---- Helper tanggal (format lokal YYYY-MM-DD) ----
export const toISODate = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
export const parseISODate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s, n) => {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};
export const startOfWeek = (s) => {
  const d = parseISODate(s);
  const diff = (d.getDay() + 6) % 7; // Senin sebagai awal minggu
  d.setDate(d.getDate() - diff);
  return toISODate(d);
};
export const formatDateLong = (s) =>
  parseISODate(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const formatDateShort = (s) =>
  parseISODate(s).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });

export const endTime = (start, minutes) => {
  const [h, m] = start.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};
export const formatDuration = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} menit`;
  return m ? `${h} jam ${m} menit` : `${h} jam`;
};

export const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const DAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
export const formatMonthYear = (s) => {
  const d = parseISODate(s);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
export const formatDateMedium = (s) =>
  parseISODate(s).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// ---- Uang ----
export const formatRupiah = (n) => `Rp ${Math.round(Number(n) || 0).toLocaleString('id-ID')}`;
// Versi ringkas untuk label grafik: 1,5 jt / 250 rb
export const formatRupiahShort = (n) => {
  const v = Number(n) || 0;
  if (v >= 1e9) return `${(v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
  if (v >= 1e6) return `${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (v >= 1e3) return `${Math.round(v / 1e3).toLocaleString('id-ID')} rb`;
  return String(v);
};
// Status pembayaran sebuah jadwal (selalu ada label, termasuk "Belum DP")
export const paymentInfo = (b) => {
  const price = Number(b.price) || 0;
  const dp = Number(b.dp_amount) || 0;
  if (b.paid_full) return { state: 'lunas', label: 'Lunas', remaining: 0, price, dp };
  if (dp > 0) return { state: 'dp', label: `DP ${formatRupiah(dp)}`, remaining: Math.max(price - dp, 0), price, dp };
  return { state: 'belum', label: 'Belum DP', remaining: price, price, dp };
};
