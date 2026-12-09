import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { defaultData } from './defaultData.js';
import { defaultStudents } from './studentsData.js';
import { generateExcelBuffer, generateWordBuffer } from './reportGenerators.js';
import {
  isNeonActive,
  getNeonStatus,
  canUseNeon,
  getLastNeonError,
  dbGetSettings,
  dbSaveSettings,
  dbGetCandidates,
  dbGetCandidateMeta,
  dbCountCandidates,
  dbUpsertCandidate,
  dbUpsertCandidatesForRole,
  dbDeleteCandidate,
  dbGetStudents,
  dbFindStudentByIdentity,
  dbUpsertStudent,
  dbUpsertStudentsBatch,
  dbReplaceAllStudents,
  dbUpdateStudentAndVotes,
  dbDeleteStudent,
  dbGetVotes,
  dbHasVoterVoted,
  dbInsertVote,
  dbInsertVotesBatch,
  dbClearAllVotes,
  dbDeleteStudentVotes,
  dbLoadFullState
} from './neonStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 5000;
const IS_VERCEL = !!process.env.VERCEL;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Setup static file serving (use /tmp on Vercel read-only filesystem)
const uploadsDir = IS_VERCEL ? '/tmp/uploads' : path.join(projectRoot, 'public', 'uploads');
try {
  if (!IS_VERCEL && !fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch (err) {
  console.warn('Uploads directory init notice:', err.message);
}
if (!IS_VERCEL) {
  app.use('/uploads', express.static(uploadsDir));
  app.use(express.static(path.join(projectRoot, 'public')));
}

// Configure Multer for custom candidate photo uploads (memory on Vercel or Neon DB, disk locally otherwise)
const storage = (IS_VERCEL || isNeonActive())
  ? multer.memoryStorage()
  : multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      cb(null, 'candidate-' + uniqueSuffix + ext);
    }
  });
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Database File Persistence
const VERCEL_TMP_FILE = '/tmp/data.json';
const DATA_FILE = path.join(__dirname, 'data.json');

function getActiveDbPath() {
  if (IS_VERCEL && fs.existsSync(VERCEL_TMP_FILE)) {
    return VERCEL_TMP_FILE;
  }
  return DATA_FILE;
}

function isLegacyPlaceholderPng(photo) {
  return typeof photo === 'string' && /^\/assets\/images\/(candidate|mpk)-\d+\.png$/i.test(photo.trim());
}

function normalizeCandidatePhotos(list, prefix) {
  if (!Array.isArray(list)) return [];
  list.forEach((c, idx) => {
    if (!c.photo || isLegacyPlaceholderPng(c.photo)) {
      c.photo = `/assets/images/${prefix}-${idx + 1}.svg`;
    }
  });
  return list;
}

function loadData() {
  try {
    const activeFile = getActiveDbPath();
    if (fs.existsSync(activeFile)) {
      const content = fs.readFileSync(activeFile, 'utf-8');
      const parsed = JSON.parse(content);
      // Only migrate legacy placeholder .png defaults to .svg; preserve custom /uploads/ and data URLs
      const normalizedCandidates = normalizeCandidatePhotos(parsed.candidates || defaultData.candidates, 'candidate');
      const normalizedMpk = normalizeCandidatePhotos(parsed.mpkCandidates || defaultData.mpkCandidates, 'mpk');
      return {
        settings: { ...defaultData.settings, ...(parsed.settings || {}) },
        candidates: normalizedCandidates,
        mpkCandidates: normalizedMpk,
        students: parsed.students || defaultStudents,
        votes: parsed.votes || []
      };
    }
  } catch (err) {
    console.error('Error reading data file, using defaults:', err);
  }
  return JSON.parse(JSON.stringify(defaultData));
}

function saveData(data) {
  try {
    const targetFile = IS_VERCEL ? VERCEL_TMP_FILE : DATA_FILE;
    const tempFile = `${targetFile}.tmp`;
    const serialized = JSON.stringify(data);
    fs.writeFileSync(tempFile, serialized, 'utf-8');
    fs.renameSync(tempFile, targetFile);
  } catch (err) {
    console.error('Error saving data file:', err);
  }
}

// In-memory reference synced with disk
let db = loadData();
if (!db.students || db.students.length === 0) {
  db.students = defaultStudents;
}
if (!db.mpkCandidates || db.mpkCandidates.length === 0) {
  db.mpkCandidates = JSON.parse(JSON.stringify(defaultData.mpkCandidates));
}

// Ensure legacy placeholder .png photos point to valid existing SVG without touching custom uploads
normalizeCandidatePhotos(db.candidates, 'candidate');
normalizeCandidatePhotos(db.mpkCandidates, 'mpk');
if (!IS_VERCEL) {
  saveData(db);
}

function getNextStudentId(studentsList) {
  let maxNum = 0;
  for (const s of studentsList || []) {
    const match = String(s?.id || '').match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `STD-${String(maxNum + 1).padStart(4, '0')}`;
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

// ================= API ROUTES =================

// Health Check
app.get('/api/health', asyncRoute(async (req, res) => {
  const status = getNeonStatus();
  const dbConnected = status.active ? await canUseNeon(db, { force: true }) : false;
  const dbError = dbConnected ? null : (getLastNeonError() || null);
  res.json({
    success: true,
    database: { ...status, dbConnected, dbError },
    isServerless: IS_VERCEL && !dbConnected
  });
}));

// GET Settings
app.get('/api/settings', asyncRoute(async (req, res) => {
  if (await canUseNeon(db)) {
    const settings = await dbGetSettings(db.settings);
    const { adminPin, ...safeSettings } = settings;
    return res.json({ success: true, settings: safeSettings, isServerless: false });
  }
  const { adminPin, ...safeSettings } = db.settings;
  res.json({ success: true, settings: safeSettings, isServerless: IS_VERCEL });
}));

// GET Master Student List (DPT) with Voting Status
app.get('/api/students', asyncRoute(async (req, res) => {
  const q = req.query.q ? req.query.q.toLowerCase() : '';
  const classFilter = req.query.className || '';
  const useDb = await canUseNeon(db);
  let list = db.students || defaultStudents;
  let votesList = db.votes || [];

  if (useDb) {
    [list, votesList] = await Promise.all([dbGetStudents(), dbGetVotes()]);
  }

  // Compute hasVoted set for fast lookup
  const votedKeySet = new Set(votesList.map(v => `${v.voterName.trim().toLowerCase()}__${v.voterClass.trim().toLowerCase()}`));

  let enriched = list.map(s => ({
    ...s,
    hasVoted: votedKeySet.has(`${s.name.trim().toLowerCase()}__${s.className.trim().toLowerCase()}`)
  }));

  if (q) {
    enriched = enriched.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q) ||
      (s.nis && s.nis.toLowerCase().includes(q))
    );
  }

  if (classFilter && classFilter !== 'ALL') {
    enriched = enriched.filter(s => s.className.toLowerCase().includes(classFilter.toLowerCase()));
  }

  res.json({ success: true, count: enriched.length, totalDpt: list.length, students: enriched, isServerless: useDb ? false : IS_VERCEL });
}));

