const fs = require('fs');
const path = require('path');

const audioDir = path.join(__dirname, '..', 'public', 'assets', 'audio', 'tutorial');
if (!fs.existsSync(audioDir)) {
  fs.mkdirSync(audioDir, { recursive: true });
}

const steps = [
  {
    filename: 'step-1.mp3',
    text: 'Halo warga SMK Negeri 1 Magelang! Selamat datang di Si Voska, Sistem Pemilihan Ketua OSIS berbasis digital. Tonton panduan singkat ini sebelum Anda menggunakan hak suara.'
  },
  {
    filename: 'step-2.mp3',
    text: 'Langkah pertama. Pada layar awal, ketikkan nama lengkap Anda pada kolom nama siswa. Sistem akan mencocokkan nama Anda dengan Daftar Pemilih Tetap resmi. Klik nama Anda yang muncul.'
  },
  {
    filename: 'step-3.mp3',
    text: 'Langkah kedua. Pilih kelas Anda sesuai data presensi sekolah. Pastikan muncul tanda centang hijau Terverifikasi DPT. Setelah itu, klik tombol Mulai Memilih untuk masuk ke bilik suara.'
  },
  {
    filename: 'step-4.mp3',
    text: 'Langkah ketiga. Di bilik suara digital, pelajari nomor urut, foto, nama, serta visi dan misi dari masing-masing Calon Ketua OSIS. Tentukan pilihan terbaik Anda, lalu klik tombol PILIH pada kandidat pilihan Anda.'
  },
  {
    filename: 'step-5.mp3',
    text: 'Langkah keempat. Jendela konfirmasi akan muncul. Periksa kembali pilihan Anda, lalu klik Ya, Saya Yakin. Suara Anda berhasil dicatat secara sah dan rahasia. Ingat, satu siswa hanya bisa memilih satu kali. Terima kasih atas partisipasi Anda!'
  }
];

async function fetchAudio(text, filepath) {
  const encoded = encodeURIComponent(text);
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=id&client=tw-ob&q=${encoded}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
    }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(filepath, buf);
  console.log(`Saved: ${filepath} (${buf.length} bytes)`);
}

async function run() {
  for (const s of steps) {
    const target = path.join(audioDir, s.filename);
    console.log(`Generating audio for ${s.filename}...`);
    try {
      await fetchAudio(s.text, target);
      // Wait 300ms between requests
      await new Promise(r => setTimeout(r, 300));
    } catch (err) {
      console.error(`Failed ${s.filename}:`, err.message);
    }
  }
  console.log('All tutorial audio files generated successfully!');
}

run();
