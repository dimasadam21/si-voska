import React, { useState, useEffect, useRef, useMemo } from 'react';
import { User, CheckCircle2, ArrowRight, ShieldCheck, Award, Search, Sparkles, AlertTriangle, XCircle } from 'lucide-react';

export default function WelcomeScreen({ onStartVoting, votingOpen, settings, students = [], votes = [], localVotedKeys = [] }) {
  const [voterName, setVoterName] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Settingan default: DPT yang sudah memilih TIDAK bisa memilih lagi
  const singleVoteOnly = settings?.singleVoteOnly !== false;

  // O(1) lookup set for voted keys (avoids linear scans across 1,789 DPT rows on every keystroke)
  const votedKeySet = useMemo(() => {
    const set = new Set(Array.isArray(localVotedKeys) ? localVotedKeys : []);
    for (const v of votes || []) {
      if (v?.voterName && v?.voterClass) {
        set.add(`${v.voterName.trim().toLowerCase()}__${v.voterClass.trim().toLowerCase()}`);
      }
    }
    return set;
  }, [votes, localVotedKeys]);

  // Helper: Cek apakah siswa sudah memilih (O(1) lookup)
  const checkHasVoted = (student) => {
    if (!student) return false;
    if (student.hasVoted) return true;
    const key = `${student.name.trim().toLowerCase()}__${student.className.trim().toLowerCase()}`;
    return votedKeySet.has(key);
  };

  // Close dropdown when clicked outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter suggestions as user types
  const handleInputChange = (e) => {
    const query = e.target.value;
    setVoterName(query);
    setErrorMsg('');

    if (query.trim().length >= 1) {
      const qLower = query.trim().replace(/\s+/g, ' ').toLowerCase();
      const matched = students.filter(s =>
        String(s.name || '').replace(/\s+/g, ' ').toLowerCase().includes(qLower) ||
        (s.className && String(s.className).replace(/\s+/g, ' ').toLowerCase().includes(qLower)) ||
        (s.nis && String(s.nis).toLowerCase().includes(qLower))
      ).slice(0, 25); // top 25 suggestions

      setSuggestions(matched);
      setShowDropdown(matched.length > 0);

      // Check if exact match
      const exact = students.find(s => String(s.name || '').replace(/\s+/g, ' ').trim().toLowerCase() === qLower);
      if (exact) {
        setSelectedStudent(exact);
      } else {
        setSelectedStudent(null);
      }
    } else {
      setSuggestions([]);
      setShowDropdown(false);
      setSelectedStudent(null);
    }
  };

  // When student selects an option from dropdown
  const handleSelectStudent = (student) => {
    setVoterName(student.name);
    setSelectedStudent(student);
    setShowDropdown(false);
    setErrorMsg('');
  };

  // Current detected student & status (terkunci jika singleVoteOnly aktif)
  const currentStudent = selectedStudent || students.find(s => s.name.trim().toLowerCase() === voterName.trim().toLowerCase());
  const isCurrentStudentVoted = singleVoteOnly && currentStudent ? checkHasVoted(currentStudent) : false;

  // Submit voting
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!votingOpen) {
      setErrorMsg('Mohon maaf, sesi pemilihan sedang ditutup oleh panitia.');
      return;
    }
    if (!voterName.trim()) {
      setErrorMsg('Silakan ketik atau pilih nama lengkap Anda terlebih dahulu.');
      return;
    }

    // 1. Validasi: Wajib terdaftar di DPT resmi
    if (!currentStudent) {
      setErrorMsg(`Nama "${voterName.trim()}" TIDAK TERDAFTAR dalam Daftar Pemilih Tetap (DPT) resmi SMKN 1 Magelang. Hanya siswa yang terdaftar di DPT yang dapat memilih.`);
      return;
    }

    // 2. Validasi: Hanya bisa sekali memilih
    if (isCurrentStudentVoted) {
      setErrorMsg(`Pemilih atas nama "${currentStudent.name}" (${currentStudent.className}) SUDAH MENGGUNAKAN HAK SUARA sebelumnya dan tidak dapat memilih lagi!`);
      return;
    }

    onStartVoting({
      studentId: currentStudent.id,
      name: currentStudent.name,
      className: currentStudent.className
    });
  };

  return (
    <div className="relative h-full w-full flex flex-col justify-between px-3 sm:px-6 lg:px-8 py-1.5 sm:py-2 overflow-hidden">

      {/* Background Ambient Glows (lightweight radial gradients instead of expensive blur filters) */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_60%_40%_at_50%_20%,rgba(14,165,233,0.12),transparent_70%),radial-gradient(circle_at_25%_35%,rgba(245,158,11,0.08),transparent_50%),radial-gradient(circle_at_75%_35%,rgba(99,102,241,0.08),transparent_50%)]"></div>

      {/* Main 3-Column Balanced Stage */}
      <div className="w-full max-w-7xl mx-auto flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-center">

        {/* ================= MASKOT KIRI (Robot Biru SKANISA) ================= */}
        <div className="hidden lg:flex lg:col-span-3 flex-col items-center justify-center animate-float-slow">
          <div className="relative group w-full max-w-[235px]">
            <div className="absolute -inset-1.5 bg-gradient-to-r from-sky-500 to-cyan-400 rounded-3xl blur-md opacity-30 group-hover:opacity-50 transition duration-500"></div>

            <div className="relative bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-3 rounded-3xl border border-sky-500/30 shadow-2xl flex flex-col items-center">
              <div className="w-full h-[32vh] max-h-[280px] overflow-hidden rounded-2xl flex items-center justify-center bg-radial from-sky-950/40 to-transparent">
                <img
                  src="/assets/images/mascot-left.png"
                  alt="Maskot Si Voska SKANISA (Biru)"
                  className="h-full w-auto object-contain drop-shadow-[0_12px_18px_rgba(2,132,199,0.4)] transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              <div className="mt-2.5 w-full bg-sky-950/80 border border-sky-400/30 rounded-xl px-2.5 py-1.5 text-center shadow-md">
                <p className="text-[11px] font-bold text-sky-200">
                  "Halo Warga SKANISA! 👋"
                </p>
                <p className="text-[10px] text-slate-300">
                  Ketik namamu & tentukan masa depan!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ================= CENTER COLUMN: WELCOME & INPUT BOX & TOMBOL PILIH ================= */}
        <div className="lg:col-span-6 flex flex-col items-center text-center px-1 sm:px-2">

          {/* Top Academic Badge */}
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/10 via-amber-400/15 to-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] sm:text-xs font-semibold tracking-wider uppercase mb-1.5 shadow-sm">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>PEMILIHAN KETUA OSIS RESMI SMKN 1 MAGELANG</span>
          </div>

          {/* Heading */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight font-serif">
            Selamat Datang di{' '}
            <span className="font-serif gold-gradient-text tracking-wide drop-shadow-sm inline-block">
              Si Voska
            </span>
          </h1>

          <h2 className="text-sm sm:text-base font-bold text-sky-400 tracking-wide mt-0.5">
            (Sistem Voting SKANISA)
          </h2>

          <p className="text-xs text-slate-300 font-medium">
            SMK Negeri 1 Magelang • Periode {settings?.academicYear || '2026/2027'}
          </p>

          <p className="text-[11px] sm:text-xs text-slate-400 max-w-md mx-auto leading-relaxed mt-1 mb-3">
            Cukup ketik nama Anda, nama dan kelas akan otomatis terdeteksi untuk membuka bilik suara.
          </p>

          {/* Mobile Mascot Thumbnail Row */}
          <div className="flex lg:hidden items-center justify-center space-x-4 mb-1.5">
            <img src="/assets/images/mascot-left.png" alt="Maskot Biru" className="h-12 sm:h-14 w-auto object-contain drop-shadow" />
            <img src="/assets/images/mascot-right.png" alt="Maskot Oranye" className="h-12 sm:h-14 w-auto object-contain drop-shadow" />
          </div>

          {/* ================= INPUT FORM CARD ================= */}
          <div className="w-full max-w-lg relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-amber-500/30 via-sky-500/30 to-amber-500/30 rounded-3xl blur-md opacity-70"></div>

            <div className="relative glass-panel rounded-3xl p-4 sm:p-5 border border-amber-500/30 shadow-card-lux text-left">

              {errorMsg && (
                <div className="mb-3 p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] text-center font-medium">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">

                {/* Single Input: Nama Pemilih */}
                <div className="relative" ref={dropdownRef}>
                  <label className="block text-[11px] font-bold text-slate-200 mb-1 ml-1">
                    Nama Lengkap Pemilih <span className="text-amber-400">*</span>
                  </label>

                  <div className="relative rounded-2xl shadow-inner">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Search className="h-4 w-4 text-amber-400" />
                    </div>
                    <input
                      ref={inputRef}
                      type="text"
                      value={voterName}
                      onChange={handleInputChange}
                      onFocus={() => {
                        if (voterName.trim().length >= 1 && suggestions.length > 0) {
                          setShowDropdown(true);
                        }
                      }}
                      placeholder="Ketik nama Anda (contoh: Muhammad Rizky / Bima...)"
                      className="block w-full pl-10 pr-9 py-3 bg-slate-900/90 border border-slate-700/80 rounded-2xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all font-medium"
                      autoFocus
                      autoComplete="off"
                    />
                    {voterName && (
                      <button
                        type="button"
                        onClick={() => {
                          setVoterName('');
                          setSelectedStudent(null);
                          setShowDropdown(false);
                          inputRef.current?.focus();
                        }}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white text-xs font-bold"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Autocomplete Suggestions Dropdown (solid opaque background prevents text bleed-through) */}
                  {showDropdown && suggestions.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 mt-1.5 bg-[#0b1628] border border-amber-500/50 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.92)] overflow-y-auto max-h-52 divide-y divide-slate-800">
                      <div className="sticky top-0 z-10 px-3.5 py-2 text-[10px] uppercase font-bold text-amber-300 tracking-wider bg-[#070f1d] border-b border-slate-800">
                        Pilih Nama Siswa (DPT SKANISA)
                      </div>
                      {suggestions.map((student, idx) => {
                        const voted = checkHasVoted(student);
                        return (
                          <div
                            key={student.id || idx}
                            onClick={() => handleSelectStudent(student)}
                            className="px-3.5 py-2.5 bg-[#0b1628] hover:bg-slate-800 cursor-pointer flex items-center justify-between gap-2 transition-colors group"
                          >
                            <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                              <div className={`w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0 transition-colors ${voted
                                ? 'bg-rose-950 border-rose-500/40 text-rose-400'
                                : 'bg-sky-950 border-sky-500/30 text-sky-400 group-hover:border-amber-400'
                                }`}>
                                <User className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors truncate">
                                  {student.name}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  NIS: {student.nis || '-'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center flex-shrink-0">
                              {singleVoteOnly && voted ? (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 whitespace-nowrap">
                                  Sudah Memilih 🔒
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                                  {student.className}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Status Validasi DPT & Hak Suara */}
                {currentStudent ? (
                  isCurrentStudentVoted ? (
                    <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-between gap-2 animate-fade-in shadow-md">
                      <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-xl bg-rose-500/25 border border-rose-500/50 flex items-center justify-center text-rose-400 flex-shrink-0">
                          <XCircle className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] uppercase font-black text-rose-400 tracking-wider">
                            HAK SUARA SUDAH DIGUNAKAN
                          </p>
                          <p className="text-xs font-bold text-white truncate mt-0.5">
                            {currentStudent.name}
                          </p>
                          <p className="text-[10px] text-rose-300/90 mt-0.5">
                            Satu pemilih hanya berhak memilih 1 kali.
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700 flex-shrink-0">
                        {currentStudent.className}
                      </span>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-gradient-to-r from-sky-950/80 via-slate-900/90 to-amber-950/80 border border-emerald-500/40 flex items-center justify-between gap-2 animate-fade-in">
                      <div className="flex items-center space-x-2 min-w-0 flex-1">
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 flex-shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] uppercase font-bold text-emerald-400 leading-none">
                            Terverifikasi DPT Resmi
                          </p>
                          <p className="text-xs font-bold text-white truncate mt-0.5">
                            {currentStudent.name}
                          </p>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          {currentStudent.className}
                        </span>
                      </div>
                    </div>
                  )
                ) : !showDropdown && voterName.trim().length >= 1 && suggestions.length > 0 ? (
                  <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center space-x-2 text-sky-300 text-xs animate-fade-in">
                    <Search className="w-4 h-4 text-sky-400 flex-shrink-0" />
                    <span>Ditemukan {suggestions.length} nama cocok di DPT. Klik kolom nama di atas untuk memilih.</span>
                  </div>
                ) : voterName.trim().length >= 3 && suggestions.length === 0 ? (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center space-x-2 text-amber-300 text-xs animate-fade-in">
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                    <span>Nama belum terdaftar di DPT resmi. Ketik nama lengkap sesuai presensi.</span>
                  </div>
                ) : null}

                {/* Tombol PILIH (Mewah & Elegan) */}
                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={!currentStudent || isCurrentStudentVoted}
                    className={`w-full relative group overflow-hidden rounded-2xl p-0.5 font-bold transition-all duration-300 ${!currentStudent || isCurrentStudentVoted
                      ? 'opacity-60 cursor-not-allowed'
                      : 'shadow-glow-gold hover:shadow-glow-blue'
                      }`}
                  >
                    <div className={`absolute inset-0 rounded-2xl transition-all ${isCurrentStudentVoted
                      ? 'bg-rose-900/50'
                      : !currentStudent
                        ? 'bg-slate-700/50'
                        : 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 group-hover:from-amber-400 group-hover:to-sky-500'
                      }`}></div>
                    <div className="relative px-5 py-3 sm:py-3.5 bg-gradient-to-r from-[#0b192c] to-[#0f2744] group-hover:bg-opacity-80 rounded-2xl flex items-center justify-center space-x-2.5 transition-colors">
                      <span className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase">
                        {isCurrentStudentVoted
                          ? 'SUDAH MEMILIH (HAK SUARA TELAH DIGUNAKAN)'
                          : !currentStudent
                            ? 'PILIH NAMA DARI DPT RESMI'
                            : 'PILIH (MASUK KE BILIK SUARA)'}
                      </span>
                      {(!currentStudent || isCurrentStudentVoted) ? null : (
                        <ArrowRight className="w-4 h-4 text-amber-400 group-hover:translate-x-1.5 transition-transform duration-300" />
                      )}
                    </div>
                  </button>
                </div>

              </form>

              {/* Security & Secrecy Note */}
              <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-center space-x-2 text-[10px] text-slate-400 text-center">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>Pilihan dijamin 100% Rahasia, Aman, Bebas, dan Sah</span>
              </div>

            </div>
          </div>

        </div>

        {/* ================= MASKOT KANAN (Robot Oranye SKANISA) ================= */}
        <div className="hidden lg:flex lg:col-span-3 flex-col items-center justify-center animate-float-reverse">
          <div className="relative group w-full max-w-[235px]">
            <div className="absolute -inset-1.5 bg-gradient-to-r from-amber-500 to-orange-400 rounded-3xl blur-md opacity-30 group-hover:opacity-50 transition duration-500"></div>

            <div className="relative bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-3 rounded-3xl border border-amber-500/30 shadow-2xl flex flex-col items-center">
              <div className="w-full h-[32vh] max-h-[280px] overflow-hidden rounded-2xl flex items-center justify-center bg-radial from-amber-950/40 to-transparent">
                <img
                  src="/assets/images/mascot-right.png"
                  alt="Maskot Si Voska SKANISA (Oranye)"
                  className="h-full w-auto object-contain drop-shadow-[0_12px_18px_rgba(245,158,11,0.4)] transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              <div className="mt-2.5 w-full bg-amber-950/80 border border-amber-400/30 rounded-xl px-2.5 py-1.5 text-center shadow-md">
                <p className="text-[11px] font-bold text-amber-200">
                  "Ayo Memilih! ✨"
                </p>
                <p className="text-[10px] text-slate-300">
                  Pilih calon pilihan hatimu!
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Footer Note */}
      <div className="text-center text-[10px] text-slate-500 py-0.5">
        Si Voska • Komisi Pemilihan OSIS SMK Negeri 1 Magelang
      </div>

    </div>
  );
}
