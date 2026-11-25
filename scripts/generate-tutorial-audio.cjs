const fs = require('fs');
const path = require('path');

const audioDir = path.join(__dirname, '..', 'public', 'assets', 'audio', 'tutorial');
if (!fs.existsSync(audioDir)) {
  fs.mkdirSync(audioDir, { recursive: true });
}

const steps = [
  {
    filename: 'step-1.mp3',
    sentences: [
      'Halo warga SMK Negeri 1 Magelang.',
      'Selamat datang di Si Voska, Sistem Pemilihan Ketua OSIS berbasis digital.',
      'Tonton panduan singkat ini sebelum Anda menggunakan hak suara.'
    ]
  },
  {
    filename: 'step-2.mp3',
    sentences: [
      'Langkah pertama.',
      'Pada layar awal, ketikkan nama lengkap Anda pada kolom nama siswa.',
      'Sistem akan mencocokkan nama Anda dengan Daftar Pemilih Tetap resmi.',
      'Klik nama Anda yang muncul.'
    ]
  },
  {
    filename: 'step-3.mp3',
    sentences: [
      'Langkah kedua.',
      'Pilih kelas Anda sesuai data presensi sekolah.',
      'Pastikan muncul tanda centang hijau Terverifikasi DPT.',
      'Setelah itu, klik tombol Mulai Memilih untuk masuk ke bilik suara.'
    ]
  },
  {
    filename: 'step-4.mp3',
    sentences: [
      'Langkah ketiga.',
      'Di bilik suara digital, amati nomor urut, foto, nama, serta visi dan misi para calon.',
      'Tentukan pilihan terbaik Anda, lalu klik tombol PILIH pada kartu kandidat.'
    ]
  },
  {
    filename: 'step-5.mp3',
    sentences: [
      'Langkah keempat.',
      'Jendela konfirmasi akan muncul.',
      'Periksa kembali pilihan Anda, lalu klik Ya, Saya Yakin.',
      'Suara Anda berhasil dicatat secara sah dan rahasia.',
      'Ingat, satu siswa hanya bisa memilih satu kali.',
      'Terima kasih atas partisipasi Anda.'
    ]
  }
];

async function fetchChunk(text) {
  const encoded = encodeURIComponent(text.trim());
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=id&client=tw-ob&q=${encoded}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
    }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for text: ${text}`);
  return Buffer.from(await res.arrayBuffer());
}

async function run() {
  for (const s of steps) {
    console.log(`Processing ${s.filename}...`);
    const buffers = [];
    for (const sent of s.sentences) {
      try {
        const buf = await fetchChunk(sent);
        buffers.push(buf);
        await new Promise(r => setTimeout(r, 200));
      } catch (err) {
        console.error(`Error chunk "${sent}":`, err.message);
      }
    }
    const fullBuffer = Buffer.concat(buffers);
    const target = path.join(audioDir, s.filename);
    fs.writeFileSync(target, fullBuffer);
    console.log(`✓ Saved ${s.filename} (${fullBuffer.length} bytes)`);
  }
  console.log('All 5 audio files saved successfully!');
}

run();
