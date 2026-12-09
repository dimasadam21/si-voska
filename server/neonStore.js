import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { neon } from '@neondatabase/serverless';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');

const RETRY_COOLDOWN_MS = 10000;

let sqlClient = null;
let cachedConnUrl = '';
let initPromise = null;
let hasInitializedOnce = false;
let lastFailureAt = 0;
let lastFailureMessage = '';

// Load local .env / .env.local automatically when running outside Vercel without dotenv package
function loadLocalEnvFilesIfNeeded() {
  if (process.env.VERCEL || process.env.DATABASE_URL || process.env.POSTGRES_URL) return;
  for (const fname of ['.env.local', '.env']) {
    try {
      const fullPath = path.join(projectRoot, fname);
      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) continue;
      const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (key && !process.env[key]) {
          process.env[key] = val;
        }
      }
    } catch {
      // Ignore unreadable env file
    }
  }
}

function getConnectionString() {
  loadLocalEnvFilesIfNeeded();
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.NEON_DATABASE_URL,
    process.env.POSTGRES_PRISMA_URL
  ];
  for (const val of candidates) {
    const trimmed = String(val || '').trim();
    if (trimmed && /^postgres(ql)?:\/\//i.test(trimmed)) {
      return trimmed;
    }
  }
  return '';
}

function getSql() {
  const connStr = getConnectionString();
  if (!connStr) return null;
  if (!sqlClient || cachedConnUrl !== connStr) {
    sqlClient = neon(connStr);
    cachedConnUrl = connStr;
  }
  return sqlClient;
}

export function isNeonActive() {
  return Boolean(getConnectionString());
}

export function getNeonStatus() {
  const connStr = getConnectionString();
  let dbHost = null;
  if (connStr) {
    try {
      dbHost = new URL(connStr).hostname;
    } catch {
      dbHost = 'neon-postgres';
    }
  }
  return {
    active: Boolean(connStr),
    provider: connStr ? 'neon' : null,
    dbHost
  };
}

export function getLastNeonError() {
  return lastFailureMessage;
}

function settingsFromRow(row, fallback = {}) {
  if (!row) return { ...fallback };
  return {
    appName: row.app_name ?? fallback.appName ?? 'Si Voska',
    subTitle: row.sub_title ?? fallback.subTitle ?? 'Sistem Voting SKANISA',
    schoolName: row.school_name ?? fallback.schoolName ?? 'SMK Negeri 1 Magelang',
    quote: row.quote ?? fallback.quote ?? '',
    totalDpt: Number(row.total_dpt ?? fallback.totalDpt ?? 1927),
    quoteDuration: Number(row.quote_duration ?? fallback.quoteDuration ?? 3),
    adminPin: row.admin_pin ?? fallback.adminPin ?? 'adam123',
    votingOpen: row.voting_open ?? fallback.votingOpen ?? true,
    singleVoteOnly: row.single_vote_only ?? fallback.singleVoteOnly ?? true,
    academicYear: row.academic_year ?? fallback.academicYear ?? '2026/2027',
    electionTitle: row.election_title ?? fallback.electionTitle ?? 'Pemilihan Ketua OSIS'
  };
}

function candidateFromRow(row) {
  return {
    id: Number(row.id),
    number: row.number || String(row.id).padStart(2, '0'),
    name: row.name,
    className: row.class_name,
    motto: row.motto || '',
    vision: row.vision || '',
    mission: Array.isArray(row.mission) ? row.mission : [],
    photo: row.photo || '',
    color: row.color || '#0284c7'
  };
}

function studentFromRow(row) {
  return {
    id: String(row.id),
    name: row.name,
    className: row.class_name,
    nis: row.nis || ''
  };
}

