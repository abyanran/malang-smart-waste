# Integrasi berikutnya

Frontend saat ini menjalankan simulasi lokal. Integrasi produksi memerlukan sumber data, persetujuan akses, dan layanan server yang belum tersedia.

## Telemetri

Sepakati payload ChirpStack v4 atau ThingsBoard CE: ID perangkat, fasilitas, wadah, waktu ukur, waktu diterima, jarak, persentase hasil kalibrasi, baterai, sinyal, dan status validasi. Layanan integrasi harus memvalidasi satuan, dekoder, perangkat terdaftar, urutan waktu, dan duplikasi sebelum menyimpan telemetri. Kalibrasi jarak kosong/penuh serta permukaan sampah wajib diuji. Jangan menghitung massa dari persentase tanpa model densitas yang terdokumentasi.

Timbangan dan converter UC300 memerlukan verifikasi indikator, register Modbus, baud rate, urutan byte, kapasitas, dan unit kg. Bruto, tara, netto, sumber, serta referensi pengukuran perlu disimpan terpisah. Ganti seed dan aksi state dengan adapter API melalui lapisan layanan; komponen dapat tetap memakai model domain yang sama. Belum ada endpoint produksi yang ditetapkan.

## Neraca dan akses

Pindahkan validasi, ID unik, perhitungan neraca, stok batas periode, toleransi, verifikasi, serta audit koreksi ke layanan server dengan transaksi basis data. Server harus menolak akses operator lintas fasilitas dan semua mutasi dari peran baca-saja. Pemilih peran frontend tidak boleh dipakai sebagai bukti kewenangan. Tetapkan kebijakan akses publik, masa retensi, cadangan, pemulihan, dan pemantauan sebelum operasi.

Peringatan perlu menyimpan identitas pembacaan pemicu, usia data, pengakuan, penanggung jawab, dan bukti penyelesaian. Perubahan status pekerjaan angkut tidak boleh otomatis mengubah keterisian. Konfigurasi global perlu audit server dan protokol downlink yang sesuai perangkat. Uji pengiriman ulang, sambungan putus, dan waktu yang terlambat.

## Kontrak WIS

DLH dan pengelola WIS perlu menyepakati metode API atau CSV, otorisasi, skema, jadwal, unit massa, zona waktu, toleransi, serta arti status. Kunci rekonsiliasi mencakup referensi perjalanan/angkutan, fasilitas asal, waktu timbang dan massa. Muatan gabungan membutuhkan hubungan banyak fasilitas dengan alokasi massa yang dapat ditelusuri; jangan menyalin massa penuh ke setiap fasilitas.

Gunakan kunci idempotensi per transaksi, simpan log percobaan dan respons, lalu sediakan antrean pengiriman ulang serta proses pemeriksaan selisih. Data asli tidak boleh ditimpa tanpa jejak koreksi. Contoh lokal memakai waktu maksimum 24 jam dan toleransi 1 kg untuk demonstrasi saja.

## Laporan dan operasi

Konfirmasikan format DLH/SIPSN, definisi material termanfaatkan, stok proses, residu keluar, dan residu ditimbun. Uji laporan terhadap catatan primer. Target uptime, baterai, akurasi, dan latensi membutuhkan pengukuran pilot. Notifikasi sungguhan baru dipasang setelah kanal, penerima, izin, serta alur eskalasi disepakati. Tidak ada token notifikasi atau rahasia lain yang disimpan dalam frontend ini.