// POST Add Student to DPT
app.post('/api/students', asyncRoute(async (req, res) => {
  const { name, className, nis } = req.body;
  if (!name || !name.trim() || !className || !className.trim()) {
    return res.status(400).json({ success: false, message: 'Nama dan kelas pemilih wajib diisi' });
  }

  const trimmedName = name.trim();
  const trimmedClass = className.trim();

  if (await canUseNeon(db)) {
    const [studentsList, settings] = await Promise.all([dbGetStudents(), dbGetSettings(db.settings)]);
    const exists = studentsList.some(s =>
      s.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
      s.className.trim().toLowerCase() === trimmedClass.toLowerCase()
    );
    if (exists) {
      return res.status(400).json({ success: false, message: `Siswa ${trimmedName} (${trimmedClass}) sudah ada di DPT` });
    }
    const newStudent = {
      id: getNextStudentId(studentsList),
      name: trimmedName,
      className: trimmedClass,
      nis: nis ? nis.trim() : ''
    };
    await dbUpsertStudent(newStudent);
    await dbSaveSettings({ ...settings, totalDpt: studentsList.length + 1 });
    return res.json({ success: true, student: newStudent, isServerless: false, message: 'Pemilih berhasil ditambahkan ke DPT' });
  }

  // Check duplicate
  const exists = db.students.some(s =>
    s.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
    s.className.trim().toLowerCase() === trimmedClass.toLowerCase()
  );
  if (exists) {
    return res.status(400).json({ success: false, message: `Siswa ${trimmedName} (${trimmedClass}) sudah ada di DPT` });
  }

  const newStudent = {
    id: getNextStudentId(db.students),
    name: trimmedName,
    className: trimmedClass,
    nis: nis ? nis.trim() : ''
  };

  db.students.push(newStudent);
  db.settings.totalDpt = db.students.length;
  saveData(db);

  res.json({ success: true, student: newStudent, isServerless: IS_VERCEL, message: 'Pemilih berhasil ditambahkan ke DPT' });
}));

// PUT Edit Student in DPT
app.put('/api/students/:id', asyncRoute(async (req, res) => {
  const { id } = req.params;
  const { name, className, nis } = req.body;

  if (!name || !name.trim() || !className || !className.trim()) {
    return res.status(400).json({ success: false, message: 'Nama dan kelas pemilih wajib diisi' });
  }

  if (await canUseNeon(db)) {
    const studentsList = await dbGetStudents();
    const current = studentsList.find(s => String(s.id) === String(id));
    if (!current) {
      return res.status(404).json({ success: false, message: 'Data pemilih tidak ditemukan' });
    }
    const updated = {
      ...current,
      name: name.trim(),
      className: className.trim(),
      nis: nis !== undefined ? String(nis).trim() : current.nis
    };
    await dbUpdateStudentAndVotes(updated, current.name, current.className);
    return res.json({ success: true, student: updated, isServerless: false, message: 'Data pemilih berhasil diperbarui' });
  }

  const idx = db.students.findIndex(s => String(s.id) === String(id));
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Data pemilih tidak ditemukan' });
  }

  const oldName = db.students[idx].name;
  const oldClass = db.students[idx].className;

  db.students[idx].name = name.trim();
  db.students[idx].className = className.trim();
  if (nis !== undefined) db.students[idx].nis = String(nis).trim();

  // If this student already has votes recorded, update vote records for consistency
  if (db.votes && db.votes.length > 0) {
    db.votes.forEach(v => {
      if (
        (v.studentId && String(v.studentId) === String(id)) ||
        (v.voterName.trim().toLowerCase() === oldName.trim().toLowerCase() && v.voterClass.trim().toLowerCase() === oldClass.trim().toLowerCase())
      ) {
        v.voterName = db.students[idx].name;
        v.voterClass = db.students[idx].className;
      }
    });
  }

  saveData(db);
  res.json({ success: true, student: db.students[idx], isServerless: IS_VERCEL, message: 'Data pemilih berhasil diperbarui' });
}));

// DELETE Student from DPT
app.delete('/api/students/:id', asyncRoute(async (req, res) => {
  const { id } = req.params;

  if (await canUseNeon(db)) {
    const [studentsList, settings] = await Promise.all([dbGetStudents(), dbGetSettings(db.settings)]);
    const target = studentsList.find(s => String(s.id) === String(id));
    if (!target) {
      return res.status(404).json({ success: false, message: 'Data pemilih tidak ditemukan' });
    }
    await dbDeleteStudent(id);
    await dbSaveSettings({ ...settings, totalDpt: Math.max(0, studentsList.length - 1) });
    return res.json({ success: true, deleted: target, isServerless: false, message: `Pemilih ${target.name} berhasil dihapus dari DPT` });
  }

  const idx = db.students.findIndex(s => String(s.id) === String(id));
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Data pemilih tidak ditemukan' });
  }

  const deleted = db.students.splice(idx, 1)[0];
  db.settings.totalDpt = db.students.length;
  saveData(db);

  res.json({ success: true, deleted, isServerless: IS_VERCEL, message: `Pemilih ${deleted.name} berhasil dihapus dari DPT` });
}));

