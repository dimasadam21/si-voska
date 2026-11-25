import XLSX from 'xlsx';
import fs from 'fs';

function extractStudentsFromFile(filePath, defaultGradePrefix) {
  const wb = XLSX.readFile(filePath);
  const students = [];

  wb.SheetNames.forEach(sheetName => {
    if (sheetName.toLowerCase().includes('rekap')) return;

    const ws = wb.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
    if (!data || data.length === 0) return;

    // 1. Determine Class Name
    let className = '';
    for (let r = 0; r < Math.min(10, data.length); r++) {
      const row = data[r];
      if (!row) continue;
      const kelasIdx = row.findIndex(c => String(c || '').trim().toUpperCase() === 'KELAS');
      if (kelasIdx !== -1) {
        for (let c = kelasIdx + 1; c < row.length; c++) {
          const val = String(row[c] || '').trim();
          if (val) {
            className = val.replace(/^[:\s]+/, '').trim();
            break;
          }
        }
      }
      if (className) break;
    }

    if (!className) {
      className = `${defaultGradePrefix} ${sheetName}`;
    } else if (!new RegExp(`^${defaultGradePrefix}\\b`, 'i').test(className)) {
      className = `${defaultGradePrefix} ${className}`;
    }

    // 2. Find header row
    let headerRowIdx = -1;
    let nameColIdx = 2;
    let noColIdx = 0;
    let nisColIdx = 1;

    for (let r = 0; r < Math.min(15, data.length); r++) {
      const row = data[r];
      if (!row) continue;
      const nIdx = row.findIndex(c => {
        const s = String(c || '').trim().toUpperCase();
        return s === 'NAMA' || s === 'NAMA LENGKAP' || s === 'NAMA SISWA';
      });
      if (nIdx !== -1) {
        headerRowIdx = r;
        nameColIdx = nIdx;
        const noIdx = row.findIndex(c => {
          const s = String(c || '').trim().toUpperCase();
          return s === 'NO' || s === 'NO.';
        });
        if (noIdx !== -1) noColIdx = noIdx;
        const nisIdx = row.findIndex(c => String(c || '').trim().toUpperCase() === 'NIS');
        if (nisIdx !== -1) nisColIdx = nisIdx;
        break;
      }
    }

    if (headerRowIdx === -1) {
      console.log('Skipping sheet without header:', sheetName);
      return;
    }

    // 3. Extract students
    let countInSheet = 0;
    for (let r = headerRowIdx + 1; r < data.length; r++) {
      const row = data[r];
      if (!row) continue;
      const noVal = String(row[noColIdx] || '').trim();
      const rawName = String(row[nameColIdx] || '').trim();
      const rawNis = String(row[nisColIdx] || '').trim();

      if (!rawName) continue;
      const upperName = rawName.toUpperCase();
      if (
        upperName.startsWith('JUMLAH') ||
        upperName.startsWith('LAKI') ||
        upperName.startsWith('PEREMPUAN') ||
        upperName.startsWith('TOTAL') ||
        upperName.startsWith('MAGELANG') ||
        upperName.startsWith('CATATAN') ||
        upperName.startsWith('GURU') ||
        upperName.startsWith('WALI') ||
        upperName.startsWith('MENGETAHUI')
      ) {
        continue;
      }

      // Check if numeric 'No' or valid name length
      if (/^\d+$/.test(noVal) || (rawName.length > 2 && /^[A-Za-z\s'.,-]+$/.test(rawName))) {
        students.push({
          id: `STD-${className.replace(/[^A-Za-z0-9]/g, '')}-${students.length + 1}`,
          name: rawName,
          className: className,
          nis: rawNis || undefined
        });
        countInSheet++;
      }
    }

    console.log(`  Sheet ${sheetName.padEnd(10)}: Kelas ${className.padEnd(16)} -> ${countInSheet} siswa`);
  });

  return students;
}

const sXII = extractStudentsFromFile('d:/Adam/TA 2026-2027/Presensi/PRESENSI KELAS XII 2627 PKL.xls', 'XII');
console.log('TOTAL KELAS XII:', sXII.length);

const sXI = extractStudentsFromFile('d:/Adam/TA 2026-2027/Presensi/PRESENSI KELAS XI 2627 PKL.xls', 'XI');
console.log('TOTAL KELAS XI:', sXI.length);

const sX = extractStudentsFromFile('d:/Adam/TA 2026-2027/Presensi/1. REVISI KELAS X TITL B ADA NIS PRESENSI KELAS X 2627 PKL.xls', 'X');
console.log('TOTAL KELAS X:', sX.length);

const allStudents = [...sX, ...sXI, ...sXII];

// Assign persistent clean IDs
allStudents.forEach((s, idx) => {
  s.id = `STD-${String(idx + 1).padStart(4, '0')}`;
});

console.log('\n=======================================');
console.log('TOTAL SEMUA SISWA:', allStudents.length);
console.log('Sample first 5:', allStudents.slice(0, 5));
console.log('Sample last 5:', allStudents.slice(-5));
console.log('=======================================');

// Save to JSON for verification
fs.writeFileSync('scripts/extracted_students.json', JSON.stringify(allStudents, null, 2));
console.log('Saved to scripts/extracted_students.json');
