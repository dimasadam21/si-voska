import React, { useState, useEffect, useRef } from 'react';
import {
  X, Play, Pause, RotateCcw, Volume2, VolumeX,
  ChevronLeft, ChevronRight, CheckCircle2, Sparkles,
  Shield, Check, UserCheck, Award, ThumbsUp
} from 'lucide-react';

const TUTORIAL_STEPS = [
  {
    stepNumber: 1,
    title: "1. Sambutan & Pengenalan",
    subtitle: "Sistem Pemilihan Ketua OSIS Digital SMKN 1 Magelang",
    audioSrc: "/assets/audio/tutorial/step-1.mp3",
    caption: "Halo warga SMK Negeri 1 Magelang! Selamat datang di Si Voska, Sistem Pemilihan Ketua OSIS berbasis digital. Tonton panduan singkat ini sebelum Anda menggunakan hak suara.",
    badge: "PENGENALAN"
  },
  {
    stepNumber: 2,
    title: "2. Cari & Pilih Nama Siswa",
    subtitle: "Pencocokan Otomatis dengan Daftar Pemilih Tetap (DPT)",
    audioSrc: "/assets/audio/tutorial/step-2.mp3",
    caption: "Langkah pertama: Pada layar awal, ketikkan nama lengkap Anda pada kolom nama siswa. Sistem akan otomatis mencocokkan nama Anda dengan Daftar Pemilih Tetap resmi. Klik nama Anda yang muncul.",
    badge: "LANGKAH 1"
  },
  {
    stepNumber: 3,
    title: "3. Pilih Kelas & Verifikasi DPT",
    subtitle: "Pastikan Muncul Centang Hijau Terverifikasi",
    audioSrc: "/assets/audio/tutorial/step-3.mp3",
    caption: "Langkah kedua: Pilih kelas Anda sesuai data presensi sekolah. Pastikan muncul tanda centang hijau Terverifikasi DPT. Setelah itu, klik tombol 'Mulai Memilih' untuk masuk ke bilik suara.",
    badge: "LANGKAH 2"
  },
  {
    stepNumber: 4,
    title: "4. Di Bilik Suara: Tentukan Calon",
    subtitle: "Amati Visi Misi & Klik Tombol PILIH",
    audioSrc: "/assets/audio/tutorial/step-4.mp3",
    caption: "Langkah ketiga: Di bilik suara digital, amati nomor urut, foto, nama, serta visi dan misi para calon. Tentukan pilihan terbaik Anda, lalu klik tombol 'PILIH' pada kartu kandidat.",
    badge: "LANGKAH 3"
  },
  {
    stepNumber: 5,
    title: "5. Konfirmasi Pilihan & Selesai",
    subtitle: "Suara Sah Terverifikasi & Langsung Tercatat",
    audioSrc: "/assets/audio/tutorial/step-5.mp3",
    caption: "Langkah keempat: Jendela konfirmasi akan muncul. Periksa kembali pilihan Anda, lalu klik 'Ya, Saya Yakin'. Suara Anda berhasil dicatat secara sah dan rahasia. Ingat, satu siswa hanya bisa memilih satu kali!",
    badge: "SELESAI"
  }
];