// POST Import DPT Students from Excel (.xlsx / .xls / .csv)
app.post('/api/students/import', asyncRoute(async (req, res) => {
  const { students: incoming, mode = 'merge' } = req.body;
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return res.status(400).json({ success: false, message: 'Data siswa dari file Excel kosong atau format kolom tidak sesuai' });
  }

  const normalizedRows = [];
  const seenInBatch = new Set();
  for (const row of incoming) {
    const name = String(row?.name || '').trim();
    const className = String(row?.className || '').trim();
    const nis = row?.nis ? String(row.nis).trim() : '';
    if (!name || !className) continue;
    const key = `${name.toLowerCase()}__${className.toLowerCase()}`;
    if (seenInBatch.has(key)) continue;
    seenInBatch.add(key);
    normalizedRows.push({ name, className, nis });
  }

  if (normalizedRows.length === 0) {
    return res.status(400).json({ success: false, message: 'Tidak ada baris valid (wajib memiliki kolom Nama dan Kelas)' });
  }

  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let finalStudents = [];
  let votesList = db.votes || [];
  const useDb = await canUseNeon(db);

  if (useDb) {
    const [existingStudents, currentVotes, currentSettings] = await Promise.all([
      dbGetStudents(),
      dbGetVotes(),
      dbGetSettings(db.settings)
    ]);
    votesList = currentVotes;

    if (mode === 'replace') {
      finalStudents = normalizedRows.map((row, idx) => ({
        id: `STD-${String(idx + 1).padStart(4, '0')}`,
        name: row.name,
        className: row.className,
        nis: row.nis
      }));
      addedCount = finalStudents.length;
      await dbReplaceAllStudents(finalStudents);
    } else {
      finalStudents = [...existingStudents];
      const existingMap = new Map();
      finalStudents.forEach((s) => {
        const key = `${s.name.trim().toLowerCase()}__${s.className.trim().toLowerCase()}`;
        existingMap.set(key, s);
      });

      const changedRows = [];
      let nextNum = parseInt(getNextStudentId(finalStudents).replace('STD-', ''), 10) || 1;
      for (const row of normalizedRows) {
        const key = `${row.name.toLowerCase()}__${row.className.toLowerCase()}`;
        const existing = existingMap.get(key);
        if (existing) {
          if (row.nis && !existing.nis) {
            existing.nis = row.nis;
            changedRows.push(existing);
            updatedCount++;
          } else {
            skippedCount++;
          }
        } else {
          const newStudent = {
            id: `STD-${String(nextNum++).padStart(4, '0')}`,
            name: row.name,
            className: row.className,
            nis: row.nis
          };
          finalStudents.push(newStudent);
          existingMap.set(key, newStudent);
          changedRows.push(newStudent);
          addedCount++;
        }
      }
      if (changedRows.length > 0) {
        await dbUpsertStudentsBatch(changedRows);
      }
    }

    await dbSaveSettings({ ...currentSettings, totalDpt: finalStudents.length });
  } else {
    if (mode === 'replace') {
      db.students = normalizedRows.map((row, idx) => ({
        id: `STD-${String(idx + 1).padStart(4, '0')}`,
        name: row.name,
        className: row.className,
        nis: row.nis
      }));
      addedCount = db.students.length;
    } else {
      const existingMap = new Map();
      (db.students || []).forEach((s) => {
        const key = `${s.name.trim().toLowerCase()}__${s.className.trim().toLowerCase()}`;
        existingMap.set(key, s);
      });

      let nextIndex = parseInt(getNextStudentId(db.students).replace('STD-', ''), 10) || 1;
      for (const row of normalizedRows) {
        const key = `${row.name.toLowerCase()}__${row.className.toLowerCase()}`;
        const existing = existingMap.get(key);
        if (existing) {
          if (row.nis && !existing.nis) {
            existing.nis = row.nis;
            updatedCount++;
          } else {
            skippedCount++;
          }
        } else {
          const newStudent = {
            id: `STD-${String(nextIndex++).padStart(4, '0')}`,
            name: row.name,
            className: row.className,
            nis: row.nis
          };
          db.students.push(newStudent);
          existingMap.set(key, newStudent);
          addedCount++;
        }
      }
    }

    db.settings.totalDpt = db.students.length;
    saveData(db);
    finalStudents = db.students;
  }

  const votedKeySet = new Set(votesList.map(v => `${v.voterName.trim().toLowerCase()}__${v.voterClass.trim().toLowerCase()}`));
  const enriched = finalStudents.map(s => ({
    ...s,
    hasVoted: votedKeySet.has(`${s.name.trim().toLowerCase()}__${s.className.trim().toLowerCase()}`)
  }));

  res.json({
    success: true,
    isServerless: useDb ? false : IS_VERCEL,
    addedCount,
    updatedCount,
    skippedCount,
    totalDpt: finalStudents.length,
    students: enriched,
    message: mode === 'replace'
      ? `Berhasil mengganti seluruh DPT dengan ${addedCount} siswa dari Excel.`
      : `Impor selesai: ${addedCount} siswa baru ditambahkan${updatedCount ? `, ${updatedCount} NIS diperbarui` : ''}${skippedCount ? `, ${skippedCount} duplikat dilewati` : ''}.`
  });
}));

