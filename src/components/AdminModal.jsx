import React, { useState } from 'react';
import {
  X, Lock, KeyRound, BarChart3, Users, FileSpreadsheet, FileText,
  Settings as SettingsIcon, Download, RefreshCw, AlertTriangle,
  CheckCircle, PlusCircle, Trash2, Edit3, Shield, UserX, Award,
  Plus, Upload, Image as ImageIcon, Clock, Search, UserPlus,
  ChevronLeft, ChevronRight, UserCheck, RotateCcw
} from 'lucide-react';
import { exportVotesToExcel, exportReportToWord, formatIndonesianDate } from '../utils/exportUtils';

const ALL_CLASS_OPTIONS = [
  'X DKV A', 'X DKV B', 'X DPIB', 'X TAV', 'X TEI A', 'X TEI B', 'X TITL A', 'X TITL B', 'X TITL C',
  'X TKJ A', 'X TKJ B', 'X TKP', 'X TKR A', 'X TKR B', 'X TKR C', 'X TPL', 'X TPM A', 'X TPM B', 'X TPM C', 'X TPTUP',
  'XI DKV A', 'XI DKV B', 'XI DPIB', 'XI EA', 'XI EB', 'XI EC', 'XI FL', 'XI LA', 'XI LB', 'XI LC', 'XI LD',
  'XI MA', 'XI MB', 'XI MC', 'XI OA', 'XI OC', 'XI TKJ A', 'XI TKJ B', 'XI TKP',
  'XII DPIB', 'XII EA', 'XII EC', 'XII FL', 'XII LA', 'XII LB', 'XII MC', 'XII OC', 'XII TKJ B', 'XII TKP'
];

