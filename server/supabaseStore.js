import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const BATCH_SIZE = 1000;
const WRITE_CHUNK = 500;

let client = null;
let supabaseConfigured = false;
let supabaseDisabledReason = 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi';
let seedPromise = null;
let hasSeededOnce = false;
let studentsSupportsNis = true;
let lastFailureAt = 0;
let lastFailureMessage = '';
const RETRY_COOLDOWN_MS = 10000;

function isPlaceholderValue(val = '') {
  const s = String(val).trim();
  return !s || s.includes('xxxx') || s.startsWith('isi_');
}

function initClient() {
  const url = String(process.env.SUPABASE_URL || '').trim();
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (isPlaceholderValue(url) || !/^https?:\/\//i.test(url)) {
    supabaseConfigured = false;
    supabaseDisabledReason = 'SUPABASE_URL belum diisi atau masih placeholder';
    return null;
  }
  if (isPlaceholderValue(key)) {
    supabaseConfigured = false;
    supabaseDisabledReason = 'SUPABASE_SERVICE_ROLE_KEY belum diisi atau masih placeholder';
    return null;
  }

  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    supabaseConfigured = true;
    supabaseDisabledReason = '';
  }
  return client;
}

initClient();

export function isSupabaseActive() {
  return Boolean(initClient());
}

