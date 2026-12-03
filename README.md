# Malang Smart Waste

Prototipe interaktif untuk pemantauan fasilitas pengolahan sampah hulu Kota Malang. Aplikasi membantu DLH dan operator memeriksa keterisian wadah, mencatat penimbangan, menyusun neraca material, menindaklanjuti pengangkutan, dan mencocokkan residu dengan contoh data timbang TPA.

Seluruh data operasional, perangkat, identitas fasilitas, dan koordinat merupakan simulasi. Proyek tidak terhubung ke perangkat IoT atau Waste Information System (WIS) DLH.

## Menjalankan di Ubuntu WSL

Lokasi proyek: `/home/rimubren/projects/malang-smart-waste`.

Node LTS Linux 26.14.0 sudah disiapkan melalui nvm di `/home/rimubren/.nvm`. Runtime dipilih melalui `.nvmrc`. Font Source Sans 3 dibundel lokal, sehingga tidak memerlukan Google Fonts saat aplikasi dibuka.

```bash
cd /home/rimubren/projects/malang-smart-waste
source /home/rimubren/.nvm/nvm.sh
nvm use
npm ci
npm run check
npm test
npm run build
```

Jalankan dev server secara terpisah:

```bash
cd /home/rimubren/projects/malang-smart-waste
source /home/rimubren/.nvm/nvm.sh
nvm use
npm run dev
```

