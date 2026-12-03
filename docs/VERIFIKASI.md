# Hasil pemeriksaan prototipe

Pemeriksaan dilakukan pada 3 Desember 2026 dari Windows dengan runtime dan checkout di Ubuntu WSL. Aplikasi diperiksa pada dev server port 5173 dan hasil build melalui `npm run preview` port 4173. Server pengujian dihentikan setelah pemeriksaan; gunakan `npm run dev` untuk membuka kembali.

## Pemeriksaan teknis

| Command | Hasil yang diamati |
| --- | --- |
| `node --version` | v26.14.0, binary Linux dalam nvm |
| `npm --version` | 11.21.3, runtime Linux |
| `npm ci` | Berhasil memasang dari lockfile, audit 0 kerentanan yang dilaporkan |
| `npm run check` | TypeScript lulus |
| `npm test` | 12 tes lulus, 0 gagal |
| `npm run build` | Build Vite berhasil |
| `git diff --check` | Tidak melaporkan masalah whitespace pada perubahan tracked |

Peringatan npm mengenai install script esbuild yang belum disetujui muncul pada instalasi. Check, test, dan build tetap berhasil tanpa mengubah kebijakan script sistem. Linter tidak dipasang dan tidak ada script lint, sehingga tidak ada klaim lint lulus.

Tes domain mencakup neraca 100 + 1.000 = 500 + 450 + 150, rasio 45%, stok kosong dibanding nol, masuk nol, saldo batas periode, rasio dari jumlah massa, kesinambungan stok beberapa hari, rasio lebih dari 100%, ambang 79/80, data usang, baterai rendah yang masih aktif, simpan timbang pada data bersama dan CSV, idempotensi WIS, muatan gabungan, pencocokan waktu, hak edit per fasilitas, WIB, desimal Indonesia, sanitasi CSV, serta penolakan skema lokal rusak.

## Alur yang diperiksa di browser

- Ringkasan menampilkan 8.260 kg masuk, 3.977 kg residu, tiga wadah melewati ambang, tiga catatan belum diverifikasi pada seed awal hari pemeriksaan. Angka berasal dari transaksi, bukan KPI dokumen historis.
- Memilih titik 02 memperbarui detail terpilih menjadi TPS 3R Pilot 02 beserta tiga persentase wadah. Memilih fasilitas dan periode tujuh hari mengubah massa dan grafik terkait.
- Detail F01 menampilkan residu 86%, neraca awal seimbang, dan rasio residu 45%.
- Peringatan dapat diakui dan pekerjaan dijadwalkan. Status berlanjut ke dalam pengangkutan lalu selesai dengan hasil wajib. Peringatan sensor tetap 86% setelah pekerjaan selesai.
- Operator F01 mencatat bruto 140 kg dan tara 40 kg menjadi netto 100 kg. Riwayat, ringkasan, neraca, dan CSV menerima catatan yang sama. Residu menjadi 550 kg dan selisih -100 kg, tanpa perubahan stok otomatis.
- Koreksi tara menjadi 35 kg ditolak bila alasan kosong. Setelah alasan diisi, netto menjadi 105 kg dan riwayat memuat nilai awal, nilai baru, waktu, alasan, serta peran. Verifikasi mengubah status catatan.
- Stok akhir F05 yang kosong dapat dicatat sebagai 250 kg dengan alasan. Neraca agregat menjadi dapat dihitung. Nilai selisih transaksi lain tetap terlihat.
- Refresh mempertahankan catatan 105 kg dan status verifikasinya. Draf penimbangan juga bertahan ketika berpindah halaman pada tab yang sama.
- Operator yang membuka detail F02 menerima penolakan akses fasilitas. Baca-saja tidak menampilkan form timbang, konfigurasi, aksi edit, maupun tab transaksi rinci. Rekap agregat tetap tersedia.
- Simulasi WIS menghasilkan log berhasil, pengiriman ulang dengan 0 catatan baru, serta log gagal yang dapat dipulihkan. Catatan tidak digandakan. Cocok, berbeda massa, belum ditemukan, dan muatan gabungan terlihat pada seed.
- CSV transaksi dan CSV pencocokan WIS benar-benar diunduh. CSV WIS akhir berisi referensi angkutan, fasilitas, tanggal/waktu WIB, massa hulu/TPA, selisih, pencocokan, serta status lokal.
- Skenario gagal memuat dapat dipulihkan melalui Ulangi pemuatan. Skenario kosong dapat dikembalikan ke data demo. Reset menampilkan konfirmasi; pembatalan dan reset diuji.
- Build produksi diuji terpisah. Klik ganda pada Simpan penimbangan menghasilkan satu transaksi tambahan, sehingga massa masuk F01 menjadi 2.000 kg, bukan 3.000 kg.
- Daftar perangkat memuat 26 perangkat, yaitu 18 sensor, 6 timbangan/converter, dan 2 gateway. Sensor rendah baterai tetap aktif dan gateway memakai catu listrik.
- Konfigurasi ambang 85% tersimpan dengan riwayat. Dialog mendukung Escape dan mengembalikan fokus ke tombol pemicu pada build produksi.

