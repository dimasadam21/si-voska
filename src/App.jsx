import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import WelcomeScreen from './components/WelcomeScreen';
import VotingScreen from './components/VotingScreen';
import SuccessScreen from './components/SuccessScreen';
import { defaultStudents } from '../server/studentsData.js';
import { defaultData } from '../server/defaultData.js';

const AdminModal = lazy(() => import('./components/AdminModal'));

const LOCAL_VOTED_STORAGE_KEY = 'si_voska_voted_keys';
const LOCAL_ADMIN_PIN_KEY = 'si_voska_admin_pin';
const LOCAL_VOTES_KEY = 'si_voska_votes';
const LOCAL_SETTINGS_KEY = 'si_voska_settings';
const LOCAL_RESET_AT_KEY = 'si_voska_reset_at';
const LOCAL_IMPORTED_DPT_KEY = 'si_voska_custom_dpt';
const LOCAL_CANDIDATES_KEYS = {
  osis: 'si_voska_osis_candidates',
  mpk: 'si_voska_mpk_candidates'
};
const makeVoterKey = (name, className) =>
  `${String(name || '').trim().toLowerCase()}__${String(className || '').trim().toLowerCase()}`;

function readLocalJson(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocalJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalCandidates(type) {
  const parsed = readLocalJson(LOCAL_CANDIDATES_KEYS[type], null);
  return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
}

function saveLocalCandidates(type, list) {
  if (!Array.isArray(list) || list.length === 0) return;
  saveLocalJson(LOCAL_CANDIDATES_KEYS[type], list);
}

function buildCandidateStatsList(list, votesList, idField) {
  const safeVotes = Array.isArray(votesList) ? votesList : [];
  const validVotes = safeVotes.filter(v => v[idField] !== undefined && v[idField] !== null);
  const denom = validVotes.length;
  return (list || []).map(c => {
    const count = safeVotes.filter(v => Number(v[idField]) === Number(c.id)).length;
    const percentage = denom > 0 ? parseFloat(((count / denom) * 100).toFixed(1)) : 0;
    return { ...c, count, percentage };
  });
}

function computeStatsFromData(votesList, osisList, mpkList, currentSettings) {
  const safeVotes = Array.isArray(votesList) ? votesList : [];
  const totalVotes = safeVotes.length;
  const totalDpt = Number(currentSettings?.totalDpt) || defaultStudents.length;
  const totalAbstain = Math.max(0, totalDpt - totalVotes);
  const turnoutPercentage = totalDpt > 0 ? parseFloat(((totalVotes / totalDpt) * 100).toFixed(1)) : 0;
  return {
    totalDpt,
    totalVotes,
    totalAbstain,
    turnoutPercentage,
    votingOpen: currentSettings?.votingOpen ?? true,
    candidateStats: buildCandidateStatsList(osisList, safeVotes, 'candidateId'),
    mpkCandidateStats: buildCandidateStatsList(mpkList, safeVotes, 'mpkCandidateId'),
    lastVote: totalVotes > 0 ? safeVotes[totalVotes - 1] : null
  };
}

function mergeUniqueVotes(primaryVotes, secondaryVotes) {
  const seenIds = new Set();
  const merged = [];
  for (const vote of [...(primaryVotes || []), ...(secondaryVotes || [])]) {
    if (!vote || !vote.id || seenIds.has(vote.id)) continue;
    seenIds.add(vote.id);
    merged.push(vote);
  }
  return merged;
}

function readLocalAdminPin() {
  try {
    return localStorage.getItem(LOCAL_ADMIN_PIN_KEY) || '';
  } catch {
    return '';
  }
}

function readLocalVotedKeys() {
  const parsed = readLocalJson(LOCAL_VOTED_STORAGE_KEY, []);
  return Array.isArray(parsed) ? parsed : [];
}

export default function App() {
  const [currentView, setCurrentView] = useState('welcome'); // 'welcome' | 'voting' | 'success'
  const [activeVoter, setActiveVoter] = useState(null); // { name: '', className: '' }
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [hasOpenedAdmin, setHasOpenedAdmin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localVotedKeys, setLocalVotedKeys] = useState(() => readLocalVotedKeys());
  const [isServerless, setIsServerless] = useState(false);
  const isServerlessRef = useRef(false);

  const persistLocalVotedKeys = useCallback((nextKeys) => {
    setLocalVotedKeys(nextKeys);
    saveLocalJson(LOCAL_VOTED_STORAGE_KEY, nextKeys);
  }, []);

  const markLocalVoterDone = useCallback((name, className) => {
    const key = makeVoterKey(name, className);
    setLocalVotedKeys(prev => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      saveLocalJson(LOCAL_VOTED_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const clearAllLocalVotedKeys = useCallback(() => {
    persistLocalVotedKeys([]);
    if (isServerlessRef.current) {
      saveLocalJson(LOCAL_RESET_AT_KEY, Date.now());
      saveLocalJson(LOCAL_VOTES_KEY, []);
      setVotes([]);
      setStats(prev => computeStatsFromData([], prev.candidateStats || [], prev.mpkCandidateStats || [], {
        totalDpt: prev.totalDpt,
        votingOpen: prev.votingOpen
      }));
    }
  }, [persistLocalVotedKeys]);

  const clearSingleLocalVotedKey = useCallback((student) => {
    if (!student) return;
    const key = makeVoterKey(student.name, student.className);
    setLocalVotedKeys(prev => {
      const next = prev.filter(k => k !== key);
      saveLocalJson(LOCAL_VOTED_STORAGE_KEY, next);
      return next;
    });
    if (isServerlessRef.current) {
      setVotes(prev => {
        const nextVotes = prev.filter(v => makeVoterKey(v.voterName, v.voterClass) !== key);
        saveLocalJson(LOCAL_VOTES_KEY, nextVotes);
        setStats(curr => computeStatsFromData(nextVotes, curr.candidateStats || [], curr.mpkCandidateStats || [], {
          totalDpt: curr.totalDpt,
          votingOpen: curr.votingOpen
        }));
        return nextVotes;
      });
    }
  }, []);

  // Application Data States (initialized with embedded DPT & defaults so search works immediately)
  const [settings, setSettings] = useState(() => ({
    ...defaultData.settings,
    ...(readLocalJson(LOCAL_SETTINGS_KEY, {}) || {}),
    adminPin: readLocalAdminPin() || defaultData.settings.adminPin,
    totalDpt: defaultStudents.length
  }));

  const [candidates, setCandidates] = useState(() => readLocalCandidates('osis') || defaultData.candidates || []);
  const [mpkCandidates, setMpkCandidates] = useState(() => readLocalCandidates('mpk') || defaultData.mpkCandidates || []);
  const [students, setStudents] = useState(() => {
    const savedDpt = readLocalJson(LOCAL_IMPORTED_DPT_KEY, null);
    return Array.isArray(savedDpt) && savedDpt.length > 0 ? savedDpt : (defaultStudents || []);
  });
  const [votes, setVotes] = useState(() => {
    const localVotes = readLocalJson(LOCAL_VOTES_KEY, []);
    return Array.isArray(localVotes) ? localVotes : [];
  });
  const [stats, setStats] = useState(() =>
    computeStatsFromData(
      readLocalJson(LOCAL_VOTES_KEY, []) || [],
      readLocalCandidates('osis') || defaultData.candidates || [],
      readLocalCandidates('mpk') || defaultData.mpkCandidates || [],
      { ...defaultData.settings, totalDpt: defaultStudents.length }
    )
  );

  // Refs for latest state so routine background polls don't need to re-fetch multi-MB candidate photos
  const settingsRef = useRef(settings);
  const candidatesRef = useRef(candidates);
  const mpkCandidatesRef = useRef(mpkCandidates);
  const votesRef = useRef(votes);
  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { candidatesRef.current = candidates; }, [candidates]);
  useEffect(() => { mpkCandidatesRef.current = mpkCandidates; }, [mpkCandidates]);
  useEffect(() => { votesRef.current = votes; }, [votes]);

  // Sync data from backend API cleanly (skips heavy DPT & base64 candidate photos on routine background polls)
  const fetchData = useCallback(async ({ includeStudents = false, includeCandidates = false } = {}) => {
    try {
      const requests = [
        fetch('/api/settings').then(r => r.json()).catch(() => null),
        includeCandidates ? fetch('/api/candidates').then(r => r.json()).catch(() => null) : Promise.resolve(null),
        includeCandidates ? fetch('/api/mpk-candidates').then(r => r.json()).catch(() => null) : Promise.resolve(null),
        fetch('/api/votes').then(r => r.json()).catch(() => null),
        includeStudents ? fetch('/api/students').then(r => r.json()).catch(() => null) : Promise.resolve(null)
      ];

      const [resSettings, resCandidates, resMpkCandidates, resVotes, resStudents] = await Promise.all(requests);

      const serverlessMode = Boolean(
        resSettings?.isServerless ||
        resCandidates?.isServerless ||
        resMpkCandidates?.isServerless ||
        resVotes?.isServerless
      );
      isServerlessRef.current = serverlessMode;
      setIsServerless(serverlessMode);

      let effectiveSettings = null;
      if (resSettings?.success) {
        const localSettings = serverlessMode ? readLocalJson(LOCAL_SETTINGS_KEY, null) : null;
        effectiveSettings = {
          ...resSettings.settings,
          ...(localSettings || {}),
          adminPin: (serverlessMode && readLocalAdminPin()) || resSettings.settings?.adminPin
        };
        settingsRef.current = { ...settingsRef.current, ...effectiveSettings };
        setSettings(prev => ({ ...prev, ...effectiveSettings }));
      }

      let effectiveOsis = null;
      if (resCandidates?.success) {
        const localOsis = serverlessMode ? readLocalCandidates('osis') : null;
        effectiveOsis = localOsis || resCandidates.candidates;
        candidatesRef.current = effectiveOsis;
        setCandidates(effectiveOsis);
      }

      let effectiveMpk = null;
      if (resMpkCandidates?.success) {
        const localMpk = serverlessMode ? readLocalCandidates('mpk') : null;
        effectiveMpk = localMpk || resMpkCandidates.candidates;
        mpkCandidatesRef.current = effectiveMpk;
        setMpkCandidates(effectiveMpk);
      }

      let effectiveVotes = resVotes?.success ? resVotes.votes : null;
      if (serverlessMode && resVotes?.success) {
        const localVotes = readLocalJson(LOCAL_VOTES_KEY, []);
        const resetAt = Number(readLocalJson(LOCAL_RESET_AT_KEY, 0)) || 0;
        const freshServerVotes = (resVotes.votes || []).filter(v => {
          const ts = Date.parse(v.timestamp || '');
          return !resetAt || Number.isNaN(ts) || ts > resetAt;
        });
        effectiveVotes = mergeUniqueVotes(Array.isArray(localVotes) ? localVotes : [], freshServerVotes);
        saveLocalJson(LOCAL_VOTES_KEY, effectiveVotes);
      }

      if (effectiveVotes) {
        votesRef.current = effectiveVotes;
        setVotes(prev => {
          if (
            prev.length === effectiveVotes.length &&
            prev[prev.length - 1]?.id === effectiveVotes[effectiveVotes.length - 1]?.id
          ) {
            return prev;
          }
          return effectiveVotes;
        });
      }

      if (effectiveVotes || effectiveOsis || effectiveMpk || effectiveSettings) {
        setStats(computeStatsFromData(
          effectiveVotes || votesRef.current,
          effectiveOsis || candidatesRef.current,
          effectiveMpk || mpkCandidatesRef.current,
          effectiveSettings || settingsRef.current
        ));
      }

      if (resStudents?.success) {
        const localCustomDpt = serverlessMode ? readLocalJson(LOCAL_IMPORTED_DPT_KEY, null) : null;
        const baseStudents = (Array.isArray(localCustomDpt) && localCustomDpt.length > 0)
          ? localCustomDpt
          : (resStudents.students || []);
        const votedSet = new Set([
          ...((effectiveVotes || []).map(v => makeVoterKey(v.voterName, v.voterClass))),
          ...readLocalVotedKeys()
        ]);
        setStudents(baseStudents.map(s => ({
          ...s,
          hasVoted: serverlessMode ? votedSet.has(makeVoterKey(s.name, s.className)) : Boolean(s.hasVoted)
        })));
      } else if (effectiveVotes) {
        // Update hasVoted flags in memory in O(N) without re-downloading 1,789 student rows
        const votedSet = new Set([
          ...effectiveVotes.map(v => makeVoterKey(v.voterName, v.voterClass)),
          ...(serverlessMode ? readLocalVotedKeys() : [])
        ]);
        setStudents(prev => prev.map(s => {
          const nextVoted = votedSet.has(makeVoterKey(s.name, s.className));
          return Boolean(s.hasVoted) === nextVoted ? s : { ...s, hasVoted: nextVoted };
        }));
      }
    } catch (err) {
      console.warn('Backend API sync notice:', err);
    }
  }, []);

  // Fetch initial full data once on mount
  useEffect(() => {
    fetchData({ includeStudents: true, includeCandidates: true });
  }, [fetchData]);

  // Adaptive background polling: fast (3s) when Admin Panel is open, relaxed (20s) on Welcome screen, paused while voting
  useEffect(() => {
    if (currentView === 'voting') return undefined;
    const pollMs = isAdminOpen ? 3000 : 20000;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchData({ includeStudents: false, includeCandidates: false });
    }, pollMs);
    return () => clearInterval(interval);
  }, [fetchData, currentView, isAdminOpen]);

  // Handle start voting from WelcomeScreen
  const handleStartVoting = (voterData) => {
    setActiveVoter(voterData);
    setCurrentView('voting');
  };

  // Handle back to Welcome from VotingScreen
  const handleBackToWelcome = () => {
    setActiveVoter(null);
    setCurrentView('welcome');
  };

  // Handle vote submit (both Ketua OSIS & Ketua MPK)
  const handleVoteSubmit = async (selectedOsisCandidate, selectedMpkCandidate) => {
    if (!activeVoter || !selectedOsisCandidate) return;
    setIsSubmitting(true);

    const buildVotePayload = (voteId) => ({
      id: voteId || `SKN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString(),
      voterName: activeVoter.name,
      voterClass: activeVoter.className,
      candidateId: selectedOsisCandidate.id,
      candidateNumber: selectedOsisCandidate.number,
      candidateName: selectedOsisCandidate.name,
      candidateClass: selectedOsisCandidate.className,
      ...(selectedMpkCandidate ? {
        mpkCandidateId: selectedMpkCandidate.id,
        mpkCandidateNumber: selectedMpkCandidate.number,
        mpkCandidateName: selectedMpkCandidate.name,
        mpkCandidateClass: selectedMpkCandidate.className
      } : {})
    });

    const recordVoteLocally = (voteObj, serverlessFlag) => {
      if (serverlessFlag) {
        markLocalVoterDone(activeVoter.name, activeVoter.className);
      }
      setVotes(prev => {
        const nextVotes = mergeUniqueVotes(prev, [voteObj]);
        if (serverlessFlag) {
          saveLocalJson(LOCAL_VOTES_KEY, nextVotes);
        }
        setStats(computeStatsFromData(nextVotes, candidates, mpkCandidates, settings));
        return nextVotes;
      });
      const voterKey = makeVoterKey(activeVoter.name, activeVoter.className);
      setStudents(prev => prev.map(s => (makeVoterKey(s.name, s.className) === voterKey ? { ...s, hasVoted: true } : s)));
    };

    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voterName: activeVoter.name,
          voterClass: activeVoter.className,
          candidateId: selectedOsisCandidate.id,
          mpkCandidateId: selectedMpkCandidate?.id,
          studentSnapshot: activeVoter.studentId ? {
            id: activeVoter.studentId,
            name: activeVoter.name,
            className: activeVoter.className
          } : null,
          candidateSnapshot: {
            id: selectedOsisCandidate.id,
            number: selectedOsisCandidate.number,
            name: selectedOsisCandidate.name,
            className: selectedOsisCandidate.className
          },
          mpkCandidateSnapshot: selectedMpkCandidate ? {
            id: selectedMpkCandidate.id,
            number: selectedMpkCandidate.number,
            name: selectedMpkCandidate.name,
            className: selectedMpkCandidate.className
          } : null
        })
      });

      const data = await res.json();
      if (data.success) {
        const serverlessFlag = Boolean(data.isServerless || isServerlessRef.current);
        isServerlessRef.current = serverlessFlag;
        setIsServerless(serverlessFlag);
        recordVoteLocally(data.vote || buildVotePayload(data.voteId), serverlessFlag);
        setCurrentView('success');
        if (!serverlessFlag) {
          fetchData({ includeStudents: false });
        }
      } else {
        alert(data.message || 'Terjadi kesalahan saat mencatat suara.');
      }
    } catch (err) {
      console.error('Error submitting vote:', err);
      recordVoteLocally(buildVotePayload(`LOCAL-${Date.now()}`), true);
      setCurrentView('success');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle auto-return from SuccessScreen to WelcomeScreen
  const handleResetToWelcome = () => {
    setActiveVoter(null);
    setCurrentView('welcome');
  };

  // Admin action: update settings (quote, DPT, adminPin, etc.)
  const handleUpdateSettings = async (newSettings) => {
    const trimmedNewPin = newSettings.newPin ? String(newSettings.newPin).trim() : '';
    if (trimmedNewPin) {
      try {
        localStorage.setItem(LOCAL_ADMIN_PIN_KEY, trimmedNewPin);
      } catch {}
    }

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings)
      });
      const data = await res.json();
      if (data.success) {
        const mergedSettings = {
          ...settings,
          ...data.settings,
          adminPin: trimmedNewPin || settings.adminPin
        };
        setSettings(mergedSettings);
        if (data.isServerless || isServerlessRef.current) {
          saveLocalJson(LOCAL_SETTINGS_KEY, data.settings);
        }
        await fetchData();
      }
    } catch (err) {
      console.error('Error updating settings:', err);
      setSettings(prev => ({
        ...prev,
        ...newSettings,
        adminPin: trimmedNewPin || prev.adminPin
      }));
    }
  };

  // Admin action: reset votes
  const handleResetVotes = async (pin) => {
    try {
      const res = await fetch('/api/reset-votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      const data = await res.json();
      if (data.success) {
        clearAllLocalVotedKeys();
        alert('Seluruh data suara berhasil direset.');
        await fetchData();
      } else {
        alert(data.message || 'Gagal mereset data.');
      }
    } catch (err) {
      console.error('Error resetting votes:', err);
      clearAllLocalVotedKeys();
      setVotes([]);
      await fetchData();
    }
  };

  // Shared candidate CRUD helpers (type: 'osis' | 'mpk')
  const candidateEndpoint = (type) => (type === 'mpk' ? '/api/mpk-candidates' : '/api/candidates');
  const applyCandidateMutation = (type, serverData, mutator) => {
    const updater = type === 'mpk' ? setMpkCandidates : setCandidates;
    if (!serverData.isServerless && Array.isArray(serverData.candidates)) {
      updater(serverData.candidates);
      return;
    }
    updater(prev => {
      const nextList = mutator(prev);
      if (serverData.isServerless) {
        saveLocalCandidates(type, nextList);
      }
      return nextList;
    });
  };

  const handleAddCandidate = async (candidateData, type = 'osis') => {
    try {
      const res = await fetch(candidateEndpoint(type), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidateData)
      });
      const data = await res.json();
      if (data.success) {
        applyCandidateMutation(type, data, (prev) => {
          const newItem = data.candidate;
          if (!newItem) return prev;
          const next = prev.filter(c => c.id !== newItem.id).concat({
            ...newItem,
            number: String(prev.length + 1).padStart(2, '0')
          });
          return next;
        });
        await fetchData({ includeCandidates: true });
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message };
      }
    } catch (err) {
      console.error('Error adding candidate:', err);
      return { success: false, message: 'Gagal menambahkan calon' };
    }
  };

  const handleUpdateCandidate = async (id, candidateData, type = 'osis') => {
    try {
      const res = await fetch(`${candidateEndpoint(type)}/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidateData)
      });
      const data = await res.json();
      if (data.success) {
        applyCandidateMutation(type, data, (prev) =>
          prev.map(c => (c.id === id ? { ...c, ...candidateData, ...(data.candidate || {}) } : c))
        );
        await fetchData({ includeCandidates: true });
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message };
      }
    } catch (err) {
      console.error('Error updating candidate:', err);
      return { success: false, message: 'Gagal memperbarui calon' };
    }
  };

  const handleDeleteCandidate = async (id, type = 'osis') => {
    try {
      const res = await fetch(`${candidateEndpoint(type)}/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        applyCandidateMutation(type, data, (prev) =>
          prev
            .filter(c => c.id !== id)
            .map((c, idx) => ({ ...c, number: String(idx + 1).padStart(2, '0') }))
        );
        await fetchData({ includeCandidates: true });
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message };
      }
    } catch (err) {
      console.error('Error deleting candidate:', err);
      return { success: false, message: 'Gagal menghapus calon' };
    }
  };

  // Sync DPT students immediately (after Excel import or manual DPT edits)
  const handleStudentsSync = useCallback((nextStudents, totalDptVal, serverlessFlag) => {
    if (!Array.isArray(nextStudents)) return;
    const votedSet = new Set([
      ...votes.map(v => makeVoterKey(v.voterName, v.voterClass)),
      ...readLocalVotedKeys()
    ]);
    const enriched = nextStudents.map(s => ({
      ...s,
      hasVoted: Boolean(s.hasVoted || votedSet.has(makeVoterKey(s.name, s.className)))
    }));
    setStudents(enriched);
    const nextTotalDpt = Number(totalDptVal) || enriched.length;
    setSettings(prev => ({ ...prev, totalDpt: nextTotalDpt }));
    setStats(prev => computeStatsFromData(votes, candidates, mpkCandidates, { ...settings, totalDpt: nextTotalDpt }));
    if (serverlessFlag || isServerlessRef.current) {
      saveLocalJson(LOCAL_IMPORTED_DPT_KEY, enriched);
      saveLocalJson(LOCAL_SETTINGS_KEY, { ...settings, totalDpt: nextTotalDpt });
    }
  }, [votes, candidates, mpkCandidates, settings]);

  // Admin action: seed mock votes for testing
  const handleSeedVotes = async () => {
    try {
      const res = await fetch('/api/seed-sample-votes', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        if ((data.isServerless || isServerlessRef.current) && Array.isArray(data.votes)) {
          saveLocalJson(LOCAL_VOTES_KEY, mergeUniqueVotes(readLocalJson(LOCAL_VOTES_KEY, []), data.votes));
        }
        alert(data.message);
        await fetchData();
      }
    } catch (err) {
      console.error('Error seeding votes:', err);
    }
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col justify-between selection:bg-amber-500 selection:text-slate-950">

      {/* Universal Top Navigation */}
      <Navbar
        onOpenAdmin={() => {
          setHasOpenedAdmin(true);
          setIsAdminOpen(true);
          fetchData({ includeStudents: false, includeCandidates: true });
        }}
        votingOpen={settings.votingOpen}
      />

      {/* Main View Router */}
      <main className="flex-1 min-h-0 w-full overflow-hidden flex flex-col">
        {currentView === 'welcome' && (
          <WelcomeScreen
            onStartVoting={handleStartVoting}
            votingOpen={settings.votingOpen}
            settings={settings}
            students={students}
            votes={votes}
            localVotedKeys={isServerless ? localVotedKeys : []}
          />
        )}

        {currentView === 'voting' && activeVoter && (
          <VotingScreen
            voter={activeVoter}
            candidates={candidates}
            mpkCandidates={mpkCandidates}
            onVoteSubmit={handleVoteSubmit}
            onBackToWelcome={handleBackToWelcome}
            isSubmitting={isSubmitting}
          />
        )}

        {currentView === 'success' && (
          <SuccessScreen
            voter={activeVoter}
            quote={settings.quote}
            quoteDuration={settings.quoteDuration || 3}
            onResetToWelcome={handleResetToWelcome}
          />
        )}
      </main>

      {/* Admin Modal (Lazy loaded so voter initial bundle stays tiny & fast) */}
      {hasOpenedAdmin && (
        <Suspense fallback={null}>
          <AdminModal
            isOpen={isAdminOpen}
            onClose={() => setIsAdminOpen(false)}
            settings={settings}
            candidates={candidates}
            mpkCandidates={mpkCandidates}
            stats={stats}
            votes={votes}
            students={students}
            localVotedKeys={isServerless ? localVotedKeys : []}
            onUpdateSettings={handleUpdateSettings}
            onAddCandidate={handleAddCandidate}
            onUpdateCandidate={handleUpdateCandidate}
            onDeleteCandidate={handleDeleteCandidate}
            onResetVotes={handleResetVotes}
            onSeedVotes={handleSeedVotes}
            onRefreshData={() => fetchData({ includeStudents: true, includeCandidates: true })}
            onClearLocalVotes={clearAllLocalVotedKeys}
            onClearSingleLocalVote={clearSingleLocalVotedKey}
            onStudentsSync={handleStudentsSync}
            isServerless={isServerless}
          />
        </Suspense>
      )}

    </div>
  );
}