Buka [http://localhost:5173](http://localhost:5173) dari browser Windows. Hentikan server dengan `Ctrl+C`. Server memakai port tetap 5173 dan akan menampilkan error jika port terpakai. Jangan menjalankan npm Windows dari `/mnt/c` untuk proyek ini.

Untuk memeriksa hasil build lokal:

```bash
npm run preview
```

Vite mencetak URL preview, biasanya [http://localhost:4173](http://localhost:4173). Tidak ada script lint karena proyek ini tidak memasang linter. `check` melakukan pemeriksaan TypeScript, `test` menguji aturan domain, dan `build` membuat bundle produksi.

## Alur demonstrasi

1. Mulai sebagai **Admin DLH**, buka ringkasan dan TPS 3R Pilot 01. Residu awal 86%, batas peringatan 80%.
2. Buka **Usulkan pengangkutan**, akui peringatan, lalu tetapkan penanggung jawab serta jadwal. Tombol contoh jadwal tersedia untuk demo.
3. Pindah ke **Operator · Pilot 01** melalui pemilih peran di kanan atas. Operator hanya dapat mencatat fasilitas F01.
4. Catat residu, misalnya bruto 140 kg dan tara 40 kg, netto 100 kg. Isi referensi angkutan, periksa ringkasan, lalu simpan. ID transaksi tampil pada konfirmasi.
5. Periksa neraca. Residu F01 berubah dari 450 menjadi 550 kg. Selisih menjadi -100 kg jika stok belum diperbarui. Aplikasi sengaja mempertahankan selisih untuk pemeriksaan.
6. Periksa transaksi, verifikasi atau koreksi dengan alasan. Catat stok dan kejadian lapangan jika diperlukan.
7. Buka **Laporan & WIS**, simulasikan sinkronisasi, ulangi, dan periksa log. Pengiriman ulang tidak menambah transaksi. CSV diunduh sesuai tab, peran, dan filter.
8. Refresh halaman. Transaksi, stok, koreksi, konfigurasi, dan pekerjaan angkut tetap tersedia pada browser yang sama. Pemilih peran kembali ke admin karena ini alat demonstrasi, bukan sesi autentikasi.

Pekerjaan angkut memiliki status perlu diperiksa, dijadwalkan, dalam pengangkutan, dan selesai. Catatan hasil wajib untuk menyelesaikan pekerjaan. Mengakui atau menyelesaikan pekerjaan tidak mengosongkan sensor. Peringatan kapasitas baru hilang setelah pembacaan baru di bawah ambang atau verifikasi wadah yang dicatat petugas.

## Data lokal dan pemulihan

State skema v1 disimpan pada `localStorage` dengan kunci `malang-smart-waste:v1`. Draf timbang disimpan pada `sessionStorage` dalam tab browser yang sama. Pesan draf tidak menjanjikan instalasi PWA atau operasi offline penuh. Draf dihapus setelah transaksi tersimpan; menutup tab menghapus draf tab tersebut. Jika storage transaksi gagal, aplikasi memperingatkan bahwa perubahan hanya ada selama halaman terbuka. State rusak atau versi yang tidak dikenal memuat seed dengan pemberitahuan.

Admin dapat membuka **Panduan dan skenario demo** untuk memilih gagal memuat, data kosong, atau sinkronisasi WIS gagal. Skenario tidak menghapus transaksi. **Reset data demo** memerlukan konfirmasi dan mengganti semua perubahan lokal dengan seed baru relatif terhadap hari reset di Asia/Jakarta. File referensi tidak diubah.

Seed mencakup 21 hari, enam fasilitas, tepat 80%, residu 86%, sensor usang, baterai rendah yang masih aktif, stok akhir kosong, riwayat koreksi, hasil WIS cocok, berbeda massa, belum ditemukan, serta muatan gabungan yang perlu diperiksa. Data tidak berubah acak saat render. ID untuk tindakan baru memakai UUID.

## Aturan angka

- Persentase wadah berasal dari contoh sensor jarak, tidak dikonversi menjadi kg.
- Semua massa dasar disimpan sebagai angka kg. Form menerima koma desimal tanpa pemisah ribuan: `1250,5`, bukan `1.250,5` atau `1.000`.
- Selisih = stok awal + masuk - material keluar - residu keluar - stok akhir.
- Rasio residu = residu keluar / masuk × 100%. Stok wajib kosong atau masuk nol menghasilkan “Belum dapat dihitung”. Rasio tidak dibatasi ke 100%.
- Beberapa hari menggunakan stok awal hari pertama, stok akhir hari terakhir, dan jumlah arus transaksi. Persentase fasilitas tidak dirata-ratakan.
- Ambang 80%, interval 10 menit, offline setelah 3 interval, dan toleransi massa 1 kg merupakan asumsi demo yang dapat diubah admin. Stempel waktu sensor tidak diperbarui otomatis seolah ada telemetri baru.
- WIS mempertimbangkan referensi angkutan, fasilitas, selisih waktu maksimal 24 jam, dan toleransi massa. Waktu 24 jam adalah asumsi demo. Muatan gabungan tidak dibagikan massanya tanpa bukti alokasi.

## Struktur

- `src/domain.ts`: tipe dan aturan neraca, koneksi, hak edit, CSV, dan WIS.
- `src/seed.ts`: dataset deterministik dengan waktu WIB.
- `src/store.tsx`, `src/validation.ts`: state bersama, persistensi, dan validasi skema lokal.
- `src/services.ts`: unduhan file lokal; layanan simulasi WIS berada pada domain dan dipanggil melalui store.
- `src/filters.tsx`: filter fasilitas, tanggal, dan periode yang dipakai antarlayar.
- `src/components/`: peta, dialog, grafik, dan pemeriksaan catatan.
- `src/pages/`: layar operasi dan formulir.
- `tests/domain.test.ts`: pengujian aturan yang berisiko salah.
- `docs/KEBUTUHAN.md`: sumber, asumsi, dan hubungan F1–F9.
- `docs/INTEGRASI.md`: kontrak integrasi berikutnya.
- `docs/VERIFIKASI.md`: hasil pemeriksaan dan batasnya.
- `docs/WSL_GITHUB.md`: setup, pemeriksaan, commit, dan push manual.

## Batas prototipe

Pembatasan peran frontend adalah perilaku demo dan bukan keamanan produksi. Tidak ada login palsu, token, pengiriman email/Telegram, endpoint WIS rekaan, backend, Docker, atau instalasi infrastruktur IoT. Baca-saja menerima rekap agregat tanpa kontrol edit atau ekspor transaksi rinci. Tombol cetak membuka dialog browser untuk cetak atau simpan PDF, tidak membuat file PDF langsung. Peta menggunakan tile OpenStreetMap dengan atribusi; tile membutuhkan internet, sementara daftar fasilitas tetap dapat digunakan saat tile gagal. Font dan bundle aplikasi dilayani lokal.

Sumber DOCX/XLSX dan ekstraksi mentah tidak dimasukkan ke Git. Tidak ada commit, push, PR, atau publikasi yang dijalankan saat implementasi ini.
