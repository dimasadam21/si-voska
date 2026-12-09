import React, { useState, useEffect, useRef } from 'react';
import {
  X, LogOut, KeyRound, BarChart3, Users, FileSpreadsheet, FileText,
  Settings as SettingsIcon, Download, RefreshCw, AlertTriangle,
  CheckCircle, PlusCircle, Trash2, Edit3, Shield, UserX, Award,
  Plus, Upload, Image as ImageIcon, Clock, Search, UserPlus,
  ChevronLeft, ChevronRight, UserCheck, RotateCcw, ZoomIn, ZoomOut, Crop, Sparkles, Camera, Eye, Lock, Activity,
  Maximize2, Minimize2, ArrowLeft, ArrowRight, ArrowUp, ArrowDown
} from 'lucide-react';
import {
  isVectorAvatar,
  isPreCroppedPhoto,
  getCandidatePhotoImgClass,
  computePortraitDrawRect,
  renderCroppedPortraitBlob,
  generateEnhancedPreviewUrl,
  markCroppedUrl
} from '../utils/photoUtils';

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
  mpkCandidates = [],
  stats,
  votes = [],
  students = [],
  localVotedKeys = [],
  onUpdateSettings,
  onAddCandidate,
  onUpdateCandidate,
  onDeleteCandidate,
  onResetVotes,
  onSeedVotes,
  onRefreshData,
  onClearLocalVotes,
  onClearSingleLocalVote,
  onStudentsSync,
  isServerless = false
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState('quickcount'); // 'quickcount' (Live Report DPT) | 'results' (Locked Vote Tallies) | 'candidates' | 'voters' | 'export' | 'settings'
  const [liveFeedSearch, setLiveFeedSearch] = useState('');
  const [liveFeedClassFilter, setLiveFeedClassFilter] = useState('ALL');
  const [isLiveFullscreen, setIsLiveFullscreen] = useState(false);
  const [liveNowMs, setLiveNowMs] = useState(() => Date.now());
  const [isResultsUnlocked, setIsResultsUnlocked] = useState(false);
  const [resultsPinInput, setResultsPinInput] = useState('');
  const [resultsPinError, setResultsPinError] = useState('');
  const [isUnlockingResults, setIsUnlockingResults] = useState(false);
  const [pendingExportAction, setPendingExportAction] = useState(null); // { kind: 'server-excel' | 'server-word' | 'browser-excel' | 'browser-word', label: string }
  const [exportPinInput, setExportPinInput] = useState('');
  const [exportPinError, setExportPinError] = useState('');
  const [isVerifyingExport, setIsVerifyingExport] = useState(false);

  // Settings form state
  const [quoteInput, setQuoteInput] = useState(settings?.quote || '');
  const [quoteDurationInput, setQuoteDurationInput] = useState(settings?.quoteDuration || 3);
  const [dptInput, setDptInput] = useState(settings?.totalDpt || 1927);
  const [electionTitleInput, setElectionTitleInput] = useState(settings?.electionTitle || '');
  const [votingOpenInput, setVotingOpenInput] = useState(settings?.votingOpen ?? true);
  const [singleVoteOnlyInput, setSingleVoteOnlyInput] = useState(settings?.singleVoteOnly ?? true);
  const [newPinInput, setNewPinInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState({ type: '', text: '' });

  // Sub-tab for Voters tab: 'dpt' (Daftar Pemilih Tetap) or 'votes' (Log Suara Masuk)
  const [voterSubTab, setVoterSubTab] = useState('dpt');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('ALL');
  const [studentStatusFilter, setStudentStatusFilter] = useState('ALL'); // 'ALL' | 'VOTED' | 'NOT_VOTED'
  const [studentPage, setStudentPage] = useState(1);
  const studentsPerPage = 50;
  const [isImportingDpt, setIsImportingDpt] = useState(false);
  const [dptImportMode, setDptImportMode] = useState('merge'); // 'merge' | 'replace'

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

  // Candidate Create/Edit Modal State (supports OSIS & MPK)
  const [candidateSubTab, setCandidateSubTab] = useState('osis'); // 'osis' | 'mpk'
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState(null); // null = Add, object = Edit
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoNotice, setPhotoNotice] = useState('');
  const [rawCropSource, setRawCropSource] = useState('');
  const [cropZoom, setCropZoom] = useState(1.28);
  const [cropOffsetX, setCropOffsetX] = useState(50);
  const [cropOffsetY, setCropOffsetY] = useState(20);
  const [isCropActive, setIsCropActive] = useState(false);
  const [aiEnhanceEnabled, setAiEnhanceEnabled] = useState(true);
  const [aiMode, setAiMode] = useState('natural'); // 'natural' | 'pro'
  const [enhancedPreviewSource, setEnhancedPreviewSource] = useState('');
  const [isEnhancingPreview, setIsEnhancingPreview] = useState(false);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [photoDirty, setPhotoDirty] = useState(false);
  const [previewImgSize, setPreviewImgSize] = useState(null); // { width, height }
  const [lightboxImgSize, setLightboxImgSize] = useState(null); // { width, height }
  const [viewingPhotoModal, setViewingPhotoModal] = useState(null); // { src, title, subtitle, badge, isCustomCrop, offsetX, offsetY, zoom }
  const dragPanRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    if (!isOpen || !isCropActive || !rawCropSource || !aiEnhanceEnabled) {
      setEnhancedPreviewSource('');
      setIsEnhancingPreview(false);
      return undefined;
    }
    setIsEnhancingPreview(true);
    generateEnhancedPreviewUrl(rawCropSource, aiMode)
      .then((url) => {
        if (!cancelled) {
          setEnhancedPreviewSource(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEnhancedPreviewSource('');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsEnhancingPreview(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, isCropActive, rawCropSource, aiEnhanceEnabled, aiMode]);

  useEffect(() => {
    if (!isOpen || !isAuthenticated || activeTab !== 'quickcount') return undefined;
    setLiveNowMs(Date.now());
    const timer = setInterval(() => {
      setLiveNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, isAuthenticated, activeTab]);
  const [candidateForm, setCandidateForm] = useState({
    name: '',
    className: '',
    photo: '/assets/images/candidate-1.svg',
    color: '#0284c7'
  });

  const presetPhotos = [
    { label: 'Siswa Putra 1 (Jas Biru)', url: '/assets/images/candidate-1.svg' },
    { label: 'Siswa Putri Hijab (Jas Navy)', url: '/assets/images/candidate-2.svg' },
    { label: 'Siswa Putra 2 (Jas Hijau)', url: '/assets/images/candidate-3.svg' },
    { label: 'Siswa Putri 2 (Jas Ungu)', url: '/assets/images/candidate-4.svg' }
  ];

  const presetMpkPhotos = [
    { label: 'MPK 1 (Putra Kacamata)', url: '/assets/images/mpk-1.svg' },
    { label: 'MPK 2 (Putri Hijab)', url: '/assets/images/mpk-2.svg' },
    { label: 'MPK 3 (Putra)', url: '/assets/images/mpk-3.svg' },
    { label: 'MPK 4 (Putri Hijab Gold)', url: '/assets/images/mpk-4.svg' },
    { label: 'MPK 5 (Putra Ungu)', url: '/assets/images/mpk-5.svg' },
    { label: 'MPK 6 (Putri Cyan)', url: '/assets/images/mpk-6.svg' }
  ];

  const activeCandidateList = candidateSubTab === 'mpk' ? mpkCandidates : candidates;
  const activeCandidateLabel = candidateSubTab === 'mpk' ? 'Calon Ketua MPK' : 'Calon Ketua OSIS';

  if (!isOpen) return null;

  const showFeedback = (text, type = 'success') => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg({ type: '', text: '' }), 3500);
  };

  // Shared Admin password / PIN verification helper (reused by Login, Results Gate, and Protected Report Downloads)
  const verifyAdminPassword = async (candidatePin) => {
    const enteredPin = String(candidatePin || '').trim();
    if (!enteredPin) {
      return { ok: false, error: 'Masukkan Password / PIN Admin terlebih dahulu.' };
    }

    let localCustomPin = '';
    try {
      localCustomPin = localStorage.getItem('si_voska_admin_pin') || '';
    } catch { }

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: enteredPin })
      });
      const data = await res.json();

      if (data.success) {
        if (data.isServerless && localCustomPin && enteredPin !== localCustomPin) {
          return { ok: false, error: 'Password / PIN Admin salah. Gunakan kata sandi baru yang telah disimpan.' };
        }
        return { ok: true, verifiedPin: enteredPin };
      }
      if (data.isServerless && localCustomPin && enteredPin === localCustomPin) {
        await onUpdateSettings({ newPin: localCustomPin });
        return { ok: true, verifiedPin: enteredPin };
      }
      return { ok: false, error: 'Password / PIN Admin salah. Silakan coba lagi.' };
    } catch {
      const fallbackPin = localCustomPin || settings?.adminPin || 'qulyani';
      if (enteredPin === fallbackPin) {
        return { ok: true, verifiedPin: enteredPin };
      }
      return { ok: false, error: 'Password / PIN Admin salah. Silakan coba lagi.' };
    }
  };

  // Handle PIN verification against backend (with localStorage sync for Vercel serverless)
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setPinError('');

    try {
      const check = await verifyAdminPassword(pinInput);
      if (check.ok) {
        setIsAuthenticated(true);
        setIsResultsUnlocked(false);
        setPinError('');
        setPinInput('');
        setQuoteInput(settings?.quote || '');
        setQuoteDurationInput(settings?.quoteDuration || 3);
        setDptInput(settings?.totalDpt || 1927);
        setElectionTitleInput(settings?.electionTitle || '');
        setVotingOpenInput(settings?.votingOpen ?? true);
        setSingleVoteOnlyInput(settings?.singleVoteOnly ?? true);
      } else {
        setPinError(check.error);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Unlock secret vote tally view using Admin Password
  const handleUnlockResults = async (e) => {
    e.preventDefault();
    setIsUnlockingResults(true);
    setResultsPinError('');
    try {
      const check = await verifyAdminPassword(resultsPinInput);
      if (check.ok) {
        setIsResultsUnlocked(true);
        setResultsPinInput('');
        setResultsPinError('');
      } else {
        setResultsPinError(check.error);
      }
    } finally {
      setIsUnlockingResults(false);
    }
  };

  const handleCloseAdminPanel = () => {
    setIsLiveFullscreen(false);
    setIsResultsUnlocked(false);
    setResultsPinInput('');
    setResultsPinError('');
    setPendingExportAction(null);
    setExportPinInput('');
    setExportPinError('');
    onClose();
  };

  // Handle saving general settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const trimmedPin = newPinInput.trim();
    await onUpdateSettings({
      quote: quoteInput,
      quoteDuration: parseInt(quoteDurationInput, 10) || 3,
      totalDpt: parseInt(dptInput, 10),
      electionTitle: electionTitleInput,
      votingOpen: votingOpenInput,
      singleVoteOnly: singleVoteOnlyInput,
      newPin: trimmedPin || undefined
    });
    setNewPinInput('');
    showFeedback(
      trimmedPin
        ? 'Pengaturan & Kata Sandi / PIN Admin baru berhasil disimpan!'
        : 'Pengaturan berhasil diperbarui!'
    );
  };

  // Open candidate modal for creating new candidate
  const handleOpenAddCandidate = (targetType = candidateSubTab) => {
    setCandidateSubTab(targetType);
    setEditingCandidate(null);
    setPhotoNotice('');
    setRawCropSource('');
    setEnhancedPreviewSource('');
    setIsCropActive(false);
    setPhotoDirty(false);
    setCompareOriginal(false);
    setAiEnhanceEnabled(true);
    setAiMode('natural');
    setCropZoom(1.28);
    setCropOffsetX(50);
    setCropOffsetY(20);
    const list = targetType === 'mpk' ? mpkCandidates : candidates;
    const presets = targetType === 'mpk' ? presetMpkPhotos : presetPhotos;
    setCandidateForm({
      name: '',
      className: '',
      photo: presets[list.length % presets.length].url,
      color: targetType === 'mpk' ? '#0284c7' : '#f59e0b'
    });
    setIsCandidateModalOpen(true);
  };

  // Open candidate modal for editing
  const handleOpenEditCandidate = (c, targetType = candidateSubTab) => {
    setCandidateSubTab(targetType);
    setEditingCandidate(c);
    setPhotoNotice('');
    const currentPhoto = c.photo || (targetType === 'mpk' ? '/assets/images/mpk-1.svg' : '/assets/images/candidate-1.svg');
    const isRealPhoto = !isVectorAvatar(currentPhoto);
    const cleanSource = isRealPhoto ? currentPhoto.replace(/#cropped=1$/, '') : '';
    setRawCropSource(cleanSource);
    setPreviewImgSize(null);
    setEnhancedPreviewSource('');
    setIsCropActive(isRealPhoto);
    setPhotoDirty(false);
    setCompareOriginal(false);
    setAiEnhanceEnabled(true);
    setAiMode('natural');
    setCropZoom(isPreCroppedPhoto(currentPhoto) ? 1.0 : 1.28);
    setCropOffsetX(50);
    setCropOffsetY(isPreCroppedPhoto(currentPhoto) ? 50 : 20);
    setCandidateForm({
      name: c.name,
      className: c.className,
      photo: currentPhoto,
      color: c.color || '#0284c7'
    });
    setIsCandidateModalOpen(true);
  };

  // Upload cropped + Sony Alpha AI enhanced portrait blob to server with clean dataUrl fallback
  const uploadPortraitImage = async (sourceUrl, zoom, offsetX, offsetY, enhance, mode) => {
    const { blob, dataUrl } = await renderCroppedPortraitBlob(sourceUrl, {
      zoom,
      offsetX,
      offsetY,
      aiEnhance: enhance,
      aiMode: mode
    });
    try {
      if (blob) {
        const formData = new FormData();
        formData.append('photo', blob, 'candidate-portrait.webp');
        const res = await fetch('/api/upload-photo', {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.success && data.fileUrl) {
          return markCroppedUrl(data.fileUrl);
        }
      }
    } catch (err) {
      console.warn('Upload fallback to local compressed portrait:', err);
    }
    return dataUrl;
  };

  // Process and upload edited photo explicitly before saving
  const handleApplyAndUploadEditedPhoto = async () => {
    if (!rawCropSource) return;
    setIsUploadingPhoto(true);
    try {
      const uploadedUrl = await uploadPortraitImage(
        rawCropSource,
        cropZoom,
        cropOffsetX,
        cropOffsetY,
        aiEnhanceEnabled,
        aiMode
      );
      setCandidateForm(prev => ({ ...prev, photo: uploadedUrl }));
      setRawCropSource(uploadedUrl.replace(/#cropped=1$/, ''));
      setEnhancedPreviewSource('');
      setCropZoom(1.0);
      setCropOffsetX(50);
      setCropOffsetY(50);
      setPhotoDirty(false);
      setCompareOriginal(false);
      setPhotoNotice(
        `Foto hasil Crop & ${aiEnhanceEnabled ? 'AI Sony Alpha ' : ''}berhasil diunggah! Klik "${editingCandidate ? 'Simpan Perubahan' : 'Tambahkan Calon'}" di bawah.`
      );
    } catch (err) {
      console.warn('Apply crop upload error:', err);
      alert('Gagal memproses & mengunggah foto.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Submit candidate form (Add or Edit)
  const handleSubmitCandidate = async (e) => {
    e.preventDefault();
    if (!candidateForm.name.trim()) {
      alert(`Nama ${activeCandidateLabel} wajib diisi!`);
      return;
    }

    let finalPhoto = candidateForm.photo;
    if (isCropActive && rawCropSource && photoDirty) {
      setIsUploadingPhoto(true);
      try {
        finalPhoto = await uploadPortraitImage(
          rawCropSource,
          cropZoom,
          cropOffsetX,
          cropOffsetY,
          aiEnhanceEnabled,
          aiMode
        );
      } catch (err) {
        console.warn('Crop/AI render fallback:', err);
      } finally {
        setIsUploadingPhoto(false);
      }
    }

    const payload = {
      name: candidateForm.name.trim(),
      className: candidateForm.className.trim() || 'XI SMKN 1 Magelang',
      photo: finalPhoto,
      color: candidateForm.color
    };

    if (editingCandidate) {
      const res = await onUpdateCandidate(editingCandidate.id, payload, candidateSubTab);
      if (res?.success) {
        showFeedback(res.message || 'Data calon berhasil diperbarui');
        setIsCandidateModalOpen(false);
      } else {
        alert(res?.message || 'Gagal memperbarui calon');
      }
    } else {
      const res = await onAddCandidate(payload, candidateSubTab);
      if (res?.success) {
        showFeedback(res.message || `${activeCandidateLabel} baru berhasil ditambahkan`);
        setIsCandidateModalOpen(false);
      } else {
        alert(res?.message || 'Gagal menambahkan calon');
      }
    }
  };

  // Delete candidate
  const handleDeleteCandidateClick = async (c, targetType = candidateSubTab) => {
    const list = targetType === 'mpk' ? mpkCandidates : candidates;
    const label = targetType === 'mpk' ? 'calon ketua MPK' : 'calon ketua OSIS';
    if (list.length <= 1) {
      alert(`Minimal harus ada 1 ${label} dalam sistem.`);
      return;
    }

    if (window.confirm(`Apakah Anda yakin ingin MENGHAPUS ${label} No. ${c.number} (${c.name})?`)) {
      const res = await onDeleteCandidate(c.id, targetType);
      if (res?.success) {
        showFeedback(res.message || 'Calon berhasil dihapus');
      } else {
        alert(res?.message || 'Gagal menghapus calon');
      }
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setIsUploadingPhoto(true);
    setPhotoNotice('');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setRawCropSource(dataUrl);
      setPreviewImgSize(null);
      setEnhancedPreviewSource('');
      setCropZoom(1.28);
      setCropOffsetX(50);
      setCropOffsetY(20);
      setAiEnhanceEnabled(true);
      setCompareOriginal(false);
      setIsCropActive(true);
      setPhotoDirty(true);
      setCandidateForm(prev => ({ ...prev, photo: dataUrl }));
      setPhotoNotice('Foto siap di-edit sebelum diunggah: atur Crop, Perbesar (Zoom), dan AI Sony Alpha lalu klik "Upload & Terapkan" atau "Simpan Perubahan".');
      setIsUploadingPhoto(false);
    };
    reader.onerror = () => {
      setIsUploadingPhoto(false);
      alert('Terjadi kesalahan saat membaca file foto.');
    };
    reader.readAsDataURL(file);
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
        if (data.isServerless && onStudentsSync) {
          const nextStudents = editingStudent
            ? students.map(s => (String(s.id) === String(editingStudent.id) ? data.student : s))
            : [...students, data.student];
          onStudentsSync(nextStudents, nextStudents.length, true);
        }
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
        if (data.isServerless && onStudentsSync) {
          const nextStudents = students.filter(s => String(s.id) !== String(student.id));
          onStudentsSync(nextStudents, nextStudents.length, true);
        }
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
        if (onClearLocalVotes) onClearLocalVotes();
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
        if (onClearSingleLocalVote) onClearSingleLocalVote(student);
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
  const votedKeySet = new Set([
    ...votes.map(v => `${v.voterName.trim().toLowerCase()}__${v.voterClass.trim().toLowerCase()}`),
    ...(localVotedKeys || [])
  ]);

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
      else if (studentClassFilter === 'GRADE_GURU') matchClass = /guru|staff|karyawan|pendidik|pustakawan|pengadministrasi|operator|penata/i.test(s.className);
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
  const totalDptCount = students.length || settings?.totalDpt || 1927;
  const totalVotedCount = votes.length;
  const totalUnvotedCount = Math.max(0, totalDptCount - totalVotedCount);

  const handleExportExcel = async () => {
    const { exportVotesToExcel } = await import('../utils/exportUtils');
    exportVotesToExcel(votes, stats, settings);
  };

  const handleExportWord = async () => {
    const { exportReportToWord } = await import('../utils/exportUtils');
    await exportReportToWord(votes, stats, settings);
  };

  const dynamicClassOptions = Array.from(
    new Set([
      ...ALL_CLASS_OPTIONS,
      ...(students || []).map(s => String(s.className || '').trim()).filter(Boolean)
    ])
  ).sort((a, b) => a.localeCompare(b, 'id'));

  const handleExportDptPerClass = async () => {
    const { exportDptToExcel } = await import('../utils/exportUtils');
    const isSpecific = studentClassFilter && studentClassFilter !== 'ALL';
    const exportedCount = exportDptToExcel(students, votedKeySet, {
      mode: isSpecific ? 'single_class' : 'per_class',
      targetClass: studentClassFilter
    });
    showFeedback(
      isSpecific
        ? `Berhasil mengekspor ${exportedCount} siswa kelas "${studentClassFilter.replace('GRADE_', 'Tingkat ')}" ke Excel!`
        : `Berhasil mengekspor ${exportedCount} siswa DPT (terpisah otomatis per kelas) ke Excel!`
    );
  };

  const handleExportAllPerClassSheets = async () => {
    const { exportDptToExcel } = await import('../utils/exportUtils');
    const exportedCount = exportDptToExcel(students, votedKeySet, {
      mode: 'per_class',
      targetClass: 'ALL'
    });
    showFeedback(`Berhasil mengekspor ${exportedCount} siswa DPT ke file Excel multi-sheet per kelas!`);
  };

  const handleDownloadDptTemplate = async () => {
    const { downloadDptTemplateExcel } = await import('../utils/exportUtils');
    downloadDptTemplateExcel();
    showFeedback('Template Impor DPT (.xlsx) berhasil diunduh.');
  };

  const handleImportDptExcel = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (dptImportMode === 'replace') {
      if (!window.confirm('Mode GANTI SEMUA akan mengganti seluruh daftar DPT saat ini dengan isi file Excel baru. Lanjutkan?')) {
        return;
      }
    }

    setIsImportingDpt(true);
    try {
      const { parseDptExcelFile } = await import('../utils/exportUtils');
      const parsedStudents = await parseDptExcelFile(file);
      if (!parsedStudents || parsedStudents.length === 0) {
        alert('Tidak ditemukan data siswa yang valid di file Excel. Pastikan ada kolom "Nama" dan "Kelas" (atau nama sheet sesuai nama kelas).');
        return;
      }

      const res = await fetch('/api/students/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students: parsedStudents, mode: dptImportMode })
      });
      const data = await res.json();
      if (data.success) {
        if (onStudentsSync) {
          onStudentsSync(data.students, data.totalDpt, data.isServerless);
        } else if (onRefreshData) {
          onRefreshData();
        }
        setStudentPage(1);
        showFeedback(data.message || `Berhasil mengimpor ${parsedStudents.length} data siswa!`);
      } else {
        alert(data.message || 'Gagal mengimpor data DPT dari Excel.');
      }
    } catch (err) {
      console.error('Import DPT Excel error:', err);
      alert('Gagal membaca file Excel. Pastikan format file adalah .xlsx, .xls, atau .csv yang valid.');
    } finally {
      setIsImportingDpt(false);
    }
  };

  const requestProtectedExport = (kind, label) => {
    setExportPinInput('');
    setExportPinError('');
    setPendingExportAction({ kind, label });
  };

  const triggerProtectedServerDownload = async (endpoint, pin, defaultFilename) => {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.message || 'Gagal mengunduh dokumen laporan.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleConfirmProtectedExport = async (e) => {
    e.preventDefault();
    if (!pendingExportAction) return;
    setIsVerifyingExport(true);
    setExportPinError('');
    try {
      const check = await verifyAdminPassword(exportPinInput);
      if (!check.ok) {
        setExportPinError(check.error);
        return;
      }

      const dateTag = new Date().toISOString().slice(0, 10);
      const { kind } = pendingExportAction;
      if (kind === 'server-excel') {
        await triggerProtectedServerDownload(
          '/api/export/excel',
          check.verifiedPin,
          `Laporan_Hasil_Pemilih_SiVoska_SMKN1Magelang_${dateTag}.xlsx`
        );
      } else if (kind === 'server-word') {
        await triggerProtectedServerDownload(
          '/api/export/word',
          check.verifiedPin,
          `Berita_Acara_Hasil_Pemilos_SMKN1Magelang_${dateTag}.docx`
        );
      } else if (kind === 'browser-excel') {
        await handleExportExcel();
      } else if (kind === 'browser-word') {
        await handleExportWord();
      }

      setPendingExportAction(null);
      setExportPinInput('');
      showFeedback('Verifikasi berhasil! Dokumen laporan mulai diunduh.');
    } catch (err) {
      setExportPinError(err?.message || 'Gagal memverifikasi atau mengunduh laporan.');
    } finally {
      setIsVerifyingExport(false);
    }
  };

  // Filtered voters (log suara — sembunyikan pencarian nama kandidat saat Hasil Suara terkunci)
  const filteredVotes = votes.filter((v) => {
    const q = searchTerm.toLowerCase();
    const matchSearch =
      v.voterName.toLowerCase().includes(q) ||
      v.voterClass.toLowerCase().includes(q) ||
      (isResultsUnlocked && v.candidateName.toLowerCase().includes(q));
    const matchClass = classFilter === 'ALL' || v.voterClass.includes(classFilter);
    return matchSearch && matchClass;
  });

  // Lookup map for student ID / NIS without leaking candidate selections
  const studentIdentityMap = new Map();
  for (const s of students) {
    const key = `${String(s?.name || '').trim().toLowerCase()}__${String(s?.className || '').trim().toLowerCase()}`;
    if (key !== '__') studentIdentityMap.set(key, s);
  }

  const formatRelativeVoteAge = (timestamp) => {
    const ts = Date.parse(timestamp || '');
    if (Number.isNaN(ts)) return '-';
    const diffSec = Math.max(0, Math.floor((liveNowMs - ts) / 1000));
    if (diffSec < 10) return 'Baru saja';
    if (diffSec < 60) return `${diffSec} dtk lalu`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} mnt lalu`;
    const diffHour = Math.floor(diffMin / 60);
    return `${diffHour} jam ${diffMin % 60} mnt lalu`;
  };

  // Distinct class options from recorded votes + DPT for Live Report filter
  const liveFeedClassOptions = Array.from(
    new Set([
      ...votes.map(v => String(v?.voterClass || '').trim()).filter(Boolean),
      ...students.map(s => String(s?.className || '').trim()).filter(Boolean)
    ])
  ).sort((a, b) => a.localeCompare(b, 'id-ID'));

  // Live DPT Report feed (newest voters first, NEVER shows candidate choice)
  const indexedVotes = votes.map((v, idx) => ({ ...v, _seqNumber: idx + 1 }));
  const latestVoteEntry = indexedVotes.length > 0 ? indexedVotes[indexedVotes.length - 1] : null;
  const liveFeedVotes = [...indexedVotes]
    .reverse()
    .filter((v) => {
      const voterClass = String(v.voterClass || '').trim();
      if (liveFeedClassFilter === 'LEVEL_X' && !/^X\b/i.test(voterClass)) return false;
      if (liveFeedClassFilter === 'LEVEL_XI' && !/^XI\b/i.test(voterClass)) return false;
      if (liveFeedClassFilter === 'LEVEL_XII' && !/^XII\b/i.test(voterClass)) return false;
      if (liveFeedClassFilter === 'GURU_STAFF' && !/guru|staff|karyawan|pendidik|pustakawan|pengadministrasi|operator|penata/i.test(voterClass)) return false;
      if (
        liveFeedClassFilter !== 'ALL' &&
        !['LEVEL_X', 'LEVEL_XI', 'LEVEL_XII', 'GURU_STAFF'].includes(liveFeedClassFilter) &&
        voterClass !== liveFeedClassFilter
      ) {
        return false;
      }

      const q = liveFeedSearch.trim().toLowerCase();
      if (!q) return true;
      const stu = studentIdentityMap.get(`${String(v.voterName || '').trim().toLowerCase()}__${voterClass.toLowerCase()}`);
      return (
        String(v.voterName || '').toLowerCase().includes(q) ||
        voterClass.toLowerCase().includes(q) ||
        String(stu?.nis || '').toLowerCase().includes(q) ||
        String(stu?.id || v.studentId || '').toLowerCase().includes(q)
      );
    });

  const liveClockFormatted = new Date(liveNowMs).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const isFullscreenLive = Boolean(isAuthenticated && activeTab === 'quickcount' && isLiveFullscreen);

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md animate-fade-in ${
      isFullscreenLive ? 'p-0' : 'p-1.5 sm:p-2.5 lg:p-3.5'
    }`}>
      <div className={`relative w-full glass-panel border border-amber-500/40 shadow-2xl flex flex-col overflow-hidden ${
        isFullscreenLive
          ? 'max-w-none h-full rounded-none'
          : 'max-w-[97vw] xl:max-w-[1440px] h-[95vh] rounded-3xl'
      }`}>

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
              <>
                <button
                  type="button"
                  onClick={onRefreshData}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 transition-colors"
                  title="Segarkan Data Real-time"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAuthenticated(false);
                    setIsResultsUnlocked(false);
                    setResultsPinInput('');
                    setResultsPinError('');
                    setPinInput('');
                    setPinError('');
                  }}
                  className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 transition-colors flex items-center space-x-1 text-xs font-semibold"
                  title="Keluar dari Panel Admin"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </>
            )}
            <button
              onClick={handleCloseAdminPanel}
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
                  placeholder="Masukkan PIN Admin"
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-center text-sm text-white placeholder-slate-500 tracking-wider focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                  autoFocus
                />
              </div>

              {pinError && (
                <p className="text-xs text-rose-400 font-semibold">{pinError}</p>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-glow-gold"
              >
                {isLoggingIn ? 'Memverifikasi...' : 'Masuk ke Panel Admin'}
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
                  ? 'border-emerald-400 text-emerald-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                <Activity className="w-4 h-4" />
                <span>Live Report Pemilih</span>
              </button>

              {/* TAB TERSENDIRI: HASIL PEROLEHAN SUARA (TERKUNCI PASSWORD) */}
              <button
                onClick={() => setActiveTab('results')}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'results'
                  ? 'border-amber-400 text-amber-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                {isResultsUnlocked ? <BarChart3 className="w-4 h-4 text-amber-400" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
                <span>Hasil Perolehan Suara</span>
              </button>

              {/* TAB BARU: KELOLA CALON KETUA OSIS & MPK */}
              <button
                onClick={() => setActiveTab('candidates')}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'candidates'
                  ? 'border-amber-400 text-amber-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                <Award className="w-4 h-4" />
                <span>Kelola Calon ({candidates.length} OSIS • {mpkCandidates.length} MPK)</span>
              </button>

              <button
                onClick={() => setActiveTab('voters')}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === 'voters'
                  ? 'border-amber-400 text-amber-300 bg-slate-800/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
              >
                <Users className="w-4 h-4" />
                <span>Data Pemilih & DPT ({students.length || settings?.totalDpt || 1927})</span>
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
            <div className={`flex-1 ${
              activeTab === 'quickcount'
                ? 'min-h-0 flex flex-col overflow-hidden p-3 sm:p-4 lg:p-5'
                : 'overflow-y-auto p-6'
            }`}>

              {/* ================= TAB 1: LIVE REPORT PEMILIH REAL-TIME (LUAS & DETAIL) ================= */}
              {activeTab === 'quickcount' && (
                <div className="flex-1 min-h-0 flex flex-col gap-3">

                  {/* Top 4 Compact Metric Cards + Live Participation Progress */}
                  <div className="flex-shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                    <div className="bg-slate-900/85 border border-slate-700/80 rounded-2xl px-3.5 py-2.5">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] mb-0.5">
                        <span>Total DPT Terdaftar</span>
                        <Users className="w-3.5 h-3.5 text-sky-400" />
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-xl sm:text-2xl font-black text-white font-mono">
                          {stats.totalDpt.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[10px] text-slate-400 truncate">SMKN 1 Magelang</span>
                      </div>
                    </div>

                    <div className="bg-slate-900/85 border border-emerald-500/40 rounded-2xl px-3.5 py-2.5">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] mb-0.5">
                        <span>Suara Masuk (Sah)</span>
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
                          {stats.totalVotes.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[11px] font-bold text-emerald-300">
                          {stats.turnoutPercentage}% Partisipasi
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-500"
                          style={{ width: `${Math.min(100, Number(stats.turnoutPercentage) || 0)}%` }}
                        />
                      </div>
                    </div>

                    <div className="bg-slate-900/85 border border-amber-500/40 rounded-2xl px-3.5 py-2.5">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] mb-0.5">
                        <span>Belum / Tidak Memilih</span>
                        <UserX className="w-3.5 h-3.5 text-amber-400" />
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
                          {stats.totalAbstain.toLocaleString('id-ID')}
                        </div>
                        <span className="text-[10px] text-amber-300/80 truncate">Sisa DPT</span>
                      </div>
                    </div>

                    <div className="bg-slate-900/85 border border-slate-700/80 rounded-2xl px-3.5 py-2.5">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] mb-0.5">
                        <span>Status & Waktu Real-Time</span>
                        <Clock className="w-3.5 h-3.5 text-sky-400" />
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <div className="text-sm sm:text-base font-bold text-white">
                          {stats.votingOpen ? (
                            <span className="text-emerald-400">● Terbuka</span>
                          ) : (
                            <span className="text-rose-400">● Ditutup</span>
                          )}
                        </div>
                        <span className="px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs font-bold text-amber-300">
                          {liveClockFormatted} WIB
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* LIVE REPORT DPT TERBARU (TAMPILAN LUAS, DETAIL, MULTI-KOLOM & REAL-TIME) */}
                  <div className="flex-1 min-h-0 flex flex-col rounded-2xl bg-slate-900/90 border border-emerald-500/35 overflow-hidden shadow-xl">

                    {/* Header & Real-Time Controls */}
                    <div className="flex-shrink-0 px-4 py-3 border-b border-slate-800 bg-gradient-to-r from-emerald-950/45 via-slate-900 to-slate-900 space-y-2.5">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                            </span>
                            <h4 className="text-sm sm:text-base font-black uppercase tracking-wider text-emerald-300">
                              Live Report Pemilih DPT (Real-Time Monitor)
                            </h4>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300">
                              {liveFeedVotes.length === votes.length
                                ? `${votes.length} Terkonfirmasi`
                                : `${liveFeedVotes.length} dari ${votes.length} Pemilih`}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/30 text-[10px] font-semibold text-sky-300">
                              Auto-Sync 3 dtk
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">
                            Pantau nama, kelas, ID/NIS, dan waktu pemilih secara real-time untuk mencegah penyalahgunaan hak suara ganda. <strong className="text-amber-300">Pilihan kandidat dirahasiakan 🔒</strong> — buka{' '}
                            <button type="button" onClick={() => { setIsLiveFullscreen(false); setActiveTab('results'); }} className="underline text-amber-300 hover:text-amber-200 font-bold">
                              Hasil Perolehan Suara
                            </button>{' '}
                            untuk rekap suara.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={onRefreshData}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-emerald-300 text-xs font-bold flex items-center space-x-1.5 transition-colors"
                            title="Ambil data pemilih terbaru sekarang"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Segarkan</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsLiveFullscreen(prev => !prev)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center space-x-1.5 transition-colors"
                            title={isLiveFullscreen ? 'Keluar dari Mode Layar Penuh' : 'Perluas Live Report ke Layar Penuh'}
                          >
                            {isLiveFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                            <span>{isLiveFullscreen ? 'Perkecil' : 'Layar Penuh'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => { setIsLiveFullscreen(false); setActiveTab('results'); }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center space-x-1.5 transition-all whitespace-nowrap"
                            title="Buka Menu Hasil Perolehan Suara (Memerlukan Password Admin)"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Lihat Hasil Suara</span>
                          </button>
                        </div>
                      </div>

                      {/* Search & Class Filter Bar + Latest Voter Spotlight */}
                      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2 flex-1">
                          <div className="relative flex-1 min-w-[200px] max-w-md">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              placeholder="Cari nama pemilih, kelas, ID DPT, atau NIS..."
                              value={liveFeedSearch}
                              onChange={(e) => setLiveFeedSearch(e.target.value)}
                              className="w-full pl-8 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                            />
                          </div>

                          <select
                            value={liveFeedClassFilter}
                            onChange={(e) => setLiveFeedClassFilter(e.target.value)}
                            className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-400"
                          >
                            <option value="ALL">Semua Kelas & Kategori</option>
                            <option value="LEVEL_X">Semua Kelas X</option>
                            <option value="LEVEL_XI">Semua Kelas XI</option>
                            <option value="LEVEL_XII">Semua Kelas XII</option>
                            <option value="GURU_STAFF">Guru / Staff / Karyawan</option>
                            {liveFeedClassOptions.map(cls => (
                              <option key={cls} value={cls}>{cls}</option>
                            ))}
                          </select>

                          {(liveFeedSearch || liveFeedClassFilter !== 'ALL') && (
                            <button
                              type="button"
                              onClick={() => {
                                setLiveFeedSearch('');
                                setLiveFeedClassFilter('ALL');
                              }}
                              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold"
                            >
                              Reset Filter
                            </button>
                          )}
                        </div>

                        {latestVoteEntry && (
                          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs min-w-0">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 font-black text-[10px] uppercase tracking-wider flex-shrink-0">
                              Terbaru #{latestVoteEntry._seqNumber}
                            </span>
                            <span className="font-bold text-white truncate max-w-[180px] sm:max-w-[240px]">
                              {latestVoteEntry.voterName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 font-bold text-[10px] flex-shrink-0">
                              {latestVoteEntry.voterClass}
                            </span>
                            <span className="text-[11px] font-mono text-emerald-300 flex-shrink-0 hidden sm:inline">
                              {formatRelativeVoteAge(latestVoteEntry.timestamp)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Spacious Multi-Column Live Table */}
                    <div className="flex-1 min-h-0 overflow-auto">
                      {liveFeedVotes.length === 0 ? (
                        <div className="h-full min-h-[240px] flex flex-col items-center justify-center py-12 px-4 text-center text-slate-400 text-xs space-y-2">
                          <Activity className="w-9 h-9 text-slate-600" />
                          <p className="font-semibold text-sm text-slate-300">
                            {votes.length === 0 ? 'Belum ada pemilih DPT yang masuk.' : 'Tidak ada pemilih yang cocok dengan pencarian / filter kelas.'}
                          </p>
                          <p className="text-xs text-slate-500 max-w-md">
                            Setiap pemilih yang selesai menggunakan hak suara akan langsung tampil detailnya di monitor ini secara real-time tanpa menampilkan pilihannya.
                          </p>
                        </div>
                      ) : (
                        <table className="w-full text-left border-collapse">
                          <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                            <tr>
                              <th className="py-2.5 px-3 sm:px-4 w-16">Urut</th>
                              <th className="py-2.5 px-3 sm:px-4">Nama Pemilih</th>
                              <th className="py-2.5 px-3 sm:px-4 hidden md:table-cell">ID DPT / NIS</th>
                              <th className="py-2.5 px-3 sm:px-4">Kelas / Jabatan</th>
                              <th className="py-2.5 px-3 sm:px-4">Waktu Memilih</th>
                              <th className="py-2.5 px-3 sm:px-4 text-right">Status & Kerahasiaan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70 text-xs sm:text-sm">
                            {liveFeedVotes.map((v, idx) => {
                              const stu = studentIdentityMap.get(
                                `${String(v.voterName || '').trim().toLowerCase()}__${String(v.voterClass || '').trim().toLowerCase()}`
                              );
                              const idOrNis = stu?.nis
                                ? `NIS ${stu.nis}`
                                : (stu?.id || v.studentId || '-');
                              const tsMs = Date.parse(v.timestamp || '');
                              const ageMs = Number.isNaN(tsMs) ? Infinity : (liveNowMs - tsMs);
                              const isTopNewest = v._seqNumber === latestVoteEntry?._seqNumber;
                              const isRecent = isTopNewest || ageMs < 180000;
                              const timeFormatted = Number.isNaN(tsMs)
                                ? '-'
                                : new Date(tsMs).toLocaleTimeString('id-ID', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit'
                                });
                              const dateFormatted = Number.isNaN(tsMs)
                                ? ''
                                : new Date(tsMs).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                });

                              return (
                                <tr
                                  key={v.id || idx}
                                  className={`transition-colors ${
                                    isTopNewest
                                      ? 'bg-emerald-950/35 hover:bg-emerald-950/45'
                                      : isRecent
                                        ? 'bg-emerald-950/15 hover:bg-slate-800/45'
                                        : 'hover:bg-slate-800/40'
                                  }`}
                                >
                                  <td className="py-3 px-3 sm:px-4 font-mono text-xs font-bold text-slate-400">
                                    #{v._seqNumber}
                                  </td>
                                  <td className="py-3 px-3 sm:px-4">
                                    <div className="flex items-center gap-2.5">
                                      <div className={`w-8 h-8 rounded-xl border flex items-center justify-center flex-shrink-0 ${
                                        isRecent
                                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                                          : 'bg-slate-800 border-slate-700 text-emerald-400'
                                      }`}>
                                        <UserCheck className="w-4 h-4" />
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex items-center flex-wrap gap-1.5">
                                          <span className="font-bold text-white text-xs sm:text-sm">
                                            {v.voterName}
                                          </span>
                                          {isTopNewest && (
                                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500 text-slate-950">
                                              Baru Saja Memilih
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-slate-400 md:hidden mt-0.5">
                                          {idOrNis}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 sm:px-4 hidden md:table-cell font-mono text-xs text-slate-300">
                                    {idOrNis}
                                  </td>
                                  <td className="py-3 px-3 sm:px-4">
                                    <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-200 border border-sky-500/35 whitespace-nowrap">
                                      {v.voterClass}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 sm:px-4">
                                    <div className="font-mono font-bold text-xs sm:text-sm text-slate-100 whitespace-nowrap">
                                      {timeFormatted} WIB
                                    </div>
                                    <div className="text-[11px] text-slate-400 whitespace-nowrap">
                                      {dateFormatted} • <span className={isRecent ? 'text-emerald-300 font-semibold' : ''}>{formatRelativeVoteAge(v.timestamp)}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 sm:px-4 text-right">
                                    <div className="inline-flex flex-col items-end gap-0.5">
                                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold whitespace-nowrap">
                                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                                        <span>Telah Memilih</span>
                                      </span>
                                      <span className="text-[10px] text-slate-400 whitespace-nowrap">
                                        Pilihan dirahasiakan 🔒
                                      </span>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                </div>
              )}

              {/* ================= TAB KHUSUS: HASIL PEROLEHAN SUARA (DILINDUNGI PASSWORD ADMIN) ================= */}
              {activeTab === 'results' && (
                <div className="space-y-6">
                  {!isResultsUnlocked ? (
                    <div className="max-w-md mx-auto my-6 p-6 rounded-3xl bg-slate-900/90 border border-amber-500/40 shadow-2xl text-center space-y-4">
                      <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 mx-auto shadow-glow-gold">
                        <Lock className="w-7 h-7" />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-white font-serif">
                          Hasil Perolehan Suara Terkunci
                        </h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          Untuk menjaga kerahasiaan suara (Luber Jurdil), masukkan <strong className="text-amber-300">Password / PIN Admin</strong> untuk membuka perolehan suara calon Ketua OSIS & MPK.
                        </p>
                      </div>

                      <form onSubmit={handleUnlockResults} className="space-y-3">
                        <input
                          type="password"
                          value={resultsPinInput}
                          onChange={(e) => setResultsPinInput(e.target.value)}
                          placeholder="Masukkan Password / PIN Admin"
                          className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-center text-sm text-white placeholder-slate-500 tracking-wider focus:outline-none focus:border-amber-400"
                          autoFocus
                        />
                        {resultsPinError && (
                          <p className="text-xs text-rose-400 font-semibold">{resultsPinError}</p>
                        )}
                        <button
                          type="submit"
                          disabled={isUnlockingResults}
                          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-all shadow-glow-gold"
                        >
                          {isUnlockingResults ? 'Memverifikasi Password...' : 'Buka Hasil Perolehan Suara'}
                        </button>
                      </form>
                    </div>
                  ) : (
                    <>
                      <div className="p-3.5 rounded-2xl bg-amber-950/35 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="flex items-center space-x-2 text-amber-200">
                          <BarChart3 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                          <span>
                            <strong>Hasil Suara Terbuka:</strong> Total {stats.totalVotes.toLocaleString('id-ID')} suara sah ({stats.turnoutPercentage}% partisipasi).
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsResultsUnlocked(false);
                            setResultsPinInput('');
                            setResultsPinError('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-bold flex items-center space-x-1.5 transition-all self-start sm:self-auto"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Kunci & Sembunyikan Hasil</span>
                        </button>
                      </div>

                      {/* Candidate Perolehan Suara Cards (OSIS & MPK) */}
                      {[
                        {
                          key: 'osis',
                          title: `Perolehan Suara Calon Ketua OSIS (${candidates.length} Kandidat)`,
                          list: stats?.candidateStats || [],
                          totalForSection: stats?.totalVotes || 0,
                          accentColor: 'text-amber-400',
                          barClass: 'from-amber-500 to-sky-400'
                        },
                        {
                          key: 'mpk',
                          title: `Perolehan Suara Calon Ketua MPK (${mpkCandidates.length} Kandidat)`,
                          list: stats?.mpkCandidateStats || [],
                          totalForSection: (stats?.mpkCandidateStats || []).reduce((sum, x) => sum + (x.count || 0), 0),
                          accentColor: 'text-sky-400',
                          barClass: 'from-sky-500 to-cyan-400'
                        }
                      ].map((section) => {
                        const maxCount = section.list.length > 0 ? Math.max(...section.list.map(x => x.count || 0)) : 0;
                        return (
                          <div key={section.key} className="pt-2">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className={`text-sm font-bold uppercase tracking-wider flex items-center space-x-2 ${section.accentColor}`}>
                                <Award className="w-4 h-4" />
                                <span>{section.title}</span>
                              </h4>
                              <button
                                type="button"
                                onClick={() => {
                                  setCandidateSubTab(section.key);
                                  setActiveTab('candidates');
                                }}
                                className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center space-x-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Kelola Calon {section.key.toUpperCase()}</span>
                              </button>
                            </div>

                            <div className={`grid grid-cols-1 sm:grid-cols-2 ${section.list.length <= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
                              {section.list.map((c) => {
                                const isLeader = section.totalForSection > 0 && c.count === maxCount && c.count > 0;
                                return (
                                  <div
                                    key={`${section.key}-${c.id}`}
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
                                      <button
                                        type="button"
                                        onClick={() => setViewingPhotoModal({
                                          src: c.photo,
                                          title: c.name,
                                          subtitle: c.className,
                                          badge: `Calon Ketua ${section.key.toUpperCase()} No. ${c.number}`
                                        })}
                                        className={`w-14 h-16 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 hover:border-amber-400/70 flex-shrink-0 transition-colors ${
                                          isVectorAvatar(c.photo) ? 'flex items-center justify-center p-0.5' : ''
                                        }`}
                                        title="Klik untuk View Foto"
                                      >
                                        <img
                                          src={c.photo}
                                          alt={c.name}
                                          className={getCandidatePhotoImgClass(c.photo)}
                                        />
                                      </button>
                                      <div className="flex-1 min-w-0">
                                        <span className={`inline-block px-1.5 py-0.5 text-[10px] font-bold rounded ${section.key === 'mpk' ? 'bg-sky-500/20 text-sky-300' : 'bg-amber-500/20 text-amber-300'
                                          }`}>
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
                                      <span className={`text-base font-extrabold font-mono ${section.accentColor}`}>
                                        {c.percentage}%
                                      </span>
                                    </div>

                                    <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                                      <div
                                        className={`h-2.5 rounded-full bg-gradient-to-r ${section.barClass} transition-all duration-700`}
                                        style={{ width: `${c.percentage}%` }}
                                      ></div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}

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
                    </>
                  )}
                </div>
              )}

              {/* ================= TAB 2: KELOLA CALON KETUA OSIS & KETUA MPK ================= */}
              {activeTab === 'candidates' && (
                <div className="space-y-5">

                  {/* Sub-tab Switcher: OSIS vs MPK */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setCandidateSubTab('osis')}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${candidateSubTab === 'osis'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                          : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/60'
                          }`}
                      >
                        <Award className="w-4 h-4" />
                        <span>Calon Ketua OSIS ({candidates.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCandidateSubTab('mpk')}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${candidateSubTab === 'mpk'
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
                          : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/60'
                          }`}
                      >
                        <Award className="w-4 h-4" />
                        <span>Calon Ketua MPK ({mpkCandidates.length})</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenAddCandidate(candidateSubTab)}
                      className={`px-4 py-2 rounded-xl text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center space-x-2 transition-all ${candidateSubTab === 'mpk'
                        ? 'bg-gradient-to-r from-sky-400 to-cyan-400 hover:from-sky-300 hover:to-cyan-300 shadow-glow-blue'
                        : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 shadow-glow-gold'
                        }`}
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah {activeCandidateLabel}</span>
                    </button>
                  </div>

                  {/* Section Header */}
                  <div>
                    <h4 className="text-base font-bold text-white font-serif flex items-center space-x-2">
                      <Award className={`w-5 h-5 ${candidateSubTab === 'mpk' ? 'text-sky-400' : 'text-amber-400'}`} />
                      <span>Kelola {activeCandidateLabel} SMKN 1 Magelang</span>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Anda dapat menambah calon baru, mengedit data calon yang ada, mengunggah foto, atau menghapus calon {candidateSubTab.toUpperCase()}.
                    </p>
                  </div>

                  {/* Candidates List Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeCandidateList.map((c) => (
                      <div
                        key={`${candidateSubTab}-${c.id}`}
                        className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between hover:border-amber-400/50 transition-all shadow-md group"
                      >
                        <div>
                          <div className="flex items-start space-x-3.5 mb-3">
                            <button
                              type="button"
                              onClick={() => setViewingPhotoModal({
                                src: c.photo,
                                title: c.name,
                                subtitle: c.className,
                                badge: `${activeCandidateLabel} No. ${c.number}`
                              })}
                              className={`w-16 h-20 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 hover:border-amber-400/70 flex-shrink-0 relative transition-colors ${
                                isVectorAvatar(c.photo) ? 'flex items-center justify-center p-0.5' : ''
                              }`}
                              title="Klik untuk View Foto"
                            >
                              <img
                                src={c.photo}
                                alt={c.name}
                                className={getCandidatePhotoImgClass(c.photo)}
                              />
                              <div className={`absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-950/80 border text-[9px] font-black ${candidateSubTab === 'mpk' ? 'border-sky-500/40 text-sky-300' : 'border-amber-500/40 text-amber-300'
                                }`}>
                                {c.number}
                              </div>
                            </button>

                            <div className="flex-1 min-w-0">
                              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border mb-1 ${candidateSubTab === 'mpk'
                                ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                }`}>
                                {activeCandidateLabel} No. {c.number}
                              </span>
                              <h5 className="font-bold text-white text-sm truncate">
                                {c.name}
                              </h5>
                              <p className="text-xs text-sky-400 font-semibold truncate">
                                {c.className}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Action buttons (View Foto, Edit & Hapus) */}
                        <div className="flex items-center space-x-2 pt-2 border-t border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => setViewingPhotoModal({
                              src: c.photo,
                              title: c.name,
                              subtitle: c.className,
                              badge: `${activeCandidateLabel} No. ${c.number}`
                            })}
                            className="py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                            title="Lihat Foto Ukuran Penuh"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Foto</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditCandidate(c, candidateSubTab)}
                            className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Calon</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCandidateClick(c, candidateSubTab)}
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
                        className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${voterSubTab === 'dpt'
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
                        className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${voterSubTab === 'votes'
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
                        className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${voterSubTab === 'reset'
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

                      {/* Ekspor & Impor DPT Berbasis Excel (Terpisah Per Kelas) */}
                      <div className="p-3 rounded-2xl bg-slate-900/90 border border-emerald-500/25 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-emerald-300 flex items-center space-x-1.5 mr-1">
                            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                            <span>Excel DPT:</span>
                          </span>

                          <button
                            type="button"
                            onClick={handleExportAllPerClassSheets}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center space-x-1.5 transition-all shadow-sm"
                            title="Ekspor seluruh DPT ke Excel dengan 1 sheet terpisah untuk setiap kelas"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Ekspor Per Kelas (.xlsx)</span>
                          </button>

                          {studentClassFilter !== 'ALL' && (
                            <button
                              type="button"
                              onClick={handleExportDptPerClass}
                              className="px-3 py-1.5 rounded-xl bg-teal-600/25 hover:bg-teal-600/40 text-teal-200 border border-teal-400/40 font-bold flex items-center space-x-1.5 transition-all"
                              title="Ekspor hanya kelas yang sedang dipilih pada filter di bawah"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Ekspor Kelas {studentClassFilter.replace('GRADE_', 'Tingkat ')}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={handleDownloadDptTemplate}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold transition-all"
                            title="Unduh contoh format Excel untuk impor siswa"
                          >
                            Template Excel
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800">
                          <select
                            value={dptImportMode}
                            onChange={(e) => setDptImportMode(e.target.value)}
                            className="px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-[11px] text-slate-200 font-semibold focus:outline-none focus:border-amber-400"
                            title="Pilih cara menggabungkan data Excel yang diimpor"
                          >
                            <option value="merge">Mode: Tambah / Gabung DPT</option>
                            <option value="replace">Mode: Ganti Seluruh DPT</option>
                          </select>

                          <label className={`px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold flex items-center space-x-1.5 cursor-pointer transition-all shadow-sm ${
                            isImportingDpt ? 'opacity-60 pointer-events-none' : ''
                          }`}>
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isImportingDpt ? 'Mengimpor...' : 'Impor DPT Excel'}</span>
                            <input
                              type="file"
                              accept=".xlsx,.xls,.csv"
                              onChange={handleImportDptExcel}
                              className="hidden"
                            />
                          </label>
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
                            <option value="ALL">Semua Kelas ({dynamicClassOptions.length} Kelas)</option>
                            <optgroup label="Tingkat Kelas">
                              <option value="GRADE_X">Tingkat X (Semua)</option>
                              <option value="GRADE_XI">Tingkat XI (Semua)</option>
                              <option value="GRADE_XII">Tingkat XII (Semua)</option>
                              <option value="GRADE_GURU">Guru & Tendik (Semua)</option>
                            </optgroup>
                            <optgroup label="Pilih Kelas Spesifik">
                              {dynamicClassOptions.map(c => (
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
                            type="button"
                            onClick={() => requestProtectedExport('browser-excel', 'Laporan Excel (.xlsx)')}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                          >
                            <Lock className="w-3.5 h-3.5" />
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
                                <th className="py-3 px-4">Pilihan Ketua OSIS</th>
                                <th className="py-3 px-4">Pilihan Ketua MPK</th>
                                <th className="py-3 px-4">ID Suara</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60 text-slate-200">
                              {filteredVotes.length === 0 ? (
                                <tr>
                                  <td colSpan="7" className="py-8 text-center text-slate-500">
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
                                      {isResultsUnlocked ? (
                                        <span className="font-semibold text-amber-300">
                                          No. {v.candidateNumber} - {v.candidateName}
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-400">
                                          <Lock className="w-3 h-3 text-amber-400" />
                                          <span>Dirahasiakan</span>
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4">
                                      {isResultsUnlocked ? (
                                        v.mpkCandidateName ? (
                                          <span className="font-semibold text-sky-300">
                                            No. {v.mpkCandidateNumber} - {v.mpkCandidateName}
                                          </span>
                                        ) : (
                                          <span className="text-slate-500">-</span>
                                        )
                                      ) : (
                                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-400">
                                          <Lock className="w-3 h-3 text-sky-400" />
                                          <span>Dirahasiakan</span>
                                        </span>
                                      )}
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
                              placeholder="Masukkan PIN Admin"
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
                        {isServerless ? (
                          <button
                            type="button"
                            onClick={() => requestProtectedExport('browser-excel', 'Laporan Excel (.xlsx)')}
                            className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center space-x-2 text-center"
                          >
                            <Lock className="w-4 h-4" />
                            <span>Unduh Excel (.xlsx)</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => requestProtectedExport('server-excel', 'Laporan Excel (.xlsx)')}
                              className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center space-x-2 text-center"
                            >
                              <Lock className="w-4 h-4" />
                              <span>Unduh Excel (.xlsx)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => requestProtectedExport('browser-excel', 'Laporan Excel Mode Browser (.xlsx)')}
                              className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold text-xs transition-all"
                              title="Generate Langsung di Browser (Memerlukan Password Admin)"
                            >
                              Browser Mode
                            </button>
                          </>
                        )}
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
                        {isServerless ? (
                          <button
                            type="button"
                            onClick={() => requestProtectedExport('browser-word', 'Berita Acara Word (.docx)')}
                            className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center space-x-2 text-center"
                          >
                            <Lock className="w-4 h-4" />
                            <span>Unduh Word (.docx)</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => requestProtectedExport('server-word', 'Berita Acara Word (.docx)')}
                              className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center space-x-2 text-center"
                            >
                              <Lock className="w-4 h-4" />
                              <span>Unduh Word (.docx)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => requestProtectedExport('browser-word', 'Berita Acara Word Mode Browser (.docx)')}
                              className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold text-xs transition-all"
                              title="Generate Langsung di Browser (Memerlukan Password Admin)"
                            >
                              Browser Mode
                            </button>
                          </>
                        )}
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
                    <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-between gap-4">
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
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex-shrink-0 ${votingOpenInput
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-rose-600 hover:bg-rose-500 text-white'
                          }`}
                      >
                        {votingOpenInput ? 'Bilik Dibuka (Aktif)' : 'Bilik Ditutup (Kunci)'}
                      </button>
                    </div>

                    {/* SAKELAR DEFAULT: 1 PEMILIH = 1 HAK SUARA (DPT TIDAK BISA MEMILIH LAGI) */}
                    <div className="p-5 rounded-2xl bg-slate-900/80 border border-amber-500/30 flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h6 className="text-xs font-bold text-white">
                            Kunci Hak Suara DPT (1 Pemilih = 1x Memilih)
                          </h6>
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                            Default Aktif
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {singleVoteOnlyInput
                            ? 'Terkunci (Default): Pemilih DPT yang sudah memilih tidak dapat memilih lagi.'
                            : 'Mode Simulasi: Pemilih yang sudah memilih masih diperbolehkan memilih kembali.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSingleVoteOnlyInput(!singleVoteOnlyInput)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex-shrink-0 ${singleVoteOnlyInput
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-amber-600 hover:bg-amber-500 text-slate-950'
                          }`}
                      >
                        {singleVoteOnlyInput ? 'Terkunci 1x Pilih (Aktif)' : 'Bebas Pilih Ulang'}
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

      {/* ================= MODAL TAMBAH / EDIT CALON KETUA OSIS & MPK ================= */}
      {isCandidateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg glass-panel rounded-3xl p-6 border border-amber-500/50 shadow-2xl max-h-[92vh] overflow-y-auto">

            <div className="flex items-center justify-between pb-3 border-b border-slate-700/60 mb-4">
              <h4 className="font-bold text-white text-base font-serif flex items-center space-x-2">
                <Award className={`w-5 h-5 ${candidateSubTab === 'mpk' ? 'text-sky-400' : 'text-amber-400'}`} />
                <span>
                  {editingCandidate
                    ? `Edit ${activeCandidateLabel} No. ${editingCandidate.number}`
                    : `Tambah ${activeCandidateLabel} Baru`}
                </span>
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
                  Nama Lengkap {activeCandidateLabel} <span className="text-amber-400">*</span>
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

              {/* Foto Calon: Studio Edit Foto (Crop, Zoom & AI Sony Alpha sebelum unggah) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                    <Camera className="w-3.5 h-3.5 text-amber-400" />
                    <span>Foto {activeCandidateLabel} {editingCandidate ? `No. ${editingCandidate.number}` : ''}</span>
                  </label>
                  {isCropActive && rawCropSource && aiEnhanceEnabled && !compareOriginal && (
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-[10px] font-bold text-amber-300">
                      <Sparkles className="w-3 h-3" />
                      <span>Sony Alpha AI • 1200×1500 HD ({aiMode === 'pro' ? 'Ultra Tajam' : 'Natural'})</span>
                    </span>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900/95 border border-slate-700/80 space-y-3.5">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                    {/* Interactive 4:5 Portrait Frame (176x220px exact ratio, drag to pan + wheel to zoom) */}
                    {(() => {
                      const FRAME_W = 176;
                      const FRAME_H = 220;
                      const activePreviewSrc =
                        isCropActive && rawCropSource
                          ? (!compareOriginal && aiEnhanceEnabled && enhancedPreviewSource ? enhancedPreviewSource : rawCropSource)
                          : candidateForm.photo;
                      const rect = previewImgSize
                        ? computePortraitDrawRect(previewImgSize.width, previewImgSize.height, FRAME_W, FRAME_H, {
                            zoom: cropZoom,
                            offsetX: cropOffsetX,
                            offsetY: cropOffsetY
                          })
                        : null;

                      return (
                        <div
                          className={`relative w-[176px] h-[220px] rounded-xl bg-slate-900 overflow-hidden flex-shrink-0 border-2 select-none touch-none ${
                            isCropActive && rawCropSource ? 'cursor-grab active:cursor-grabbing' : ''
                          } ${
                            !isCropActive && isVectorAvatar(candidateForm.photo) ? 'flex items-center justify-center p-1.5' : ''
                          } ${candidateSubTab === 'mpk' ? 'border-sky-400/70' : 'border-amber-400/70'}`}
                          title={isCropActive && rawCropSource ? 'Klik & geser foto untuk pindah kiri/kanan/atas/bawah • Scroll mouse untuk zoom' : ''}
                          onPointerDown={(ev) => {
                            if (!isCropActive || !rawCropSource) return;
                            ev.preventDefault();
                            ev.currentTarget.setPointerCapture(ev.pointerId);
                            const currentPanX = rect?.panRangeX || FRAME_W * 0.5;
                            const currentPanY = rect?.panRangeY || FRAME_H * 0.5;
                            dragPanRef.current = {
                              startX: ev.clientX,
                              startY: ev.clientY,
                              origX: cropOffsetX,
                              origY: cropOffsetY,
                              panRangeX: currentPanX,
                              panRangeY: currentPanY
                            };
                          }}
                          onPointerMove={(ev) => {
                            if (!dragPanRef.current) return;
                            const dx = ev.clientX - dragPanRef.current.startX;
                            const dy = ev.clientY - dragPanRef.current.startY;
                            const deltaPctX = (dx * 100) / Math.max(40, dragPanRef.current.panRangeX);
                            const deltaPctY = (dy * 100) / Math.max(40, dragPanRef.current.panRangeY);
                            setCropOffsetX(Math.max(0, Math.min(100, Math.round(dragPanRef.current.origX - deltaPctX))));
                            setCropOffsetY(Math.max(0, Math.min(100, Math.round(dragPanRef.current.origY - deltaPctY))));
                            setPhotoDirty(true);
                          }}
                          onPointerUp={() => {
                            dragPanRef.current = null;
                          }}
                          onPointerCancel={() => {
                            dragPanRef.current = null;
                          }}
                          onWheel={(ev) => {
                            if (!isCropActive || !rawCropSource) return;
                            ev.preventDefault();
                            const step = ev.deltaY < 0 ? 0.1 : -0.1;
                            setCropZoom((z) => Math.min(3.5, Math.max(0.6, parseFloat((z + step).toFixed(2)))));
                            setPhotoDirty(true);
                          }}
                        >
                          {isCropActive && rawCropSource ? (
                            <>
                              <img
                                src={activePreviewSrc}
                                alt={candidateForm.name || 'Preview Crop & AI Foto'}
                                draggable={false}
                                onLoad={(ev) => {
                                  setPreviewImgSize({
                                    width: ev.currentTarget.naturalWidth || 1200,
                                    height: ev.currentTarget.naturalHeight || 1500
                                  });
                                }}
                                className={rect ? 'pointer-events-none select-none' : 'w-full h-full object-cover pointer-events-none'}
                                style={
                                  rect
                                    ? {
                                        position: 'absolute',
                                        left: `${rect.drawX}px`,
                                        top: `${rect.drawY}px`,
                                        width: `${rect.drawW}px`,
                                        height: `${rect.drawH}px`,
                                        maxWidth: 'none',
                                        maxHeight: 'none'
                                      }
                                    : undefined
                                }
                              />
                              {/* Rule-of-thirds visual crop guide */}
                              <div className="absolute inset-0 pointer-events-none border border-white/10">
                                <div className="absolute inset-y-0 left-1/3 w-px bg-white/15" />
                                <div className="absolute inset-y-0 left-2/3 w-px bg-white/15" />
                                <div className="absolute inset-x-0 top-1/3 h-px bg-white/15" />
                                <div className="absolute inset-x-0 top-2/3 h-px bg-white/15" />
                              </div>
                            </>
                          ) : (
                            <img
                              src={candidateForm.photo}
                              alt={candidateForm.name || 'Foto Calon'}
                              className={getCandidatePhotoImgClass(candidateForm.photo)}
                            />
                          )}

                          {isEnhancingPreview && (
                            <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center text-[10px] font-bold text-amber-300">
                              Memproses AI...
                            </div>
                          )}
                          {isCropActive && rawCropSource && (
                            <div className="absolute bottom-1.5 inset-x-1.5 text-center pointer-events-none">
                              <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-slate-700/70 text-[9px] text-slate-200 font-semibold">
                                Geser Foto • {cropZoom.toFixed(2)}x
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    <div className="flex-1 min-w-0 w-full space-y-2.5 text-center sm:text-left">
                      <div>
                        <p className="text-xs font-bold text-white truncate">
                          {candidateForm.name || activeCandidateLabel}
                        </p>
                        <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          Pilih file foto lalu atur <strong className="text-slate-200">Crop, Perbesar</strong>, dan <strong className="text-amber-300">AI Sony Alpha</strong> sebelum disimpan.
                        </p>
                      </div>

                      <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                        <label className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl font-bold text-xs cursor-pointer transition-all shadow-md ${isUploadingPhoto ? 'opacity-60 pointer-events-none' : ''
                          } ${candidateSubTab === 'mpk'
                            ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          }`}>
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isUploadingPhoto ? 'Memproses...' : 'Pilih / Upload Foto'}</span>
                          <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            const activeSrc =
                              isCropActive && rawCropSource
                                ? (!compareOriginal && aiEnhanceEnabled && enhancedPreviewSource ? enhancedPreviewSource : rawCropSource)
                                : candidateForm.photo;
                            setLightboxImgSize(null);
                            setViewingPhotoModal({
                              src: activeSrc,
                              title: candidateForm.name || activeCandidateLabel,
                              subtitle: candidateForm.className || 'Calon SMKN 1 Magelang',
                              badge: editingCandidate ? `${activeCandidateLabel} No. ${editingCandidate.number}` : activeCandidateLabel,
                              isCustomCrop: Boolean(isCropActive && rawCropSource),
                              offsetX: cropOffsetX,
                              offsetY: cropOffsetY,
                              zoom: cropZoom
                            });
                          }}
                          className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl font-bold text-xs border bg-slate-800 hover:bg-slate-700 border-slate-600 text-amber-300 transition-all"
                          title="Lihat Preview Foto Skala Penuh"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Foto</span>
                        </button>

                        {!isVectorAvatar(candidateForm.photo) && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!rawCropSource) {
                                setPreviewImgSize(null);
                                setRawCropSource(candidateForm.photo.replace(/#cropped=1$/, ''));
                              }
                              setIsCropActive(prev => !prev);
                            }}
                            className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl font-bold text-xs border transition-all ${
                              isCropActive
                                ? 'bg-slate-800 hover:bg-slate-700 border-amber-400/50 text-amber-300'
                                : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
                            }`}
                          >
                            <Crop className="w-3.5 h-3.5" />
                            <span>{isCropActive ? 'Tutup Editor' : 'Edit Crop & AI'}</span>
                          </button>
                        )}
                      </div>

                      {/* Sony Alpha AI Enhancement Controls */}
                      {isCropActive && rawCropSource && (
                        <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setAiEnhanceEnabled(prev => !prev);
                              setPhotoDirty(true);
                            }}
                            className={`inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg font-bold border transition-all ${
                              aiEnhanceEnabled
                                ? 'bg-gradient-to-r from-amber-500/20 to-sky-500/20 border-amber-400/60 text-amber-200'
                                : 'bg-slate-800 border-slate-700 text-slate-400'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                            <span>AI Sony Alpha: {aiEnhanceEnabled ? 'AKTIF' : 'OFF'}</span>
                          </button>

                          {aiEnhanceEnabled && (
                            <>
                              <button
                                type="button"
                                onClick={() => { setAiMode('natural'); setPhotoDirty(true); }}
                                className={`px-2 py-1.5 rounded-lg font-semibold border transition-all ${
                                  aiMode === 'natural'
                                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                Natural Studio
                              </button>
                              <button
                                type="button"
                                onClick={() => { setAiMode('pro'); setPhotoDirty(true); }}
                                className={`px-2 py-1.5 rounded-lg font-semibold border transition-all ${
                                  aiMode === 'pro'
                                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-300'
                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                Ultra Tajam (GM)
                              </button>
                              <button
                                type="button"
                                onClick={() => setCompareOriginal(prev => !prev)}
                                className={`px-2 py-1.5 rounded-lg font-semibold border transition-all ${
                                  compareOriginal
                                    ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                                }`}
                              >
                                {compareOriginal ? 'Menampilkan Asli' : 'Bandingkan Asli'}
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Interactive Crop & Zoom Sliders */}
                  {isCropActive && rawCropSource && (
                    <div className="pt-3 border-t border-slate-800 space-y-2.5 text-[11px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-amber-300 flex items-center space-x-1.5">
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Crop & Perbesar Foto (4:5 Potret)</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => { setCropZoom(1.3); setCropOffsetX(50); setCropOffsetY(20); setPhotoDirty(true); }}
                            className="px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-semibold"
                          >
                            Auto Portrait
                          </button>
                          <button
                            type="button"
                            onClick={() => { setCropZoom(1.0); setCropOffsetX(50); setCropOffsetY(50); setPhotoDirty(true); }}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold"
                          >
                            Reset 1.0x
                          </button>
                          {photoDirty && (
                            <button
                              type="button"
                              onClick={handleApplyAndUploadEditedPhoto}
                              disabled={isUploadingPhoto}
                              className="px-2.5 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold transition-all"
                            >
                              {isUploadingPhoto ? 'Mengunggah...' : '✓ Upload Hasil Edit'}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="space-y-1.5 bg-slate-950/60 border border-slate-800 rounded-xl p-2">
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="font-semibold">Zoom In / Out</span>
                            <span className="font-mono font-bold text-amber-300">{cropZoom.toFixed(2)}x</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => { setCropZoom(z => Math.max(0.6, parseFloat((z - 0.1).toFixed(2)))); setPhotoDirty(true); }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                              title="Zoom Out (-)"
                            >
                              <ZoomOut className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="range"
                              min="0.6"
                              max="3.5"
                              step="0.05"
                              value={cropZoom}
                              onChange={(e) => { setCropZoom(parseFloat(e.target.value)); setPhotoDirty(true); }}
                              className="w-full accent-amber-400 cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => { setCropZoom(z => Math.min(3.5, parseFloat((z + 0.1).toFixed(2)))); setPhotoDirty(true); }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                              title="Zoom In (+)"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5 bg-slate-950/60 border border-slate-800 rounded-xl p-2">
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="font-semibold">Geser Kiri ↔ Kanan</span>
                            <span className="font-mono font-bold text-sky-300">{cropOffsetX}%</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => { setCropOffsetX(x => Math.max(0, x - 5)); setPhotoDirty(true); }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                              title="Geser Kiri"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="1"
                              value={cropOffsetX}
                              onChange={(e) => { setCropOffsetX(parseInt(e.target.value, 10)); setPhotoDirty(true); }}
                              className="w-full accent-sky-400 cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => { setCropOffsetX(x => Math.min(100, x + 5)); setPhotoDirty(true); }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                              title="Geser Kanan"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5 bg-slate-950/60 border border-slate-800 rounded-xl p-2">
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="font-semibold">Geser Atas ↕ Bawah</span>
                            <span className="font-mono font-bold text-sky-300">{cropOffsetY}%</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => { setCropOffsetY(y => Math.max(0, y - 5)); setPhotoDirty(true); }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                              title="Geser Atas"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="1"
                              value={cropOffsetY}
                              onChange={(e) => { setCropOffsetY(parseInt(e.target.value, 10)); setPhotoDirty(true); }}
                              className="w-full accent-sky-400 cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => { setCropOffsetY(y => Math.min(100, y + 5)); setPhotoDirty(true); }}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                              title="Geser Bawah"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {photoNotice && (
                  <p className="mt-2 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2">
                    {photoNotice}
                  </p>
                )}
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
                  disabled={isUploadingPhoto}
                  className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 text-slate-950 text-xs font-extrabold uppercase tracking-wider transition-all shadow-glow-gold"
                >
                  {isUploadingPhoto ? 'Menunggu Foto...' : (editingCandidate ? 'Simpan Perubahan' : 'Tambahkan Calon')}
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
                  {dynamicClassOptions.map(c => (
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

      {/* ================= MODAL VERIFIKASI PASSWORD UNDUH LAPORAN ================= */}
      {pendingExportAction && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fade-in"
          onClick={() => setPendingExportAction(null)}
        >
          <div
            className="relative w-full max-w-md glass-panel rounded-3xl p-6 border border-amber-500/50 shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 mx-auto">
              <Lock className="w-6 h-6" />
            </div>

            <div>
              <h4 className="text-base font-bold text-white font-serif">
                Verifikasi Password Unduh Dokumen
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Untuk mengunduh <strong className="text-amber-300">{pendingExportAction.label}</strong>, masukkan Password / PIN Admin demi menjaga kerahasiaan perolehan suara.
              </p>
            </div>

            <form onSubmit={handleConfirmProtectedExport} className="space-y-3">
              <input
                type="password"
                value={exportPinInput}
                onChange={(e) => setExportPinInput(e.target.value)}
                placeholder="Masukkan Password / PIN Admin"
                className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-center text-sm text-white placeholder-slate-500 tracking-wider focus:outline-none focus:border-amber-400"
                autoFocus
              />

              {exportPinError && (
                <p className="text-xs text-rose-400 font-semibold">{exportPinError}</p>
              )}

              <div className="flex items-center space-x-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingExportAction(null)}
                  disabled={isVerifyingExport}
                  className="w-1/2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingExport}
                  className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 text-xs font-extrabold uppercase tracking-wider transition-all shadow-glow-gold"
                >
                  {isVerifyingExport ? 'Memverifikasi...' : 'Verifikasi & Unduh'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL VIEW FOTO CALON (LIGHTBOX) ================= */}
      {viewingPhotoModal && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fade-in"
          onClick={() => setViewingPhotoModal(null)}
        >
          <div
            className="relative w-full max-w-md glass-panel rounded-3xl p-5 border border-amber-500/50 shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                {viewingPhotoModal.badge}
              </span>
              <button
                type="button"
                onClick={() => setViewingPhotoModal(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <div className={`relative w-[288px] h-[360px] mx-auto rounded-2xl bg-slate-900 border-2 border-amber-400/50 overflow-hidden shadow-xl ${
              !viewingPhotoModal.isCustomCrop && isVectorAvatar(viewingPhotoModal.src) ? 'flex items-center justify-center p-3' : ''
            }`}>
              {viewingPhotoModal.isCustomCrop ? (() => {
                const lRect = lightboxImgSize
                  ? computePortraitDrawRect(lightboxImgSize.width, lightboxImgSize.height, 288, 360, {
                      zoom: viewingPhotoModal.zoom,
                      offsetX: viewingPhotoModal.offsetX,
                      offsetY: viewingPhotoModal.offsetY
                    })
                  : null;
                return (
                  <img
                    src={viewingPhotoModal.src}
                    alt={viewingPhotoModal.title}
                    onLoad={(ev) => {
                      setLightboxImgSize({
                        width: ev.currentTarget.naturalWidth || 1200,
                        height: ev.currentTarget.naturalHeight || 1500
                      });
                    }}
                    className={lRect ? 'select-none' : 'w-full h-full object-cover'}
                    style={
                      lRect
                        ? {
                            position: 'absolute',
                            left: `${lRect.drawX}px`,
                            top: `${lRect.drawY}px`,
                            width: `${lRect.drawW}px`,
                            height: `${lRect.drawH}px`,
                            maxWidth: 'none',
                            maxHeight: 'none'
                          }
                        : undefined
                    }
                  />
                );
              })() : (
                <img
                  src={viewingPhotoModal.src}
                  alt={viewingPhotoModal.title}
                  className={getCandidatePhotoImgClass(viewingPhotoModal.src)}
                />
              )}
            </div>

            <div>
              <h4 className="font-bold text-white text-base font-serif">{viewingPhotoModal.title}</h4>
              <p className="text-xs text-sky-300 font-semibold mt-0.5">{viewingPhotoModal.subtitle}</p>
            </div>

            <button
              type="button"
              onClick={() => setViewingPhotoModal(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all"
            >
              Tutup View Foto
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
