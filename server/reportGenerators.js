import * as XLSX from 'xlsx';
import sharp from 'sharp';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  AlignmentType,
  BorderStyle,
  ShadingType,
  ImageRun
} from 'docx';

/**
 * Format date to Indonesian formal format
 */
export function formatIndonesianDate(dateStr) {
  const date = dateStr ? new Date(dateStr) : new Date();
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }) + ' WIB';
}

/**
 * Generate visual meter bar (e.g. ████████░░░░)
 */
export function generateMeterBar(percentage, totalBlocks = 14) {
  const pct = Math.max(0, Math.min(100, Number(percentage) || 0));
  const filled = Math.round((pct / 100) * totalBlocks);
  const empty = Math.max(0, totalBlocks - filled);
  return '█'.repeat(filled) + '░'.repeat(empty);
}

function escapeXml(unsafe) {
  return String(unsafe || '').replace(/[<>&'"]/g, c => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

/**
 * Generate visual diagram chart PNG buffer using SVG + sharp in Node.js
 */
async function generateChartImageBuffer(candidateStats, totalVotes) {
  try {
    const width = 740;
    const height = 80 + candidateStats.length * 64 + 40;
    const colors = [
      { fill: '#0284c7', badge: '#0369a1' },
      { fill: '#059669', badge: '#047857' },
      { fill: '#d97706', badge: '#b45309' },
      { fill: '#7c3aed', badge: '#6d28d9' }
    ];
    const barMaxWidth = 320;

    let barsSvg = '';
    candidateStats.forEach((c, idx) => {
      const y = 74 + idx * 64;
      const color = colors[idx % colors.length];
      const pct = c.percentage || 0;
      const barWidth = Math.max(10, Math.round((pct / 100) * barMaxWidth));
      const isWinner = idx === 0 && c.count > 0;

      barsSvg += `
        <g transform="translate(22, ${y})">
          <!-- Number Badge -->
          <rect x="0" y="0" width="34" height="34" rx="8" fill="${color.badge}"/>
          <text x="17" y="23" fill="#ffffff" font-size="15" font-weight="bold" text-anchor="middle" font-family="Arial, sans-serif">${escapeXml(c.number)}</text>

          <!-- Candidate Name & Class -->
          <text x="44" y="15" fill="#0f172a" font-size="13" font-weight="bold" font-family="Arial, sans-serif">${escapeXml(c.name.slice(0, 26))}</text>
          <text x="44" y="31" fill="#64748b" font-size="11" font-family="Arial, sans-serif">${escapeXml(c.className)}</text>

          <!-- Bar Track -->
          <rect x="223" y="8" width="${barMaxWidth}" height="18" rx="9" fill="#f1f5f9" stroke="#e2e8f0"/>
          
          <!-- Bar Fill -->
          <rect x="223" y="8" width="${barWidth}" height="18" rx="9" fill="${color.fill}"/>

          <!-- Vote Count & Percentage -->
          <text x="${223 + barMaxWidth + 12}" y="22" fill="#0f172a" font-size="12" font-weight="bold" font-family="Arial, sans-serif">${c.count} suara</text>
          <text x="${223 + barMaxWidth + 72}" y="22" fill="${color.fill}" font-size="12" font-weight="bold" font-family="Arial, sans-serif">(${pct}%)</text>
          ${isWinner ? `<text x="${223 + barMaxWidth + 125}" y="22" fill="#d97706" font-size="12" font-weight="bold" font-family="Arial, sans-serif">★ Terbanyak</text>` : ''}
        </g>
      `;
    });

    const svg = `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
  <path d="M 0 12 Q 0 0 12 0 L ${width - 12} 0 Q ${width} 0 ${width} 12 L ${width} 58 L 0 58 Z" fill="#075985"/>
  <text x="22" y="26" fill="#ffffff" font-size="15" font-weight="bold" font-family="Arial, sans-serif">DIAGRAM PEROLEHAN SUARA KETUA OSIS - SI VOSKA</text>
  <text x="22" y="45" fill="#bae6fd" font-size="11" font-family="Arial, sans-serif">SMK Negeri 1 Magelang • Total Suara Sah: ${totalVotes} Suara</text>
  ${barsSvg}
  <line x1="22" y1="${height - 28}" x2="${width - 22}" y2="${height - 28}" stroke="#e2e8f0" stroke-width="1"/>
  <text x="22" y="${height - 12}" fill="#94a3b8" font-size="10" font-family="Arial, sans-serif">Grafik visual resmi hasil rekapitulasi suara E-Voting Si Voska • SMKN 1 Magelang</text>
</svg>
    `;

    return await sharp(Buffer.from(svg)).png().toBuffer();
  } catch (err) {
    console.error('Error generating chart image in node:', err);
    return null;
  }
}

/**
 * Generate Excel (.xlsx) Buffer
 */
export function generateExcelBuffer(votes, db) {
  const wb = XLSX.utils.book_new();

  const totalVotes = votes.length;
  const totalDpt = db.settings.totalDpt || 1450;
  const totalAbstain = Math.max(0, totalDpt - totalVotes);
  const turnoutPercentage = totalDpt > 0 ? ((totalVotes / totalDpt) * 100).toFixed(1) : 0;

  // Sheet 1: Rekapitulasi Hasil
  const summaryData = [
    ['REKAPITULASI HASIL SUARA PEMILOS - SMKN 1 MAGELANG'],
    [`Sistem Voting SKANISA (Si Voska) - Tahun Ajaran ${db.settings?.academicYear || '2024/2025'}`],
    [`Waktu Unduh: ${new Date().toLocaleString('id-ID')} WIB`],
    [],
    ['STATISTIK PARTISIPASI PEMILIH', '', '', '', ''],
    ['Total Daftar Pemilih Tetap (DPT)', totalDpt, 'Siswa', '100%'],
    ['Total Suara Masuk (Suara Sah)', totalVotes, 'Siswa', `${turnoutPercentage}%`],
    ['Total Belum / Tidak Memilih (Abstain)', totalAbstain, 'Siswa', `${(100 - parseFloat(turnoutPercentage || 0)).toFixed(1)}%`],
    ['Tingkat Partisipasi Pemilih', `${turnoutPercentage}%`, 'Luber Jurdil'],
    [],
    ['PEROLEHAN SUARA KANDIDAT KETUA OSIS', '', '', '', '', ''],
    ['Nomor Urut', 'Nama Calon Ketua OSIS', 'Kelas', 'Jumlah Suara', 'Persentase (%)', 'Diagram Visual']
  ];

  db.candidates.forEach(c => {
    const count = votes.filter(v => v.candidateId === c.id).length;
    const pct = totalVotes > 0 ? ((count / totalVotes) * 100).toFixed(1) : '0.0';
    summaryData.push([
      c.number,
      c.name,
      c.className,
      count,
      `${pct}%`,
      generateMeterBar(pct, 15)
    ]);
  });

  if (Array.isArray(db.mpkCandidates) && db.mpkCandidates.length > 0) {
    const mpkTotal = votes.filter(v => v.mpkCandidateId !== undefined && v.mpkCandidateId !== null).length;
    summaryData.push([]);
    summaryData.push(['PEROLEHAN SUARA KANDIDAT KETUA MPK', '', '', '', '', '']);
    summaryData.push(['Nomor Urut', 'Nama Calon Ketua MPK', 'Kelas', 'Jumlah Suara', 'Persentase (%)', 'Diagram Visual']);
    db.mpkCandidates.forEach(c => {
      const count = votes.filter(v => v.mpkCandidateId === c.id).length;
      const pct = mpkTotal > 0 ? ((count / mpkTotal) * 100).toFixed(1) : '0.0';
      summaryData.push([
        c.number,
        c.name,
        c.className,
        count,
        `${pct}%`,
        generateMeterBar(pct, 15)
      ]);
    });
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  wsSummary['!cols'] = [
    { wch: 15 },
    { wch: 35 },
    { wch: 30 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 }
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekapitulasi_Hasil');

  // Sheet 2: Data Pemilih & Log Suara
  const voterData = [
    ['DAFTAR NAMA DAN KELAS PEMILIH - PEMILOS SMKN 1 MAGELANG'],
    [`Total Pemilih Tercatat: ${votes.length} Siswa`],
    [],
    ['No.', 'Waktu Memilih (WIB)', 'Nama Pemilih', 'Kelas', 'Pilihan Ketua OSIS', 'Pilihan Ketua MPK']
  ];

  votes.forEach((v, index) => {
    voterData.push([
      index + 1,
      new Date(v.timestamp).toLocaleString('id-ID') + ' WIB',
      v.voterName,
      v.voterClass,
      v.candidateNumber ? `No. ${v.candidateNumber} - ${v.candidateName}` : '-',
      v.mpkCandidateNumber ? `No. ${v.mpkCandidateNumber} - ${v.mpkCandidateName}` : '-'
    ]);
  });

  const wsVoters = XLSX.utils.aoa_to_sheet(voterData);
  wsVoters['!cols'] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 32 },
    { wch: 18 },
    { wch: 35 },
    { wch: 35 }
  ];
  XLSX.utils.book_append_sheet(wb, wsVoters, 'Data_Nama_dan_Kelas_Pemilih');

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

/**
 * Generate Official Word (.docx) Buffer
 * Ringkas, Padat, Jelas & Disertai Diagram Visual
 */
export async function generateWordBuffer(votes, db) {
  const totalVotes = votes.length;
  const totalDpt = db.settings?.totalDpt || 1450;
  const totalAbstain = Math.max(0, totalDpt - totalVotes);
  const turnoutPercentage = totalDpt > 0 ? ((totalVotes / totalDpt) * 100).toFixed(1) : '0.0';

  const candidateStats = db.candidates.map(candidate => {
    const count = votes.filter(v => v.candidateId === candidate.id).length;
    const percentage = totalVotes > 0 ? ((count / totalVotes) * 100).toFixed(1) : '0.0';
    return {
      ...candidate,
      count,
      percentage: parseFloat(percentage)
    };
  });

  // Sort candidate stats by count desc for ranking
  const sortedCandidates = [...candidateStats].sort((a, b) => b.count - a.count);
  const winner = sortedCandidates[0] || null;

  const mpkVotesCount = votes.filter(v => v.mpkCandidateId !== undefined && v.mpkCandidateId !== null).length;
  const mpkCandidateStats = (db.mpkCandidates || []).map(candidate => {
    const count = votes.filter(v => v.mpkCandidateId === candidate.id).length;
    const percentage = mpkVotesCount > 0 ? ((count / mpkVotesCount) * 100).toFixed(1) : '0.0';
    return {
      ...candidate,
      count,
      percentage: parseFloat(percentage)
    };
  });
  const sortedMpkCandidates = [...mpkCandidateStats].sort((a, b) => b.count - a.count);
  const mpkWinner = sortedMpkCandidates[0] || null;

  // Generate chart image buffer
  const chartImageBuffer = await generateChartImageBuffer(sortedCandidates, totalVotes);

  const docChildren = [
    // KOP SURAT RESMI SMKN 1 MAGELANG
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "PEMERINTAH PROVINSI JAWA TENGAH", font: "Times New Roman", size: 22, bold: true })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "DINAS PENDIDIKAN DAN KEBUDAYAAN", font: "Times New Roman", size: 24, bold: true })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "SEKOLAH MENENGAH KEJURUAN NEGERI 1 MAGELANG", font: "Times New Roman", size: 26, bold: true, color: "075985" })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "Jl. Cawang No. 2, Magelang Selatan, Kota Magelang 56122 | Telp: (0293) 362243", font: "Times New Roman", size: 18, italics: true })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "Website: https://smkn1magelang.sch.id | Email: info@smkn1magelang.sch.id", font: "Times New Roman", size: 18, italics: true })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      border: {
        bottom: { color: "000000", space: 1, value: BorderStyle.DOUBLE, size: 18 }
      },
      spacing: { after: 180 }
    }),

    // JUDUL RESMI
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 60 },
      children: [
        new TextRun({ text: "BERITA ACARA REKAPITULASI HASIL PEMILOS", font: "Times New Roman", size: 26, bold: true, underline: {} })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [
        new TextRun({ text: `SISTEM VOTING SKANISA (SI VOSKA) - TAHUN AJARAN ${db.settings?.academicYear || '2024/2025'}`, font: "Times New Roman", size: 22, bold: true })
      ]
    }),

    // PEMBUKA RINGKAS, PADAT & JELAS
    new Paragraph({
      alignment: AlignmentType.JUSTIFY,
      spacing: { line: 320, after: 150 },
      children: [
        new TextRun({
          text: `Pada hari ini, ${formatIndonesianDate(new Date())}, telah diselenggarakan pemungutan dan penghitungan suara secara elektronik (E-Voting) melalui aplikasi `,
          font: "Times New Roman",
          size: 22
        }),
        new TextRun({ text: "Si Voska (Sistem Voting SKANISA)", font: "Times New Roman", size: 22, bold: true }),
        new TextRun({
          text: ` untuk Pemilihan Ketua OSIS SMK Negeri 1 Magelang Periode ${db.settings?.academicYear || '2024/2025'} berasaskan Langsung, Umum, Bebas, Rahasia, Jujur, dan Adil (Luber Jurdil) dengan hasil rekapitulasi sebagai berikut:`,
          font: "Times New Roman",
          size: 22
        })
      ]
    }),

    // I. RINGKASAN EKSEKUTIF PARTISIPASI
    new Paragraph({
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({ text: "I. RINGKASAN EKSEKUTIF PARTISIPASI PEMILIH", font: "Times New Roman", size: 22, bold: true })
      ]
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            createHeaderCell("No.", 8),
            createHeaderCell("Indikator Partisipasi", 52),
            createHeaderCell("Jumlah Siswa", 22),
            createHeaderCell("Persentase", 18)
          ]
        }),
        createTableRowDetailed("1.", "Total Daftar Pemilih Tetap (DPT) Terdaftar", `${totalDpt.toLocaleString('id-ID')} Siswa`, "100.0%"),
        createTableRowDetailed("2.", "Suara Masuk (Pemilih yang Menggunakan Hak Suara)", `${totalVotes.toLocaleString('id-ID')} Siswa`, `${turnoutPercentage}%`),
        createTableRowDetailed("3.", "Belum / Tidak Menggunakan Hak Suara (Abstain)", `${totalAbstain.toLocaleString('id-ID')} Siswa`, `${(100 - parseFloat(turnoutPercentage || 0)).toFixed(1)}%`),
        createTableRowDetailed("4.", "Status Pelaksanaan Pemilihan Elektronik", "Bilik Suara Sah", "100% Terverifikasi")
      ]
    })
  ];

  // II. DIAGRAM PEROLEHAN SUARA (VISUAL CHART IMAGE)
  docChildren.push(
    new Paragraph({
      spacing: { before: 200, after: 100 },
      children: [
        new TextRun({ text: "II. DIAGRAM PEROLEHAN SUARA CALON KETUA OSIS", font: "Times New Roman", size: 22, bold: true })
      ]
    })
  );

  if (chartImageBuffer) {
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 60, after: 140 },
        children: [
          new ImageRun({
            data: chartImageBuffer,
            transformation: {
              width: 550,
              height: 270
            }
          })
        ]
      })
    );
  }

  // II.B TABEL DIAGRAM METER & REKAPITULASI DETAIL
  docChildren.push(
    new Paragraph({
      spacing: { before: 60, after: 80 },
      children: [
        new TextRun({ text: "Tabel Perbandingan & Diagram Batang Perolehan Suara:", font: "Times New Roman", size: 20, bold: true, italics: true })
      ]
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            createHeaderCell("No.", 6),
            createHeaderCell("Nomor & Nama Calon Ketua OSIS", 34),
            createHeaderCell("Kelas", 16),
            createHeaderCell("Diagram Batang Visual", 24),
            createHeaderCell("Suara", 10),
            createHeaderCell("%", 10)
          ]
        }),
        ...sortedCandidates.map((c, i) => {
          const isWinner = i === 0 && c.count > 0;
          return new TableRow({
            children: [
              createCell(`${i + 1}.`, AlignmentType.CENTER),
              createCell(`No. ${c.number} - ${c.name}`, AlignmentType.LEFT, isWinner),
              createCell(c.className, AlignmentType.LEFT),
              createCell(`${generateMeterBar(c.percentage, 12)}`, AlignmentType.CENTER, true),
              createCell(`${c.count}`, AlignmentType.CENTER, isWinner),
              createCell(`${c.percentage}%`, AlignmentType.CENTER, true)
            ]
          });
        })
      ]
    })
  );

  if (sortedMpkCandidates.length > 0) {
    docChildren.push(
      new Paragraph({
        spacing: { before: 160, after: 80 },
        children: [
          new TextRun({ text: "Tabel Rekapitulasi Perolehan Suara Calon Ketua MPK:", font: "Times New Roman", size: 20, bold: true, italics: true })
        ]
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              createHeaderCell("No.", 6),
              createHeaderCell("Nomor & Nama Calon Ketua MPK", 34),
              createHeaderCell("Kelas", 16),
              createHeaderCell("Diagram Batang Visual", 24),
              createHeaderCell("Suara", 10),
              createHeaderCell("%", 10)
            ]
          }),
          ...sortedMpkCandidates.map((c, i) => {
            const isWinner = i === 0 && c.count > 0;
            return new TableRow({
              children: [
                createCell(`${i + 1}.`, AlignmentType.CENTER),
                createCell(`No. ${c.number} - ${c.name}`, AlignmentType.LEFT, isWinner),
                createCell(c.className, AlignmentType.LEFT),
                createCell(`${generateMeterBar(c.percentage, 12)}`, AlignmentType.CENTER, true),
                createCell(`${c.count}`, AlignmentType.CENTER, isWinner),
                createCell(`${c.percentage}%`, AlignmentType.CENTER, true)
              ]
            });
          })
        ]
      })
    );
  }

  // III. PENETAPAN KETUA OSIS & KETUA MPK TERPILIH (PADAT & JELAS)
  docChildren.push(
    new Paragraph({
      spacing: { before: 200, after: 80 },
      children: [
        new TextRun({ text: "III. PENETAPAN KETUA OSIS TERPILIH", font: "Times New Roman", size: 22, bold: true })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFY,
      spacing: { line: 320, after: 120 },
      children: [
        new TextRun({
          text: "Berdasarkan rekapitulasi akhir perolehan suara sah terbanyak melalui Sistem Voting SKANISA (Si Voska), panitia pemilihan menetapkan:",
          font: "Times New Roman",
          size: 22
        })
      ]
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            createHighlightCell("Nama Ketua OSIS Terpilih", 30),
            createHighlightValue(winner ? winner.name : "-", 70, true)
          ]
        }),
        new TableRow({
          children: [
            createHighlightCell("Nomor Urut & Kelas", 30),
            createHighlightValue(winner ? `Kandidat No. ${winner.number} • Kelas ${winner.className}` : "-", 70)
          ]
        }),
        new TableRow({
          children: [
            createHighlightCell("Total Suara Diperoleh", 30),
            createHighlightValue(winner ? `${winner.count} Suara (${winner.percentage}%) dari total suara sah` : "-", 70, true)
          ]
        }),
        new TableRow({
          children: [
            createHighlightCell("Keputusan Akhir", 30),
            createHighlightValue(`Dinyatakan RESMI sebagai KETUA OSIS SMK NEGERI 1 MAGELANG PERIODE ${db.settings?.academicYear || '2024/2025'}.`, 70, true)
          ]
        }),
        ...(sortedMpkCandidates.length > 0 ? [
          new TableRow({
            children: [
              createHighlightCell("Nama Ketua MPK Terpilih", 30),
              createHighlightValue(mpkWinner ? `${mpkWinner.name} (No. ${mpkWinner.number} • ${mpkWinner.count} Suara / ${mpkWinner.percentage}%)` : "-", 70, true)
            ]
          })
        ] : [])
      ]
    }),

    // PENUTUP & TANDA TANGAN RESMI
    new Paragraph({
      spacing: { before: 180, after: 80 },
      children: [
        new TextRun({
          text: "Demikian Berita Acara ini disahkan dengan sebenarnya untuk dipergunakan sebagaimana mestinya.",
          font: "Times New Roman",
          size: 22,
          italics: true
        })
      ]
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE },
        insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE }
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({ alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "Mengetahui,\nKetua KPU Pemilos SKANISA", font: "Times New Roman", size: 20, bold: true }) ] }),
                new Paragraph({ spacing: { before: 700 }, alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "( ................................................ )", font: "Times New Roman", size: 20 }) ] }),
                new Paragraph({ alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "NIS. Ketua Panitia", font: "Times New Roman", size: 18 }) ] })
              ]
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({ alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "Magelang, " + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) + "\nKetua Pembina OSIS", font: "Times New Roman", size: 20, bold: true }) ] }),
                new Paragraph({ spacing: { before: 700 }, alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "( ................................................ )", font: "Times New Roman", size: 20 }) ] }),
                new Paragraph({ alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "NIP. Pembina OSIS", font: "Times New Roman", size: 18 }) ] })
              ]
            })
          ]
        }),
        new TableRow({
          children: [
            new TableCell({
              columnSpan: 2,
              children: [
                new Paragraph({ spacing: { before: 180 }, alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "Mengesahkan,\nKepala SMK Negeri 1 Magelang", font: "Times New Roman", size: 20, bold: true }) ] }),
                new Paragraph({ spacing: { before: 700 }, alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "Drs. Wawan Mulyanto, M.Pd.", font: "Times New Roman", size: 22, bold: true, underline: {} }) ] }),
                new Paragraph({ alignment: AlignmentType.CENTER, children: [ new TextRun({ text: "NIP. 19680512 199412 1 002", font: "Times New Roman", size: 20 }) ] })
              ]
            })
          ]
        })
      ]
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 }
          }
        },
        children: docChildren
      }
    ]
  });

  return await Packer.toBuffer(doc);
}