export default function AdminModal({
  isOpen,
  onClose,
  settings,
  candidates = [],
  stats,
  votes = [],
  students = [],
  onUpdateSettings,
  onAddCandidate,
  onUpdateCandidate,
  onDeleteCandidate,
  onResetVotes,
  onSeedVotes,
  onRefreshData
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState('quickcount'); // 'quickcount' | 'candidates' | 'voters' | 'export' | 'settings'

  // Settings form state
  const [quoteInput, setQuoteInput] = useState(settings?.quote || '');
  const [quoteDurationInput, setQuoteDurationInput] = useState(settings?.quoteDuration || 3);
  const [dptInput, setDptInput] = useState(settings?.totalDpt || 1789);
  const [electionTitleInput, setElectionTitleInput] = useState(settings?.electionTitle || '');
  const [votingOpenInput, setVotingOpenInput] = useState(settings?.votingOpen ?? true);
  const [newPinInput, setNewPinInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState({ type: '', text: '' });

  // Sub-tab for Voters tab: 'dpt' (Daftar Pemilih Tetap) or 'votes' (Log Suara Masuk)
  const [voterSubTab, setVoterSubTab] = useState('dpt');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('ALL');
  const [studentStatusFilter, setStudentStatusFilter] = useState('ALL'); // 'ALL' | 'VOTED' | 'NOT_VOTED'
  const [studentPage, setStudentPage] = useState(1);
  const studentsPerPage = 50;

  // Student Add/Edit Modal state
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null); // null = Add, object = Edit
  const [studentForm, setStudentForm] = useState({ name: '', className: 'X TKP', nis: '' });
  const [isSavingStudent, setIsSavingStudent] = useState(false);
  const [studentErrorMsg, setStudentErrorMsg] = useState('');

  // Reset Votes & Re-voting state
  const [resetPinInput, setResetPinInput] = useState('');
  const [resetError, setResetError] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  // Search & filter state for votes list
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');

  // Candidate Create/Edit Modal State
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState(null); // null = Add, object = Edit
  const [candidateForm, setCandidateForm] = useState({
    name: '',
    className: '',
    motto: '',
    vision: '',
    mission: '',
    photo: '/assets/images/candidate-1.svg',
    color: '#0284c7'
  });

  const presetPhotos = [
    { label: 'Siswa Putra 1 (Jas Biru)', url: '/assets/images/candidate-1.svg' },
    { label: 'Siswa Putri Hijab (Jas Navy)', url: '/assets/images/candidate-2.svg' },
    { label: 'Siswa Putra 2 (Jas Hijau)', url: '/assets/images/candidate-3.svg' },
    { label: 'Siswa Putri 2 (Jas Ungu)', url: '/assets/images/candidate-4.svg' }
  ];

  if (!isOpen) return null;

  const showFeedback = (text, type = 'success') => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg({ type: '', text: '' }), 3500);
  };

  // Handle PIN verification
  const handleLogin = (e) => {
    e.preventDefault();
    if (pinInput === (settings?.adminPin || 'admin123')) {
      setIsAuthenticated(true);
      setPinError('');
      setQuoteInput(settings?.quote || '');
      setQuoteDurationInput(settings?.quoteDuration || 3);
      setDptInput(settings?.totalDpt || 1450);
      setElectionTitleInput(settings?.electionTitle || '');
      setVotingOpenInput(settings?.votingOpen ?? true);
    } else {
      setPinError('PIN Admin salah. Silakan coba lagi (Default: admin123).');
    }
  };

  // Handle saving general settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await onUpdateSettings({
      quote: quoteInput,
      quoteDuration: parseInt(quoteDurationInput, 10) || 3,
      totalDpt: parseInt(dptInput, 10),
      electionTitle: electionTitleInput,
      votingOpen: votingOpenInput,
      newPin: newPinInput.trim() || undefined
    });
    setNewPinInput('');
    showFeedback('Pengaturan berhasil diperbarui!');
  };

  // Open candidate modal for creating new candidate
  const handleOpenAddCandidate = () => {
    setEditingCandidate(null);
    setCandidateForm({
      name: '',
      className: '',
      motto: '',
      vision: '',
      mission: '1. Meningkatkan kegiatan kesiswaan yang inovatif.\n2. Menjalin sinergi dan solidaritas antarjurusan di SKANISA.',
      photo: presetPhotos[(candidates.length) % presetPhotos.length].url,
      color: '#f59e0b'
    });
    setIsCandidateModalOpen(true);
  };

  // Open candidate modal for editing
  const handleOpenEditCandidate = (c) => {
    setEditingCandidate(c);
    setCandidateForm({
      name: c.name,
      className: c.className,
      motto: c.motto || '',
      vision: c.vision || '',
      mission: Array.isArray(c.mission) ? c.mission.join('\n') : (c.mission || ''),
      photo: c.photo || '/assets/images/candidate-1.svg',
      color: c.color || '#0284c7'
    });
    setIsCandidateModalOpen(true);
  };

  // Submit candidate form (Add or Edit)
  const handleSubmitCandidate = async (e) => {
    e.preventDefault();
    if (!candidateForm.name.trim()) {
      alert('Nama Calon Ketua OSIS wajib diisi!');
      return;
    }

    const missionArray = candidateForm.mission
      .split('\n')
      .map(m => m.trim().replace(/^\d+[\.\)]\s*/, '')) // remove leading 1. or 1)
      .filter(m => m.length > 0);

    const payload = {
      name: candidateForm.name.trim(),
      className: candidateForm.className.trim() || 'XI SMKN 1 Magelang',
      motto: candidateForm.motto.trim(),
      vision: candidateForm.vision.trim(),
      mission: missionArray.length > 0 ? missionArray : ['Mendukung kemajuan dan prestasi siswa SMKN 1 Magelang.'],
      photo: candidateForm.photo,
      color: candidateForm.color
    };

    if (editingCandidate) {
      // Edit
      const res = await onUpdateCandidate(editingCandidate.id, payload);
      if (res?.success) {
        showFeedback(res.message || 'Data calon berhasil diperbarui');
        setIsCandidateModalOpen(false);
      } else {
        alert(res?.message || 'Gagal memperbarui calon');
      }
    } else {
      // Add
      const res = await onAddCandidate(payload);
      if (res?.success) {
        showFeedback(res.message || 'Calon Ketua OSIS baru berhasil ditambahkan');
        setIsCandidateModalOpen(false);
      } else {
        alert(res?.message || 'Gagal menambahkan calon');
      }
    }
  };

  // Delete candidate
  const handleDeleteCandidateClick = async (c) => {
    if (candidates.length <= 1) {
      alert('Minimal harus ada 1 calon ketua OSIS dalam sistem.');
      return;
    }

    if (window.confirm(`Apakah Anda yakin ingin MENGHAPUS Calon No. ${c.number} (${c.name})?`)) {
      const res = await onDeleteCandidate(c.id);
      if (res?.success) {
        showFeedback(res.message || 'Calon berhasil dihapus');
      } else {
        alert(res?.message || 'Gagal menghapus calon');
      }
    }
  };

  // Photo upload
  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('photo', file);

    try {
      const res = await fetch('/api/upload-photo', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success && data.fileUrl) {
        setCandidateForm(prev => ({ ...prev, photo: data.fileUrl }));
        alert('Foto berhasil diunggah!');
      } else {
        alert(data.message || 'Gagal mengunggah foto');
      }
    } catch (err) {
      console.error('Error uploading photo:', err);
      alert('Terjadi kesalahan saat mengunggah foto.');
    }
  };

  // Student CRUD Handlers
  const handleOpenAddStudent = () => {
    setEditingStudent(null);
    setStudentForm({ name: '', className: 'X TKP', nis: '' });
    setStudentErrorMsg('');
    setIsStudentModalOpen(true);
  };

  const handleOpenEditStudent = (student) => {
    setEditingStudent(student);
    setStudentForm({
      name: student.name,
      className: student.className,
      nis: student.nis || ''
    });
    setStudentErrorMsg('');
    setIsStudentModalOpen(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (!studentForm.name.trim() || !studentForm.className.trim()) {
      setStudentErrorMsg('Nama lengkap dan kelas pemilih wajib diisi!');
      return;
    }

    setIsSavingStudent(true);
    setStudentErrorMsg('');
    try {
      let res;
      if (editingStudent) {
        res = await fetch(`/api/students/${editingStudent.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(studentForm)
        });
      } else {
        res = await fetch('/api/students', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(studentForm)
        });
      }
      const data = await res.json();
      if (data.success) {
        setIsStudentModalOpen(false);
        showFeedback(editingStudent ? 'Data pemilih berhasil diperbarui!' : 'Pemilih baru berhasil ditambahkan ke DPT!');
        if (onRefreshData) onRefreshData();
      } else {
        setStudentErrorMsg(data.message || 'Gagal menyimpan data pemilih');
      }
    } catch (err) {
      setStudentErrorMsg('Terjadi kesalahan koneksi ke server');
    } finally {
      setIsSavingStudent(false);
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Yakin ingin menghapus ${student.name} (${student.className}) dari DPT?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/students/${student.id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        showFeedback(`Pemilih ${student.name} berhasil dihapus dari DPT`);
        if (onRefreshData) onRefreshData();
      } else {
        alert(data.message || 'Gagal menghapus pemilih');
      }
    } catch (err) {
      alert('Terjadi kesalahan koneksi ke server');
    }
  };

  // Handle Reset All Votes for Re-voting
  const handleResetAllVotes = async (pin) => {
    if (!pin) {
      setResetError('PIN Admin wajib diisi!');
      return;
    }
    setIsResetting(true);
    setResetError('');
    try {
      const res = await fetch('/api/reset-votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      const data = await res.json();
      if (data.success) {
        showFeedback('Seluruh data suara berhasil direset! Semua siswa dapat voting ulang.');
        setResetPinInput('');
        if (onRefreshData) onRefreshData();
      } else {
        setResetError(data.message || 'Gagal mereset data. Periksa PIN Admin.');
      }
    } catch (err) {
      setResetError('Terjadi kesalahan koneksi ke server');
    } finally {
      setIsResetting(false);
    }
  };

  // Handle Reset Single Student Vote (re-vote per individual student)
  const handleResetSingleStudentVote = async (student) => {
    if (!window.confirm(`Reset hak suara untuk "${student.name}" (${student.className})?\n\nSuara siswa ini akan dihapus dari sistem sehingga siswa dapat melakukan voting ulang.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/students/${student.id}/reset-vote`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        showFeedback(`Hak suara ${student.name} berhasil direset! Siswa dapat memilih kembali.`);
        if (onRefreshData) onRefreshData();
      } else {
        alert(data.message || 'Gagal mereset suara siswa');
      }
    } catch (err) {
      alert('Terjadi kesalahan koneksi ke server');
    }
  };

  // Build set of voted voter keys for quick lookup
  const votedKeySet = new Set(
    votes.map(v => `${v.voterName.trim().toLowerCase()}__${v.voterClass.trim().toLowerCase()}`)
  );

  // Filtered DPT students
  const filteredStudents = (students || []).filter((s) => {
    const q = studentSearch.toLowerCase().trim();
    const matchSearch = !q ||
      s.name.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q) ||
      (s.nis && String(s.nis).includes(q));

    let matchClass = true;
    if (studentClassFilter !== 'ALL') {
      if (studentClassFilter === 'GRADE_X') matchClass = s.className.startsWith('X ');
      else if (studentClassFilter === 'GRADE_XI') matchClass = s.className.startsWith('XI ');
      else if (studentClassFilter === 'GRADE_XII') matchClass = s.className.startsWith('XII ');
      else matchClass = s.className.toLowerCase() === studentClassFilter.toLowerCase();
    }

    const hasVoted = s.hasVoted ?? votedKeySet.has(`${s.name.trim().toLowerCase()}__${s.className.trim().toLowerCase()}`);
    let matchStatus = true;
    if (studentStatusFilter === 'VOTED') matchStatus = hasVoted;
    else if (studentStatusFilter === 'NOT_VOTED') matchStatus = !hasVoted;

    return matchSearch && matchClass && matchStatus;
  });

  const totalStudentPages = Math.ceil(filteredStudents.length / studentsPerPage) || 1;
  const currentStudentPage = Math.min(Math.max(1, studentPage), totalStudentPages);
  const displayedStudents = filteredStudents.slice((currentStudentPage - 1) * studentsPerPage, currentStudentPage * studentsPerPage);
  const totalDptCount = students.length || settings?.totalDpt || 1789;
  const totalVotedCount = votes.length;
  const totalUnvotedCount = Math.max(0, totalDptCount - totalVotedCount);

  // Filtered voters (log suara)
  const filteredVotes = votes.filter((v) => {
    const matchSearch =
      v.voterName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.voterClass.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.candidateName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchClass = classFilter === 'ALL' || v.voterClass.includes(classFilter);
    return matchSearch && matchClass;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-5xl h-[92vh] glass-panel rounded-3xl border border-amber-500/40 shadow-2xl flex flex-col overflow-hidden">

        {/* ================= MODAL HEADER ================= */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-700/60 bg-slate-900/80">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
              <Shield className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-white text-base sm:text-lg font-serif">
                  Panel Admin & Rekapitulasi Si Voska
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  SMKN 1 Magelang
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Kelola Calon Ketua OSIS, Pantau Suara Real-time, dan Ekspor Berita Acara
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {isAuthenticated && (
              <button
                onClick={onRefreshData}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 transition-colors"
                title="Segarkan Data Real-time"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              title="Tutup Panel Admin"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Global Feedback Banner */}
        {feedbackMsg.text && (
          <div className="bg-emerald-600/90 text-white text-xs font-bold px-6 py-2 flex items-center justify-between animate-fade-in">
            <span>✓ {feedbackMsg.text}</span>
            <button onClick={() => setFeedbackMsg({ type: '', text: '' })}>✕</button>
          </div>
        )}

        {/* ================= AUTHENTICATION VIEW (IF NOT LOGGED IN) ================= */}
        {!isAuthenticated ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4 shadow-glow-gold">
              <KeyRound className="w-8 h-8" />
            </div>

            <h4 className="text-xl font-bold text-white font-serif mb-1">
              Autentikasi Petugas / Admin Pemilos
            </h4>
            <p className="text-xs text-slate-400 max-w-sm mb-6">
              Masukkan PIN Admin untuk mengakses manajemen calon, perolehan suara, dan ekspor laporan.
            </p>

            <form onSubmit={handleLogin} className="w-full max-w-xs space-y-4">
              <div>
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Masukkan PIN Admin (default: admin123)"
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-center text-sm text-white placeholder-slate-500 tracking-wider focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                  autoFocus
                />
              </div>

              {pinError && (
                <p className="text-xs text-rose-400 font-semibold">{pinError}</p>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-glow-gold"
              >
                Masuk ke Panel Admin
              </button>
            </form>
          </div>
        ) : (
          /* ================= AUTHENTICATED TABS & CONTENT ================= */
          <div className="flex-1 flex flex-col overflow-hidden">

            {/* Tab Navigation */}
            <div className="flex items-center space-x-1 px-6 pt-2.5 border-b border-slate-700/60 bg-slate-900/40 overflow-x-auto">
              <button
                onClick={() => setActiveTab('quickcount')}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'quickcount'
                  ? 'border-amber-400 text-amber-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Quick Count & Hasil</span>
              </button>

              {/* TAB BARU: KELOLA CALON KETUA OSIS */}
              <button
                onClick={() => setActiveTab('candidates')}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'candidates'
                  ? 'border-amber-400 text-amber-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                <Award className="w-4 h-4" />
                <span>Kelola Calon Ketua OSIS ({candidates.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('voters')}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'voters'
                  ? 'border-amber-400 text-amber-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                <Users className="w-4 h-4" />
                <span>Data Pemilih & DPT ({students.length || settings?.totalDpt || 1789})</span>
              </button>

              <button
                onClick={() => setActiveTab('export')}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'export'
                  ? 'border-amber-400 text-amber-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                <Download className="w-4 h-4" />
                <span>Ekspor Laporan (Excel & Word)</span>
              </button>

              <button
                onClick={() => setActiveTab('settings')}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'settings'
                  ? 'border-amber-400 text-amber-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                <SettingsIcon className="w-4 h-4" />
                <span>Pengaturan & Kata Mutiara</span>
              </button>
            </div>

            {/* Tab Body */}
            <div className="flex-1 overflow-y-auto p-6">

              {/* ================= TAB 1: QUICK COUNT & HASIL ================= */}
              {activeTab === 'quickcount' && (
                <div className="space-y-6">

                  {/* Top 4 Metric Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl p-4">
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                        <span>Total DPT Terdaftar</span>
                        <Users className="w-4 h-4 text-sky-400" />
                      </div>
                      <div className="text-2xl font-black text-white font-mono">
                        {stats.totalDpt.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Siswa SMKN 1 Magelang
                      </div>
                    </div>

                    <div className="bg-slate-900/80 border border-emerald-500/40 rounded-2xl p-4">
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                        <span>Suara Masuk (Sah)</span>
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="text-2xl font-black text-emerald-400 font-mono">
                        {stats.totalVotes.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[11px] text-emerald-300/80 mt-1">
                        Partisipasi: {stats.turnoutPercentage}%
                      </div>
                    </div>

                    <div className="bg-slate-900/80 border border-amber-500/40 rounded-2xl p-4">
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                        <span>Belum / Tidak Memilih</span>
                        <UserX className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="text-2xl font-black text-amber-400 font-mono">
                        {stats.totalAbstain.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[11px] text-amber-300/80 mt-1">
                        Sisa Pemilih Terdaftar
                      </div>
                    </div>

                    <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl p-4">
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                        <span>Status Pemilihan</span>
                        <Shield className="w-4 h-4 text-sky-400" />
                      </div>
                      <div className="text-lg font-bold text-white mt-1">
                        {stats.votingOpen ? (
                          <span className="text-emerald-400">● Sesi Terbuka</span>
                        ) : (
                          <span className="text-rose-400">● Sesi Ditutup</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        E-Voting Real-time
                      </div>
                    </div>
                  </div>

                  {/* Candidate Perolehan Suara Cards */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center space-x-2">
                        <Award className="w-4 h-4" />
                        <span>Perolehan Suara Calon Ketua OSIS ({candidates.length} Kandidat)</span>
                      </h4>
                      <button
                        onClick={() => setActiveTab('candidates')}
                        className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center space-x-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Kelola Kandidat</span>
                      </button>
                    </div>

                    <div className={`grid grid-cols-1 sm:grid-cols-2 ${candidates.length <= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
                      {stats.candidateStats.map((c) => {
                        const isLeader =
                          stats.totalVotes > 0 &&
                          c.count === Math.max(...stats.candidateStats.map((x) => x.count));

                        return (
                          <div
                            key={c.id}
                            className={`relative rounded-2xl p-4 border transition-all ${isLeader
                              ? 'bg-gradient-to-b from-amber-950/40 to-slate-900/90 border-amber-400/60 shadow-glow-gold'
                              : 'bg-slate-900/80 border-slate-700/70'
                              }`}
                          >
                            {isLeader && (
                              <div className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] uppercase tracking-wider shadow">
                                Suara Terbanyak ★
                              </div>
                            )}

                            <div className="flex items-center space-x-3 mb-3">
                              <div className="w-12 h-14 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 flex-shrink-0">
                                <img
                                  src={c.photo}
                                  alt={c.name}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-500/20 text-amber-300">
                                  No. {c.number}
                                </span>
                                <h5 className="font-bold text-white text-xs truncate">
                                  {c.name}
                                </h5>
                                <p className="text-[11px] text-slate-400 truncate">
                                  {c.className}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-baseline justify-between mb-1.5">
                              <span className="text-xl font-black text-white font-mono">
                                {c.count.toLocaleString('id-ID')} <span className="text-xs font-normal text-slate-400">suara</span>
                              </span>
                              <span className="text-base font-extrabold text-amber-400 font-mono">
                                {c.percentage}%
                              </span>
                            </div>

                            <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                              <div
                                className="h-2.5 rounded-full bg-gradient-to-r from-amber-500 to-sky-400 transition-all duration-700"
                                style={{ width: `${c.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Seed / Testing Helper */}
                  <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="text-xs text-slate-400">
                      <strong className="text-slate-200">Simulasi / Uji Coba:</strong> Ingin mencoba simulasi sebelum hari pemungutan suara resmi dimulai?
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={onSeedVotes}
                        className="px-3 py-2 rounded-xl bg-sky-950 hover:bg-sky-900 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center space-x-1.5 transition-all"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Isi 16 Sampel Suara</span>
                      </button>
                    </div>
                  </div>

                </div>
              )}

              {/* ================= TAB 2: KELOLA CALON KETUA OSIS (TAMBAH / EDIT / HAPUS) ================= */}
              {activeTab === 'candidates' && (
                <div className="space-y-6">

                  {/* Action Header */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                    <div>
                      <h4 className="text-base font-bold text-white font-serif flex items-center space-x-2">
                        <Award className="w-5 h-5 text-amber-400" />
                        <span>Kelola Calon Ketua OSIS SMKN 1 Magelang</span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Anda dapat menambah calon baru, mengedit data calon yang ada, atau menghapus calon.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenAddCandidate}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center space-x-2 shadow-glow-gold transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Calon Baru</span>
                    </button>
                  </div>

                  {/* Candidates List Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {candidates.map((c) => (
                      <div
                        key={c.id}
                        className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between hover:border-amber-400/50 transition-all shadow-md group"
                      >
                        <div>
                          <div className="flex items-start space-x-3.5 mb-3">
                            <div className="w-16 h-20 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 flex-shrink-0 relative">
                              <img
                                src={c.photo}
                                alt={c.name}
                                className="w-full h-full object-contain"
                              />
                              <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-950/80 border border-amber-500/40 text-[9px] font-black text-amber-300">
                                {c.number}
                              </div>
                            </div>

                            <div className="flex-1 min-w-0">
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 mb-1">
                                Calon No. {c.number}
                              </span>
                              <h5 className="font-bold text-white text-sm truncate">
                                {c.name}
                              </h5>
                              <p className="text-xs text-sky-400 font-semibold truncate">
                                {c.className}
                              </p>
                              {c.motto && (
                                <p className="text-[11px] text-slate-400 italic line-clamp-1 mt-1">
                                  "{c.motto}"
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Vision summary */}
                          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-300 mb-3">
                            <strong className="text-amber-400 block mb-0.5">Visi:</strong>
                            <p className="line-clamp-2 italic">"{c.vision || '-'}"</p>
                          </div>
                        </div>

                        {/* Action buttons (Edit & Hapus) */}
                        <div className="flex items-center space-x-2 pt-2 border-t border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => handleOpenEditCandidate(c)}
                            className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Calon</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCandidateClick(c)}
                            className="py-2 px-3 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                            title="Hapus Calon"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              )}

              {/* ================= TAB 3: DATA PEMILIH & DPT ================= */}
              {activeTab === 'voters' && (
                <div className="space-y-4">
                  {/* Sub-tab Navigation */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => { setVoterSubTab('dpt'); setStudentPage(1); }}
                        className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          voterSubTab === 'dpt'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                            : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/60'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Daftar Pemilih Tetap (DPT) ({totalDptCount})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVoterSubTab('votes')}
                        className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          voterSubTab === 'votes'
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
                            : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/60'
                        }`}
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>Log Suara Masuk ({votes.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVoterSubTab('reset')}
                        className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          voterSubTab === 'reset'
                            ? 'bg-rose-500/25 text-rose-300 border border-rose-500/50 shadow-sm'
                            : 'bg-slate-800/60 text-slate-400 hover:text-rose-300 border border-slate-700/60'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
                        <span>Reset / Voting Ulang</span>
                      </button>
                    </div>

                    <div className="flex items-center space-x-2">
                      {voterSubTab === 'dpt' && (
                        <button
                          type="button"
                          onClick={handleOpenAddStudent}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>+ Tambah Pemilih</span>
                        </button>
                      )}
                      {voterSubTab !== 'reset' && (
                        <button
                          type="button"
                          onClick={() => setVoterSubTab('reset')}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                          title="Buka Menu Reset & Voting Ulang"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Menu Reset</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* SUBTAB 1: DAFTAR PEMILIH TETAP (DPT) */}
                  {voterSubTab === 'dpt' && (
                    <div className="space-y-3">
                      {/* Stat summary bar */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                          <span className="text-slate-400">Total DPT:</span>
                          <span className="font-bold text-white font-mono">{totalDptCount} Siswa</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/20 flex items-center justify-between">
                          <span className="text-emerald-400">Sudah Memilih:</span>
                          <span className="font-bold text-emerald-300 font-mono">{totalVotedCount}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/20 flex items-center justify-between">
                          <span className="text-amber-400">Belum Memilih:</span>
                          <span className="font-bold text-amber-300 font-mono">{totalUnvotedCount}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-sky-950/30 border border-sky-500/20 flex items-center justify-between">
                          <span className="text-sky-400">Partisipasi:</span>
                          <span className="font-bold text-sky-300 font-mono">
                            {totalDptCount > 0 ? ((totalVotedCount / totalDptCount) * 100).toFixed(1) : 0}%
                          </span>
                        </div>
                      </div>

                      {/* Search & Filter Bar */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
                        <div className="relative w-full sm:w-72">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="Cari nama, kelas, atau NIS..."
                            value={studentSearch}
                            onChange={(e) => { setStudentSearch(e.target.value); setStudentPage(1); }}
                            className="w-full pl-9 pr-3.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          <select
                            value={studentClassFilter}
                            onChange={(e) => { setStudentClassFilter(e.target.value); setStudentPage(1); }}
                            className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400"
                          >
                            <option value="ALL">Semua Kelas (49 Kelas)</option>
                            <optgroup label="Tingkat Kelas">
                              <option value="GRADE_X">Tingkat X (Semua)</option>
                              <option value="GRADE_XI">Tingkat XI (Semua)</option>
                              <option value="GRADE_XII">Tingkat XII (Semua)</option>
                            </optgroup>
                            <optgroup label="Pilih Kelas Spesifik">
                              {ALL_CLASS_OPTIONS.map(c => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </optgroup>
                          </select>

                          <select
                            value={studentStatusFilter}
                            onChange={(e) => { setStudentStatusFilter(e.target.value); setStudentPage(1); }}
                            className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400"
                          >
                            <option value="ALL">Semua Status</option>
                            <option value="VOTED">Sudah Memilih</option>
                            <option value="NOT_VOTED">Belum Memilih</option>
                          </select>
                        </div>
                      </div>

                      {/* DPT Table */}
                      <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/60">
                        <div className="max-h-[44vh] overflow-y-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 text-slate-400 uppercase font-semibold text-[11px] z-10">
                              <tr>
                                <th className="py-2.5 px-3 w-12 text-center">No.</th>
                                <th className="py-2.5 px-3">Nama Lengkap Siswa</th>
                                <th className="py-2.5 px-3 w-28">Kelas</th>
                                <th className="py-2.5 px-3 w-24">NIS</th>
                                <th className="py-2.5 px-3 w-36">Status</th>
                                <th className="py-2.5 px-3 w-24 text-center">Aksi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60 text-slate-200">
                              {displayedStudents.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="py-8 text-center text-slate-500">
                                    Tidak ada data pemilih yang cocok dengan pencarian/filter.
                                  </td>
                                </tr>
                              ) : (
                                displayedStudents.map((s, idx) => {
                                  const rowNumber = (currentStudentPage - 1) * studentsPerPage + idx + 1;
                                  const hasVoted = s.hasVoted ?? votedKeySet.has(`${s.name.trim().toLowerCase()}__${s.className.trim().toLowerCase()}`);
                                  return (
                                    <tr key={s.id || idx} className="hover:bg-slate-800/40 transition-colors">
                                      <td className="py-2.5 px-3 font-mono text-slate-500 text-center">{rowNumber}</td>
                                      <td className="py-2.5 px-3 font-semibold text-white">{s.name}</td>
                                      <td className="py-2.5 px-3">
                                        <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20 font-medium text-[11px]">
                                          {s.className}
                                        </span>
                                      </td>
                                      <td className="py-2.5 px-3 font-mono text-slate-400 text-[11px]">
                                        {s.nis || '-'}
                                      </td>
                                      <td className="py-2.5 px-3">
                                        {hasVoted ? (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold">
                                            <CheckCircle className="w-3 h-3 text-emerald-400" />
                                            <span>Sudah Memilih</span>
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[11px]">
                                            <Clock className="w-3 h-3 text-slate-500" />
                                            <span>Belum Memilih</span>
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-3 text-center">
                                        <div className="flex items-center justify-center space-x-1">
                                          {hasVoted && (
                                            <button
                                              type="button"
                                              onClick={() => handleResetSingleStudentVote(s)}
                                              className="p-1 rounded-lg bg-rose-950/70 hover:bg-rose-500/30 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition-colors"
                                              title="Reset hak suara siswa ini (bisa voting ulang)"
                                            >
                                              <RotateCcw className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => handleOpenEditStudent(s)}
                                            className="p-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 text-slate-400 hover:text-amber-300 transition-colors"
                                            title="Edit Pemilih"
                                          >
                                            <Edit3 className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteStudent(s)}
                                            className="p-1 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
                                            title="Hapus Pemilih dari DPT"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Pagination Bar */}
                        <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
                          <div>
                            Menampilkan <span className="font-bold text-white">{filteredStudents.length > 0 ? (currentStudentPage - 1) * studentsPerPage + 1 : 0}</span> - <span className="font-bold text-white">{Math.min(currentStudentPage * studentsPerPage, filteredStudents.length)}</span> dari <span className="font-bold text-white">{filteredStudents.length}</span> pemilih terdaftar
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              disabled={currentStudentPage <= 1}
                              onClick={() => setStudentPage(p => Math.max(1, p - 1))}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 text-slate-300 flex items-center space-x-1 transition-all"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>Prev</span>
                            </button>
                            <span className="px-2 font-mono text-white text-[11px]">
                              Hal. {currentStudentPage} / {totalStudentPages}
                            </span>
                            <button
                              type="button"
                              disabled={currentStudentPage >= totalStudentPages}
                              onClick={() => setStudentPage(p => Math.min(totalStudentPages, p + 1))}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 text-slate-300 flex items-center space-x-1 transition-all"
                            >
                              <span>Next</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUBTAB 3: PUSAT RESET & VOTING ULANG */}
                  {voterSubTab === 'reset' && (
                    <div className="space-y-4 max-w-3xl mx-auto py-1">
                      {/* Banner Header */}
                      <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/50 via-slate-900 to-amber-950/40 border border-rose-500/40 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mx-auto mb-2 text-rose-400">
                          <RotateCcw className="w-6 h-6" />
                        </div>
                        <h4 className="text-base font-bold text-white font-serif">
                          Pusat Reset Data Suara & Voting Ulang
                        </h4>
                        <p className="text-xs text-slate-300 mt-1 max-w-xl mx-auto">
                          Gunakan menu ini jika ingin memulai pemilihan ulang, melakukan gladi bersih, atau mengizinkan siswa tertentu untuk memilih kembali.
                        </p>
                      </div>

                      {/* Summary Status Bar */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                          <span className="text-slate-400">Total DPT:</span>
                          <span className="font-bold text-white font-mono">{totalDptCount} Siswa</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/20 flex items-center justify-between">
                          <span className="text-rose-400">Suara Terkumpul:</span>
                          <span className="font-bold text-rose-300 font-mono">{totalVotedCount} Suara</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                          <span className="text-slate-400">Belum Memilih:</span>
                          <span className="font-bold text-slate-300 font-mono">{totalUnvotedCount} Siswa</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-sky-950/30 border border-sky-500/20 flex items-center justify-between">
                          <span className="text-sky-400">Partisipasi:</span>
                          <span className="font-bold text-sky-300 font-mono">
                            {totalDptCount > 0 ? ((totalVotedCount / totalDptCount) * 100).toFixed(1) : 0}%
                          </span>
                        </div>
                      </div>

                      {/* Option Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Opsi 1: Reset Total Seluruh Sekolah */}
                        <div className="p-4 rounded-2xl bg-slate-900/90 border border-rose-500/30 flex flex-col justify-between space-y-4">
                          <div>
                            <div className="flex items-center space-x-2 text-rose-400 mb-2">
                              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                              <h5 className="font-bold text-xs uppercase tracking-wider">Opsi 1: Voting Ulang Total</h5>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed mb-3">
                              Mengosongkan <strong>seluruh suara masuk ({votes.length} suara)</strong> menjadi 0. Semua <strong>1.789 siswa DPT</strong> akan otomatis kembali berstatus <em>Belum Memilih</em> dan dapat memilih ulang.
                            </p>
                            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                              <p className="text-emerald-400 flex items-center gap-1 font-medium">
                                ✓ Data 1.789 DPT tetap aman & tersimpan
                              </p>
                              <p className="text-emerald-400 flex items-center gap-1 font-medium">
                                ✓ Data Paslon Calon Ketua OSIS tetap aman
                              </p>
                              <p className="text-rose-400 flex items-center gap-1 font-medium">
                                ⚠️ Kotak suara dikosongkan ke 0 suara
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2 pt-2 border-t border-slate-800">
                            {resetError && (
                              <div className="p-2 rounded-lg bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[11px] flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                                <span>{resetError}</span>
                              </div>
                            )}
                            <label className="block text-[11px] text-slate-400 font-medium">
                              Masukkan PIN Admin Konfirmasi:
                            </label>
                            <input
                              type="password"
                              placeholder="PIN Admin (Default: admin123)"
                              value={resetPinInput}
                              onChange={(e) => setResetPinInput(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-400 font-mono"
                            />
                            <button
                              type="button"
                              disabled={isResetting || !resetPinInput.trim()}
                              onClick={() => handleResetAllVotes(resetPinInput)}
                              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-lg"
                            >
                              <RotateCcw className="w-4 h-4" />
                              <span>{isResetting ? 'Mereset Suara...' : 'Reset Semua Suara (Voting Ulang)'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Opsi 2: Reset Per Siswa Tertentu */}
                        <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 flex flex-col justify-between space-y-4">
                          <div>
                            <div className="flex items-center space-x-2 text-amber-400 mb-2">
                              <Users className="w-4 h-4 flex-shrink-0" />
                              <h5 className="font-bold text-xs uppercase tracking-wider">Opsi 2: Voting Ulang Per Siswa</h5>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed mb-3">
                              Jika ada siswa yang <strong>salah memilih</strong> atau terkendala koneksi, Anda dapat mereset hak suara siswa tersebut secara individu tanpa menghapus suara siswa lainnya.
                            </p>
                            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                              <p className="text-sky-300 font-medium">Cara melakukan voting ulang per siswa:</p>
                              <p>1. Buka sub-tab <strong>Daftar Pemilih Tetap (DPT)</strong>.</p>
                              <p>2. Cari nama siswa yang bersangkutan.</p>
                              <p>3. Klik tombol reset <strong>(ikon 🔄 merah)</strong> di kolom Aksi.</p>
                              <p>4. Status siswa kembali menjadi <em>Belum Memilih</em>.</p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setVoterSubTab('dpt');
                                setStudentStatusFilter('VOTED');
                              }}
                              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold text-xs flex items-center justify-center space-x-2 transition-all"
                            >
                              <Users className="w-4 h-4" />
                              <span>Lihat Siswa yang Sudah Memilih ({votes.length})</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUBTAB 2: LOG SUARA MASUK */}
                  {voterSubTab === 'votes' && (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="w-full sm:w-72">
                          <input
                            type="text"
                            placeholder="Cari nama pemilih, kelas, atau paslon..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                          />
                        </div>

                        <div className="flex items-center space-x-2 w-full sm:w-auto">
                          <span className="text-xs text-slate-400">Filter Jurusan:</span>
                          <select
                            value={classFilter}
                            onChange={(e) => setClassFilter(e.target.value)}
                            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400"
                          >
                            <option value="ALL">Semua Kelas</option>
                            <option value="RPL">RPL (Rekayasa Perangkat Lunak)</option>
                            <option value="TKJ">TKJ (Teknik Komputer Jaringan)</option>
                            <option value="TP">TP (Teknik Pemesinan)</option>
                            <option value="TKR">TKR (Teknik Kendaraan Ringan)</option>
                            <option value="TEI">TEI (Teknik Elektronika Industri)</option>
                            <option value="DKV">DKV (Desain Komunikasi Visual)</option>
                          </select>

                          <button
                            onClick={() => exportVotesToExcel(votes, stats, settings)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                          >
                            <FileSpreadsheet className="w-4 h-4" />
                            <span>Ekspor Excel</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setVoterSubTab('reset')}
                            className="px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                            title="Reset Suara untuk Voting Ulang"
                          >
                            <RotateCcw className="w-4 h-4 text-rose-400" />
                            <span>Reset Suara</span>
                          </button>
                        </div>
                      </div>

                      {/* Voters Table */}
                      <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/60">
                        <div className="max-h-[50vh] overflow-y-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 text-slate-400 uppercase font-semibold text-[11px]">
                              <tr>
                                <th className="py-3 px-4">No.</th>
                                <th className="py-3 px-4">Waktu (WIB)</th>
                                <th className="py-3 px-4">Nama Lengkap Pemilih</th>
                                <th className="py-3 px-4">Kelas</th>
                                <th className="py-3 px-4">Pilihan Calon</th>
                                <th className="py-3 px-4">ID Suara</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60 text-slate-200">
                              {filteredVotes.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="py-8 text-center text-slate-500">
                                    Belum ada data pemilih yang sesuai.
                                  </td>
                                </tr>
                              ) : (
                                filteredVotes.map((v, idx) => (
                                  <tr key={v.id || idx} className="hover:bg-slate-800/40 transition-colors">
                                    <td className="py-3 px-4 font-mono text-slate-400">{idx + 1}</td>
                                    <td className="py-3 px-4 text-slate-400">
                                      {new Date(v.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                    </td>
                                    <td className="py-3 px-4 font-bold text-white">{v.voterName}</td>
                                    <td className="py-3 px-4">
                                      <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20 font-medium">
                                        {v.voterClass}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4">
                                      <span className="font-semibold text-amber-300">
                                        No. {v.candidateNumber} - {v.candidateName}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 font-mono text-[10px] text-slate-500">
                                      {v.id}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUBTAB 3: PUSAT RESET & VOTING ULANG */}
                  {voterSubTab === 'reset' && (
                    <div className="space-y-4 max-w-3xl mx-auto py-1">
                      {/* Banner Header */}
                      <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/50 via-slate-900 to-amber-950/40 border border-rose-500/40 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mx-auto mb-2 text-rose-400">
                          <RotateCcw className="w-6 h-6" />
                        </div>
                        <h4 className="text-base font-bold text-white font-serif">
                          Pusat Reset Data Suara & Voting Ulang
                        </h4>
                        <p className="text-xs text-slate-300 mt-1 max-w-xl mx-auto">
                          Gunakan menu ini jika ingin memulai pemilihan ulang, melakukan gladi bersih, atau mengizinkan siswa tertentu untuk memilih kembali.
                        </p>
                      </div>

                      {/* Summary Status Bar */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                          <span className="text-slate-400">Total DPT:</span>
                          <span className="font-bold text-white font-mono">{totalDptCount} Siswa</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/20 flex items-center justify-between">
                          <span className="text-rose-400">Suara Terkumpul:</span>
                          <span className="font-bold text-rose-300 font-mono">{totalVotedCount} Suara</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                          <span className="text-slate-400">Belum Memilih:</span>
                          <span className="font-bold text-slate-300 font-mono">{totalUnvotedCount} Siswa</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-sky-950/30 border border-sky-500/20 flex items-center justify-between">
                          <span className="text-sky-400">Partisipasi:</span>
                          <span className="font-bold text-sky-300 font-mono">
                            {totalDptCount > 0 ? ((totalVotedCount / totalDptCount) * 100).toFixed(1) : 0}%
                          </span>
                        </div>
                      </div>

                      {/* Option Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Opsi 1: Reset Total Seluruh Sekolah */}
                        <div className="p-4 rounded-2xl bg-slate-900/90 border border-rose-500/30 flex flex-col justify-between space-y-4">
                          <div>
                            <div className="flex items-center space-x-2 text-rose-400 mb-2">
                              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                              <h5 className="font-bold text-xs uppercase tracking-wider">Opsi 1: Voting Ulang Total</h5>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed mb-3">
                              Mengosongkan <strong>seluruh suara masuk ({votes.length} suara)</strong> menjadi 0. Semua <strong>1.789 siswa DPT</strong> akan otomatis kembali berstatus <em>Belum Memilih</em> dan dapat memilih ulang.
                            </p>
                            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                              <p className="text-emerald-400 flex items-center gap-1 font-medium">
                                ✓ Data 1.789 DPT tetap aman & tersimpan
                              </p>
                              <p className="text-emerald-400 flex items-center gap-1 font-medium">
                                ✓ Data Paslon Calon Ketua OSIS tetap aman
                              </p>
                              <p className="text-rose-400 flex items-center gap-1 font-medium">
                                ⚠️ Kotak suara dikosongkan ke 0 suara
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2 pt-2 border-t border-slate-800">
                            {resetError && (
                              <div className="p-2 rounded-lg bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[11px] flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                                <span>{resetError}</span>
                              </div>
                            )}
                            <label className="block text-[11px] text-slate-400 font-medium">
                              Masukkan PIN Admin Konfirmasi:
                            </label>
                            <input
                              type="password"
                              placeholder="PIN Admin (Default: admin123)"
                              value={resetPinInput}
                              onChange={(e) => setResetPinInput(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-400 font-mono"
                            />
                            <button
                              type="button"
                              disabled={isResetting || !resetPinInput.trim()}
                              onClick={() => handleResetAllVotes(resetPinInput)}
                              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-lg"
                            >
                              <RotateCcw className="w-4 h-4" />
                              <span>{isResetting ? 'Mereset Suara...' : 'Reset Semua Suara (Voting Ulang)'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Opsi 2: Reset Per Siswa Tertentu */}
                        <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 flex flex-col justify-between space-y-4">
                          <div>
                            <div className="flex items-center space-x-2 text-amber-400 mb-2">
                              <Users className="w-4 h-4 flex-shrink-0" />
                              <h5 className="font-bold text-xs uppercase tracking-wider">Opsi 2: Voting Ulang Per Siswa</h5>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed mb-3">
                              Jika ada siswa yang <strong>salah memilih</strong> atau terkendala koneksi, Anda dapat mereset hak suara siswa tersebut secara individu tanpa menghapus suara siswa lainnya.
                            </p>
                            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                              <p className="text-sky-300 font-medium">Cara melakukan voting ulang per siswa:</p>
                              <p>1. Buka sub-tab <strong>Daftar Pemilih Tetap (DPT)</strong>.</p>
                              <p>2. Cari nama siswa yang bersangkutan.</p>
                              <p>3. Klik tombol reset <strong>(ikon 🔄 merah)</strong> di kolom Aksi.</p>
                              <p>4. Status siswa kembali menjadi <em>Belum Memilih</em>.</p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setVoterSubTab('dpt');
                                setStudentStatusFilter('VOTED');
                              }}
                              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold text-xs flex items-center justify-center space-x-2 transition-all"
                            >
                              <Users className="w-4 h-4" />
                              <span>Lihat Siswa yang Sudah Memilih ({votes.length})</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ================= TAB 4: EKSPOR LAPORAN (EXCEL & WORD) ================= */}
              {activeTab === 'export' && (
                <div className="space-y-6 max-w-3xl mx-auto">
                  <div className="text-center mb-6">
                    <h4 className="text-lg font-bold text-white font-serif">
                      Ekspor Laporan Resmi Pemilos SMKN 1 Magelang
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Unduh rekapitulasi penghitungan suara dalam format dokumen standar resmi Microsoft Excel dan Microsoft Word
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* EXCEL EXPORT CARD */}
                    <div className="glass-panel rounded-3xl p-6 border border-emerald-500/30 shadow-xl flex flex-col justify-between hover:border-emerald-500/60 transition-all">
                      <div>
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mb-4 shadow">
                          <FileSpreadsheet className="w-6 h-6" />
                        </div>
                        <h5 className="font-bold text-white text-base mb-1">
                          Ekspor Excel (.xlsx)
                        </h5>
                        <p className="text-xs text-slate-300 leading-relaxed mb-4">
                          Menghasilkan data tabular lengkap yang siap diolah:
                        </p>
                        <ul className="text-xs text-slate-400 space-y-1.5 mb-6">
                          <li className="flex items-center space-x-2">
                            <span className="text-emerald-400 font-bold">✓</span>
                            <span>Daftar lengkap <strong>Nama Pemilih</strong> dan <strong>Kelas</strong></span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="text-emerald-400 font-bold">✓</span>
                            <span>Data <strong>Kandidat yang Dipilih</strong> setiap siswa</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="text-emerald-400 font-bold">✓</span>
                            <span>Sheet Ringkasan Statistik & Perolehan Suara</span>
                          </li>
                        </ul>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <a
                          href="/api/export/excel"
                          download
                          className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center space-x-2 text-center"
                        >
                          <Download className="w-4 h-4" />
                          <span>Unduh Excel (.xlsx)</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => exportVotesToExcel(votes, stats, settings)}
                          className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold text-xs transition-all"
                          title="Generate Langsung di Browser"
                        >
                          Browser Mode
                        </button>
                      </div>
                    </div>

                    {/* WORD EXPORT CARD */}
                    <div className="glass-panel rounded-3xl p-6 border border-sky-500/30 shadow-xl flex flex-col justify-between hover:border-sky-500/60 transition-all">
                      <div>
                        <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/40 text-sky-400 flex items-center justify-center mb-4 shadow">
                          <FileText className="w-6 h-6" />
                        </div>
                        <h5 className="font-bold text-white text-base mb-1">
                          Ekspor Word (.docx)
                        </h5>
                        <p className="text-xs text-slate-300 leading-relaxed mb-4">
                          Dokumen resmi Berita Acara & Laporan Penghitungan Suara yang mewah, elegan, dan akademis:
                        </p>
                        <ul className="text-xs text-slate-400 space-y-1.5 mb-6">
                          <li className="flex items-center space-x-2">
                            <span className="text-sky-400 font-bold">✓</span>
                            <span>Kop Resmi SMK Negeri 1 Magelang</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="text-sky-400 font-bold">✓</span>
                            <span><strong>Diagram Visual Interaktif</strong> & Diagram Batang Suara</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="text-sky-400 font-bold">✓</span>
                            <span>Kata-kata <strong>Ringkas, Padat & Jelas</strong></span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="text-sky-400 font-bold">✓</span>
                            <span>Ringkasan Eksekutif & Penetapan Ketua OSIS Terpilih</span>
                          </li>
                          <li className="flex items-center space-x-2">
                            <span className="text-sky-400 font-bold">✓</span>
                            <span>Lembar Pengesahan Tanda Tangan KPU & Kepala Sekolah</span>
                          </li>
                        </ul>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <a
                          href="/api/export/word"
                          download
                          className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center space-x-2 text-center"
                        >
                          <Download className="w-4 h-4" />
                          <span>Unduh Word (.docx)</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => exportReportToWord(votes, stats, settings)}
                          className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold text-xs transition-all"
                          title="Generate Langsung di Browser"
                        >
                          Browser Mode
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= TAB 5: PENGATURAN & KATA MUTIARA ================= */}
              {activeTab === 'settings' && (
                <div className="max-w-2xl mx-auto space-y-6">
                  <form onSubmit={handleSaveSettings} className="space-y-5">
                    {/* EDIT KATA-KATA MUTIARA & DURASI HITUNG MUNDUR */}
                    <div className="p-5 rounded-2xl bg-slate-900/80 border border-amber-500/30 space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-amber-300 mb-1.5 uppercase tracking-wider flex items-center space-x-1.5">
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Kata-kata Mutiara / Pesan Sukses Pemilos</span>
                        </label>
                        <p className="text-[11px] text-slate-400 mb-2.5">
                          Pesan apresiasi ini akan langsung muncul kepada siswa tepat setelah mereka berhasil memilih di bilik suara:
                        </p>
                        <textarea
                          rows="3"
                          value={quoteInput}
                          onChange={(e) => setQuoteInput(e.target.value)}
                          className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                        />
                      </div>

                      {/* FITUR DURASI HITUNG MUNDUR KATA-KATA MUTIARA */}
                      <div className="pt-3 border-t border-slate-800">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                          <div>
                            <label className="block text-xs font-bold text-sky-300 mb-0.5 flex items-center space-x-1.5">
                              <Clock className="w-3.5 h-3.5 text-sky-400" />
                              <span>Durasi Tampilan Kata-Kata Mutiara (Detik)</span>
                            </label>
                            <p className="text-[11px] text-slate-400">
                              Lama waktu tampil sebelum otomatis kembali ke halaman awal untuk pemilih berikutnya.
                            </p>
                          </div>

                          <div className="flex items-center space-x-2 w-full sm:w-auto">
                            <input
                              type="number"
                              min="1"
                              max="30"
                              value={quoteDurationInput}
                              onChange={(e) => setQuoteDurationInput(e.target.value)}
                              className="w-20 p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-center text-sm font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                            />
                            <span className="text-xs text-slate-300 font-semibold">Detik</span>
                          </div>
                        </div>

                        {/* Quick preset buttons */}
                        <div className="flex items-center space-x-2 mt-2.5">
                          <span className="text-[10px] text-slate-500 font-medium">Pilihan Cepat:</span>
                          {[2, 3, 5, 7, 10].map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => setQuoteDurationInput(sec)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${parseInt(quoteDurationInput, 10) === sec
                                ? 'bg-amber-500 text-slate-950 shadow-sm'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                }`}
                            >
                              {sec} Detik
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* TOTAL DPT PEMILIH */}
                    <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-700/80 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Total DPT (Daftar Pemilih Tetap)
                        </label>
                        <input
                          type="number"
                          value={dptInput}
                          onChange={(e) => setDptInput(e.target.value)}
                          className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                        />
                        <span className="text-[10px] text-slate-500">
                          Digunakan untuk menghitung jumlah yang tidak memilih
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Ganti PIN Admin (Opsional)
                        </label>
                        <input
                          type="password"
                          value={newPinInput}
                          onChange={(e) => setNewPinInput(e.target.value)}
                          placeholder="Kosongkan jika tidak ingin ganti"
                          className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                        />
                      </div>
                    </div>

                    {/* SAKELAR BUKA/TUTUP PEMILOS */}
                    <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-between">
                      <div>
                        <h6 className="text-xs font-bold text-white">
                          Status Bilik Suara Elektronik
                        </h6>
                        <p className="text-[11px] text-slate-400">
                          {votingOpenInput
                            ? 'Siswa dapat membuka bilik dan memilih kandidat'
                            : 'Pemilihan dikunci, formulir bilik suara ditutup sementara'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVotingOpenInput(!votingOpenInput)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${votingOpenInput
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-rose-600 hover:bg-rose-500 text-white'
                          }`}
                      >
                        {votingOpenInput ? 'Bilik Dibuka (Aktif)' : 'Bilik Ditutup (Kunci)'}
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-all shadow-glow-gold"
                    >
                      Simpan Seluruh Pengaturan
                    </button>
                  </form>

                  {/* RESET DATA SECTION */}
                  <div className="pt-6 border-t border-slate-800">
                    <div className="p-5 rounded-2xl bg-rose-950/20 border border-rose-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <h6 className="text-xs font-bold text-rose-300 flex items-center space-x-1.5">
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                          <span>Reset Seluruh Data Suara</span>
                        </h6>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Tindakan ini akan mengosongkan seluruh riwayat suara yang sudah masuk (0 suara).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('PERINGATAN: Apakah Anda yakin ingin MENGHAPUS SEMUA DATA SUARA? Tindakan ini tidak dapat dibatalkan!')) {
                            const pin = prompt('Masukkan PIN Admin untuk konfirmasi reset:');
                            if (pin) onResetVotes(pin);
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold flex items-center space-x-1.5 transition-all shadow"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Reset Suara</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

      </div>

      {/* ================= MODAL TAMBAH / EDIT CALON KETUA OSIS ================= */}
      {isCandidateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg glass-panel rounded-3xl p-6 border border-amber-500/50 shadow-2xl max-h-[92vh] overflow-y-auto">

            <div className="flex items-center justify-between pb-3 border-b border-slate-700/60 mb-4">
              <h4 className="font-bold text-white text-base font-serif flex items-center space-x-2">
                <Award className="w-5 h-5 text-amber-400" />
                <span>{editingCandidate ? `Edit Calon No. ${editingCandidate.number}` : 'Tambah Calon Ketua OSIS Baru'}</span>
              </h4>
              <button
                onClick={() => setIsCandidateModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitCandidate} className="space-y-4">

              {/* Nama Calon (Hanya 1 Nama) */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Nama Lengkap Calon Ketua OSIS <span className="text-amber-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={candidateForm.name}
                  onChange={(e) => setCandidateForm({ ...candidateForm, name: e.target.value })}
                  placeholder="Contoh: Muhammad Arya Pratama"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-semibold"
                />
              </div>

              {/* Kelas Calon */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Kelas / Konsentrasi Keahlian
                </label>
                <input
                  type="text"
                  value={candidateForm.className}
                  onChange={(e) => setCandidateForm({ ...candidateForm, className: e.target.value })}
                  placeholder="Contoh: XI Rekayasa Perangkat Lunak 1"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Motto */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Motto / Slogan Calon
                </label>
                <input
                  type="text"
                  value={candidateForm.motto}
                  onChange={(e) => setCandidateForm({ ...candidateForm, motto: e.target.value })}
                  placeholder="Contoh: Inovatif, Berkarakter, Bersinergi untuk SKANISA Juara"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Visi */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Visi Calon
                </label>
                <textarea
                  rows="2"
                  value={candidateForm.vision}
                  onChange={(e) => setCandidateForm({ ...candidateForm, vision: e.target.value })}
                  placeholder="Tuliskan visi kepemimpinan calon..."
                  className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Misi */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Misi & Program Kerja (Satu baris per poin misi)
                </label>
                <textarea
                  rows="3"
                  value={candidateForm.mission}
                  onChange={(e) => setCandidateForm({ ...candidateForm, mission: e.target.value })}
                  placeholder="Poin misi 1&#10;Poin misi 2&#10;Poin misi 3"
                  className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>

              {/* Foto Calon: Pilih Avatar atau Upload */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 flex items-center justify-between">
                  <span>Foto / Avatar Calon</span>
                  <label className="cursor-pointer text-amber-400 hover:text-amber-300 text-[11px] font-bold flex items-center space-x-1">
                    <Upload className="w-3 h-3" />
                    <span>Upload Foto Sendiri</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                </label>

                <div className="grid grid-cols-4 gap-2 mb-2">
                  {presetPhotos.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCandidateForm({ ...candidateForm, photo: p.url })}
                      className={`p-1.5 rounded-xl border flex flex-col items-center justify-center transition-all ${candidateForm.photo === p.url
                        ? 'border-amber-400 bg-amber-500/20 shadow-glow-gold'
                        : 'border-slate-700 bg-slate-900/60 hover:border-slate-500'
                        }`}
                    >
                      <div className="w-10 h-12 overflow-hidden rounded-lg bg-slate-800 mb-1">
                        <img src={p.url} alt={p.label} className="w-full h-full object-contain" />
                      </div>
                      <span className="text-[9px] text-slate-300 truncate w-full text-center">Avatar {idx + 1}</span>
                    </button>
                  ))}
                </div>

                {/* Preview current selected photo */}
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center space-x-3">
                  <div className="w-10 h-12 rounded-lg bg-slate-800 overflow-hidden flex-shrink-0">
                    <img src={candidateForm.photo} alt="Preview" className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-slate-400">File Foto Aktif:</p>
                    <p className="text-xs text-amber-300 font-mono truncate">{candidateForm.photo}</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCandidateModalOpen(false)}
                  className="w-1/2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold uppercase tracking-wider transition-all shadow-glow-gold"
                >
                  {editingCandidate ? 'Simpan Perubahan' : 'Tambahkan Calon'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ================= MODAL TAMBAH / EDIT PEMILIH DPT ================= */}
      {isStudentModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md glass-panel rounded-3xl border border-amber-500/40 shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                  <Users className="w-4 h-4 text-amber-400" />
                </div>
                <h4 className="font-bold text-white text-base">
                  {editingStudent ? 'Edit Data Pemilih DPT' : 'Tambah Pemilih Baru ke DPT'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsStudentModalOpen(false)}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-4 mt-4 text-xs">
              {studentErrorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{studentErrorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Nama Lengkap Siswa <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: AHMAD FAUZAN"
                  value={studentForm.name}
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Kelas <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="classList"
                  placeholder="Contoh: X TKP atau pilih dari daftar"
                  value={studentForm.className}
                  onChange={(e) => setStudentForm({ ...studentForm, className: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
                <datalist id="classList">
                  {ALL_CLASS_OPTIONS.map(c => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  NIS (Nomor Induk Siswa) <span className="text-slate-500 font-normal">(Opsional)</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: 2626122"
                  value={studentForm.nis}
                  onChange={(e) => setStudentForm({ ...studentForm, nis: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>

              <div className="flex items-center space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsStudentModalOpen(false)}
                  className="w-1/2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingStudent}
                  className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 text-slate-950 text-xs font-extrabold uppercase tracking-wider transition-all shadow-glow-gold"
                >
                  {isSavingStudent ? 'Menyimpan...' : (editingStudent ? 'Simpan Perubahan' : 'Tambahkan ke DPT')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