// POST Verify Admin PIN
app.post('/api/admin/login', asyncRoute(async (req, res) => {
  const { pin } = req.body;
  const useDb = await canUseNeon(db);
  let activePin = db.settings.adminPin;
  if (useDb) {
    const settings = await dbGetSettings(db.settings);
    activePin = settings.adminPin;
  }
  const serverlessFlag = useDb ? false : IS_VERCEL;
  if (String(pin || '').trim() === String(activePin || 'adam123').trim()) {
    res.json({ success: true, token: 'authenticated-skanisa-admin', isServerless: serverlessFlag });
  } else {
    res.status(401).json({ success: false, message: 'PIN Admin tidak valid', isServerless: serverlessFlag });
  }
}));

// POST Update Settings (e.g. quote, totalDpt, etc.)
app.post('/api/settings', asyncRoute(async (req, res) => {
  const { quote, totalDpt, electionTitle, votingOpen, singleVoteOnly, newPin, quoteDuration } = req.body;

  if (await canUseNeon(db)) {
    const nextSettings = await dbGetSettings(db.settings);
    if (quote !== undefined) nextSettings.quote = quote;
    if (quoteDuration !== undefined) nextSettings.quoteDuration = Math.max(1, parseInt(quoteDuration, 10) || 3);
    if (totalDpt !== undefined) nextSettings.totalDpt = parseInt(totalDpt, 10) || nextSettings.totalDpt;
    if (electionTitle !== undefined) nextSettings.electionTitle = electionTitle;
    if (votingOpen !== undefined) nextSettings.votingOpen = Boolean(votingOpen);
    if (singleVoteOnly !== undefined) nextSettings.singleVoteOnly = Boolean(singleVoteOnly);
    if (newPin && String(newPin).trim().length >= 1) {
      nextSettings.adminPin = String(newPin).trim();
    }
    await dbSaveSettings(nextSettings);
    const { adminPin, ...safeSettings } = nextSettings;
    return res.json({ success: true, settings: safeSettings, isServerless: false, message: 'Pengaturan berhasil disimpan' });
  }

  if (quote !== undefined) db.settings.quote = quote;
  if (quoteDuration !== undefined) db.settings.quoteDuration = Math.max(1, parseInt(quoteDuration, 10) || 3);
  if (totalDpt !== undefined) db.settings.totalDpt = parseInt(totalDpt, 10) || db.settings.totalDpt;
  if (electionTitle !== undefined) db.settings.electionTitle = electionTitle;
  if (votingOpen !== undefined) db.settings.votingOpen = Boolean(votingOpen);
  if (singleVoteOnly !== undefined) db.settings.singleVoteOnly = Boolean(singleVoteOnly);
  if (newPin && String(newPin).trim().length >= 1) {
    db.settings.adminPin = String(newPin).trim();
  }

  saveData(db);
  const { adminPin, ...safeSettings } = db.settings;
  res.json({ success: true, settings: safeSettings, isServerless: IS_VERCEL, message: 'Pengaturan berhasil disimpan' });
}));

