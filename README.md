# BagiBayar

Pembagi biaya bersama berbahasa Indonesia: catat siapa membayar, pilih siapa ikut menikmati, lalu lihat saldo dan transfer yang perlu dilakukan. Gratis, tanpa akun, dan data tetap di browser perangkat.

## Coba sekarang

1. Unduh atau clone repositori ini.
2. Buka `index.html` di browser modern.
3. Tambahkan nama anggota, catat pengeluaran, pilih pembayar dan peserta.
4. Lihat ringkasan saldo dan daftar transfer di panel hasil.

> Jika browser membatasi ES modules saat membuka berkas langsung, jalankan server lokal: `python3 -m http.server 8000`, lalu buka http://localhost:8000.

Tidak perlu instal dependensi atau membuat akun. Data disimpan di `localStorage` browser tersebut; membersihkan data situs/browser akan menghapus catatan. Data tidak tersinkron antarperangkat.

## Perhitungan

Nominal menggunakan rupiah bulat. Setiap biaya dibagi rata hanya ke peserta yang dipilih, termasuk pembayar bila ia ikut. Sisa pembagian (maksimal Rp1 per peserta) dialokasikan berurutan sesuai urutan peserta pada formulir. Saldo positif berarti menerima, saldo negatif berarti membayar. Daftar transfer menyelesaikan saldo dengan pencocokan sederhana antara yang berutang dan yang menerima.

## Tes

Memerlukan Node.js 18 atau lebih baru. Jalankan:

```sh
npm test
```

Tes mencakup pembagian dengan sisa rupiah, saldo seimbang, rekomendasi transfer, dan validasi data.

## Privasi dan batasan

Aplikasi berjalan di browser dan tidak memiliki backend atau analitik. Font opsional dimuat dari Google Fonts saat internet tersedia; bila offline, font sistem dipakai. Belum ada ekspor/impor atau sinkronisasi cloud.

## Lisensi

MIT — lihat [LICENSE](LICENSE).
