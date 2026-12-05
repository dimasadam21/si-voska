import {
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  AlignmentType,
  BorderStyle,
  ImageRun
} from 'docx';

/**
 * Membangun KOP surat resmi SMK Negeri 1 Magelang untuk Berita Acara Word (.docx).
 * Menggunakan gambar kop resmi (dengan Logo Jawa Tengah & Logo SMKN 1 Magelang),
 * dengan fallback teks resmi jika gambar tidak tersedia.
 */
export function buildOfficialKopChildren(kopImageBytes) {
  if (kopImageBytes && kopImageBytes.length > 0) {
    return [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 160 },
        children: [
          new ImageRun({
            data: kopImageBytes,
            type: 'jpg',
            transformation: {
              width: 601,
              height: 125
            }
          })
        ]
      })
    ];
  }

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: 'PEMERINTAH PROVINSI JAWA TENGAH', font: 'Arial', size: 22 })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: 'DINAS PENDIDIKAN', font: 'Arial', size: 28, bold: true })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: 'SEKOLAH MENENGAH KEJURUAN', font: 'Arial', size: 26, bold: true })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: 'NEGERI 1 MAGELANG', font: 'Arial', size: 26, bold: true })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'Jalan Cawang Nomor 2, Magelang Selatan, Kota Magelang, Jawa Tengah, Kode Pos 56123',
          font: 'Arial',
          size: 16
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'Telepon 0293-362172, Faksimile 0293-368821',
          font: 'Arial',
          size: 16
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'Laman https://smknegeri1magelang.sch.id , Pos-el smknsatumagelang@gmail.com',
          font: 'Arial',
          size: 16
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      border: {
        bottom: {
          color: '000000',
          space: 1,
          value: BorderStyle.DOUBLE,
          size: 18
        }
      },
      spacing: { after: 180 }
    })
  ];
}

function createSignatureCell(roleTitle, personName, idText, widthPercent = 50) {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [new TextRun({ text: roleTitle, font: 'Times New Roman', size: 22 })]
      }),
      new Paragraph({
        spacing: { before: 720 },
        alignment: AlignmentType.LEFT,
        children: [new TextRun({ text: personName, font: 'Times New Roman', size: 22 })]
      }),
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [new TextRun({ text: idText, font: 'Times New Roman', size: 22 })]
      })
    ]
  });
}

/**
 * Membangun tabel tanda tangan pengesahan resmi Berita Acara Pemilos SMKN 1 Magelang.
 */
export function buildOfficialSignatureTable() {
  const noBorder = { style: BorderStyle.NONE };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: noBorder,
      bottom: noBorder,
      left: noBorder,
      right: noBorder,
      insideHorizontal: noBorder,
      insideVertical: noBorder
    },
    rows: [
      new TableRow({
        children: [
          createSignatureCell('Ketua Panitia', 'Ahmad Syarifudin', 'NIS 2525942', 55),
          createSignatureCell('Pembina OSIS', 'Asriati Dwi Nur Setyaningrum, S.Pd.', 'NIP 19930407 202421 2 026', 45)
        ]
      }),
      new TableRow({
        children: [
          new TableCell({
            columnSpan: 2,
            children: [
              new Paragraph({
                spacing: { before: 180, after: 80 },
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: 'Mengetahui,', font: 'Times New Roman', size: 22 })]
              })
            ]
          })
        ]
      }),
      new TableRow({
        children: [
          createSignatureCell('Kepala SMK Negeri 1 Magelang', 'Drs. Tokhibin, M.Pd.', 'NIP 19680911 200501 1 007', 55),
          createSignatureCell('Waka Kesiswaan', 'Morlan Purba Sibarani, S.Pd., M.Si.', 'NIP 19700504 200701 1 020', 45)
        ]
      })
    ]
  });
}
