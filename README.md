# Keuangan Pondok Tajalidin

Aplikasi web (PWA) untuk bendahara Pondok Pesantren Tajalidin. Mencatat infak per kelas tiap bulan, program beserta peserta dan cicilannya, pengeluaran, laporan bulanan siap cetak PDF, dan daftar tunggakan.

Aplikasi bekerja **tanpa internet** dan **tanpa login**. Semua data tersimpan di perangkat (localStorage). Sinkronisasi antar perangkat bersifat opsional dan belum aktif (lihat bagian Sinkronisasi).

## Alamat aplikasi

| Keperluan | Alamat |
| --- | --- |
| Produksi (GitHub Pages) | https://anwarib17.github.io/keuangan-pondok-tajalidin/ |
| Produksi (Freebuff) | https://keuangan-pondok-tajalidin-7va40f.freebuff.site/ |
| Coba / demo (pratinjau Freebuff) | https://keuangan-pondok-tajalidin-7va40f-preview.freebuff.site/ |

Repositori: https://github.com/AnwarIb17/keuangan-pondok-tajalidin

### Pasang ke HP

1. Buka salah satu alamat produksi di browser HP (Chrome di Android, Safari di iPhone).
2. Android: tekan menu **⋮** → **Tambahkan ke layar utama** / **Instal aplikasi**.
3. iPhone: tekan **Bagikan** → **Tambah ke Layar Utama**.
4. Buka dari ikon di layar utama. Aplikasi tampil seperti aplikasi biasa dan tetap jalan tanpa internet setelah dibuka sekali.

Di laptop, Chrome juga menampilkan tombol pasang di menu **Data → Pasang di Perangkat Ini**.

## Aturan yang perlu diketahui pengguna

- **Kelas bawaan:** Sipian, PPA, PPB, Iptida 1, Iptida 2, Iptida 3. Nama, target bulanan, dan daftar kelas bisa diubah lewat **Infak → Kelola kelas**.
- **Infak:** aturan pondok yang dipakai adalah **Rp26.000 per santri per bulan**, ditarik **Sabtu sampai Kamis**. Bendahara mencatat nominal setoran tiap kelas tiap bulan; nominal tidak dikunci oleh aplikasi, jadi kurang atau lebih tetap bisa dicatat dengan keterangan.
- **Program:** program/kegiatan punya biaya per peserta, jatuh tempo, target dana, dan peserta (santri atau masyarakat). Cicilan dicatat per tanggal sampai lunas.
- **Arsip program:** program yang selesai bisa diarsipkan. Program arsip tidak dihitung di Dashboard dan laporan, tetapi riwayatnya tetap ada dan bisa diaktifkan lagi.
- **Tunggakan:** daftar peserta yang belum lunas, diurutkan agar mudah ditagih. Peserta lewat jatuh tempo ditandai.
- **Laporan bulanan:** laporan keuangan satu bulan dengan saldo awal/akhir, rincian infak, cicilan, pengeluaran, ringkasan program, dan kolom tanda tangan. Bisa dicetak atau disimpan sebagai PDF lewat dialog cetak browser.
- **Kunci PIN:** PIN 4–6 angka, disimpan sebagai sidik (hash) dengan garam acak. Aplikasi terkunci lagi setelah ditinggal 1 menit. PIN lupa tidak bisa dipulihkan.
- **Peran pengurus:** mode "hanya lihat" tanpa PIN. Semua perubahan dinonaktifkan di mode ini.
- **Backup JSON:** unduh atau bagikan file backup, lalu pulihkan dari file. Pemulihan mengganti semua data di perangkat. Backup rutin sangat disarankan.
- **Mulai kosong atau data contoh:** halaman **Data** punya tombol **Muat Data Contoh** dan **Hapus Semua Data (Mulai dari Kosong)**. Keduanya mengganti semua data; enam kelas bawaan tetap ada.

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
- **Sinkronisasi antar perangkat (opsional, belum aktif)** — disiapkan lewat Supabase dengan kode ruang. Lihat bagian Sinkronisasi.

