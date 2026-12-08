import * as XLSX from 'xlsx';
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
import { buildOfficialKopChildren, buildOfficialSignatureTable } from './kopBuilder.js';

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

/**
 * Helper to draw rounded rectangle on Canvas
 */
function drawRoundRect(ctx, x, y, width, height, radius, fill, stroke) {
  if (typeof radius === 'number') {
    radius = { tl: radius, tr: radius, br: radius, bl: radius };
  } else {
    radius = { tl: radius.tl || 0, tr: radius.tr || 0, br: radius.br || 0, bl: radius.bl || 0 };
  }
  ctx.beginPath();
  ctx.moveTo(x + radius.tl, y);
  ctx.lineTo(x + width - radius.tr, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
  ctx.lineTo(x + width, y + height - radius.br);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius.br, y + height);
  ctx.lineTo(x + radius.bl, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
  ctx.lineTo(x, y + radius.tl);
  ctx.quadraticCurveTo(x, y, x + radius.tl, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

/**
 * Generate visual diagram chart image in browser using Canvas
 */
export function generateChartImageBrowser(candidateStats, totalVotes) {
  if (typeof document === 'undefined') return null;
  try {
    const scale = 2;
    const width = 740;
    const height = 80 + candidateStats.length * 64 + 40;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(scale, scale);

    // Card background
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    drawRoundRect(ctx, 0, 0, width, height, 12, true, true);

    // Top banner
    ctx.fillStyle = '#075985';
    drawRoundRect(ctx, 0, 0, width, 58, { tl: 12, tr: 12, br: 0, bl: 0 }, true, false);

    // Header Text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText('DIAGRAM PEROLEHAN SUARA KETUA OSIS - SI VOSKA', 22, 26);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '11px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`SMK Negeri 1 Magelang • Total Suara Sah: ${totalVotes} Suara`, 22, 45);

    const colors = [
      { fill: '#0284c7', badge: '#0369a1' },
      { fill: '#059669', badge: '#047857' },
      { fill: '#d97706', badge: '#b45309' },
      { fill: '#7c3aed', badge: '#6d28d9' }
    ];
    const barMaxWidth = 320;

    candidateStats.forEach((c, idx) => {
      const y = 74 + idx * 64;
      const color = colors[idx % colors.length];
      const pct = c.percentage || 0;
      const barWidth = Math.max(10, Math.round((pct / 100) * barMaxWidth));
      const isWinner = idx === 0 && c.count > 0;

      // Number Badge
      ctx.fillStyle = color.badge;
      drawRoundRect(ctx, 22, y, 34, 34, 8, true, false);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.number, 39, y + 23);
      ctx.textAlign = 'left';

      // Name & Class
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
      ctx.fillText(c.name.slice(0, 26), 66, y + 15);
      ctx.fillStyle = '#64748b';
      ctx.font = '11px "Segoe UI", Arial, sans-serif';
      ctx.fillText(c.className, 66, y + 31);

      // Track
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      drawRoundRect(ctx, 245, y + 8, barMaxWidth, 18, 9, true, true);

      // Fill Bar
      ctx.fillStyle = color.fill;
      drawRoundRect(ctx, 245, y + 8, barWidth, 18, 9, true, false);

      // Count & Pct text
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
      ctx.fillText(`${c.count} suara`, 245 + barMaxWidth + 12, y + 22);
      ctx.fillStyle = color.fill;
      ctx.fillText(`(${pct}%)`, 245 + barMaxWidth + 72, y + 22);

      if (isWinner) {
        ctx.fillStyle = '#d97706';
        ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
        ctx.fillText('★ Terbanyak', 245 + barMaxWidth + 125, y + 22);
      }
    });

    // Divider & Footer
    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(22, height - 28);
    ctx.lineTo(width - 22, height - 28);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px "Segoe UI", Arial, sans-serif';
    ctx.fillText('Grafik visual resmi hasil rekapitulasi suara E-Voting Si Voska • SMKN 1 Magelang', 22, height - 12);

    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch (err) {
    console.warn('Canvas chart generation skipped:', err);
    return null;
  }
}

/**
 * Export to Excel (.xlsx)
 */
export function exportVotesToExcel(votes, stats, settings) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Rekapitulasi Hasil
  const summaryData = [
    ['REKAPITULASI HASIL SUARA PEMILOS - SMKN 1 MAGELANG'],
    [`Sistem Voting SKANISA (Si Voska) - Tahun Ajaran ${settings?.academicYear || '2026/2027'}`],
    [`Waktu Unduh: ${formatIndonesianDate(new Date())}`],
    [],
    ['STATISTIK PARTISIPASI PEMILIH', '', '', '', ''],
    ['Total Daftar Pemilih Tetap (DPT)', stats.totalDpt, 'Siswa', '100%'],
    ['Total Suara Masuk (Suara Sah)', stats.totalVotes, 'Siswa', `${stats.turnoutPercentage}%`],
    ['Total Belum / Tidak Memilih (Abstain)', stats.totalAbstain, 'Siswa', `${(100 - parseFloat(stats.turnoutPercentage || 0)).toFixed(1)}%`],
    ['Tingkat Partisipasi Pemilih', `${stats.turnoutPercentage}%`, 'Luber Jurdil'],
    [],
    ['PEROLEHAN SUARA KANDIDAT KETUA OSIS', '', '', '', '', ''],
    ['Nomor Urut', 'Nama Calon Ketua OSIS', 'Kelas', 'Jumlah Suara', 'Persentase (%)', 'Diagram Visual']
  ];

  (stats.candidateStats || []).forEach(c => {
    summaryData.push([
      c.number,
      c.name,
      c.className,
      c.count,
      `${c.percentage}%`,
      generateMeterBar(c.percentage, 15)
    ]);
  });

  if (Array.isArray(stats.mpkCandidateStats) && stats.mpkCandidateStats.length > 0) {
    summaryData.push([]);
    summaryData.push(['PEROLEHAN SUARA KANDIDAT KETUA MPK', '', '', '', '', '']);
    summaryData.push(['Nomor Urut', 'Nama Calon Ketua MPK', 'Kelas', 'Jumlah Suara', 'Persentase (%)', 'Diagram Visual']);
    stats.mpkCandidateStats.forEach(c => {
      summaryData.push([
        c.number,
        c.name,
        c.className,
        c.count,
        `${c.percentage}%`,
        generateMeterBar(c.percentage, 15)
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

  // Sheet 2: Daftar Pemilih & Log Suara
  const voterData = [
    ['DAFTAR PEMILIH & PILIHAN SUARA - PEMILOS SMKN 1 MAGELANG'],
    [`Total Pemilih Tercatat: ${votes.length} Siswa`],
    [],
    ['No.', 'Waktu Memilih (WIB)', 'Nama Pemilih', 'Kelas', 'Pilihan Ketua OSIS', 'Pilihan Ketua MPK']
  ];

  votes.forEach((v, index) => {
    voterData.push([
      index + 1,
      formatIndonesianDate(v.timestamp),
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

  const fileName = `Laporan_Hasil_Pemilih_SiVoska_SMKN1Magelang_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * Export to Official Word Document (.docx)
 * Ringkas, Padat, Jelas & Disertai Diagram Visual
 */
export async function exportReportToWord(votes, stats, settings) {
  // Sort candidate stats by count desc for ranking
  const sortedCandidates = [...(stats.candidateStats || [])].sort((a, b) => b.count - a.count);
  const winner = sortedCandidates[0] || null;
  const sortedMpkCandidates = [...(stats.mpkCandidateStats || [])].sort((a, b) => b.count - a.count);
  const mpkWinner = sortedMpkCandidates[0] || null;

  // Generate visual chart image bytes & load official Kop image
  const chartImageBytes = generateChartImageBrowser(sortedCandidates, stats.totalVotes || 0);
  let kopImageBytes = null;
  try {
    const resKop = await fetch('/assets/images/kop-smkn1.jpg');
    if (resKop.ok) {
      kopImageBytes = new Uint8Array(await resKop.arrayBuffer());
    }
  } catch (err) {
    console.warn('Kop image load skipped:', err.message);
  }

  const docChildren = [
    // KOP SURAT RESMI SMKN 1 MAGELANG
    ...buildOfficialKopChildren(kopImageBytes),

    // JUDUL RESMI
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 60 },
      children: [
        new TextRun({
          text: "BERITA ACARA REKAPITULASI HASIL PEMILOS",
          font: "Times New Roman",
          size: 26,
          bold: true,
          underline: {}
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: `SISTEM VOTING SKANISA (SI VOSKA) - TAHUN AJARAN ${settings?.academicYear || '2026/2027'}`,
          font: "Times New Roman",
          size: 22,
          bold: true
        })
      ]
    }),

    // KATA-KATA PEMBUKA RINGKAS, PADAT & JELAS
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { line: 320, after: 150 },
      children: [
        new TextRun({
          text: `Pada hari ini, ${formatIndonesianDate(new Date())}, telah diselenggarakan pemungutan dan penghitungan suara secara elektronik (E-Voting) melalui aplikasi `,
          font: "Times New Roman",
          size: 22
        }),
        new TextRun({
          text: "Si Voska (Sistem Voting SKANISA)",
          font: "Times New Roman",
          size: 22,
          bold: true
        }),
        new TextRun({
          text: ` untuk Pemilihan Ketua OSIS SMK Negeri 1 Magelang Periode ${settings?.academicYear || '2026/2027'} berasaskan Langsung, Umum, Bebas, Rahasia, Jujur, dan Adil (Luber Jurdil) dengan hasil rekapitulasi sebagai berikut:`,
          font: "Times New Roman",
          size: 22
        })
      ]
    }),

    // I. RINGKASAN EKSEKUTIF PARTISIPASI
    new Paragraph({
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({
          text: "I. RINGKASAN EKSEKUTIF PARTISIPASI PEMILIH",
          font: "Times New Roman",
          size: 22,
          bold: true
        })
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
        createTableRowDetailed("1.", "Total Daftar Pemilih Tetap (DPT) Terdaftar", `${stats.totalDpt.toLocaleString('id-ID')} Siswa`, "100.0%"),
        createTableRowDetailed("2.", "Suara Masuk (Pemilih yang Menggunakan Hak Suara)", `${stats.totalVotes.toLocaleString('id-ID')} Siswa`, `${stats.turnoutPercentage}%`),
        createTableRowDetailed("3.", "Belum / Tidak Menggunakan Hak Suara (Abstain)", `${stats.totalAbstain.toLocaleString('id-ID')} Siswa`, `${(100 - parseFloat(stats.turnoutPercentage || 0)).toFixed(1)}%`),
        createTableRowDetailed("4.", "Status Pelaksanaan Pemilihan Elektronik", "Bilik Suara Sah", "100% Terverifikasi")
      ]
    })
  ];

  // II. DIAGRAM PEROLEHAN SUARA (VISUAL CHART IMAGE)
  docChildren.push(
    new Paragraph({
      spacing: { before: 200, after: 100 },
      children: [
        new TextRun({
          text: "II. DIAGRAM PEROLEHAN SUARA CALON KETUA OSIS",
          font: "Times New Roman",
          size: 22,
          bold: true
        })
      ]
    })
  );

  // If chart image is available, embed it
  if (chartImageBytes) {
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 60, after: 140 },
        children: [
          new ImageRun({
            data: chartImageBytes,
            transformation: {
              width: 601,
              height: 295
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
        new TextRun({
          text: "Tabel Perbandingan & Diagram Batang Perolehan Suara:",
          font: "Times New Roman",
          size: 20,
          bold: true,
          italics: true
        })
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
          new TextRun({
            text: "Tabel Rekapitulasi Perolehan Suara Calon Ketua MPK:",
            font: "Times New Roman",
            size: 20,
            bold: true,
            italics: true
          })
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
        new TextRun({
          text: "III. PENETAPAN KETUA OSIS TERPILIH",
          font: "Times New Roman",
          size: 22,
          bold: true
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { line: 320, after: 120 },
      children: [
        new TextRun({
          text: "Berdasarkan rekapitulasi akhir perolehan suara sah terbanyak melalui Sistem Voting SKANISA (Si Voska), panitia pemilihan menetapkan:",
          font: "Times New Roman",
          size: 22
        })
      ]
    }),
    // Box ringkas penetapan ketua terpilih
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
            createHighlightValue(`Dinyatakan RESMI sebagai KETUA OSIS SMK NEGERI 1 MAGELANG PERIODE ${settings?.academicYear || '2026/2027'}.`, 70, true)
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

    // PENUTUP & TANDA TANGAN
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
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

    buildOfficialSignatureTable()
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              bottom: 1440,
              left: 1440,
              right: 1440
            }
          }
        },
        children: docChildren
      }
    ]
  });

  // Pack into blob and trigger download
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Berita_Acara_Hasil_Pemilos_SMKN1Magelang_${new Date().toISOString().slice(0, 10)}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Helpers for table cells
function createHeaderCell(text, widthPercent) {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    shading: {
      fill: "075985",
      type: ShadingType.CLEAR
    },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text,
            font: "Times New Roman",
            size: 20,
            bold: true,
            color: "FFFFFF"
          })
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
          new TextRun({
            text: text || '',
            font: "Times New Roman",
            size: 20,
            bold
          })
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
          new TextRun({
            text: label,
            font: "Times New Roman",
            size: 20,
            bold: true,
            color: "334155"
          })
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
          new TextRun({
            text: val,
            font: "Times New Roman",
            size: 20,
            bold,
            color: bold ? "075985" : "0F172A"
          })
        ]
      })
    ]
  });
}

function makeUniqueSheetName(rawName, usedSet) {
  const cleaned = String(rawName || 'Lainnya')
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Lainnya';
  let base = cleaned.slice(0, 31);
  let candidate = base;
  let counter = 2;
  while (usedSet.has(candidate.toLowerCase())) {
    const suffix = `_${counter++}`;
    candidate = `${base.slice(0, 31 - suffix.length)}${suffix}`;
  }
  usedSet.add(candidate.toLowerCase());
  return candidate;
}

function buildDptSheetRows(classTitle, list, votedKeySet) {
  const rows = [
    [`DAFTAR PEMILIH TETAP (DPT) - ${classTitle.toUpperCase()} - SMKN 1 MAGELANG`],
    [`Total Siswa: ${list.length} | Waktu Unduh: ${formatIndonesianDate(new Date())}`],
    [],
    ['No.', 'NIS', 'Nama Lengkap Siswa', 'Kelas', 'Status Memilih']
  ];
  list.forEach((s, idx) => {
    const key = `${String(s.name || '').trim().toLowerCase()}__${String(s.className || '').trim().toLowerCase()}`;
    const hasVoted = Boolean(s.hasVoted || votedKeySet?.has(key));
    rows.push([
      idx + 1,
      s.nis ? String(s.nis) : '-',
      s.name || '',
      s.className || '',
      hasVoted ? 'Sudah Memilih' : 'Belum Memilih'
    ]);
  });
  return rows;
}

/**
 * Ekspor DPT Siswa ke Excel (.xlsx):
 * - mode: 'per_class' -> Rekap + Semua DPT + 1 sheet terpisah untuk setiap kelas
 * - mode: 'single_class' -> Ekspor 1 kelas spesifik saja (mis. X TKP)
 */
export function exportDptToExcel(students = [], votedKeySet = new Set(), { mode = 'per_class', targetClass = 'ALL' } = {}) {
  const wb = XLSX.utils.book_new();
  const usedSheets = new Set();
  const dateTag = new Date().toISOString().slice(0, 10);

  const sortedStudents = [...(students || [])].sort((a, b) => {
    const clsCmp = String(a.className || '').localeCompare(String(b.className || ''), 'id');
    return clsCmp !== 0 ? clsCmp : String(a.name || '').localeCompare(String(b.name || ''), 'id');
  });

  const dptCols = [{ wch: 6 }, { wch: 14 }, { wch: 36 }, { wch: 16 }, { wch: 18 }];

  if (mode === 'single_class' && targetClass && targetClass !== 'ALL') {
    const filtered = sortedStudents.filter((s) => {
      const cls = String(s.className || '');
      if (targetClass === 'GRADE_X') return cls.startsWith('X ');
      if (targetClass === 'GRADE_XI') return cls.startsWith('XI ');
      if (targetClass === 'GRADE_XII') return cls.startsWith('XII ');
      if (targetClass === 'GRADE_GURU') return /guru|staff|karyawan|pendidik|pustakawan|pengadministrasi|operator|penata/i.test(cls);
      return cls.toLowerCase() === targetClass.toLowerCase();
    });

    const label = targetClass.startsWith('GRADE_') ? `Tingkat_${targetClass.replace('GRADE_', '')}` : targetClass;
    const ws = XLSX.utils.aoa_to_sheet(buildDptSheetRows(`Kelas ${label}`, filtered, votedKeySet));
    ws['!cols'] = dptCols;
    XLSX.utils.book_append_sheet(wb, ws, makeUniqueSheetName(`DPT ${label}`, usedSheets));
    const safeFileClass = label.replace(/[^a-zA-Z0-9_-]+/g, '_');
    XLSX.writeFile(wb, `DPT_Kelas_${safeFileClass}_SMKN1Magelang_${dateTag}.xlsx`);
    return filtered.length;
  }

  // Group siswa berdasarkan kelas masing-masing
  const classMap = new Map();
  for (const s of sortedStudents) {
    const cls = String(s.className || 'Tanpa Kelas').trim() || 'Tanpa Kelas';
    if (!classMap.has(cls)) classMap.set(cls, []);
    classMap.get(cls).push(s);
  }

  // Sheet 1: Rekapitulasi Per Kelas
  const recapRows = [
    ['REKAPITULASI DAFTAR PEMILIH TETAP (DPT) PER KELAS - SMKN 1 MAGELANG'],
    [`Total Kelas: ${classMap.size} | Total Siswa: ${sortedStudents.length} | Waktu Unduh: ${formatIndonesianDate(new Date())}`],
    [],
    ['No.', 'Kelas', 'Jumlah Siswa', 'Sudah Memilih', 'Belum Memilih', 'Partisipasi (%)']
  ];
  let clsIdx = 1;
  for (const [clsName, list] of classMap.entries()) {
    const votedCount = list.filter((s) => {
      const key = `${String(s.name || '').trim().toLowerCase()}__${String(s.className || '').trim().toLowerCase()}`;
      return Boolean(s.hasVoted || votedKeySet?.has(key));
    }).length;
    const unvoted = Math.max(0, list.length - votedCount);
    const pct = list.length > 0 ? `${((votedCount / list.length) * 100).toFixed(1)}%` : '0.0%';
    recapRows.push([clsIdx++, clsName, list.length, votedCount, unvoted, pct]);
  }
  const wsRecap = XLSX.utils.aoa_to_sheet(recapRows);
  wsRecap['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 15 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsRecap, makeUniqueSheetName('Rekap_Per_Kelas', usedSheets));

  // Sheet 2: Gabungan Semua DPT
  const wsAll = XLSX.utils.aoa_to_sheet(buildDptSheetRows('Semua Kelas', sortedStudents, votedKeySet));
  wsAll['!cols'] = dptCols;
  XLSX.utils.book_append_sheet(wb, wsAll, makeUniqueSheetName('Semua_DPT', usedSheets));

  // Sheet 3..N: 1 Sheet tersendiri per kelas
  for (const [clsName, list] of classMap.entries()) {
    const wsClass = XLSX.utils.aoa_to_sheet(buildDptSheetRows(`Kelas ${clsName}`, list, votedKeySet));
    wsClass['!cols'] = dptCols;
    XLSX.utils.book_append_sheet(wb, wsClass, makeUniqueSheetName(clsName, usedSheets));
  }

  XLSX.writeFile(wb, `DPT_Per_Kelas_SMKN1Magelang_${dateTag}.xlsx`);
  return sortedStudents.length;
}

/**
 * Unduh Template Excel siap isi untuk Impor DPT Siswa.
 */
export function downloadDptTemplateExcel() {
  const wb = XLSX.utils.book_new();
  const sampleAll = [
    ['No.', 'NIS', 'Nama Lengkap Siswa', 'Kelas'],
    [1, '2626001', 'Contoh Nama Siswa Pertama', 'X TKP'],
    [2, '2626002', 'Contoh Nama Siswa Kedua', 'XI RPL 1']
  ];
  const wsAll = XLSX.utils.aoa_to_sheet(sampleAll);
  wsAll['!cols'] = [{ wch: 6 }, { wch: 14 }, { wch: 36 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsAll, 'Data_DPT');

  const samplePerClass = [
    ['No.', 'NIS', 'Nama Lengkap Siswa'],
    [1, '2626003', 'Jika tanpa kolom Kelas, nama sheet dipakai sebagai Kelas']
  ];
  const wsPerClass = XLSX.utils.aoa_to_sheet(samplePerClass);
  wsPerClass['!cols'] = [{ wch: 6 }, { wch: 14 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, wsPerClass, 'X DKV A');

  XLSX.writeFile(wb, 'Template_Impor_DPT_SiVoska.xlsx');
}

/**
 * Membaca file Excel (.xlsx / .xls / .csv) menjadi daftar siswa DPT terstruktur.
 * Mendukung file 1 sheet gabungan maupun file multi-sheet per kelas.
 */
export async function parseDptExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const parsedStudents = [];
  const skipSheetNames = new Set(['rekap_per_kelas', 'rekapitulasi', 'petunjuk', 'panduan']);

  // Jika workbook hasil ekspor memiliki Semua_DPT dan sheet per kelas sekaligus, hindari pembacaan ganda
  const sheetNames = wb.SheetNames || [];
  const hasCombinedAndPerClass =
    sheetNames.some((n) => n.toLowerCase() === 'semua_dpt') && sheetNames.length > 2;

  for (const sheetName of sheetNames) {
    const lowerSheet = sheetName.trim().toLowerCase();
    if (skipSheetNames.has(lowerSheet)) continue;
    if (hasCombinedAndPerClass && lowerSheet !== 'semua_dpt') continue;

    const sheet = wb.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!Array.isArray(matrix) || matrix.length === 0) continue;

    // Cari baris header (mengandung kolom Nama)
    let headerIdx = -1;
    let nameCol = -1;
    let classCol = -1;
    let nisCol = -1;

    for (let r = 0; r < Math.min(matrix.length, 15); r++) {
      const row = matrix[r].map((cell) => String(cell || '').trim().toLowerCase());
      const foundNameIdx = row.findIndex((h) => h.includes('nama'));
      if (foundNameIdx !== -1) {
        headerIdx = r;
        nameCol = foundNameIdx;
        const findHeaderIdx = (preds) => {
          for (const p of preds) {
            const idx = row.findIndex(p);
            if (idx !== -1) return idx;
          }
          return -1;
        };
        classCol = findHeaderIdx([
          (h) => h.includes('kelas') || h.includes('rombel') || h === 'class',
          (h) => h.includes('jabatan') || h.includes('unit') || h.includes('bagian'),
          (h) => h.includes('kelompok') || h.includes('keterangan') || h.includes('status')
        ]);
        nisCol = findHeaderIdx([
          (h) => h === 'nis' || h.includes('nisn') || h.includes('induk'),
          (h) => h === 'nip' || h.includes('nip') || h.includes('nuptk')
        ]);
        break;
      }
    }

    if (headerIdx === -1 || nameCol === -1) continue;

    const fallbackSheetClass = sheetName.replace(/^dpt\s+/i, '').trim();
    for (let r = headerIdx + 1; r < matrix.length; r++) {
      const row = matrix[r];
      if (!Array.isArray(row)) continue;
      const rawName = String(row[nameCol] ?? '').trim();
      if (!rawName || /^\(\d+\)$/.test(rawName) || /^(total|jumlah|rekap)/i.test(rawName)) continue;

      const rawClass = classCol !== -1 ? String(row[classCol] ?? '').trim() : fallbackSheetClass;
      if (!rawClass) continue;

      const rawNis = nisCol !== -1 ? String(row[nisCol] ?? '').trim() : '';
      parsedStudents.push({
        name: rawName,
        className: rawClass,
        nis: rawNis === '-' ? '' : rawNis
      });
    }
  }

  return parsedStudents;
}
