export const defaultData = {
  settings: {
    appName: "Si Voska",
    subTitle: "Sistem Voting SKANISA",
    schoolName: "SMK Negeri 1 Magelang",
    quote: "Selamat Anda telah berpartisipasi dan mensukseskan program Pemilos SMKN 1 Magelang. Satu suara Anda adalah langkah nyata memajukan almamater SKANISA yang unggul, berkarakter, dan berprestasi!",
    totalDpt: 1789,
    quoteDuration: 3,
    adminPin: "admin123",
    votingOpen: true,
    singleVoteOnly: true,
    academicYear: "2024/2025",
    electionTitle: "Pemilihan Ketua OSIS"
  },
  candidates: [
    {
      id: 1,
      number: "01",
      name: "Muhammad Arya Pratama",
      className: "XI Rekayasa Perangkat Lunak 1",
      motto: "Inovatif, Berkarakter, dan Bersinergi untuk SKANISA Juara",
      vision: "Mewujudkan OSIS SMKN 1 Magelang sebagai wadah aspirasi siswa yang adaptif, kolaboratif berbasis teknologi digital, serta menjunjung tinggi nilai integritas dan budaya kearifan lokal.",
      mission: [
        "Mengembangkan program digitalisasi kegiatan kesiswaan dan ekstrakurikuler yang transparan.",
        "Meningkatkan sinergi antara organisasi kesiswaan dengan pihak sekolah dan alumni.",
        "Mengadakan wadah apresiasi prestasi minat bakat vokasi secara berkala."
      ],
      photo: "/assets/images/candidate-1.svg",
      color: "#0284c7"
    },
    {
      id: 2,
      number: "02",
      name: "Nabila Zahra Ramadhani",
      className: "XI Teknik Komputer & Jaringan 2",
      motto: "Aksi Nyata, Solidaritas Tanpa Batas, SKANISA Berintegritas",
      vision: "Menjadikan OSIS SKANISA sebagai pelopor kepemimpinan siswa yang berdaya saing global, berakhlak mulia, dan aktif dalam pengembangan kompetensi kejuruan.",
      mission: [
        "Membangun iklim sekolah yang ramah, inklusif, dan bebas perundungan.",
        "Mengoptimalkan peran media sosial OSIS sebagai sarana edukasi kreatif dan publikasi karya siswa.",
        "Memperkuat kegiatan kepemimpinan dan pembinaan mental siap kerja di industri."
      ],
      photo: "/assets/images/candidate-2.svg",
      color: "#f59e0b"
    },
    {
      id: 3,
      number: "03",
      name: "Rizky Firmansyah",
      className: "XI Teknik Pemesinan 1",
      motto: "Tangguh, Kreatif, dan Solutif Menjawab Tantangan Zaman",
      vision: "Menciptakan lingkungan OSIS yang harmonis, progresif, dan mengedepankan etos kerja vokasi yang disiplin, mandiri, serta berjiwa wirausaha.",
      mission: [
        "Menggalakkan kegiatan 'SKANISA Creative Expo' untuk memamerkan produk karya siswa.",
        "Menjalin forum komunikasi rutin antarkelas guna menyerap aspirasi secara langsung.",
        "Meningkatkan kepedulian sosial dan lingkungan hidup di lingkungan sekolah dan sekitarnya."
      ],
      photo: "/assets/images/candidate-3.svg",
      color: "#10b981"
    },
    {
      id: 4,
      number: "04",
      name: "Devina Aurelia Maharani",
      className: "XI Desain Komunikasi Visual 1",
      motto: "Ekspresif, Berdaya, Menginspirasi Sepenuh Hati",
      vision: "Membangun ekosistem siswa SMKN 1 Magelang yang berkebhinekaan global, unggul dalam literasi dan teknologi, serta menjadi inspirasi bagi sekolah kejuruan lainnya.",
      mission: [
        "Menyelenggarakan program 'Pekan Seni & Vokasi' sebagai panggung kreativitas multitalenta.",
        "Membentuk divisi bimbingan sebaya untuk mendukung kesehatan mental dan motivasi belajar.",
        "Memfasilitasi kolaborasi antarekskul guna mencetak prestasi di tingkat daerah hingga nasional."
      ],
      photo: "/assets/images/candidate-4.svg",
      color: "#8b5cf6"
    }
  ],
  mpkCandidates: [
    {
      id: 1,
      number: "01",
      name: "Fajar Nugroho Saputra",
      className: "XI Teknik Elektronika Industri 1",
      motto: "Aspiratif, Transparan, Mengawal Suara Siswa SKANISA",
      vision: "Menjadikan MPK SMKN 1 Magelang sebagai lembaga legislatif siswa yang terbuka, kritis, dan konstruktif dalam mengawasi kinerja OSIS.",
      mission: [
        "Membuka kanal aspirasi siswa digital dan kotak suara kelas yang aktif setiap minggu.",
        "Melaksanakan pengawasan program kerja OSIS secara berkala dan akuntabel.",
        "Menguatkan peran perwakilan kelas sebagai jembatan komunikasi antara siswa dan sekolah."
      ],
      photo: "/assets/images/mpk-1.svg",
      color: "#0284c7"
    },
    {
      id: 2,
      number: "02",
      name: "Aulia Rahmawati Putri",
      className: "XI Desain Komunikasi Visual 2",
      motto: "Demokrasi Sehat, Aspirasi Kuat, SKANISA Hebat",
      vision: "Membangun MPK yang berintegritas, responsif terhadap kebutuhan pelajar, dan menjadi mitra strategis sekolah dalam menjaga ketertiban organisasi.",
      mission: [
        "Menyelenggarakan forum musyawarah perwakilan kelas rutin setiap bulan.",
        "Mendorong transparansi laporan kegiatan dan anggaran program OSIS.",
        "Memfasilitasi pelatihan kepemimpinan dan tata tertib berorganisasi bagi pengurus kelas."
      ],
      photo: "/assets/images/mpk-2.svg",
      color: "#ec4899"
    },
    {
      id: 3,
      number: "03",
      name: "Bagas Adi Kurniawan",
      className: "XI Teknik Kendaraan Ringan 1",
      motto: "Tegas dalam Aturan, Santun dalam Penyampaian",
      vision: "Mewujudkan tata kelola perwakilan kelas yang disiplin, solutif, dan berorientasi pada kemajuan prestasi serta karakter siswa SKANISA.",
      mission: [
        "Menyusun evaluasi kinerja OSIS berbasis indikator capaian yang terukur.",
        "Menjaga sinergi harmonis antara MPK, OSIS, dan seluruh ekstrakurikuler.",
        "Mengawal pelaksanaan tata tertib serta aspirasi fasilitas belajar siswa."
      ],
      photo: "/assets/images/mpk-3.svg",
      color: "#10b981"
    },
    {
      id: 4,
      number: "04",
      name: "Siti Nurhaliza Azzahra",
      className: "XI Teknik Komputer & Jaringan 1",
      motto: "Bersama Mendengar, Bersama Mewujudkan Perubahan",
      vision: "Menghadirkan MPK yang inklusif, modern, dan mampu menampung setiap gagasan kreatif seluruh warga SMK Negeri 1 Magelang.",
      mission: [
        "Membangun sistem survei kepuasan dan aspirasi warga sekolah secara berkala.",
        "Memastikan seluruh program OSIS berpihak pada peningkatan minat dan bakat siswa.",
        "Mengadakan publikasi hasil sidang dan evaluasi organisasi secara terbuka."
      ],
      photo: "/assets/images/mpk-4.svg",
      color: "#f59e0b"
    },
    {
      id: 5,
      number: "05",
      name: "Dimas Wahyu Prasetyo",
      className: "XI Teknik Instalasi Tenaga Listrik 1",
      motto: "Kritis Membangun, Konsisten Mengabdi untuk Almamater",
      vision: "Menjadikan MPK SMKN 1 Magelang sebagai garda terdepan pengawasan demokratis dan penguatan karakter pelajar Pancasila.",
      mission: [
        "Mengintensifkan pendampingan penyusunan AD/ART dan aturan organisasi sekolah.",
        "Mengawasi jalannya kegiatan besar sekolah agar berjalan tertib dan aman.",
        "Menampung dan menindaklanjuti keluhan maupun usulan dari tiap jurusan."
      ],
      photo: "/assets/images/mpk-5.svg",
      color: "#8b5cf6"
    },
    {
      id: 6,
      number: "06",
      name: "Nadine Kayla Maharani",
      className: "XI Teknik Konstruksi & Perumahan",
      motto: "Amanah Mengemban Tugas, Cerdas Menyampaikan Aspirasi",
      vision: "Menciptakan budaya organisasi siswa yang profesional, jujur, dan mampu membawa nama baik SMKN 1 Magelang.",
      mission: [
        "Memperkuat koordinasi antar ketua kelas tingkat X, XI, dan XII.",
        "Menyelenggarakan dialog terbuka antara perwakilan siswa dan manajemen sekolah.",
        "Mengevaluasi dan mengapresiasi setiap program kerja OSIS yang berhasil."
      ],
      photo: "/assets/images/mpk-6.svg",
      color: "#06b6d4"
    }
  ],
  votes: []
};