export default function TutorialVideoModal({ isOpen, onClose, onStartVoting }) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef(null);
  const currentStep = TUTORIAL_STEPS[currentStepIndex];

  // Play audio when step changes or when modal opens
  useEffect(() => {
    if (!isOpen) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      return;
    }

    if (!audioRef.current) {
      audioRef.current = new Audio(currentStep.audioSrc);
    } else {
      audioRef.current.src = currentStep.audioSrc;
      audioRef.current.currentTime = 0;
    }

    audioRef.current.muted = isMuted;

    const audio = audioRef.current;

    const handleLoadedMetadata = () => {
      setDuration(audio.duration || 1);
    };

    const handleTimeUpdate = () => {
      if (audio.duration) {
        setCurrentTime(audio.currentTime);
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    const handleEnded = () => {
      // Auto advance to next step if available
      if (currentStepIndex < TUTORIAL_STEPS.length - 1) {
        setCurrentStepIndex(prev => prev + 1);
      } else {
        setIsPlaying(false);
        setProgress(100);
      }
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    if (isPlaying) {
      audio.play().catch(err => {
        console.warn('Autoplay prevented by browser:', err);
        setIsPlaying(false);
      });
    }

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [currentStepIndex, isOpen]);

  // Handle Play / Pause toggle
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  // Handle Mute toggle
  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
    }
    setIsMuted(!isMuted);
  };

  // Handle Step navigation
  const handleNextStep = () => {
    if (currentStepIndex < TUTORIAL_STEPS.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
      setIsPlaying(true);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
      setIsPlaying(true);
    }
  };

  const handleSeek = (e) => {
    if (!audioRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newPercent = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = newPercent * duration;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
    setProgress(newPercent * 100);
  };

  const handleReplay = () => {
    setCurrentStepIndex(0);
    setProgress(0);
    setCurrentTime(0);
    setIsPlaying(true);
    if (audioRef.current) {
      audioRef.current.src = TUTORIAL_STEPS[0].audioSrc;
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  };

  const formatTime = (secs) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl glass-panel rounded-3xl border border-red-500/40 shadow-2xl flex flex-col overflow-hidden bg-slate-950">

        {/* ================= MODAL HEADER ================= */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-white shadow-md">
              <Play className="w-4 h-4 fill-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-white text-sm sm:text-base font-serif">
                  Video Tutorial Tata Cara Voting
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-bold flex items-center gap-1 animate-pulse">
                  <Volume2 className="w-3 h-3" /> Ada Suara Panduan
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Si Voska • Sistem Pemilihan Ketua OSIS SMK Negeri 1 Magelang
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if (audioRef.current) audioRef.current.pause();
              onClose();
            }}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ================= VIDEO PLAYER SCREEN ================= */}
        <div className="relative w-full bg-slate-950 aspect-video max-h-[52vh] flex items-center justify-center overflow-hidden border-b border-slate-800 select-none">

          {/* Ambient Glow */}
          <div className="absolute inset-0 bg-radial from-red-950/20 via-slate-950/80 to-slate-950 pointer-events-none"></div>

          {/* Animated Video Simulation Content */}
          <div className="relative z-10 w-full h-full p-4 sm:p-6 flex flex-col items-center justify-center text-center">

            {/* SCENE 1: SAMBUTAN & INTRO */}
            {currentStepIndex === 0 && (
              <div className="space-y-4 animate-scale-up max-w-lg">
                <div className="flex items-center justify-center space-x-4">
                  <img src="/assets/images/mascot-left.png" alt="Maskot Biru" className="h-20 sm:h-24 w-auto object-contain animate-float" />
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-glow-gold flex items-center justify-center">
                    <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center">
                      <Shield className="w-9 h-9 text-amber-400" />
                    </div>
                  </div>
                  <img src="/assets/images/mascot-right.png" alt="Maskot Oranye" className="h-20 sm:h-24 w-auto object-contain animate-float-reverse" />
                </div>
                <div>
                  <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold uppercase tracking-wider">
                    SMK Negeri 1 Magelang
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-white font-serif mt-2">
                    Selamat Datang di Si Voska
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1">
                    Sistem Pemilihan Ketua OSIS Digital — Jujur, Adil, Langsung, Bebas, dan Rahasia.
                  </p>
                </div>
              </div>
            )}

            {/* SCENE 2: CARI NAMA SISWA */}
            {currentStepIndex === 1 && (
              <div className="w-full max-w-md space-y-3 animate-fade-in">
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 shadow-xl text-left">
                  <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4" /> 1. Ketik Nama Lengkap Anda
                  </p>
                  <div className="relative mt-2">
                    <input
                      readOnly
                      type="text"
                      value="ACHMAD SAIFUL ANAM"
                      className="w-full px-4 py-2.5 bg-slate-950 border-2 border-amber-400 rounded-xl text-sm font-bold text-white shadow-glow-gold"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[11px] text-amber-400 font-bold bg-amber-500/20 px-2 py-0.5 rounded-md border border-amber-500/30">
                      <Check className="w-3.5 h-3.5" /> DPT
                    </div>
                  </div>

                  {/* Autocomplete dropdown simulation */}
                  <div className="mt-2 p-1.5 rounded-xl bg-slate-950 border border-slate-700 space-y-1 shadow-lg animate-scale-up">
                    <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-amber-300">ACHMAD SAIFUL ANAM</p>
                        <p className="text-[10px] text-slate-400">Kelas: X TKP • NIS: 2626122</p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                        PILIH ↵
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  💡 Hanya siswa yang terdaftar di DPT resmi yang dapat memilih.
                </p>
              </div>
            )}

            {/* SCENE 3: PILIH KELAS & VERIFIKASI */}
            {currentStepIndex === 2 && (
              <div className="w-full max-w-md space-y-3 animate-fade-in">
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-emerald-500/30 shadow-xl text-left space-y-3">
                  <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> 2. Pilih Kelas & Verifikasi
                  </p>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Kelas Terdaftar:</label>
                    <div className="px-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm font-semibold text-white flex items-center justify-between">
                      <span>X TKP (Teknik Konstruksi & Perumahan)</span>
                      <Check className="w-4 h-4 text-emerald-400" />
                    </div>
                  </div>

                  {/* Green verified badge */}
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center space-x-2 text-xs text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span><strong>Terverifikasi DPT Resmi:</strong> Anda berhak menggunakan 1 hak suara.</span>
                  </div>

                  {/* Button simulation */}
                  <button
                    type="button"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-extrabold text-xs shadow-glow-gold flex items-center justify-center space-x-2 animate-pulse"
                  >
                    <span>Mulai Memilih / Tentukan Pilihan ➔</span>
                  </button>
                </div>
              </div>
            )}

            {/* SCENE 4: PILIH CALON DI BILIK SUARA */}
            {currentStepIndex === 3 && (
              <div className="w-full max-w-xl space-y-2 animate-fade-in">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold">
                  BILIK SUARA DIGITAL
                </span>
                <h4 className="text-sm font-bold text-white">
                  3. Klik Tombol "PILIH" Pada Calon Pilihan Anda
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-left">
                  {/* Candidate 1 Highlighted */}
                  <div className="p-2 rounded-xl bg-gradient-to-b from-amber-500/25 to-slate-900 border-2 border-amber-400 shadow-glow-gold flex flex-col items-center">
                    <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-bold text-[10px] flex items-center justify-center mb-1">01</span>
                    <div className="w-10 h-12 bg-slate-800 rounded-lg overflow-hidden mb-1 flex items-center justify-center">
                      <Award className="w-6 h-6 text-amber-400" />
                    </div>
                    <p className="text-[10px] font-bold text-white truncate w-full text-center">Arya Pratama</p>
                    <p className="text-[8px] text-slate-400 truncate w-full text-center">XI RPL 1</p>
                    <div className="mt-1.5 w-full py-1 rounded bg-amber-400 text-slate-950 font-extrabold text-[9px] text-center shadow-md animate-bounce-subtle">
                      ✓ PILIH SAYA
                    </div>
                  </div>

                  {/* Candidate 2 */}
                  <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col items-center opacity-70">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 font-bold text-[10px] flex items-center justify-center mb-1">02</span>
                    <div className="w-10 h-12 bg-slate-800 rounded-lg overflow-hidden mb-1 flex items-center justify-center">
                      <Award className="w-6 h-6 text-slate-500" />
                    </div>
                    <p className="text-[10px] font-bold text-white truncate w-full text-center">Nabila Zahra</p>
                    <p className="text-[8px] text-slate-400 truncate w-full text-center">XI TKJ 2</p>
                    <div className="mt-1.5 w-full py-1 rounded bg-slate-800 text-slate-400 font-bold text-[9px] text-center">
                      PILIH
                    </div>
                  </div>

                  {/* Candidate 3 */}
                  <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col items-center opacity-70">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 font-bold text-[10px] flex items-center justify-center mb-1">03</span>
                    <div className="w-10 h-12 bg-slate-800 rounded-lg overflow-hidden mb-1 flex items-center justify-center">
                      <Award className="w-6 h-6 text-slate-500" />
                    </div>
                    <p className="text-[10px] font-bold text-white truncate w-full text-center">Rizky F.</p>
                    <p className="text-[8px] text-slate-400 truncate w-full text-center">XI TP 1</p>
                    <div className="mt-1.5 w-full py-1 rounded bg-slate-800 text-slate-400 font-bold text-[9px] text-center">
                      PILIH
                    </div>
                  </div>

                  {/* Candidate 4 */}
                  <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col items-center opacity-70">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 font-bold text-[10px] flex items-center justify-center mb-1">04</span>
                    <div className="w-10 h-12 bg-slate-800 rounded-lg overflow-hidden mb-1 flex items-center justify-center">
                      <Award className="w-6 h-6 text-slate-500" />
                    </div>
                    <p className="text-[10px] font-bold text-white truncate w-full text-center">Devina A.</p>
                    <p className="text-[8px] text-slate-400 truncate w-full text-center">XI DKV 1</p>
                    <div className="mt-1.5 w-full py-1 rounded bg-slate-800 text-slate-400 font-bold text-[9px] text-center">
                      PILIH
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SCENE 5: KONFIRMASI & SUKSES */}
            {currentStepIndex === 4 && (
              <div className="w-full max-w-md space-y-3 animate-scale-up">
                <div className="p-4 rounded-2xl bg-slate-900/95 border border-emerald-500/40 shadow-2xl text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
                    <ThumbsUp className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-white font-serif">
                    Suara Sah Berhasil Dicatat! 🎉
                  </h4>
                  <p className="text-xs text-slate-300">
                    Terima kasih telah berpartisipasi dalam Pemilos SMKN 1 Magelang. Pilihan Anda rahasia dan aman.
                  </p>
                  <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-amber-300 font-mono">
                    ID Suara: SKN-20261125-OK
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Real-time Subtitle Bar (CC) with Voice Wave */}
          <div className="absolute bottom-2 left-4 right-4 z-20 p-2.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 shadow-lg flex items-center space-x-3 text-left">
            <div className="flex items-center space-x-1 flex-shrink-0 text-red-400">
              <span className={`w-1 h-3 rounded-full bg-red-400 ${isPlaying ? 'animate-pulse' : ''}`}></span>
              <span className={`w-1 h-5 rounded-full bg-amber-400 ${isPlaying ? 'animate-pulse delay-100' : ''}`}></span>
              <span className={`w-1 h-4 rounded-full bg-red-400 ${isPlaying ? 'animate-pulse delay-200' : ''}`}></span>
            </div>
            <p className="text-xs text-slate-200 font-medium leading-relaxed flex-1 line-clamp-2">
              <span className="font-bold text-amber-300 mr-1.5">[{currentStep.badge}]</span>
              {currentStep.caption}
            </p>
          </div>

        </div>

        {/* ================= VIDEO CONTROLS BAR ================= */}
        <div className="px-5 py-3 bg-slate-900 border-t border-slate-800 flex flex-col space-y-2.5">

          {/* Progress Bar (Scrubbable) */}
          <div
            onClick={handleSeek}
            className="w-full h-2 bg-slate-800 hover:h-2.5 rounded-full cursor-pointer relative overflow-hidden transition-all group"
          >
            <div
              className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-amber-500 rounded-full transition-all duration-150"
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          {/* Control Buttons & Timeline */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handlePrevStep}
                disabled={currentStepIndex === 0}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 transition-colors"
                title="Langkah Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold flex items-center space-x-1.5 shadow-md transition-all"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 fill-white" /> : <Play className="w-3.5 h-3.5 fill-white" />}
                <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
              </button>

              <button
                type="button"
                onClick={handleNextStep}
                disabled={currentStepIndex === TUTORIAL_STEPS.length - 1}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 transition-colors"
                title="Langkah Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                title="Putar Ulang dari Awal"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className={`p-1.5 rounded-lg transition-colors ${isMuted ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                title={isMuted ? "Aktifkan Suara" : "Bisukan Suara"}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <span className="font-mono text-[11px] text-slate-400">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            {/* Step Indicators */}
            <div className="flex items-center space-x-1">
              {TUTORIAL_STEPS.map((s, idx) => (
                <button
                  key={s.stepNumber}
                  type="button"
                  onClick={() => {
                    setCurrentStepIndex(idx);
                    setIsPlaying(true);
                  }}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                    currentStepIndex === idx
                      ? 'bg-amber-400 text-slate-950 shadow-glow-gold'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            {/* Ready to vote CTA */}
            <div>
              <button
                type="button"
                onClick={() => {
                  if (audioRef.current) audioRef.current.pause();
                  onClose();
                  if (onStartVoting) onStartVoting();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md transition-all flex items-center space-x-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Saya Siap Memilih!</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