// Shared helper to register CRUD endpoints for OSIS and MPK candidate lists
function registerCandidateRoutes(basePath, listKey, roleLabel, defaultPhotos) {
  const role = listKey === 'mpkCandidates' ? 'mpk' : 'osis';

  app.get(basePath, asyncRoute(async (req, res) => {
    if (await canUseNeon(db)) {
      const list = await dbGetCandidates(role);
      return res.json({ success: true, candidates: list, isServerless: false });
    }
    res.json({ success: true, candidates: db[listKey] || [], isServerless: IS_VERCEL });
  }));

  app.post(basePath, asyncRoute(async (req, res) => {
    const { name, className, motto, vision, mission, photo, color } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: `Nama ${roleLabel} wajib diisi` });
    }

    if (await canUseNeon(db)) {
      const list = await dbGetCandidates(role);
      const nextId = list.length > 0 ? Math.max(...list.map(c => c.id)) + 1 : 1;
      const formattedNum = String(list.length + 1).padStart(2, '0');
      const newCandidate = {
        id: nextId,
        number: formattedNum,
        name: name.trim(),
        className: className ? className.trim() : 'XI SMKN 1 Magelang',
        motto: motto ? motto.trim() : 'Maju Bersama SKANISA',
        vision: vision ? vision.trim() : `Mewujudkan ${roleLabel.includes('MPK') ? 'MPK' : 'OSIS'} SMKN 1 Magelang yang berprestasi dan berkarakter.`,
        mission: Array.isArray(mission) && mission.length > 0 ? mission : [
          'Meningkatkan kegiatan kesiswaan yang positif dan kreatif.',
          'Menjalin komunikasi yang harmonis antarsiswa dan sekolah.'
        ],
        photo: photo || defaultPhotos[(nextId - 1) % defaultPhotos.length],
        color: color || '#f59e0b'
      };
      await dbUpsertCandidate(role, newCandidate);
      const nextList = [...list, newCandidate];
      return res.json({ success: true, candidate: newCandidate, candidates: nextList, isServerless: false, message: `${roleLabel} berhasil ditambahkan` });
    }

    const list = db[listKey] || (db[listKey] = []);
    const nextId = list.length > 0 ? Math.max(...list.map(c => c.id)) + 1 : 1;
    const formattedNum = String(list.length + 1).padStart(2, '0');

    const newCandidate = {
      id: nextId,
      number: formattedNum,
      name: name.trim(),
      className: className ? className.trim() : 'XI SMKN 1 Magelang',
      motto: motto ? motto.trim() : 'Maju Bersama SKANISA',
      vision: vision ? vision.trim() : `Mewujudkan ${roleLabel.includes('MPK') ? 'MPK' : 'OSIS'} SMKN 1 Magelang yang berprestasi dan berkarakter.`,
      mission: Array.isArray(mission) && mission.length > 0 ? mission : [
        'Meningkatkan kegiatan kesiswaan yang positif dan kreatif.',
        'Menjalin komunikasi yang harmonis antarsiswa dan sekolah.'
      ],
      photo: photo || defaultPhotos[(nextId - 1) % defaultPhotos.length],
      color: color || '#f59e0b'
    };

    list.push(newCandidate);
    saveData(db);
    res.json({ success: true, candidate: newCandidate, candidates: list, isServerless: IS_VERCEL, message: `${roleLabel} berhasil ditambahkan` });
  }));

  app.post(`${basePath}/:id`, asyncRoute(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { name, className, motto, vision, mission, photo, color, number } = req.body;

    if (await canUseNeon(db)) {
      const list = await dbGetCandidates(role);
      const candidate = list.find(c => c.id === id);
      if (!candidate) {
        return res.status(404).json({ success: false, message: 'Kandidat tidak ditemukan' });
      }
      if (name) candidate.name = name.trim();
      if (number) candidate.number = String(number).padStart(2, '0');
      if (className) candidate.className = className.trim();
      if (motto !== undefined) candidate.motto = motto.trim();
      if (vision !== undefined) candidate.vision = vision.trim();
      if (Array.isArray(mission)) candidate.mission = mission;
      if (photo) candidate.photo = photo;
      if (color) candidate.color = color;
      await dbUpsertCandidate(role, candidate);
      return res.json({ success: true, candidate, candidates: list, isServerless: false, message: 'Data calon berhasil diperbarui' });
    }

    const list = db[listKey] || [];
    const candidate = list.find(c => c.id === id);
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Kandidat tidak ditemukan' });
    }

    if (name) candidate.name = name.trim();
    if (number) candidate.number = String(number).padStart(2, '0');
    if (className) candidate.className = className.trim();
    if (motto !== undefined) candidate.motto = motto.trim();
    if (vision !== undefined) candidate.vision = vision.trim();
    if (Array.isArray(mission)) candidate.mission = mission;
    if (photo) candidate.photo = photo;
    if (color) candidate.color = color;

    saveData(db);
    res.json({ success: true, candidate, candidates: list, isServerless: IS_VERCEL, message: 'Data calon berhasil diperbarui' });
  }));

  app.delete(`${basePath}/:id`, asyncRoute(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (await canUseNeon(db)) {
      const list = await dbGetCandidates(role);
      const index = list.findIndex(c => c.id === id);
      if (index === -1) {
        return res.status(404).json({ success: false, message: 'Kandidat tidak ditemukan' });
      }
      if (list.length <= 1) {
        return res.status(400).json({ success: false, message: `Minimal harus ada 1 ${roleLabel.toLowerCase()}` });
      }
      const deleted = list.splice(index, 1)[0];
      list.forEach((c, idx) => {
        c.number = String(idx + 1).padStart(2, '0');
      });
      await dbDeleteCandidate(role, id);
      await dbUpsertCandidatesForRole(role, list);
      return res.json({ success: true, candidates: list, isServerless: false, message: `${roleLabel} nomor urut ${deleted.number} (${deleted.name}) berhasil dihapus` });
    }

    const list = db[listKey] || [];
    const index = list.findIndex(c => c.id === id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Kandidat tidak ditemukan' });
    }

    if (list.length <= 1) {
      return res.status(400).json({ success: false, message: `Minimal harus ada 1 ${roleLabel.toLowerCase()}` });
    }

    const deleted = list.splice(index, 1)[0];
    list.forEach((c, idx) => {
      c.number = String(idx + 1).padStart(2, '0');
    });

    saveData(db);
    res.json({ success: true, candidates: list, isServerless: IS_VERCEL, message: `${roleLabel} nomor urut ${deleted.number} (${deleted.name}) berhasil dihapus` });
  }));
}

registerCandidateRoutes('/api/candidates', 'candidates', 'Calon Ketua OSIS', [
  '/assets/images/candidate-1.svg',
  '/assets/images/candidate-2.svg',
  '/assets/images/candidate-3.svg',
  '/assets/images/candidate-4.svg'
]);

registerCandidateRoutes('/api/mpk-candidates', 'mpkCandidates', 'Calon Ketua MPK', [
  '/assets/images/mpk-1.svg',
  '/assets/images/mpk-2.svg',
  '/assets/images/mpk-3.svg',
  '/assets/images/mpk-4.svg',
  '/assets/images/mpk-5.svg',
  '/assets/images/mpk-6.svg'
]);

// POST Upload Candidate Photo
app.post('/api/upload-photo', upload.single('photo'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah' });
  }
  if ((IS_VERCEL || isNeonActive()) && req.file.buffer) {
    try {
      const { default: sharp } = await import('sharp');
      const resized = await sharp(req.file.buffer)
        .resize(1200, 1500, { fit: 'inside', kernel: 'lanczos3', withoutEnlargement: false })
        .webp({ quality: 86 })
        .toBuffer();
      const dataUrl = `data:image/webp;base64,${resized.toString('base64')}`;
      return res.json({ success: true, fileUrl: dataUrl });
    } catch {
      const mime = req.file.mimetype || 'image/png';
      const dataUrl = `data:${mime};base64,${req.file.buffer.toString('base64')}`;
      return res.json({ success: true, fileUrl: dataUrl });
    }
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ success: true, fileUrl });
});

function buildCandidateStats(list, votes, idField, { includePhoto = true } = {}) {
  const validVotes = votes.filter(v => v[idField] !== undefined && v[idField] !== null);
  const denom = validVotes.length;
  return (list || []).map(candidate => {
    const count = votes.filter(v => v[idField] === candidate.id).length;
    const percentage = denom > 0 ? ((count / denom) * 100).toFixed(1) : '0.0';
    return {
      id: candidate.id,
      number: candidate.number,
      name: candidate.name,
      className: candidate.className,
      ...(includePhoto ? { photo: candidate.photo } : {}),
      color: candidate.color,
      count,
      percentage: parseFloat(percentage)
    };
  });
}

