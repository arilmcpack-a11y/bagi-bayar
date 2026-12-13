# BagiBayar

Aplikasi pembagi biaya bersama berbahasa Indonesia dan Inggris. Tambah anggota, catat pengeluaran dan peserta, lalu lihat saldo bersih serta daftar transfer. Pilih tema terang/gelap, gaya Normal/Liquid Glass, aksen warna, lalu cadangkan atau pulihkan database JSON.

## Jalankan dengan database persisten

Butuh Node.js 20 atau lebih baru. Tidak perlu menginstal paket.

```sh
npm start
```

Buka http://127.0.0.1:8000. Server menyajikan aplikasi dan menyimpan database ke `data/database.json` setelah setiap perubahan. Ganti alamat dengan variabel `HOST`/`PORT` atau lokasi data dengan `BAGIBAYAR_DB=/path/yang/aman/database.json npm start`.

Untuk perangkat sendiri, server bind ke `127.0.0.1` secara default. Jangan mengikat ke jaringan publik tanpa menambahkan autentikasi dan HTTPS: server ini belum menyediakan login atau kontrol akses. Database lokal perlu dicadangkan secara berkala; ia tidak otomatis tersinkron ke perangkat lain.

## Cadangkan dan pulihkan

Tombol **Unduh database** mengambil berkas JSON dari backend. **Unggah database** memvalidasi schema, ID anggota, pembayar, peserta, serta nominal sebelum mengganti database. Impor adalah penggantian penuh, bukan penggabungan; aplikasi meminta konfirmasi sebelum melakukannya. Simpan backup sebelum restore. Bila backend belum tersambung, ekspor mengambil salinan emergency browser dan perubahan offline hanya masuk ke penyimpanan browser; mulai server agar penyimpanan persisten bersama kembali aktif.

Database adalah JSON UTF-8 versi `bagibayar/database-v1`, berisi `members` dan `expenses`. Simpan di lokasi privat, karena data itu memuat catatan pengeluaran.

## Pengujian

```sh
npm test
```

Tes otomatis menguji perhitungan pembagian rupiah, validasi database, penyimpanan backend di disk, ekspor unduhan, pemulihan impor, penolakan data rusak tanpa mengubah database, dan penyajian halaman aplikasi.

## Batas

Database dan backend dikelola lokal pada mesin yang menjalankan server; bukan layanan cloud, dan tak ada autentikasi multi-pengguna. Jika server atau penyimpanannya hilang, pulihkan database dari file cadangan. Preferensi tema/bahasa tersimpan terpisah pada browser yang sedang digunakan. Liquid Glass memerlukan backdrop-filter; browser yang tidak mendukungnya tetap menampilkan layout normal.

## Lisensi

MIT — lihat [LICENSE](LICENSE).

## Pengembangan dan deploy

Aplikasi ini memerlukan Node.js server agar backend JSON dan ekspor/impor berfungsi; membuka `index.html` secara langsung hanya mode cadangan browser. Backend belum dirancang untuk internet publik atau penggunaan bersamaan oleh beberapa orang. Untuk penggunaan pribadi, jalankan di komputer sendiri dan buat cadangan file JSON terpisah.