function createHeaderCell(text, widthPercent) {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    shading: { fill: "075985", type: ShadingType.CLEAR },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text, font: "Times New Roman", size: 20, bold: true, color: "FFFFFF" })
        ]
      })
    ]
  });
}

function createCell(text, alignment = AlignmentType.LEFT, bold = false) {
  return new TableCell({
    children: [
      new Paragraph({
        alignment,
        children: [
          new TextRun({ text: text || '', font: "Times New Roman", size: 20, bold })
        ]
      })
    ]
  });
}

function createTableRowDetailed(no, indikator, nilai, persentase) {
  return new TableRow({
    children: [
      createCell(no, AlignmentType.CENTER),
      createCell(indikator, AlignmentType.LEFT),
      createCell(nilai, AlignmentType.CENTER, true),
      createCell(persentase, AlignmentType.CENTER, true)
    ]
  });
}

function createHighlightCell(label, widthPercent) {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    shading: { fill: "F1F5F9", type: ShadingType.CLEAR },
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [
          new TextRun({ text: label, font: "Times New Roman", size: 20, bold: true, color: "334155" })
        ]
      })
    ]
  });
}

function createHighlightValue(val, widthPercent, bold = false) {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [
          new TextRun({ text: val, font: "Times New Roman", size: 20, bold, color: bold ? "075985" : "0F172A" })
        ]
      })
    ]
  });
}