// GET Live Stats (use ?slim=1 to omit multi-MB candidate base64 photos)
app.get('/api/stats', asyncRoute(async (req, res) => {
  const slim = req.query.slim === '1' || req.query.slim === 'true';
  const useDb = await canUseNeon(db);
  let activeSettings = db.settings;
  let activeOsis = db.candidates;
  let activeMpk = db.mpkCandidates;
  let activeVotes = db.votes;

  if (useDb) {
    const [dbSettings, dbCands, dbVotes] = await Promise.all([
      dbGetSettings(db.settings),
      dbGetCandidates(null, { includePhoto: !slim }),
      dbGetVotes()
    ]);
    activeSettings = dbSettings;
    activeOsis = dbCands.osis;
    activeMpk = dbCands.mpk;
    activeVotes = dbVotes;
  }

  const totalVotes = activeVotes.length;
  const totalDpt = activeSettings.totalDpt || 1927;
  const totalAbstain = Math.max(0, totalDpt - totalVotes);
  const turnoutPercentage = totalDpt > 0 ? ((totalVotes / totalDpt) * 100).toFixed(1) : 0;

  const candidateStats = buildCandidateStats(activeOsis, activeVotes, 'candidateId', { includePhoto: !slim });
  const mpkCandidateStats = buildCandidateStats(activeMpk, activeVotes, 'mpkCandidateId', { includePhoto: !slim });

  res.json({
    success: true,
    isServerless: useDb ? false : IS_VERCEL,
    totalDpt,
    totalVotes,
    totalAbstain,
    turnoutPercentage: parseFloat(turnoutPercentage),
    votingOpen: activeSettings.votingOpen,
    candidateStats,
    mpkCandidateStats,
    lastVote: activeVotes.length > 0 ? activeVotes[activeVotes.length - 1] : null
  });
}));

// GET All Votes (for Admin and Export)
app.get('/api/votes', asyncRoute(async (req, res) => {
  if (await canUseNeon(db)) {
    const votesList = await dbGetVotes();
    return res.json({
      success: true,
      isServerless: false,
      total: votesList.length,
      votes: votesList
    });
  }
  res.json({
    success: true,
    isServerless: IS_VERCEL,
    total: db.votes.length,
    votes: db.votes
  });
}));