Console build produksi yang diperiksa tidak memuat error atau warning. Saat pengembangan, pergantian modul context sempat menghasilkan error hot reload dan ditemukan markup paragraf bersarang pada state kosong. Context dipisahkan ke modul stabil dan markup diperbaiki, kemudian pemeriksaan diulang pada build produksi bersih. Tidak ada klaim bahwa log selama seluruh sesi pengembangan selalu bersih.

## Pemeriksaan tampilan

Ringkasan, detail F01, form timbang, neraca, dan WIS diperiksa pada lebar 360, 390, 768, 1280, dan 1440 px. Seluruh 25 kombinasi memiliki lebar dokumen tidak melebihi viewport. Tabel lebar menggunakan area scroll sendiri. Ringkasan desktop, detail fasilitas, neraca, dan form ponsel juga ditinjau melalui screenshot, bukan hanya hasil build.

Sebanyak 133 elemen teks ringkasan diperiksa menggunakan warna foreground dan background hasil render. Setelah perbaikan, tidak ada pasangan teks kecil yang terukur di bawah 4,5:1 pada pemeriksaan tersebut. Ini pemeriksaan terbatas pada ringkasan dan tidak menggantikan audit aksesibilitas seluruh produk. Peta tile pihak ketiga dan elemen internal pane Leaflet tidak termasuk pemeriksaan kontras teks tersebut.

Screenshot asli tersedia di `docs/screenshots/`:

- `ringkasan-desktop.jpg`: ringkasan DLH, peta, antrean, dan tren.
- `detail-fasilitas.jpg`: tiga wadah, cap waktu, neraca, transaksi, dan tren F01.
- `neraca-material.jpg`: contoh fasilitas F01 seimbang dan rasio 45%.
- `petugas-390.jpg`: area input bruto/tara/netto pada viewport ponsel 390 px, setelah halaman digulir.

Screenshot ponsel seluruh halaman sempat timeout pada alat browser; tangkapan viewport area input disimpan sebagai penggantinya. Gambar tidak disunting untuk mengubah tampilan atau angka.

## Batas verifikasi

Tombol Cetak / simpan PDF memanggil cetak browser, tetapi interaksi membuat inspeksi otomatis browser timeout. Escape mengembalikan halaman. File PDF dan layout hasil cetak akhir belum diverifikasi; gunakan browser Windows untuk peninjauan cetak sebelum pelaporan resmi.

Kegagalan tile jaringan dan penolakan kuota local storage belum dipaksakan melalui browser. Jalur fallback tersedia di kode; validasi state rusak diuji pada tes domain. Tidak dilakukan uji perangkat Android fisik, screen reader menyeluruh, perangkat IoT, API WIS, pengiriman notifikasi sungguhan, keamanan server, uptime, atau akurasi lapangan. Peran frontend tetap alat simulasi. Tidak ada commit, push, PR, atau publikasi yang dilakukan.

Verifikasi lapangan juga diuji terpisah dari telemetri: hasil 20% dapat menonaktifkan peringatan kapasitas, sedangkan pembacaan asli 86%, waktu ukur/terima, dan status offline tetap dipertahankan. Pembacaan sensor yang lebih baru mengambil alih hasil manual.
