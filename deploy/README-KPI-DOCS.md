# 🚀 JCI Jakarta — Deploy Frontend (KPI Docs Update)

## ✨ Apa yang berubah

Halaman **KPI Dashboard** (`/app/kpi`) sekarang ada section baru di bawah:

**"📁 Dokumen Resmi KPI JCI Jakarta"** — embed Google Drive folder dengan:
- Toggle tampilan **Daftar / Grid**
- Tombol **Perbesar / Kecilkan** (380px → 700px)
- **Salin Link** ke clipboard
- **Buka di Google Drive** (tab baru)

Folder yang di-embed: `https://drive.google.com/drive/folders/1iWxCdUAEFPP2kxN0Rf1Z4sJZm0iqYXCn`

## 📦 Yang di-deploy

**Hanya frontend** — tidak ada perubahan database, tidak perlu migrate, tidak perlu update PHP API.

File: `jci-frontend-20260513-0956-kpi-docs.zip` (0.76 MB)

## 🚀 Langkah upload

1. **Login cPanel** → File Manager → folder `public_html/` domain `jcijakartatracker.com`
2. **Hapus** file lama berikut (agar overwrite bersih):
   - `index.html`
   - `sw.js`
   - `site.webmanifest`
   - folder `assets/` (hapus seluruh folder)
3. **Upload** `jci-frontend-20260513-0956-kpi-docs.zip` ke `public_html/`
4. **Klik kanan → Extract** ke folder yang sama
5. **Hapus zip** setelah extract
6. **JANGAN** hapus / timpa `.htaccess` lama kalau sudah ada konfigurasi spesifik

## ✅ Verifikasi

1. Buka `https://jcijakartatracker.com` di **incognito**
2. Login → masuk `/app/kpi`
3. Scroll bawah → section **"Dokumen Resmi KPI JCI Jakarta"** harus muncul
4. Klik tombol **"Buka di Google Drive"** → folder Drive terbuka di tab baru

## 🔄 Untuk user existing (cache busting)

Service Worker version sudah saya naikkan dari `v1` → `v2-kpi-docs`. Saat user existing buka aplikasi, browser otomatis:
1. Detect SW baru → install di background
2. Clear cache lama
3. Reload ke versi baru

Tidak perlu manual unregister SW. Tapi kalau ada yang stuck (jarang), bisa minta:
- F12 → Application → Service Workers → **Unregister**
- Hard refresh `Ctrl+Shift+R`

## 🔧 Setting Google Drive folder (penting!)

Agar embed terlihat oleh anggota tanpa minta permission, di Google Drive:

1. Klik kanan folder KPI → **Share / Bagikan**
2. Di "General access", pilih salah satu:
   - **"Anyone with the link → Viewer"** — semua yang punya link bisa lihat (rekomendasi paling mudah)
   - **"Restricted"** + tambahkan email/grup member JCI manual (lebih aman)

Kalau folder masih default "Restricted" tanpa user di-invite, embed di app akan menampilkan pesan "Permission required". User klik **"Buka di Google Drive"** untuk request access.

## 📝 Catatan

- **Tidak ada perubahan PHP API** → `index.php`, `config.php`, MySQL tidak perlu disentuh
- **Tidak ada perubahan database** → tabel JCI tetap utuh, tidak perlu ALTER/migrate
- **Build hash bundle**: `index-D7-mPau2.js`
- **TypeScript**: clean, 0 error

---

🤲 Update ini bisa di-rollback hanya dengan re-upload `dist/` versi sebelumnya (kalau punya backup). Section KPI Docs cuma tampilan, tidak nyentuh logic lain.
