import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import WelcomeScreen from './components/WelcomeScreen';
import VotingScreen from './components/VotingScreen';
import SuccessScreen from './components/SuccessScreen';
import AdminModal from './components/AdminModal';
import { defaultStudents } from '../server/studentsData.js';
import { defaultData } from '../server/defaultData.js';

export default function App() {
  const [currentView, setCurrentView] = useState('welcome'); // 'welcome' | 'voting' | 'success'
  const [activeVoter, setActiveVoter] = useState(null); // { name: '', className: '' }
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Application Data States (initialized with embedded DPT & defaults so search works immediately)
  const [settings, setSettings] = useState({
    ...defaultData.settings,
    totalDpt: defaultStudents.length
  });

  const [candidates, setCandidates] = useState(defaultData.candidates || []);
  const [students, setStudents] = useState(defaultStudents || []);
  const [votes, setVotes] = useState([]);
  const [stats, setStats] = useState({
    totalDpt: defaultStudents.length,
    totalVotes: 0,
    totalAbstain: defaultStudents.length,
    turnoutPercentage: 0,
    votingOpen: true,
    candidateStats: (defaultData.candidates || []).map(c => ({
      ...c,
      count: 0,
      percentage: 0
    }))
  });

  // Fetch all initial data from backend API
  const fetchData = useCallback(async () => {
    try {
      const [resSettings, resCandidates, resStats, resVotes, resStudents] = await Promise.all([
        fetch('/api/settings').then(r => r.json()).catch(() => null),
        fetch('/api/candidates').then(r => r.json()).catch(() => null),
        fetch('/api/stats').then(r => r.json()).catch(() => null),
        fetch('/api/votes').then(r => r.json()).catch(() => null),
        fetch('/api/students').then(r => r.json()).catch(() => null)
      ]);

      if (resSettings?.success) setSettings(prev => ({ ...prev, ...resSettings.settings }));
      if (resCandidates?.success) setCandidates(resCandidates.candidates);
      if (resStats?.success) setStats(resStats);
      if (resVotes?.success) setVotes(resVotes.votes);
      if (resStudents?.success) setStudents(resStudents.students);
    } catch (err) {
      console.warn('Backend API sync notice:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Poll stats periodically (every 5 seconds) to keep quick count live
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Handle start voting from WelcomeScreen
  const handleStartVoting = (voterData) => {
    setActiveVoter(voterData);
    setCurrentView('voting');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle back to Welcome from VotingScreen
  const handleBackToWelcome = () => {
    setActiveVoter(null);
    setCurrentView('welcome');
  };

  // Handle vote submit
  const handleVoteSubmit = async (selectedCandidate) => {
    if (!activeVoter || !selectedCandidate) return;
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voterName: activeVoter.name,
          voterClass: activeVoter.className,
          candidateId: selectedCandidate.id
        })
      });

      const data = await res.json();
      if (data.success) {
        // Refresh local stats
        await fetchData();
        // Transition to success screen
        setCurrentView('success');
      } else {
        alert(data.message || 'Terjadi kesalahan saat mencatat suara.');
      }
    } catch (err) {
      console.error('Error submitting vote:', err);
      // Fallback local update if network glitch
      const fallbackVote = {
        id: `LOCAL-${Date.now()}`,
        timestamp: new Date().toISOString(),
        voterName: activeVoter.name,
        voterClass: activeVoter.className,
        candidateId: selectedCandidate.id,
        candidateNumber: selectedCandidate.number,
        candidateName: selectedCandidate.name,
        candidateClass: selectedCandidate.className
      };
      setVotes(prev => [...prev, fallbackVote]);
      setCurrentView('success');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle auto-return from SuccessScreen to WelcomeScreen
  const handleResetToWelcome = () => {
    setActiveVoter(null);
    setCurrentView('welcome');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Admin action: update settings (quote, DPT, etc.)
  const handleUpdateSettings = async (newSettings) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings)
      });
      const data = await res.json();
      if (data.success) {
        setSettings(prev => ({ ...prev, ...data.settings }));
        await fetchData();
      }
    } catch (err) {
      console.error('Error updating settings:', err);
      setSettings(prev => ({ ...prev, ...newSettings }));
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
        alert('Seluruh data suara berhasil direset.');
        await fetchData();
      } else {
        alert(data.message || 'Gagal mereset data.');
      }
    } catch (err) {
      console.error('Error resetting votes:', err);
      setVotes([]);
      await fetchData();
    }
  };

  // Admin action: Add new candidate
  const handleAddCandidate = async (candidateData) => {
    try {
      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidateData)
      });
      const data = await res.json();
      if (data.success) {
        await fetchData();
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message };
      }
    } catch (err) {
      console.error('Error adding candidate:', err);
      return { success: false, message: 'Gagal menambahkan calon' };
    }
  };

  // Admin action: Update candidate
  const handleUpdateCandidate = async (id, candidateData) => {
    try {
      const res = await fetch(`/api/candidates/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidateData)
      });
      const data = await res.json();
      if (data.success) {
        await fetchData();
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message };
      }
    } catch (err) {
      console.error('Error updating candidate:', err);
      return { success: false, message: 'Gagal memperbarui calon' };
    }
  };

  // Admin action: Delete candidate
  const handleDeleteCandidate = async (id) => {
    try {
      const res = await fetch(`/api/candidates/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        await fetchData();
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message };
      }
    } catch (err) {
      console.error('Error deleting candidate:', err);
      return { success: false, message: 'Gagal menghapus calon' };
    }
  };

  // Admin action: seed mock votes for testing
  const handleSeedVotes = async () => {
    try {
      const res = await fetch('/api/seed-sample-votes', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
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
        onOpenAdmin={() => setIsAdminOpen(true)}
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
          />
        )}

        {currentView === 'voting' && activeVoter && (
          <VotingScreen
            voter={activeVoter}
            candidates={candidates}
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

      {/* Admin Modal */}
      <AdminModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        settings={settings}
        candidates={candidates}
        stats={stats}
        votes={votes}
        students={students}
        onUpdateSettings={handleUpdateSettings}
        onAddCandidate={handleAddCandidate}
        onUpdateCandidate={handleUpdateCandidate}
        onDeleteCandidate={handleDeleteCandidate}
        onResetVotes={handleResetVotes}
        onSeedVotes={handleSeedVotes}
        onRefreshData={fetchData}
      />

    </div>
  );
}
