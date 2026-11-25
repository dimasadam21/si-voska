# Si Voska (Sistem Voting SKANISA)
### Aplikasi E-Voting Resmi Pemilihan Ketua & Wakil Ketua OSIS (Pemilos)
**SMK Negeri 1 Magelang**

---

## 🏛️ Tentang Aplikasi
**Si Voska** (*Sistem Voting SKANISA*) adalah aplikasi pemungutan suara elektronik (E-Voting) berbasis web yang dirancang khusus untuk Pemilihan Umum Ketua dan Wakil Ketua OSIS (Pemilos) di **SMK Negeri 1 Magelang**. Aplikasi ini memadukan estetika UI/UX akademik berstandar kepemiluan yang mewah, elegan, transparan, dan berasaskan **LUBER JURDIL** (Langsung, Umum, Bebas, Rahasia, Jujur, dan Adil).

---

## ✨ Fitur Utama

### 1. 🤖 Tampilan Awal (Bilik Suara & 2 Maskot Resmi)
- **Header Sambutan Resmi**: "Selamat Datang di Si Voska (Sistem Voting SKANISA) - SMK Negeri 1 Magelang".
- **Dua Maskot Interaktif**:
  - Maskot Robot Biru SKANISA di sisi **Kiri** (dengan animasi melayang dan balon sapaan).
  - Maskot Robot Oranye SKANISA di sisi **Kanan** (dengan animasi melayang dan ajakan memilih).
- **Form Identitas Pemilih**:
  - Input **Nama Lengkap Pemilih**.
  - Input & auto-suggest **Kelas / Konsentrasi Keahlian** (RPL, TKJ, TP, TKR, TEI, DKV, dsb.).
  - Tombol **"PILIH (MASUK KE BILIK SUARA)"** dengan efek pendar emas (*golden glow*).
  - Proteksi validasi agar nama dan kelas terisi sebelum masuk bilik.

### 2. 🗳️ Surat Suara Elektronik (4 Kotak Kandidat)
- Menampilkan identitas pemilih aktif yang sedang berada di bilik suara.
- **4 Kotak Pasangan Calon Ketua OSIS**:
  - Nomor urut besar bercorak emas (01, 02, 03, 04).
  - Foto resmi kandidat dalam balutan seragam jas OSIS / SMK.
  - Nama lengkap calon & wakil.
  - Kelas / Konsentrasi Keahlian.
  - Motto & Tombol modal **"Visi & Misi"** untuk melihat program kerja terinci.
  - Tombol utama **"PILIH NO. [01/02/03/04]"**.
- **Modal Konfirmasi Suara**: Memastikan pemilih yakin dengan pilihannya sebelum suara dikirim ke sistem.

### 3. 🎉 Layar Sukses & Kata-Kata Mutiara (Auto Redirect 3 Detik)
- Efek ledakan **Confetti** emas dan biru meriah.
- Lencana centang emas terverifikasi (*verified golden badge*).
- **Kata-Kata Mutiara Dinamis**: Ucapan apresiasi telah berpartisipasi mensukseskan Pemilos (dapat diubah kapan saja di Panel Admin).
- **Hitung Mundur Otomatis 3 Detik**: Bilik suara otomatis kembali bersih dan siap untuk pemilih berikutnya dalam 3 detik (disertai tombol kembali manual).

### 4. 📊 Panel Admin & Rekapitulasi Suara (Terproteksi PIN)
- Akses via tombol gembok di pojok kanan atas dengan PIN (Default: `admin123`).
- **Tab 1: Quick Count & Grafik Real-time**:
  - Metrik Total DPT (Daftar Pemilih Tetap), Suara Masuk (Sah), Jumlah yang Belum/Tidak Memilih (Abstain/Golput), dan Persentase Partisipasi.
  - Diagram batang dan persentase suara ke-4 calon secara *live*.
- **Tab 2: Data Pemilih (Nama & Kelas)**:
  - Tabel log pemilih: No, Waktu (WIB), Nama Pemilih, Kelas, Paslon Pilihan, ID Suara.
  - Pencarian dan filter berdasarkan kelas/jurusan.
- **Tab 3: Ekspor Laporan Resmi (Excel & Word)**:
  - **Ekspor Excel (`.xlsx`)**: Berisi daftar nama, kelas, dan pilihan calon setiap siswa, serta sheet ringkasan perolehan suara.
  - **Ekspor Word (`.docx`)**: Dokumen formal **Berita Acara Penghitungan Suara** lengkap dengan Kop Resmi SMK Negeri 1 Magelang, tabel statistik pemilih (DPT, suara masuk, tidak memilih), tabel persentase perolehan suara ke-4 calon, penetapan calon terpilih, dan kolom tanda tangan pengesahan KPU & Kepala Sekolah.
- **Tab 4: Pengaturan Sistem**:
  - Edit Kata-kata Mutiara / Pesan Sukses.
  - Atur Total DPT.
  - Sakelar Buka / Tutup Bilik Suara.
  - Ganti PIN Admin.
  - Reset data suara.

---

## 🚀 Cara Menjalankan Aplikasi

Aplikasi telah siap dijalankan di environment Node.js:

1. **Jalankan Server**:
   ```bash
   node server/index.js
   ```
   *Atau mode development:*
   ```bash
   npm run dev
   ```

2. **Akses Aplikasi**:
   Buka peramban (browser) di:
   ```
   http://localhost:5000
   ```
   *(Atau `http://localhost:5173` jika menggunakan Vite Dev Server).*

3. **Akses Jaringan Lokal (Wi-Fi Sekolah / TPS)**:
   Aplikasi dapat diakses oleh banyak laptop bilik suara atau tablet siswa di jaringan yang sama melalui alamat IP komputer server, contoh: `http://192.168.1.xxx:5000`.

---

## 🔐 Kredensial Default Admin
- **PIN Panel Admin**: `admin123` *(dapat diubah di menu Pengaturan Admin)*