Format uang memakai Rupiah dan tanggal memakai format Indonesia. Tampilan menyesuaikan HP dan laptop.

## Teknologi

- React 18 + TypeScript
- Vite 5
- Service worker dan manifest PWA tanpa dependensi tambahan (offline)
- Supabase (opsional, hanya untuk sinkronisasi; belum aktif)

## Menjalankan di komputer

Butuh Node.js 18 ke atas.

```bash
npm install
npm run dev       # server pengembangan di http://localhost:5173
npm run build     # periksa tipe + build produksi ke folder dist/
npm run preview   # pratinjau hasil build di http://localhost:3003
```

Buka http://localhost:5173 di browser. Hasil build di `dist/` memakai jalur relatif (`base: './'`), jadi bisa diunggah ke hosting statis mana pun, termasuk subfolder.

## Sinkronisasi (opsional, belum aktif)

Saat ini aplikasi berjalan penuh secara offline dan data hanya tersimpan di perangkat. Sinkronisasi antar perangkat **belum aktif** karena proyek Supabase belum dibuat dan kunci env belum diisi. Kode sinkronisasi sudah tersedia di `src/components/SyncPanel.tsx` dan membaca dua variabel env berikut:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Langkah mengaktifkannya (opsional, tanpa ini aplikasi tetap jalan):

1. Buat proyek di [Supabase](https://supabase.com).
2. Buka **SQL Editor** → **New query**, lalu jalankan isi `supabase/schema.sql`.
3. Salin `.env.example` menjadi `.env.local`, lalu isi kedua variabel di atas. Ambil nilainya dari **Project Settings → API**.
4. Build ulang (`npm run build`) lalu terbitkan ulang.
5. Di aplikasi, buka menu **Data**, isi kode ruang yang sama di semua perangkat, lalu sambungkan.

Catatan keamanan: kunci `anon` memang terlihat di aplikasi, karena itu akses tabel dibatasi oleh kode ruang. Jangan memakai tabel sinkronisasi untuk data yang sangat rahasia, dan jangan pernah menaruh kunci `service_role` di repo atau di env `VITE_*`.

Sampai sinkronisasi aktif, pindahkan data antar perangkat dengan backup JSON.

## Data dan backup

- Data tersimpan di localStorage perangkat dengan kunci `keuangan-pondok-tajalidin:data:v1`.
- Data tidak ikut pindah saat membuka aplikasi di perangkat lain. Gunakan **Data → Unduh Backup** lalu **Pulihkan dari File**, atau aktifkan sinkronisasi saat sudah tersedia.
- Backup rutin sangat disarankan, misalnya setelah selesai mencatat setoran tiap bulan. Simpan file JSON ke Google Drive atau tempat lain yang aman.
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
  types.ts         tipe data aplikasi (kelas, infak, program, peserta, cicilan, pengeluaran)
  styles.css       seluruh gaya aplikasi
supabase/          skema SQL untuk sinkronisasi
.github/workflows/ workflow deploy otomatis ke GitHub Pages
```

Tempat mengatur data, kelas, dan nominal:

- **Kelas bawaan** — `defaultClasses()` di `src/lib/storage.ts` (Sipian, PPA, PPB, Iptida 1–3).
- **Target infak kelas** — diisi lewat aplikasi (**Infak → Kelola kelas**), bukan ditulis di kode. Nilai awal 0.
- **Biaya program, peserta, cicilan, dan pengeluaran** — diisi lewat aplikasi dan disimpan di localStorage, bukan ditulis di kode.
- **Data contoh** — `src/lib/sample.ts` (target kelas dan tiga program contoh).
- **Nominal infak Rp26.000 dan hari penarikan Sabtu–Kamis** — aturan pondok yang dijalankan bendahara; aplikasi tidak mengunci nominal, cukup catat jumlah yang disetor.

## Ikon aplikasi

Ikon PNG di `public/icons/` dibuat ulang secara deterministik tanpa dependensi luar:

```bash
node scripts/make-icons.mjs
```

## Lisensi

Belum ada lisensi. Hak cipta milik pembuatnya.
