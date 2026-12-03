# Menjalankan dan mengirim perubahan dari Ubuntu WSL

Checkout akhir berada di `/home/rimubren/projects/malang-smart-waste`, branch `feat/ui-prototype`, origin `https://github.com/abyanran/malang-smart-waste.git`. Branch ini dibuat dari checkout awal bersih pada commit `284a8c5`. Identitas Git lokal/warisan sudah terisi saat pemeriksaan, tetapi tetap periksa sebelum commit. GitHub CLI Linux belum terdeteksi. Tidak ada commit, push, PR, atau publikasi yang sudah dijalankan.

Jalankan blok satu per satu dari terminal Ubuntu. Berhenti jika ada kegagalan. Langkah login dan peninjauan diff bersifat interaktif. Jangan mengubah branch lain atau meneruskan commit bila hasil pemeriksaan berbeda dari yang diharapkan.

## Setup pertama kali

Node Linux sudah terpasang melalui nvm, sehingga tidak perlu menginstal ulang. Aktifkan untuk setiap terminal baru:

```bash
cd /home/rimubren/projects/malang-smart-waste
source /home/rimubren/.nvm/nvm.sh
nvm use
node --version
npm --version
command -v node
command -v npm
node -p 'process.platform'
```

Hasil runtime harus Linux dan path Node/npm berada di `/home/rimubren/.nvm/versions/node/`, bukan `/mnt/c`. Versi yang dipakai saat pengerjaan: Node 26.14.0, npm 11.21.3.

Periksa repo dan identitas:

```bash
pwd
git rev-parse --show-toplevel
git status --short
git branch --show-current
git remote -v
git config --get user.name
git config --get user.email
```

Jika nama atau email kosong, isi hanya konfigurasi repo ini. Ganti placeholder berikut dengan identitas Git Anda. Jangan menyalin placeholder sebagai nilai sebenarnya.

```bash
git config --local user.name "NAMA_GIT_ANDA"
git config --local user.email "EMAIL_GIT_ANDA"
```

Origin sudah benar. Tidak perlu fork atau mengganti remote. Branch fitur sudah ada; jangan menjalankan `git switch -c feat/ui-prototype` lagi. Jika terminal berada di branch berbeda, periksa dahulu apakah ada pekerjaan baru sebelum menjalankan `git switch feat/ui-prototype`.

Untuk memasang GitHub CLI Linux yang belum tersedia, gunakan repositori resmi GitHub CLI. Blok berikut memerlukan sudo dan mengubah konfigurasi apt, sehingga dijalankan sendiri oleh pengguna hanya bila `command -v gh` belum menemukan CLI Linux:

```bash
command -v gh
```

```bash
sudo install -d -m 755 /etc/apt/keyrings
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /tmp/malang-githubcli-keyring.gpg
sudo install -m 644 /tmp/malang-githubcli-keyring.gpg /etc/apt/keyrings/githubcli-archive-keyring.gpg
printf 'deb [arch=%s signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main\n' "$(dpkg --print-architecture)" | sudo tee /etc/apt/sources.list.d/github-cli.list
sudo apt update
sudo apt install gh
gh --version
```

Periksa autentikasi. Bila belum login, lakukan login browser interaktif. Ikuti kode sekali pakai di terminal, bukan token di source, URL remote, atau command history.

```bash
gh auth status --hostname github.com
```

Hanya bila status menunjukkan belum terautentikasi:

```bash
gh auth login --hostname github.com --git-protocol https --web
```

Setelah login berhasil:

```bash
gh auth setup-git
gh auth status --hostname github.com
```

## Command rutin sebelum commit

```bash
cd /home/rimubren/projects/malang-smart-waste
source /home/rimubren/.nvm/nvm.sh
nvm use
git status --short
git branch --show-current
git remote -v
git fetch origin
git branch -r
git log --oneline --decorate HEAD..origin/main
```

