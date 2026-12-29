# Keuangan Pondok Tajalidin

Aplikasi web (PWA) untuk bendahara Pondok Pesantren Tajalidin. Mencatat infak per kelas tiap bulan, program beserta peserta dan cicilannya, pengeluaran, laporan bulanan siap cetak PDF, dan daftar tunggakan.

Aplikasi bekerja **tanpa internet**. Semua data tersimpan di perangkat (localStorage). Sinkronisasi antar perangkat lewat Supabase bersifat opsional.

## Fitur

- **Dashboard** — ringkasan kas, pemasukan bulan ini, tunggakan, dan pintasan menu.
- **Infak** — setoran infak tiap kelas per bulan, target kelas, dan keterangan. Kelas bawaan bisa diubah, ditambah, atau dihapus.
- **Program** — program/kegiatan dengan biaya, tenggat, target, dan peserta. Cicilan peserta dicatat per tanggal. Program bisa diarsipkan.
- **Tunggakan** — peserta yang belum lunas, diurutkan agar mudah ditagih.
- **Pengeluaran** — pengeluaran umum atau untuk program tertentu.
- **Laporan** — laporan keuangan bulanan lengkap dengan saldo awal/akhir, rincian infak, cicilan, pengeluaran, ringkasan program, dan kolom tanda tangan. Bisa dicetak atau disimpan sebagai PDF.
- **Data & Backup** — unduh/impor backup JSON, bagikan file, muat data contoh, dan hapus semua data.
- **Kunci PIN** — PIN 4–6 angka, disimpan sebagai sidik (hash) dengan garam acak. Aplikasi terkunci lagi setelah ditinggal 1 menit.
- **Peran pengurus** — mode "hanya lihat" tanpa PIN. Semua perubahan dinonaktifkan di mode ini.
- **Pasang di perangkat (PWA)** — bisa dipasang di HP atau laptop dan dibuka seperti aplikasi biasa.
- **Sinkronisasi Supabase (opsional)** — berbagi data antar perangkat memakai kode ruang.

Format uang memakai Rupiah dan tanggal memakai format Indonesia. Tampilan menyesuaikan HP dan laptop.

## Teknologi

- React 18 + TypeScript
- Vite 5
- Service worker dan manifest PWA tanpa dependensi tambahan
- Supabase (opsional, hanya untuk sinkronisasi)

## Menjalankan di komputer

Butuh Node.js 18 ke atas.

```bash
npm install
npm run dev       # server pengembangan di http://localhost:5173
npm run build     # periksa tipe + build produksi ke folder dist/
npm run preview   # pratinjau hasil build di http://localhost:3003
```

Hasil build di `dist/` memakai jalur relatif (`base: './'`), jadi bisa diunggah ke hosting statis mana pun, termasuk subfolder.

## Sinkronisasi Supabase (opsional)

Tanpa langkah ini aplikasi tetap jalan penuh secara offline.

1. Buat proyek di [Supabase](https://supabase.com).
2. Buka **SQL Editor** → **New query**, lalu jalankan isi `supabase/schema.sql`.
3. Salin `.env.example` menjadi `.env.local`, lalu isi:
   - `VITE_SUPABASE_URL` — dari **Project Settings → API**
   - `VITE_SUPABASE_ANON_KEY` — dari **Project Settings → API**
4. Build ulang (`npm run build`).
5. Di aplikasi, buka menu **Data**, isi kode ruang yang sama di semua perangkat, lalu sambungkan.

Catatan keamanan: kunci `anon` memang terlihat di aplikasi, karena itu akses tabel dibatasi oleh kode ruang. Jangan memakai tabel sinkronisasi untuk data yang sangat rahasia, dan jangan pernah menaruh kunci `service_role` di repo atau di env `VITE_*`.

## Data dan backup

- Data tersimpan di localStorage perangkat dengan kunci `keuangan-pondok-tajalidin:data:v1`.
- Data tidak ikut pindah saat membuka aplikasi di perangkat lain. Gunakan **Data → Unduh Backup** lalu **Pulihkan dari File**, atau aktifkan sinkronisasi Supabase.
- PIN hanya mengunci tampilan di perangkat ini. PIN yang lupa tidak bisa dipulihkan; hapus data situs lewat pengaturan browser bila perlu, tetapi data yang tersimpan juga akan hilang. Karena itu, rutinlah membuat backup.

## Struktur proyek

```
public/            manifest, service worker, ikon, favicon
scripts/           pembuat ikon PNG
src/
  components/      komponen UI (PIN, sinkronisasi, modal, brand, ikon)
  lib/             penyimpanan lokal, perhitungan, laporan, format, kunci PIN, data contoh
  pages/           Dashboard, Infak, Program, ProgramDetail, Pengeluaran, Laporan, Tunggakan, Data
  App.tsx          kerangka aplikasi, navigasi, kunci, peran
  styles.css       seluruh gaya aplikasi
supabase/          skema SQL untuk sinkronisasi
```

## Ikon aplikasi

Ikon PNG di `public/icons/` dibuat ulang secara deterministik tanpa dependensi luar:

```bash
node scripts/make-icons.mjs
```

## Lisensi

Belum ada lisensi. Hak cipta milik pembuatnya.