function voteFromRow(row) {
  const v = {
    id: String(row.id),
    timestamp: row.timestamp instanceof Date ? row.timestamp.toISOString() : String(row.timestamp),
    studentId: row.student_id || undefined,
    voterName: row.voter_name,
    voterClass: row.voter_class,
    candidateId: Number(row.candidate_id),
    candidateNumber: row.candidate_number || undefined,
    candidateName: row.candidate_name || undefined,
    candidateClass: row.candidate_class || undefined
  };
  if (row.mpk_candidate_id !== null && row.mpk_candidate_id !== undefined) {
    v.mpkCandidateId = Number(row.mpk_candidate_id);
    v.mpkCandidateNumber = row.mpk_candidate_number || undefined;
    v.mpkCandidateName = row.mpk_candidate_name || undefined;
    v.mpkCandidateClass = row.mpk_candidate_class || undefined;
  }
  return v;
}

export async function ensureNeonInitialized(fallbackDb) {
  const sql = getSql();
  if (!sql) return false;
  if (hasInitializedOnce) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    // 1. Auto-create schema if missing
    await sql`
      CREATE TABLE IF NOT EXISTS public.app_settings (
        id INTEGER PRIMARY KEY DEFAULT 1,
        app_name TEXT NOT NULL DEFAULT 'Si Voska',
        sub_title TEXT NOT NULL DEFAULT 'Sistem Voting SKANISA',
        school_name TEXT NOT NULL DEFAULT 'SMK Negeri 1 Magelang',
        quote TEXT NOT NULL DEFAULT '',
        total_dpt INTEGER NOT NULL DEFAULT 1927,
        quote_duration INTEGER NOT NULL DEFAULT 3,
        admin_pin TEXT NOT NULL DEFAULT 'adam123',
        voting_open BOOLEAN NOT NULL DEFAULT TRUE,
        single_vote_only BOOLEAN NOT NULL DEFAULT TRUE,
        academic_year TEXT NOT NULL DEFAULT '2026/2027',
        election_title TEXT NOT NULL DEFAULT 'Pemilihan Ketua OSIS',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS public.candidates (
        id INTEGER NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('osis', 'mpk')),
        number TEXT NOT NULL,
        name TEXT NOT NULL,
        class_name TEXT NOT NULL,
        motto TEXT NOT NULL DEFAULT '',
        vision TEXT NOT NULL DEFAULT '',
        mission JSONB NOT NULL DEFAULT '[]'::jsonb,
        photo TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '#0284c7',
        PRIMARY KEY (role, id)
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS public.students (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        class_name TEXT NOT NULL,
        nis TEXT NOT NULL DEFAULT ''
      )
    `;

    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_students_unique_identity
      ON public.students (LOWER(TRIM(name)), LOWER(TRIM(class_name)))
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS public.votes (
        id TEXT PRIMARY KEY,
        "timestamp" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        student_id TEXT,
        voter_name TEXT NOT NULL,
        voter_class TEXT NOT NULL,
        candidate_id INTEGER NOT NULL,
        candidate_number TEXT,
        candidate_name TEXT,
        candidate_class TEXT,
        mpk_candidate_id INTEGER,
        mpk_candidate_number TEXT,
        mpk_candidate_name TEXT,
        mpk_candidate_class TEXT
      )
    `;

    // 2. Check existing counts and auto-seed empty tables
    const [sCnt, cCnt, stCnt, vCnt] = await Promise.all([
      sql`SELECT COUNT(*)::int AS cnt FROM public.app_settings`,
      sql`SELECT COUNT(*)::int AS cnt FROM public.candidates`,
      sql`SELECT COUNT(*)::int AS cnt FROM public.students`,
      sql`SELECT COUNT(*)::int AS cnt FROM public.votes`
    ]);

    if ((sCnt[0]?.cnt || 0) === 0 && fallbackDb?.settings) {
      const s = fallbackDb.settings;
      await sql`
        INSERT INTO public.app_settings (
          id, app_name, sub_title, school_name, quote, total_dpt,
          quote_duration, admin_pin, voting_open, single_vote_only,
          academic_year, election_title, updated_at
        ) VALUES (
          1,
          ${s.appName || 'Si Voska'},
          ${s.subTitle || 'Sistem Voting SKANISA'},
          ${s.schoolName || 'SMK Negeri 1 Magelang'},
          ${s.quote ?? ''},
          ${Number(s.totalDpt) || 1927},
          ${Number(s.quoteDuration) || 3},
          ${String(s.adminPin || 'adam123').trim()},
          ${Boolean(s.votingOpen)},
          ${s.singleVoteOnly !== false},
          ${s.academicYear || '2026/2027'},
          ${s.electionTitle || 'Pemilihan Ketua OSIS'},
          NOW()
        )
        ON CONFLICT (id) DO NOTHING
      `;
    }

    if ((cCnt[0]?.cnt || 0) === 0) {
      const allCands = [
        ...(fallbackDb?.candidates || []).map(c => ({ ...c, role: 'osis' })),
        ...(fallbackDb?.mpkCandidates || []).map(c => ({ ...c, role: 'mpk' }))
      ];
      if (allCands.length > 0) {
        await sql.query(
          `INSERT INTO public.candidates (id, role, number, name, class_name, motto, vision, mission, photo, color)
           SELECT * FROM UNNEST($1::int[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::jsonb[], $9::text[], $10::text[])
           ON CONFLICT (role, id) DO NOTHING`,
          [
            allCands.map(c => Number(c.id)),
            allCands.map(c => c.role),
            allCands.map(c => String(c.number || String(c.id).padStart(2, '0'))),
            allCands.map(c => String(c.name || '').trim()),
            allCands.map(c => String(c.className || '').trim()),
            allCands.map(c => String(c.motto || '')),
            allCands.map(c => String(c.vision || '')),
            allCands.map(c => JSON.stringify(Array.isArray(c.mission) ? c.mission : [])),
            allCands.map(c => String(c.photo || '')),
            allCands.map(c => String(c.color || '#0284c7'))
          ]
        );
      }
    }

    if ((stCnt[0]?.cnt || 0) === 0 && Array.isArray(fallbackDb?.students) && fallbackDb.students.length > 0) {
      await dbUpsertStudentsBatch(fallbackDb.students);
    }

    if ((vCnt[0]?.cnt || 0) === 0 && Array.isArray(fallbackDb?.votes) && fallbackDb.votes.length > 0) {
      await dbInsertVotesBatch(fallbackDb.votes);
    }

    hasInitializedOnce = true;
    lastFailureAt = 0;
    lastFailureMessage = '';
    return true;
  })().finally(() => {
    initPromise = null;
  });

  return initPromise;
}

export async function canUseNeon(fallbackDb, { force = false } = {}) {
  if (!isNeonActive()) return false;
  if (hasInitializedOnce && !force) return true;
  if (!force && lastFailureAt && Date.now() - lastFailureAt < RETRY_COOLDOWN_MS) {
    return false;
  }
  try {
    if (hasInitializedOnce && force) {
      const sql = getSql();
      await sql`SELECT 1`;
      lastFailureAt = 0;
      lastFailureMessage = '';
      return true;
    }
    await ensureNeonInitialized(fallbackDb);
    return true;
  } catch (err) {
    hasInitializedOnce = false;
    lastFailureAt = Date.now();
    lastFailureMessage = err?.message || 'Gagal terhubung ke Neon Postgres';
    console.warn('[Neon DB Fallback]', lastFailureMessage);
    return false;
  }
}

export async function dbGetSettings(fallbackSettings = {}) {
  const sql = getSql();
  const rows = await sql`SELECT * FROM public.app_settings WHERE id = 1 LIMIT 1`;
  return settingsFromRow(rows[0], fallbackSettings);
}

export async function dbSaveSettings(nextSettings) {
  const sql = getSql();
  await sql`
    INSERT INTO public.app_settings (
      id, app_name, sub_title, school_name, quote, total_dpt,
      quote_duration, admin_pin, voting_open, single_vote_only,
      academic_year, election_title, updated_at
    ) VALUES (
      1,
      ${nextSettings.appName || 'Si Voska'},
      ${nextSettings.subTitle || 'Sistem Voting SKANISA'},
      ${nextSettings.schoolName || 'SMK Negeri 1 Magelang'},
      ${nextSettings.quote ?? ''},
      ${Number(nextSettings.totalDpt) || 1927},
      ${Number(nextSettings.quoteDuration) || 3},
      ${String(nextSettings.adminPin || 'adam123').trim()},
      ${Boolean(nextSettings.votingOpen)},
      ${nextSettings.singleVoteOnly !== false},
      ${nextSettings.academicYear || '2026/2027'},
      ${nextSettings.electionTitle || 'Pemilihan Ketua OSIS'},
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      app_name = EXCLUDED.app_name,
      sub_title = EXCLUDED.sub_title,
      school_name = EXCLUDED.school_name,
      quote = EXCLUDED.quote,
      total_dpt = EXCLUDED.total_dpt,
      quote_duration = EXCLUDED.quote_duration,
      admin_pin = EXCLUDED.admin_pin,
      voting_open = EXCLUDED.voting_open,
      single_vote_only = EXCLUDED.single_vote_only,
      academic_year = EXCLUDED.academic_year,
      election_title = EXCLUDED.election_title,
      updated_at = NOW()
  `;
  return nextSettings;
}

export async function dbGetCandidates(role = null, { includePhoto = true } = {}) {
  const sql = getSql();
  const cols = includePhoto
    ? 'id, role, number, name, class_name, motto, vision, mission, photo, color'
    : 'id, role, number, name, class_name, motto, vision, mission, color';
  if (role) {
    const rows = await sql.query(`SELECT ${cols} FROM public.candidates WHERE role = $1 ORDER BY number ASC, id ASC`, [role]);
    return rows.map(candidateFromRow);
  }
  const rows = await sql.query(`SELECT ${cols} FROM public.candidates ORDER BY number ASC, id ASC`);
  return {
    osis: rows.filter(r => r.role === 'osis').map(candidateFromRow),
    mpk: rows.filter(r => r.role === 'mpk').map(candidateFromRow)
  };
}

export async function dbGetCandidateMeta(role, id) {
  const sql = getSql();
  const rows = await sql`
    SELECT id, number, name, class_name
    FROM public.candidates
    WHERE role = ${role} AND id = ${Number(id)}
    LIMIT 1
  `;
  return rows[0] ? candidateFromRow(rows[0]) : null;
}

export async function dbCountCandidates(role) {
  const sql = getSql();
  const rows = await sql`SELECT COUNT(*)::int AS cnt FROM public.candidates WHERE role = ${role}`;
  return rows[0]?.cnt || 0;
}

export async function dbUpsertCandidate(role, c) {
  const sql = getSql();
  await sql.query(
    `INSERT INTO public.candidates (id, role, number, name, class_name, motto, vision, mission, photo, color)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
     ON CONFLICT (role, id) DO UPDATE SET
       number = EXCLUDED.number,
       name = EXCLUDED.name,
       class_name = EXCLUDED.class_name,
       motto = EXCLUDED.motto,
       vision = EXCLUDED.vision,
       mission = EXCLUDED.mission,
       photo = EXCLUDED.photo,
       color = EXCLUDED.color`,
    [
      Number(c.id),
      role,
      String(c.number || String(c.id).padStart(2, '0')),
      String(c.name || '').trim(),
      String(c.className || '').trim(),
      String(c.motto || ''),
      String(c.vision || ''),
      JSON.stringify(Array.isArray(c.mission) ? c.mission : []),
      String(c.photo || ''),
      String(c.color || '#0284c7')
    ]
  );
  return c;
}

export async function dbUpsertCandidatesForRole(role, list) {
  if (!Array.isArray(list) || list.length === 0) return;
  const sql = getSql();
  await sql.query(
    `INSERT INTO public.candidates (id, role, number, name, class_name, motto, vision, mission, photo, color)
     SELECT * FROM UNNEST($1::int[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::jsonb[], $9::text[], $10::text[])
     ON CONFLICT (role, id) DO UPDATE SET
       number = EXCLUDED.number,
       name = EXCLUDED.name,
       class_name = EXCLUDED.class_name,
       motto = EXCLUDED.motto,
       vision = EXCLUDED.vision,
       mission = EXCLUDED.mission,
       photo = EXCLUDED.photo,
       color = EXCLUDED.color`,
    [
      list.map(c => Number(c.id)),
      list.map(() => role),
      list.map(c => String(c.number || String(c.id).padStart(2, '0'))),
      list.map(c => String(c.name || '').trim()),
      list.map(c => String(c.className || '').trim()),
      list.map(c => String(c.motto || '')),
      list.map(c => String(c.vision || '')),
      list.map(c => JSON.stringify(Array.isArray(c.mission) ? c.mission : [])),
      list.map(c => String(c.photo || '')),
      list.map(c => String(c.color || '#0284c7'))
    ]
  );
}

export async function dbDeleteCandidate(role, id) {
  const sql = getSql();
  await sql`DELETE FROM public.candidates WHERE role = ${role} AND id = ${Number(id)}`;
}

export async function dbGetStudents() {
  const sql = getSql();
  const rows = await sql`SELECT * FROM public.students ORDER BY id ASC`;
  return rows.map(studentFromRow);
}

export async function dbFindStudentByIdentity(normName, normClass) {
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, class_name, nis
    FROM public.students
    WHERE LOWER(TRIM(name)) = ${normName} AND LOWER(TRIM(class_name)) = ${normClass}
    LIMIT 1
  `;
  return rows[0] ? studentFromRow(rows[0]) : null;
}

export async function dbUpsertStudent(s) {
  const sql = getSql();
  await sql`
    INSERT INTO public.students (id, name, class_name, nis)
    VALUES (${String(s.id)}, ${String(s.name || '').trim()}, ${String(s.className || '').trim()}, ${s.nis ? String(s.nis).trim() : ''})
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      class_name = EXCLUDED.class_name,
      nis = EXCLUDED.nis
  `;
  return s;
}

export async function dbUpsertStudentsBatch(list) {
  if (!Array.isArray(list) || list.length === 0) return;
  const sql = getSql();
  await sql.query(
    `INSERT INTO public.students (id, name, class_name, nis)
     SELECT * FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[])
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       class_name = EXCLUDED.class_name,
       nis = EXCLUDED.nis`,
    [
      list.map(s => String(s.id)),
      list.map(s => String(s.name || '').trim()),
      list.map(s => String(s.className || '').trim()),
      list.map(s => (s.nis ? String(s.nis).trim() : ''))
    ]
  );
}

export async function dbReplaceAllStudents(list) {
  const sql = getSql();
  await sql`DELETE FROM public.students`;
  await dbUpsertStudentsBatch(list);
}

export async function dbUpdateStudentAndVotes(student, oldName, oldClass) {
  const sql = getSql();
  await dbUpsertStudent(student);
  const oldNormName = String(oldName || '').trim().toLowerCase();
  const oldNormClass = String(oldClass || '').trim().toLowerCase();
  await sql`
    UPDATE public.votes
    SET voter_name = ${student.name}, voter_class = ${student.className}
    WHERE student_id = ${String(student.id)}
       OR (LOWER(TRIM(voter_name)) = ${oldNormName} AND LOWER(TRIM(voter_class)) = ${oldNormClass})
  `;
}

export async function dbDeleteStudent(id) {
  const sql = getSql();
  await sql`DELETE FROM public.students WHERE id = ${String(id)}`;
}

export async function dbGetVotes() {
  const sql = getSql();
  const rows = await sql`SELECT * FROM public.votes ORDER BY "timestamp" ASC, id ASC`;
  return rows.map(voteFromRow);
}

export async function dbHasVoterVoted(normName, normClass) {
  const sql = getSql();
  const rows = await sql`
    SELECT 1
    FROM public.votes
    WHERE LOWER(TRIM(voter_name)) = ${normName} AND LOWER(TRIM(voter_class)) = ${normClass}
    LIMIT 1
  `;
  return rows.length > 0;
}

export async function dbInsertVote(v) {
  const sql = getSql();
  await sql`
    INSERT INTO public.votes (
      id, "timestamp", student_id, voter_name, voter_class,
      candidate_id, candidate_number, candidate_name, candidate_class,
      mpk_candidate_id, mpk_candidate_number, mpk_candidate_name, mpk_candidate_class
    ) VALUES (
      ${String(v.id)},
      ${v.timestamp || new Date().toISOString()},
      ${v.studentId ? String(v.studentId) : null},
      ${String(v.voterName || '').trim()},
      ${String(v.voterClass || '').trim()},
      ${Number(v.candidateId)},
      ${v.candidateNumber ? String(v.candidateNumber) : null},
      ${v.candidateName ? String(v.candidateName) : null},
      ${v.candidateClass ? String(v.candidateClass) : null},
      ${v.mpkCandidateId !== undefined && v.mpkCandidateId !== null ? Number(v.mpkCandidateId) : null},
      ${v.mpkCandidateNumber ? String(v.mpkCandidateNumber) : null},
      ${v.mpkCandidateName ? String(v.mpkCandidateName) : null},
      ${v.mpkCandidateClass ? String(v.mpkCandidateClass) : null}
    )
  `;
  return v;
}

export async function dbInsertVotesBatch(list) {
  if (!Array.isArray(list) || list.length === 0) return;
  const sql = getSql();
  await sql.query(
    `INSERT INTO public.votes (
       id, "timestamp", student_id, voter_name, voter_class,
       candidate_id, candidate_number, candidate_name, candidate_class,
       mpk_candidate_id, mpk_candidate_number, mpk_candidate_name, mpk_candidate_class
     )
     SELECT * FROM UNNEST(
       $1::text[], $2::timestamptz[], $3::text[], $4::text[], $5::text[],
       $6::int[], $7::text[], $8::text[], $9::text[],
       $10::int[], $11::text[], $12::text[], $13::text[]
     )
     ON CONFLICT (id) DO NOTHING`,
    [
      list.map(v => String(v.id)),
      list.map(v => v.timestamp || new Date().toISOString()),
      list.map(v => (v.studentId ? String(v.studentId) : null)),
      list.map(v => String(v.voterName || '').trim()),
      list.map(v => String(v.voterClass || '').trim()),
      list.map(v => Number(v.candidateId)),
      list.map(v => (v.candidateNumber ? String(v.candidateNumber) : null)),
      list.map(v => (v.candidateName ? String(v.candidateName) : null)),
      list.map(v => (v.candidateClass ? String(v.candidateClass) : null)),
      list.map(v => (v.mpkCandidateId !== undefined && v.mpkCandidateId !== null ? Number(v.mpkCandidateId) : null)),
      list.map(v => (v.mpkCandidateNumber ? String(v.mpkCandidateNumber) : null)),
      list.map(v => (v.mpkCandidateName ? String(v.mpkCandidateName) : null)),
      list.map(v => (v.mpkCandidateClass ? String(v.mpkCandidateClass) : null))
    ]
  );
}

export async function dbClearAllVotes() {
  const sql = getSql();
  await sql`DELETE FROM public.votes`;
}

export async function dbDeleteStudentVotes(student) {
  const sql = getSql();
  const normName = String(student.name || '').trim().toLowerCase();
  const normClass = String(student.className || '').trim().toLowerCase();
  const deleted = await sql`
    DELETE FROM public.votes
    WHERE student_id = ${String(student.id)}
       OR (LOWER(TRIM(voter_name)) = ${normName} AND LOWER(TRIM(voter_class)) = ${normClass})
    RETURNING id
  `;
  return deleted.length;
}

export async function dbLoadFullState(fallbackDb) {
  await ensureNeonInitialized(fallbackDb);
  const [settings, groupedCandidates, votes, students] = await Promise.all([
    dbGetSettings(fallbackDb.settings),
    dbGetCandidates(null),
    dbGetVotes(),
    dbGetStudents()
  ]);

  return {
    settings,
    candidates: groupedCandidates.osis,
    mpkCandidates: groupedCandidates.mpk,
    votes,
    students
  };
}