Periksa apakah origin/main bertambah sejak checkout awal. Jika remote branch fitur sudah muncul, periksa juga `git log --left-right --oneline HEAD...origin/feat/ui-prototype`. Jangan otomatis pull/rebase ketika perubahan implementasi belum diamankan. Selesaikan commit lokal yang telah ditinjau, lalu tinjau dan integrasikan perubahan remote secara terpisah sebelum push bila diperlukan.

Pasang dependensi dari lockfile dan jalankan semua pemeriksaan yang ada. `&&` menghentikan rangkaian pemeriksaan bila ada kegagalan; commit/push sengaja berada pada blok lain.

```bash
npm ci && npm run check && npm test && npm run build
```

Dev server berjalan terus, sehingga jalankan terpisah bila ingin memeriksa UI:

```bash
npm run dev
```

Buka [http://localhost:5173](http://localhost:5173) dari Windows. Hentikan dengan `Ctrl+C` sebelum melanjutkan terminal yang sama.

## Stage dan periksa

```bash
git diff -- README.md
git ls-files --others --exclude-standard
git check-ignore references/* node_modules dist
git add .gitignore .nvmrc README.md index.html package.json package-lock.json tsconfig.json vite.config.ts src tests docs
git diff --cached --stat
git diff --cached
git diff --cached --name-only
git diff --cached --name-only -- references node_modules dist '*.docx' '*.xlsx' '.env*' '*.tsbuildinfo'
```

Command terakhir harus tidak menampilkan apa pun. Periksa bahwa source referensi, identitas mahasiswa, ekstraksi mentah, kredensial, cache, dan hasil build tidak ikut. Daftar stage sengaja eksplisit. Screenshot di `docs/screenshots/` adalah UI simulasi yang boleh dibagikan untuk mockup proposal.

## Commit dan push manual

Jalankan setelah pemeriksaan dan peninjauan diff selesai, serta branch masih `feat/ui-prototype`:

```bash
git branch --show-current
git commit -m "feat: bangun prototipe operasional Malang Smart Waste"
```

Jika fetch sebelumnya menunjukkan remote berubah, tinjau dan selesaikan integrasi dahulu. Setelah kondisi branch siap:

```bash
git push -u origin feat/ui-prototype
```

Verifikasi:

```bash
git branch --show-current
git log -1 --oneline
git rev-parse --abbrev-ref --symbolic-full-name '@{upstream}'
git status -sb
git remote -v
```

Tidak perlu menggabungkan fitur ke main untuk mengirim branch ini.

## Jika terjadi kegagalan

- Autentikasi gagal: jalankan `gh auth status --hostname github.com`, login browser bila perlu, lalu `gh auth setup-git`. Jangan menaruh token dalam remote atau source.
- Tidak ada upstream: gunakan `git push -u origin feat/ui-prototype` setelah memastikan branch aktif benar.
- Push ditolak karena remote berubah: jalankan `git fetch origin`, periksa `git status -sb` dan `git log --left-right --oneline HEAD...origin/feat/ui-prototype`. Jika perubahan lokal belum di-commit, tinjau dan amankan dahulu. Setelah local commit siap, integrasi yang diperlukan dapat memakai `git merge origin/feat/ui-prototype` atau `git merge origin/main` sesuai branch yang memang berubah. Periksa dan selesaikan file konflik satu per satu, stage file tersebut secara eksplisit, selesaikan merge, lalu ulangi check/test/build sebelum push. Jangan force push atau reset hard.
- Port 5173 terpakai: hentikan server proyek yang sudah berjalan melalui terminal pemiliknya dengan `Ctrl+C`, kemudian jalankan `npm run dev` sekali. Jangan menghentikan proses yang tidak dikenal.

Panduan mengikuti [penyimpanan proyek WSL](https://learn.microsoft.com/en-us/windows/wsl/filesystems), [persyaratan Vite](https://vite.dev/guide/), [instalasi resmi GitHub CLI untuk Linux](https://github.com/cli/cli/blob/trunk/docs/install_linux.md), [login GitHub CLI](https://cli.github.com/manual/gh_auth_login), dan [panduan push GitHub](https://docs.github.com/en/get-started/using-git/pushing-commits-to-a-remote-repository).
