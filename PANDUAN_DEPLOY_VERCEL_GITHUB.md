# 🚀 Panduan Lengkap Deploy Si Voska ke GitHub & Vercel
### Domain Permanen 24 Jam Nonstop (Seperti APK SIIP)
**SMK Negeri 1 Magelang — Aplikasi Pemilihan Ketua OSIS Digital (Si Voska)**

Dengan menghubungkan aplikasi ini ke **GitHub** dan **Vercel**, aplikasi Si Voska akan memiliki link permanen (contoh: `https://si-voska-skanisa.vercel.app`) yang **bebas diakses kapan saja dan di mana saja 24 jam nonstop**, bahkan saat aplikasi Antigravity atau laptop Anda ditutup.

---

## 📋 Langkah 1: Buat Repositori Baru di GitHub
1. Buka browser dan login ke akun GitHub Anda: [https://github.com/new](https://github.com/new)
2. Pada kolom **Repository name**, ketikkan nama:
   `SI-VOSKA-SKANISA` *(atau `si-voska`)*
3. Pilih opsi **Public** (atau **Private**).
4. **Penting:** Biarkan kosong, *jangan* centang *"Add a README file"*.
5. Klik tombol hijau **Create repository**.
6. Salin URL repositori yang muncul, formatnya:
   `https://github.com/dimasadam21/SI-VOSKA-SKANISA.git`

---

## ⚡ Langkah 2: Unggah (Push) Kode Si Voska ke GitHub
Kami telah menyiapkan file otomatisasi praktis:
1. Buka folder proyek: `D:\Adam\Anti Gravity\Si Voska\`
2. Klik ganda (double-click) file: **`hubungkan_github_dan_vercel.bat`**
3. Tempel (Paste) URL repositori GitHub Anda dari Langkah 1, lalu tekan **Enter**.
4. Skrip akan secara otomatis:
   * Mengemas 1.789 data pemilih DPT resmi
   * Mengemas konfigurasi serverless Vercel & Vite
   * Melakukan commit dan mengunggah (*push*) seluruh kode ke GitHub Anda.

*(Atau via terminal/PowerShell di folder Si Voska)*:
```bash
git remote add origin https://github.com/dimasadam21/SI-VOSKA-SKANISA.git
git branch -M main
git push -u origin main
```

---

## 🌐 Langkah 3: Hubungkan dan Deploy di Vercel (1 Menit Selesai)
1. Buka peramban: [https://vercel.com/new](https://vercel.com/new)
2. Login menggunakan akun GitHub Anda (**dimasadam21**).
3. Cari repositori **SI-VOSKA-SKANISA**, lalu klik tombol **Import**.
4. Pada halaman konfigurasi project:
   * **Framework Preset**: Pilih **Vite** *(otomatis terdeteksi)*
   * **Root Directory**: `./` *(default)*
   * **Build Command**: `npm run build` *(default)*
   * **Output Directory**: `dist` *(default)*
5. Klik tombol **Deploy**!
6. Tunggu proses kompilasi sekitar 45-60 detik.
7. 🎉 **Selamat!** Aplikasi Si Voska Anda langsung online dengan domain resmi tetap:
   👉 **`https://si-voska-skanisa.vercel.app`**

---

## ✨ Keuntungan Setelah Terhubung ke Vercel:
1. **Domain Permanen & Stabil**: Alamat website tidak akan pernah berganti-ganti lagi.
2. **Online 24/7 Bebas Akses**: Siswa dan guru dapat membuka link kapan saja dari smartphone maupun laptop di rumah tanpa memerlukan laptop panitia menyala.
3. **Auto-Update**: Setiap kali ada pembaruan data pemilih atau pengaturan di Git, Vercel akan otomatis meng-update website dalam hitungan detik.