// POST Register a Vote (targeted DB queries instead of full table/photo dumps)
app.post('/api/vote', asyncRoute(async (req, res) => {
  const { voterName, voterClass, candidateId, mpkCandidateId, candidateSnapshot, mpkCandidateSnapshot } = req.body;
  if (!voterName || !voterName.trim()) {
    return res.status(400).json({ success: false, message: 'Nama pemilih wajib diisi' });
  }
  if (!voterClass || !voterClass.trim()) {
    return res.status(400).json({ success: false, message: 'Kelas pemilih wajib diisi' });
  }

  const trimmedName = voterName.trim();
  const trimmedClass = voterClass.trim();
  const normName = trimmedName.toLowerCase();
  const normClass = trimmedClass.toLowerCase();
  const cid = parseInt(candidateId, 10);
  const hasMpkId = mpkCandidateId !== undefined && mpkCandidateId !== null;
  const mpkCid = hasMpkId ? parseInt(mpkCandidateId, 10) : null;

  const useDb = await canUseNeon(db);
  const serverlessFallback = !useDb && IS_VERCEL;

  let activeSettings = db.settings;
  let matchedStudent = null;
  let alreadyVoted = false;
  let candidate = null;
  let mpkCandidate = null;
  let mpkCount = 0;

  if (useDb) {
    const [dbSettings, dbStudent, dbVoted, dbOsisMeta, dbMpkMeta, dbMpkCnt] = await Promise.all([
      dbGetSettings(db.settings),
      dbFindStudentByIdentity(normName, normClass),
      dbHasVoterVoted(normName, normClass),
      Number.isInteger(cid) ? dbGetCandidateMeta('osis', cid) : Promise.resolve(null),
      hasMpkId && Number.isInteger(mpkCid) ? dbGetCandidateMeta('mpk', mpkCid) : Promise.resolve(null),
      hasMpkId ? Promise.resolve(0) : dbCountCandidates('mpk')
    ]);
    activeSettings = dbSettings;
    matchedStudent = dbStudent;
    alreadyVoted = dbVoted;
    candidate = dbOsisMeta;
    mpkCandidate = dbMpkMeta;
    mpkCount = dbMpkCnt;
  } else {
    matchedStudent = (db.students || []).find(s =>
      s.name.trim().toLowerCase() === normName &&
      s.className.trim().toLowerCase() === normClass
    ) || null;
    alreadyVoted = (db.votes || []).some(v =>
      v.voterName.trim().toLowerCase() === normName &&
      v.voterClass.trim().toLowerCase() === normClass
    );
    candidate = (db.candidates || []).find(c => c.id === cid) || null;
    mpkCandidate = hasMpkId ? ((db.mpkCandidates || []).find(c => c.id === mpkCid) || null) : null;
    mpkCount = (db.mpkCandidates || []).length;
  }

  if (!activeSettings.votingOpen) {
    return res.status(403).json({ success: false, message: 'Sesi pemilihan sedang ditutup oleh panitia' });
  }

  // 1. Validasi: Wajib terdaftar di DPT resmi (tidak bisa memilih jika tidak terdaftar)
  if (!matchedStudent && serverlessFallback && req.body.studentSnapshot && String(req.body.studentSnapshot.id || '').startsWith('STD-')) {
    const snapName = String(req.body.studentSnapshot.name || '').trim();
    const snapClass = String(req.body.studentSnapshot.className || '').trim();
    if (snapName.toLowerCase() === normName && snapClass.toLowerCase() === normClass) {
      matchedStudent = {
        id: String(req.body.studentSnapshot.id),
        name: snapName,
        className: snapClass
      };
    }
  }

  if (!matchedStudent) {
    return res.status(403).json({
      success: false,
      message: `Nama "${trimmedName}" (${trimmedClass}) tidak terdaftar dalam Daftar Pemilih Tetap (DPT) resmi SMKN 1 Magelang. Hanya siswa terdaftar yang dapat memilih.`
    });
  }

  // 2. Validasi Default: Tiap pemilih HANYA BISA SEKALI MEMILIH (singleVoteOnly !== false)
  if (activeSettings.singleVoteOnly !== false && alreadyVoted) {
    return res.status(400).json({
      success: false,
      message: `Pemilih atas nama "${trimmedName}" (${trimmedClass}) sudah menggunakan hak suara sebelumnya dan tidak dapat memilih lagi!`
    });
  }

  if (!candidate && serverlessFallback && candidateSnapshot && parseInt(candidateSnapshot.id, 10) === cid && candidateSnapshot.name) {
    candidate = {
      id: cid,
      number: candidateSnapshot.number || String(cid).padStart(2, '0'),
      name: String(candidateSnapshot.name).trim(),
      className: candidateSnapshot.className ? String(candidateSnapshot.className).trim() : 'XI SMKN 1 Magelang'
    };
  }
  if (!candidate) {
    return res.status(400).json({ success: false, message: 'Kandidat Ketua OSIS yang dipilih tidak valid' });
  }

  if (hasMpkId) {
    if (!mpkCandidate && serverlessFallback && mpkCandidateSnapshot && parseInt(mpkCandidateSnapshot.id, 10) === mpkCid && mpkCandidateSnapshot.name) {
      mpkCandidate = {
        id: mpkCid,
        number: mpkCandidateSnapshot.number || String(mpkCid).padStart(2, '0'),
        name: String(mpkCandidateSnapshot.name).trim(),
        className: mpkCandidateSnapshot.className ? String(mpkCandidateSnapshot.className).trim() : 'XI SMKN 1 Magelang'
      };
    }
    if (!mpkCandidate) {
      return res.status(400).json({ success: false, message: 'Kandidat Ketua MPK yang dipilih tidak valid' });
    }
  } else if (mpkCount > 0) {
    return res.status(400).json({ success: false, message: 'Silakan pilih Calon Ketua MPK terlebih dahulu' });
  }

  const newVote = {
    id: `SKN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    timestamp: new Date().toISOString(),
    studentId: matchedStudent.id,
    voterName: matchedStudent.name,
    voterClass: matchedStudent.className,
    candidateId: candidate.id,
    candidateNumber: candidate.number,
    candidateName: candidate.name,
    candidateClass: candidate.className,
    ...(mpkCandidate ? {
      mpkCandidateId: mpkCandidate.id,
      mpkCandidateNumber: mpkCandidate.number,
      mpkCandidateName: mpkCandidate.name,
      mpkCandidateClass: mpkCandidate.className
    } : {})
  };

  if (useDb) {
    await dbInsertVote(newVote);
  } else {
    db.votes.push(newVote);
    saveData(db);
  }

  res.json({
    success: true,
    isServerless: serverlessFallback,
    message: 'Suara Anda berhasil dicatat secara sah!',
    quote: activeSettings.quote,
    voteId: newVote.id,
    vote: newVote
  });
}));

// POST Reset Votes (Requires Admin PIN)
app.post('/api/reset-votes', asyncRoute(async (req, res) => {
  const { pin } = req.body;
  if (await canUseNeon(db)) {
    const settings = await dbGetSettings(db.settings);
    if (String(pin || '').trim() !== String(settings.adminPin || 'adam123').trim()) {
      return res.status(401).json({ success: false, message: 'PIN Admin salah, reset dibatalkan' });
    }
    await dbClearAllVotes();
    return res.json({ success: true, isServerless: false, message: 'Seluruh data suara berhasil direset' });
  }

  if (pin !== db.settings.adminPin) {
    return res.status(401).json({ success: false, message: 'PIN Admin salah, reset dibatalkan' });
  }

  db.votes = [];
  saveData(db);
  res.json({ success: true, isServerless: IS_VERCEL, message: 'Seluruh data suara berhasil direset' });
}));

// POST Reset Vote for Single Student (Allow individual student to vote again)
app.post('/api/students/:id/reset-vote', asyncRoute(async (req, res) => {
  const { id } = req.params;

  if (await canUseNeon(db)) {
    const studentsList = await dbGetStudents();
    const student = studentsList.find(s => String(s.id) === String(id));
    if (!student) {
      return res.status(404).json({ success: false, message: 'Data pemilih tidak ditemukan' });
    }
    const deleted = await dbDeleteStudentVotes(student);
    return res.json({
      success: true,
      isServerless: false,
      deletedCount: deleted,
      message: deleted > 0
        ? `Hak suara siswa "${student.name}" (${student.className}) berhasil direset. Siswa ini sekarang dapat memilih kembali.`
        : `Siswa "${student.name}" belum tercatat memilih.`
    });
  }

  const student = (db.students || []).find(s => String(s.id) === String(id));
  if (!student) {
    return res.status(404).json({ success: false, message: 'Data pemilih tidak ditemukan' });
  }

  const initialCount = (db.votes || []).length;
  const normName = student.name.trim().toLowerCase();
  const normClass = student.className.trim().toLowerCase();

  db.votes = (db.votes || []).filter(v =>
    !(
      (v.studentId && String(v.studentId) === String(id)) ||
      (v.voterName.trim().toLowerCase() === normName &&
        v.voterClass.trim().toLowerCase() === normClass)
    )
  );

  saveData(db);
  const deleted = initialCount - db.votes.length;

  res.json({
    success: true,
    isServerless: IS_VERCEL,
    deletedCount: deleted,
    message: deleted > 0
      ? `Hak suara siswa "${student.name}" (${student.className}) berhasil direset. Siswa ini sekarang dapat memilih kembali.`
      : `Siswa "${student.name}" belum tercatat memilih.`
  });
}));

// POST Add Sample Data (for demonstration / testing)
app.post('/api/seed-sample-votes', asyncRoute(async (req, res) => {
  const sampleClasses = [
    'X RPL 1', 'X RPL 2', 'XI RPL 1', 'XI RPL 2', 'XII RPL 1',
    'X TKJ 1', 'X TKJ 2', 'XI TKJ 1', 'XI TKJ 2', 'XII TKJ 1',
    'X TP 1', 'XI TP 1', 'XII TP 2', 'X DKV 1', 'XI DKV 1', 'XII DKV 2'
  ];
  const sampleNames = [
    'Ahmad Fauzan', 'Bagas Dewantara', 'Citra Lestari', 'Daffa Pratama',
    'Eka Putri Maharani', 'Fajar Sidik', 'Gita Ayu Wandira', 'Hafizh Nurrohim',
    'Indah Permatasari', 'Joko Nugroho', 'Kartika Sari', 'Lukman Hakim',
    'Mita Anggraini', 'Naufal Izzudin', 'Oki Setiawan', 'Putri Mayangsari'
  ];

  if (await canUseNeon(db)) {
    const cands = await dbGetCandidates(null);
    const osisList = cands.osis;
    const mpkList = cands.mpk || [];
    const batch = sampleNames.map((name, i) => {
      const candidate = osisList[i % osisList.length];
      const mpkCandidate = mpkList.length > 0 ? mpkList[i % mpkList.length] : null;
      return {
        id: `SKN-SAMPLE-${Date.now()}-${i}`,
        timestamp: new Date(Date.now() - (sampleNames.length - i) * 60000).toISOString(),
        voterName: name,
        voterClass: sampleClasses[i % sampleClasses.length],
        candidateId: candidate.id,
        candidateNumber: candidate.number,
        candidateName: candidate.name,
        candidateClass: candidate.className,
        ...(mpkCandidate ? {
          mpkCandidateId: mpkCandidate.id,
          mpkCandidateNumber: mpkCandidate.number,
          mpkCandidateName: mpkCandidate.name,
          mpkCandidateClass: mpkCandidate.className
        } : {})
      };
    });
    await dbInsertVotesBatch(batch);
    const allVotes = await dbGetVotes();
    return res.json({ success: true, isServerless: false, votes: allVotes, message: `${sampleNames.length} sampel suara berhasil ditambahkan` });
  }

  sampleNames.forEach((name, i) => {
    const candidate = db.candidates[i % db.candidates.length];
    const mpkList = db.mpkCandidates || [];
    const mpkCandidate = mpkList.length > 0 ? mpkList[i % mpkList.length] : null;
    db.votes.push({
      id: `SKN-SAMPLE-${Date.now()}-${i}`,
      timestamp: new Date(Date.now() - (sampleNames.length - i) * 60000).toISOString(),
      voterName: name,
      voterClass: sampleClasses[i % sampleClasses.length],
      candidateId: candidate.id,
      candidateNumber: candidate.number,
      candidateName: candidate.name,
      candidateClass: candidate.className,
      ...(mpkCandidate ? {
        mpkCandidateId: mpkCandidate.id,
        mpkCandidateNumber: mpkCandidate.number,
        mpkCandidateName: mpkCandidate.name,
        mpkCandidateClass: mpkCandidate.className
      } : {})
    });
  });

  saveData(db);
  res.json({ success: true, isServerless: IS_VERCEL, votes: db.votes, message: `${sampleNames.length} sampel suara berhasil ditambahkan` });
}));

function verifyExportPin(req, res, activeSettings = db.settings) {
  const providedPin = String(req.body?.pin ?? req.query?.pin ?? '').trim();
  const expectedPin = String(activeSettings.adminPin || 'adam123').trim();
  if (!providedPin || providedPin !== expectedPin) {
    res.status(401).json({
      success: false,
      message: 'Password / PIN Admin salah atau belum diisi. Unduh laporan ditolak.'
    });
    return false;
  }
  return true;
}

async function handleExportExcel(req, res) {
  const activeDb = (await canUseNeon(db)) ? await dbLoadFullState(db) : db;
  if (!verifyExportPin(req, res, activeDb.settings)) return;
  try {
    const buffer = generateExcelBuffer(activeDb.votes, activeDb);
    const filename = `Laporan_Hasil_Pemilih_SiVoska_SMKN1Magelang_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    console.error('Error generating Excel:', err);
    res.status(500).json({ success: false, message: 'Gagal membuat file Excel' });
  }
}

async function handleExportWord(req, res) {
  const activeDb = (await canUseNeon(db)) ? await dbLoadFullState(db) : db;
  if (!verifyExportPin(req, res, activeDb.settings)) return;
  try {
    const buffer = await generateWordBuffer(activeDb.votes, activeDb);
    const filename = `Berita_Acara_Hasil_Pemilos_SMKN1Magelang_${new Date().toISOString().slice(0, 10)}.docx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    console.error('Error generating Word:', err);
    res.status(500).json({ success: false, message: 'Gagal membuat file Word' });
  }
}

// Protected Export Excel & Word (Requires Admin Password / PIN)
app.get('/api/export/excel', asyncRoute(handleExportExcel));
app.post('/api/export/excel', asyncRoute(handleExportExcel));
app.get('/api/export/word', asyncRoute(handleExportWord));
app.post('/api/export/word', asyncRoute(handleExportWord));

app.use((err, req, res, next) => {
  console.error('API Error:', err);
  if (res.headersSent) return next(err);
  res.status(500).json({ success: false, message: err?.message || 'Terjadi kesalahan pada server database' });
});

// Serve production built frontend if dist exists (non-Vercel local/VPS mode)
if (!IS_VERCEL) {
  const distDir = path.join(projectRoot, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/assets')) {
        return next();
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
}

if (!process.env.VERCEL) {
  const server = app.listen(PORT, () => {
    console.log(`>>> Si Voska Server running on http://localhost:${PORT}`);
  });

  // Also attempt listening on port 80 for direct domain access (e.g. http://sivoska.local)
  if (PORT !== 80) {
    try {
      const server80 = app.listen(80, () => {
        console.log(`>>> Si Voska direct domain access enabled on port 80 (http://localhost)`);
      });
      server80.on('error', () => {
        // Port 80 not available without admin or in use, standard port 5000 is active
      });
    } catch (err) {
      // Ignore port 80 error
    }
  }
}

export default app;
