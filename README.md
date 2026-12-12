# Zortea Studio – Frontend (React + Vite)

Frontend jadwal nail artist. Di-deploy ke **Vercel** dari repository Git.
API backend: **https://n.latelierabali.com** (sudah diatur di `.env.production`).

## Deploy ke Vercel

1. Push **isi folder ini** (source code, bukan folder `dist`) ke repository GitHub:
   ```bash
   git init
   git add .
   git commit -m "Zortea Studio frontend"
   git branch -M main
   git remote add origin https://github.com/USERNAME/zortea-frontend.git
   git push -u origin main
   ```
2. Di https://vercel.com → **Add New → Project** → pilih repository tersebut.
3. Framework Preset: **Vite** (terdeteksi otomatis). Build command `npm run build`, output `dist`.
   - Jika repository Anda berisi folder `frontend` di dalamnya, isi **Root Directory** = `frontend`.
4. Klik **Deploy**. Setelah selesai Anda mendapat alamat seperti `https://zortea.vercel.app`.
5. Masukkan alamat itu ke `CORS_ORIGIN` di `.env` backend, lalu restart backend.

Vercel akan otomatis build ulang setiap kali Anda push ke Git.

Ingin mengganti alamat API tanpa ubah kode? Vercel → Project → **Settings → Environment Variables** →
tambahkan `VITE_API_URL` → lalu **Redeploy**.

## Menjalankan lokal

```bash
npm install
npm run dev
```
Saat development, `/api` diteruskan ke `http://localhost:3000` (backend lokal).
Untuk memakai API online saat development, buat file `.env.local` berisi
`VITE_API_URL=https://n.latelierabali.com`.

## Menyesuaikan

- Daftar treatment & durasinya: `BookingForm.jsx` (konstanta `TREATMENTS`) 
- Warna tema: bagian `:root` di `styles.css`
- Logo: `logo.png`
