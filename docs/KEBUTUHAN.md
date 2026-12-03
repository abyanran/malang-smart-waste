# Dasar kebutuhan dan asumsi prototipe

Implementasi berfokus pada operasi enam fasilitas hulu, bukan penjemputan rumah tangga atau marketplace. Isi instruksi praktikum di lampiran dibaca sebagai konteks tugas akademik. Diagram tugas tidak dibuat ulang dan file sumber tidak diubah.

## Sumber yang diperiksa

Proposal `Kelompok 21 Malang Proposal FP Smart City.docx`: Latar Belakang, Rumusan Masalah, Tujuan dan Manfaat, serta struktur bagian lanjutan. Bagian lingkup dan implementasi masih banyak yang kosong. Daftar pustaka mengandung topik lampu jalan yang tidak dijadikan dasar fitur sampah. Tidak ada nomor halaman yang diasumsikan dari ekstraksi XML.

Workbook `Kelompok 21 (Malang) Praktikum Smart City.xlsx`:

| Bagian | Bagian data yang diperiksa | Pengaruh pada prototipe |
| --- | --- | --- |
| 2.1 Kebutuhan Sistem | A17:D25, A28:D32, B37:E40 | F1–F9, pilot, peran, interval, keterbatasan perangkat |
| 2.2 Alternatif Solusi | A14:E27 | Solusi terpilih dan klaim awal yang perlu dibatasi |
| 2.3 AHP dan WDM | A19:G27, A33:D37 | Alternatif A, skor 4,22, biaya operasi dan kesiapan SDM |
| 2.4 Arsitektur | A14:D18, A21:D25, A28:D29; gambar arsitektur tertanam | Pemisahan jarak dan massa, UC300, konfigurasi admin, audit, ID angkutan, integrasi bersyarat |
| 3.1 Data Flow Diagram | Gambar DFD tertanam | Akuisisi, penyimpanan telemetri, neraca, peringatan, koreksi, agregat, dan WIS |
| 3.2 Risiko & Mitigasi | A5:D15 | Data usang, tara salah, duplikasi, koneksi, audit, peran, akses WIS belum tersedia |
| 1.4 Cross Validating | B12:F18, B23:E27, B31:B34 | Bukti sekunder, periode berbeda, efektivitas fasilitas belum terbukti melalui data primer |
| 1.4 Stakeholder Mapping | B12:H21 | DLH, operator, pimpinan dan warga dengan kepentingan berbeda |

Gambar arsitektur dan DFD benar-benar dibuka secara visual, termasuk alur balik koreksi petugas dan penyimpanan terpisah telemetri serta neraca. DFD menyebut TimescaleDB dan pengolahan oleh ThingsBoard. Teks arsitektur menjelaskan perlunya layanan integrasi khusus. Prototipe memakai PostgreSQL sebagai konteks rencana dan layanan simulasi frontend; tidak menganggap ThingsBoard CE otomatis menyediakan hak koreksi atau neraca khusus.

## Hubungan kebutuhan dengan fitur

| Kebutuhan | Implementasi | Batas simulasi |
| --- | --- | --- |
| F1 | Tiga wadah per fasilitas, persentase, cap waktu, bruto/tara/netto terpisah | Sensor tidak menghasilkan massa; input timbang adalah contoh atau manual |
| F2 | Neraca harian dan tujuh hari, stok awal/akhir, selisih, rasio, drill-down | Perhitungan lokal, tanpa validasi server |
| F3 | Peringatan ≥ ambang, pengakuan, usulan, jadwal, status angkut, verifikasi wadah | Email/Telegram hanya preview, bukan pengiriman |
| F4 | Pencocokan residu dan contoh timbang TPA, log berhasil/gagal, ulang idempoten | Tidak terhubung API WIS; skema, izin, dan data resmi belum tersedia |
| F5 | Ringkasan, peta/daftar terhubung, tren, filter | Semua titik dan catatan operasional adalah simulasi |
| F6 | Form petugas, verifikasi, koreksi beralasan, kejadian lapangan, riwayat nilai | Draf lokal dalam tab, bukan PWA offline yang tersertifikasi |
| F7 | Rekap, CSV sesuai tab/filter/peran, CSS cetak | Laporan internal, format DLH/SIPSN belum disepakati; cetak PDF melalui browser |
| F8 | 18 sensor, 6 timbangan/converter, 2 gateway; koneksi, usia data, baterai dan sinyal | Nilai perangkat contoh; gateway/timbangan memakai catu listrik |
| F9 | Pemilih admin, operator F01, baca-saja; hak aksi dan riwayat pergantian peran/perubahan | Belum ada autentikasi/otorisasi server atau audit produksi 12 bulan |

## Konflik dan batas bukti

Alternatif solusi menyebut kesiapan uptime dan API secara optimistis. Arsitektur A22:D25 dan risiko baris 8–15 lebih spesifik: listrik, cakupan, VM, pemulihan, integrasi WIS, dan kemampuan SDM masih perlu dikonfirmasi. Implementasi mengikuti penjelasan bersyarat tersebut. Target 99%, umur baterai 5 tahun, akurasi, dan latensi tidak ditampilkan sebagai capaian.

Angka kota 731,29 ton/hari dan 98,68% terkait 2024, angka 514–520 ton/hari terkait September 2025, sedangkan sekitar 860 ton/hari dan arus TPA sekitar 500 ton/hari terkait Juli 2026. Angka historis tersebut tidak digunakan sebagai KPI enam fasilitas simulasi. Status terkelola tidak disamakan dengan daur ulang dan massa TPA tidak disamakan dengan residu akhir ditimbun.

Nama serta koordinat resmi pilot tidak ditemukan dalam sumber yang diperiksa. F01–F05 dinamai TPS 3R Pilot 01–05 dan F06 TPST Pilot 01. Dua gateway dan 18 sensor adalah rancangan awal, bukan inventaris lapangan terverifikasi. Skor WDM memberi konteks pemilihan paket, bukan bukti keandalan hasil implementasi.

## Pilihan desain

Navigasi samping desktop membantu berpindah antara pekerjaan fasilitas, timbang, neraca, dan WIS. Ponsel memakai navigasi yang dapat dibuka dan formulir satu alur dengan ringkasan sebelum simpan. Hijau tua digunakan untuk identitas dan aksi, amber untuk kapasitas dan verifikasi, abu-abu untuk data usang, merah untuk selisih bermasalah. Warna selalu disertai teks. Font Source Sans 3 dipilih agar angka dan uraian panjang tetap terbaca dalam tabel. Peta memakai lokasi simulasi dengan atribusi OpenStreetMap dan alternatif daftar.

Ambang 80%, interval 10 menit, offline tiga interval, toleransi massa 1 kg, dan kecocokan waktu WIS 24 jam adalah asumsi implementasi, belum aturan resmi lapangan. Material yang masih berada di fasilitas tetap menjadi stok. Selisih tidak disembunyikan sebagai reduksi. Tidak ada klaim pengurangan beban TPA yang telah dicapai prototipe.
