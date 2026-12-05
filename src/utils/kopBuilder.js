import {
  Paragraph,
  TextRun,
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
              width: 590,
              height: 145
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