export function getSupabaseStatus() {
  initClient();
  return {
    active: supabaseConfigured,
    reason: supabaseDisabledReason,
    urlHost: supabaseConfigured
      ? String(process.env.SUPABASE_URL).trim().replace(/^https?:\/\//i, '').split('/')[0]
      : null
  };
}

export async function canUseSupabase(fallbackDb, { force = false } = {}) {
  const sb = initClient();
  if (!sb) return false;
  if (hasSeededOnce) return true;
  if (!force && lastFailureAt && Date.now() - lastFailureAt < RETRY_COOLDOWN_MS) {
    return false;
  }
  try {
    await ensureSeeded(fallbackDb);
    lastFailureAt = 0;
    lastFailureMessage = '';
    return true;
  } catch (err) {
    lastFailureAt = Date.now();
    lastFailureMessage = err?.message || 'Gagal terhubung ke Supabase';
    console.warn('[Supabase Fallback]', lastFailureMessage);
    return false;
  }
}

export function getLastSupabaseError() {
  return lastFailureMessage;
}

function settingsFromRow(row, fallback = {}) {
  if (!row) return { ...fallback };
  return {
    appName: row.app_name ?? fallback.appName ?? 'Si Voska',
    subTitle: row.sub_title ?? fallback.subTitle ?? 'Sistem Voting SKANISA',
    schoolName: row.school_name ?? fallback.schoolName ?? 'SMK Negeri 1 Magelang',
    quote: row.quote ?? fallback.quote ?? '',
    totalDpt: Number(row.total_dpt ?? fallback.totalDpt ?? 1789),
    quoteDuration: Number(row.quote_duration ?? fallback.quoteDuration ?? 3),
    adminPin: row.admin_pin ?? fallback.adminPin ?? 'qulyani',
    votingOpen: row.voting_open ?? fallback.votingOpen ?? true,
    singleVoteOnly: row.single_vote_only ?? fallback.singleVoteOnly ?? true,
    academicYear: row.academic_year ?? fallback.academicYear ?? '2024/2025',
    electionTitle: row.election_title ?? fallback.electionTitle ?? 'Pemilihan Ketua OSIS'
  };
}

function settingsToRow(s) {
  return {
    id: 1,
    app_name: s.appName || 'Si Voska',
    sub_title: s.subTitle || 'Sistem Voting SKANISA',
    school_name: s.schoolName || 'SMK Negeri 1 Magelang',
    quote: s.quote ?? '',
    total_dpt: Number(s.totalDpt) || 1789,
    quote_duration: Number(s.quoteDuration) || 3,
    admin_pin: String(s.adminPin || 'qulyani').trim(),
    voting_open: Boolean(s.votingOpen),
    single_vote_only: s.singleVoteOnly !== false,
    academic_year: s.academicYear || '2024/2025',
    election_title: s.electionTitle || 'Pemilihan Ketua OSIS',
    updated_at: new Date().toISOString()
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

function candidateToRow(c, role) {
  return {
    id: Number(c.id),
    role,
    number: String(c.number || String(c.id).padStart(2, '0')),
    name: String(c.name || '').trim(),
    class_name: String(c.className || '').trim(),
    motto: c.motto ?? '',
    vision: c.vision ?? '',
    mission: Array.isArray(c.mission) ? c.mission : [],
    photo: c.photo ?? '',
    color: c.color || '#0284c7'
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

function studentToRow(s, includeNis = studentsSupportsNis) {
  const row = {
    id: String(s.id),
    name: String(s.name || '').trim(),
    class_name: String(s.className || '').trim()
  };
  if (includeNis) {
    row.nis = s.nis ? String(s.nis).trim() : '';
  }
  return row;
}

function voteFromRow(row) {
  const v = {
    id: String(row.id),
    timestamp: row.timestamp,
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

function voteToRow(v) {
  return {
    id: String(v.id),
    timestamp: v.timestamp || new Date().toISOString(),
    student_id: v.studentId ? String(v.studentId) : null,
    voter_name: String(v.voterName || '').trim(),
    voter_class: String(v.voterClass || '').trim(),
    candidate_id: Number(v.candidateId),
    candidate_number: v.candidateNumber ? String(v.candidateNumber) : null,
    candidate_name: v.candidateName ? String(v.candidateName) : null,
    candidate_class: v.candidateClass ? String(v.candidateClass) : null,
    mpk_candidate_id: v.mpkCandidateId !== undefined && v.mpkCandidateId !== null ? Number(v.mpkCandidateId) : null,
    mpk_candidate_number: v.mpkCandidateNumber ? String(v.mpkCandidateNumber) : null,
    mpk_candidate_name: v.mpkCandidateName ? String(v.mpkCandidateName) : null,
    mpk_candidate_class: v.mpkCandidateClass ? String(v.mpkCandidateClass) : null
  };
}

function isMissingNisColumnError(error) {
  const msg = String(error?.message || '').toLowerCase();
  return msg.includes('nis') && (msg.includes('column') || msg.includes('schema cache'));
}

async function fetchAllRows(table, orderColumn = 'id') {
  const sb = initClient();
  if (!sb) throw new Error(supabaseDisabledReason);

  const all = [];
  let from = 0;
  while (true) {
    const { data, error } = await sb
      .from(table)
      .select('*')
      .order(orderColumn, { ascending: true })
      .range(from, from + BATCH_SIZE - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < BATCH_SIZE) break;
    from += BATCH_SIZE;
  }
  return all;
}

async function upsertStudentsInChunks(list) {
  const sb = initClient();
  if (!sb || !Array.isArray(list) || list.length === 0) return;

  for (let i = 0; i < list.length; i += WRITE_CHUNK) {
    const chunk = list.slice(i, i + WRITE_CHUNK);
    let rows = chunk.map(s => studentToRow(s, studentsSupportsNis));
    let { error } = await sb.from('students').upsert(rows, { onConflict: 'id' });
    if (error && studentsSupportsNis && isMissingNisColumnError(error)) {
      studentsSupportsNis = false;
      rows = chunk.map(s => studentToRow(s, false));
      ({ error } = await sb.from('students').upsert(rows, { onConflict: 'id' }));
    }
    if (error) throw error;
  }
}

async function insertVotesInChunks(list) {
  const sb = initClient();
  if (!sb || !Array.isArray(list) || list.length === 0) return;

  for (let i = 0; i < list.length; i += WRITE_CHUNK) {
    const rows = list.slice(i, i + WRITE_CHUNK).map(voteToRow);
    const { error } = await sb.from('votes').upsert(rows, { onConflict: 'id' });
    if (error) throw error;
  }
}

export async function ensureSeeded(fallbackDb) {
  const sb = initClient();
  if (!sb) return false;
  if (hasSeededOnce) return true;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const [settingsRes, candRes, studRes, votesRes] = await Promise.all([
      sb.from('app_settings').select('id', { count: 'exact' }).limit(1),
      sb.from('candidates').select('id', { count: 'exact' }).limit(1),
      sb.from('students').select('id', { count: 'exact' }).limit(1),
      sb.from('votes').select('id', { count: 'exact' }).limit(1)
    ]);

    if (settingsRes.error) throw settingsRes.error;
    if (candRes.error) throw candRes.error;
    if (studRes.error) throw studRes.error;
    if (votesRes.error) throw votesRes.error;

    if ((settingsRes.count || 0) === 0 && fallbackDb?.settings) {
      const { error } = await sb.from('app_settings').upsert(settingsToRow(fallbackDb.settings), { onConflict: 'id' });
      if (error) throw error;
    }

    if ((candRes.count || 0) === 0) {
      const rows = [
        ...(fallbackDb?.candidates || []).map(c => candidateToRow(c, 'osis')),
        ...(fallbackDb?.mpkCandidates || []).map(c => candidateToRow(c, 'mpk'))
      ];
      if (rows.length > 0) {
        const { error } = await sb.from('candidates').upsert(rows, { onConflict: 'role,id' });
        if (error) throw error;
      }
    }

    if ((studRes.count || 0) === 0 && Array.isArray(fallbackDb?.students) && fallbackDb.students.length > 0) {
      await upsertStudentsInChunks(fallbackDb.students);
    }

    if ((votesRes.count || 0) === 0 && Array.isArray(fallbackDb?.votes) && fallbackDb.votes.length > 0) {
      await insertVotesInChunks(fallbackDb.votes);
    }

    hasSeededOnce = true;
    return true;
  })().finally(() => {
    seedPromise = null;
  });

  return seedPromise;
}

export async function sbGetSettings(fallbackSettings = {}) {
  const sb = initClient();
  const { data, error } = await sb.from('app_settings').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  return settingsFromRow(data, fallbackSettings);
}

export async function sbSaveSettings(nextSettings) {
  const sb = initClient();
  const { error } = await sb.from('app_settings').upsert(settingsToRow(nextSettings), { onConflict: 'id' });
  if (error) throw error;
  return nextSettings;
}

export async function sbGetCandidates(role) {
  const sb = initClient();
  let q = sb.from('candidates').select('*');
  if (role) q = q.eq('role', role);
  const { data, error } = await q.order('number', { ascending: true }).order('id', { ascending: true });
  if (error) throw error;
  if (role) return (data || []).map(candidateFromRow);
  return {
    osis: (data || []).filter(r => r.role === 'osis').map(candidateFromRow),
    mpk: (data || []).filter(r => r.role === 'mpk').map(candidateFromRow)
  };
}

export async function sbUpsertCandidate(role, candidate) {
  const sb = initClient();
  const { error } = await sb.from('candidates').upsert(candidateToRow(candidate, role), { onConflict: 'role,id' });
  if (error) throw error;
  return candidate;
}

export async function sbUpsertCandidatesForRole(role, list) {
  const sb = initClient();
  if (!Array.isArray(list) || list.length === 0) return;
  const rows = list.map(c => candidateToRow(c, role));
  const { error } = await sb.from('candidates').upsert(rows, { onConflict: 'role,id' });
  if (error) throw error;
}

export async function sbDeleteCandidate(role, id) {
  const sb = initClient();
  const { error } = await sb.from('candidates').delete().eq('role', role).eq('id', Number(id));
  if (error) throw error;
}

export async function sbGetStudents() {
  const rows = await fetchAllRows('students', 'id');
  return rows.map(studentFromRow);
}

export async function sbUpsertStudent(student) {
  await upsertStudentsInChunks([student]);
  return student;
}

export async function sbUpdateStudentAndVotes(student, oldName, oldClass) {
  const sb = initClient();
  await upsertStudentsInChunks([student]);
  const votes = await sbGetVotes();
  const oldNormName = String(oldName || '').trim().toLowerCase();
  const oldNormClass = String(oldClass || '').trim().toLowerCase();
  const affectedIds = votes
    .filter(v =>
      (v.studentId && String(v.studentId) === String(student.id)) ||
      (v.voterName.trim().toLowerCase() === oldNormName && v.voterClass.trim().toLowerCase() === oldNormClass)
    )
    .map(v => v.id);

  if (affectedIds.length > 0) {
    const { error } = await sb
      .from('votes')
      .update({ voter_name: student.name, voter_class: student.className })
      .in('id', affectedIds);
    if (error) throw error;
  }
}

export async function sbDeleteStudent(id) {
  const sb = initClient();
  const { error } = await sb.from('students').delete().eq('id', String(id));
  if (error) throw error;
}

export async function sbReplaceAllStudents(students) {
  const sb = initClient();
  const { error } = await sb.from('students').delete().neq('id', '__never__');
  if (error) throw error;
  await upsertStudentsInChunks(students);
}

export async function sbInsertStudentsBatch(students) {
  await upsertStudentsInChunks(students);
}

export async function sbGetVotes() {
  const rows = await fetchAllRows('votes', 'timestamp');
  return rows.map(voteFromRow);
}

export async function sbInsertVote(vote) {
  const sb = initClient();
  const { error } = await sb.from('votes').insert(voteToRow(vote));
  if (error) throw error;
  return vote;
}

export async function sbInsertVotesBatch(votes) {
  await insertVotesInChunks(votes);
}

export async function sbClearAllVotes() {
  const sb = initClient();
  const { error } = await sb.from('votes').delete().neq('id', '__never__');
  if (error) throw error;
}

export async function sbDeleteStudentVotes(student) {
  const sb = initClient();
  const votes = await sbGetVotes();
  const normName = String(student.name || '').trim().toLowerCase();
  const normClass = String(student.className || '').trim().toLowerCase();
  const targetIds = votes
    .filter(v =>
      (v.studentId && String(v.studentId) === String(student.id)) ||
      (v.voterName.trim().toLowerCase() === normName && v.voterClass.trim().toLowerCase() === normClass)
    )
    .map(v => v.id);

  if (targetIds.length === 0) return 0;

  for (let i = 0; i < targetIds.length; i += WRITE_CHUNK) {
    const chunk = targetIds.slice(i, i + WRITE_CHUNK);
    const { error } = await sb.from('votes').delete().in('id', chunk);
    if (error) throw error;
  }
  return targetIds.length;
}

export async function sbLoadFullState(fallbackDb, { includeStudents = true } = {}) {
  await ensureSeeded(fallbackDb);
  const [settings, groupedCandidates, votes, students] = await Promise.all([
    sbGetSettings(fallbackDb.settings),
    sbGetCandidates(null),
    sbGetVotes(),
    includeStudents ? sbGetStudents() : Promise.resolve(null)
  ]);

  return {
    settings,
    candidates: groupedCandidates.osis,
    mpkCandidates: groupedCandidates.mpk,
    votes,
    students: students ?? fallbackDb.students
  };
}
