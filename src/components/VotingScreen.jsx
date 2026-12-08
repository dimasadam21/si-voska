import React, { useState } from 'react';
import { Check, AlertTriangle, ArrowLeft, ShieldCheck, UserCheck, ArrowRight, CheckCircle2, Eye, X } from 'lucide-react';
import { isVectorAvatar, getCandidatePhotoImgClass } from '../utils/photoUtils';

export default function VotingScreen({
  voter,
  candidates = [],
  mpkCandidates = [],
  onVoteSubmit,
  onBackToWelcome,
  isSubmitting
}) {
  const [votingStage, setVotingStage] = useState('osis'); // 'osis' | 'mpk'
  const [selectedOsisCandidate, setSelectedOsisCandidate] = useState(null);
  const [pendingCandidate, setPendingCandidate] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [viewPhotoCandidate, setViewPhotoCandidate] = useState(null);

  const isMpkStage = votingStage === 'mpk';
  const activeCandidates = isMpkStage ? mpkCandidates : candidates;

  const handleSelectCandidate = (candidate) => {
    setPendingCandidate(candidate);
    setShowConfirmModal(true);
  };

  const handleConfirmVote = () => {
    if (!pendingCandidate) return;

    if (!isMpkStage) {
      if (mpkCandidates && mpkCandidates.length > 0) {
        // Tahap 1 selesai -> Lanjut ke Tahap 2: PEMILIHAN KETUA MPK
        setSelectedOsisCandidate(pendingCandidate);
        setShowConfirmModal(false);
        setPendingCandidate(null);
        setVotingStage('mpk');
        return;
      }
      // Fallback jika tidak ada calon MPK
      onVoteSubmit(pendingCandidate, null);
      return;
    }

    // Tahap 2 (MPK) selesai -> Kirim suara OSIS & MPK bersamaan
    onVoteSubmit(selectedOsisCandidate, pendingCandidate);
  };

  const handleBackAction = () => {
    if (isMpkStage) {
      setVotingStage('osis');
      setPendingCandidate(null);
      setShowConfirmModal(false);
    } else {
      onBackToWelcome();
    }
  };

  // Responsive full-width grid sizing so OSIS & MPK photos stretch edge-to-edge across the screen cleanly
  const gridColsClass =
    activeCandidates.length <= 2
      ? 'grid-cols-2 w-full gap-2.5 sm:gap-3'
      : activeCandidates.length === 3
        ? 'grid-cols-3 w-full gap-2 sm:gap-3'
        : activeCandidates.length === 4
          ? 'grid-cols-2 lg:grid-cols-4 w-full gap-2 sm:gap-2.5'
          : activeCandidates.length <= 6
            ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 w-full gap-1.5 sm:gap-2'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 w-full gap-2 sm:gap-2.5';

  return (
    <div className="h-full w-full px-1.5 sm:px-2.5 py-1 flex flex-col justify-between overflow-hidden">

      {/* ================= PROMINENT HEADER BAR WITH STAGE TITLE ================= */}
      <div className="flex-shrink-0 flex items-center justify-between gap-2 pb-1 border-b border-slate-800/80">

        {/* Back Button */}
        <button
          type="button"
          onClick={handleBackAction}
          disabled={isSubmitting}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-300 hover:text-amber-300 transition-colors bg-slate-900/80 border border-slate-700 hover:border-amber-500/40 px-3 py-1.5 rounded-xl flex-shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{isMpkStage ? 'Ubah Pilihan OSIS' : 'Kembali'}</span>
        </button>

        {/* Center Official Title */}
        <div className="text-center flex-1 px-2 min-w-0">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            <span className={`px-2.5 py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider border ${
              isMpkStage
                ? 'bg-sky-950/90 text-sky-300 border-sky-400/60'
                : 'bg-amber-950/90 text-amber-300 border-amber-400/60'
            }`}>
              {mpkCandidates.length > 0 ? (isMpkStage ? 'Tahap 2 dari 2' : 'Tahap 1 dari 2') : 'Surat Suara'}
            </span>
            <h1 className={`px-3.5 sm:px-5 py-1 sm:py-1.5 rounded-xl text-xs sm:text-base lg:text-xl font-black uppercase tracking-wider font-serif leading-none border-2 ${
              isMpkStage
                ? 'bg-gradient-to-r from-sky-400 via-cyan-300 to-teal-300 text-slate-950 border-cyan-100/80 shadow-[0_0_24px_rgba(56,189,248,0.5)]'
                : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 text-slate-950 border-amber-100/80 shadow-[0_0_24px_rgba(245,158,11,0.5)]'
            }`}>
              {isMpkStage ? 'PEMILIHAN KETUA MPK' : 'PEMILIHAN KETUA OSIS'}
            </h1>
            <span className="hidden md:inline px-2 py-1 rounded-lg bg-slate-800/90 text-slate-200 border border-slate-600/80 text-[9px] font-bold">
              SMKN 1 MAGELANG
            </span>
          </div>

          <div className="flex items-center justify-center gap-2 mt-0.5">
            {isMpkStage && selectedOsisCandidate ? (
              <p className="text-[10px] sm:text-[11px] text-emerald-300 font-semibold flex items-center gap-1 truncate">
                <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                <span>Ketua OSIS Terpilih: No. {selectedOsisCandidate.number} ({selectedOsisCandidate.name}) • Sekarang pilih Ketua MPK</span>
              </p>
            ) : (
              <p className="text-[10px] text-slate-400 truncate hidden sm:block">
                Sentuh tombol <strong className={isMpkStage ? 'text-sky-400' : 'text-amber-400'}>"PILIH"</strong> di bawah calon pilihan Anda untuk menentukan masa depan SKANISA
              </p>
            )}
          </div>
        </div>

        {/* Active Voter Badge */}
        <div className="flex items-center space-x-2 bg-slate-900/90 border border-amber-500/30 px-2.5 sm:px-3 py-1.5 rounded-xl shadow-sm flex-shrink-0">
          <UserCheck className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          <div className="text-[11px] leading-tight">
            <span className="text-slate-400 hidden md:inline">Pemilih: </span>
            <strong className="text-white font-bold max-w-[110px] sm:max-w-none truncate inline-block align-bottom">{voter.name}</strong>
            <span className="text-amber-300 font-semibold ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px]">
              {voter.className}
            </span>
          </div>
        </div>

      </div>

      {/* ================= KOTAK KANDIDAT (FULL LEBAR LAYAR & FOTO DIPERLUAS VERTIKAL) ================= */}
      <div className="flex-1 min-h-0 overflow-y-auto py-1 px-0.5">
        <div className={`min-h-full grid ${gridColsClass} items-stretch`}>
        {activeCandidates.map((candidate) => {
          const isSvg = isVectorAvatar(candidate.photo);
          return (
          <div
            key={`${votingStage}-${candidate.id}`}
            className={`group relative min-h-0 h-full flex flex-col justify-between glass-card-candidate rounded-2xl p-1 sm:p-1.5 border transition-all duration-300 shadow-xl overflow-hidden ${
              isMpkStage
                ? 'border-sky-700/60 hover:border-sky-400/80'
                : 'border-slate-700/70 hover:border-amber-400/80'
            }`}
          >
            {/* Candidate Photo Frame (Diperluas vertikal hingga penuh ke atas kartu + overlay Nomor Paslon & View) */}
            <div
              onClick={() => setViewPhotoCandidate(candidate)}
              className={`flex-1 min-h-[360px] sm:min-h-[420px] lg:min-h-[465px] w-full rounded-xl overflow-hidden bg-gradient-to-b from-slate-800/90 to-slate-950 border border-slate-700/80 transition-colors relative cursor-zoom-in ${
                isSvg ? 'flex items-center justify-center p-1.5' : ''
              } ${
                isMpkStage ? 'group-hover:border-sky-400/50' : 'group-hover:border-amber-400/50'
              }`}
              title="Klik untuk View Foto Ukuran Besar"
            >
              {/* Overlaid Nomor Paslon (Pojok Kiri Atas Foto) */}
              <div
                className={`absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-white/40 ring-2 ring-slate-950/75 shadow-lg pointer-events-none ${
                  isMpkStage
                    ? 'bg-gradient-to-tr from-sky-500 to-cyan-300 shadow-glow-blue'
                    : 'bg-gradient-to-tr from-amber-500 to-yellow-300 shadow-glow-gold'
                }`}
              >
                <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-900/85">
                  No.
                </span>
                <span className="font-serif font-black text-sm sm:text-base leading-none text-slate-950">
                  {candidate.number}
                </span>
              </div>

              {/* Overlaid Stage Label & View Button (Pojok Kanan Atas Foto) */}
              <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
                <span className="px-2 py-1 rounded-lg bg-slate-950/75 backdrop-blur-sm border border-slate-600/60 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-200 pointer-events-none shadow">
                  {isMpkStage ? 'Ketua MPK' : 'Ketua OSIS'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewPhotoCandidate(candidate);
                  }}
                  className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-900 backdrop-blur-sm border border-slate-600/70 hover:border-amber-400/70 text-[10px] font-bold text-slate-100 hover:text-amber-300 transition-colors shadow"
                  title="Lihat Foto Ukuran Besar"
                >
                  <Eye className="w-3 h-3" />
                  <span className="hidden sm:inline">View</span>
                </button>
              </div>

              <img
                src={candidate.photo}
                alt={candidate.name}
                className={getCandidatePhotoImgClass(candidate.photo, 'transition-transform duration-300 group-hover:brightness-105')}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent pointer-events-none"></div>
            </div>

            {/* Candidate Name & Class (Proportional, crisp, and clearly readable) */}
            <div className="text-center my-1 flex-shrink-0">
              <h3 className={`font-extrabold text-white font-serif tracking-wide leading-tight line-clamp-2 px-1 ${
                activeCandidates.length >= 6
                  ? 'text-xs sm:text-sm xl:text-[15px] min-h-[2.2em]'
                  : 'text-sm sm:text-base lg:text-lg min-h-[2.2em]'
              } flex items-center justify-center`}>
                {candidate.name}
              </h3>

              <div className="mt-0.5">
                <span className={`inline-block rounded-full font-bold bg-sky-500/15 text-sky-200 border border-sky-400/35 truncate max-w-full ${
                  activeCandidates.length >= 6
                    ? 'px-2.5 py-0.5 text-[10px] sm:text-xs'
                    : 'px-3 py-0.5 text-[11px] sm:text-xs'
                }`}>
                  {candidate.className}
                </span>
              </div>
            </div>

            {/* Action Button: PILIH NO. XX (Large & high-contrast for OSIS & MPK) */}
            <div className="pt-0.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => handleSelectCandidate(candidate)}
                className={`w-full px-2.5 rounded-xl text-slate-950 font-black tracking-wider uppercase transition-all duration-200 flex items-center justify-center space-x-1.5 group/btn ${
                  activeCandidates.length >= 6
                    ? 'py-2 sm:py-2.5 text-xs sm:text-sm'
                    : 'py-2.5 sm:py-3 text-sm sm:text-base'
                } ${
                  isMpkStage
                    ? 'bg-gradient-to-r from-sky-400 via-cyan-300 to-sky-500 hover:from-sky-300 hover:to-cyan-400 shadow-glow-blue'
                    : 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 shadow-glow-gold hover:shadow-glow-blue'
                }`}
              >
                <Check className={`${activeCandidates.length >= 6 ? 'w-4 h-4' : 'w-4 h-4 sm:w-5 sm:h-5'} stroke-[3] group-hover/btn:scale-110 transition-transform`} />
                <span>PILIH NO. {candidate.number}</span>
              </button>
            </div>

          </div>
          );
        })}
        </div>
      </div>

      {/* ================= COMPACT FOOTER ================= */}
      <div className="flex-shrink-0 text-center text-[10px] text-slate-500 py-0.5 flex items-center justify-center space-x-2">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span>
          Si Voska • {isMpkStage ? 'Pemilihan Ketua MPK' : 'Pemilihan Ketua OSIS'} • SMK Negeri 1 Magelang • Luber Jurdil
        </span>
      </div>

      {/* ================= MODAL VIEW FOTO CALON (LIGHTBOX) ================= */}
      {viewPhotoCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 backdrop-blur-md animate-fade-in"
          onClick={() => setViewPhotoCandidate(null)}
        >
          <div
            className={`relative w-full max-w-md glass-panel rounded-3xl p-5 border-2 shadow-2xl text-center space-y-3.5 ${
              isMpkStage ? 'border-sky-400/60' : 'border-amber-400/60'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider text-slate-950 ${
                isMpkStage ? 'bg-sky-400' : 'bg-amber-400'
              }`}>
                {isMpkStage ? `Calon Ketua MPK No. ${viewPhotoCandidate.number}` : `Calon Ketua OSIS No. ${viewPhotoCandidate.number}`}
              </span>
              <button
                type="button"
                onClick={() => setViewPhotoCandidate(null)}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`w-64 sm:w-80 h-80 sm:h-[430px] mx-auto rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden shadow-xl ${
              isVectorAvatar(viewPhotoCandidate.photo) ? 'flex items-center justify-center p-3' : ''
            }`}>
              <img
                src={viewPhotoCandidate.photo}
                alt={viewPhotoCandidate.name}
                className={getCandidatePhotoImgClass(viewPhotoCandidate.photo)}
              />
            </div>

            <div>
              <h4 className="font-bold text-white text-lg font-serif">{viewPhotoCandidate.name}</h4>
              <p className="text-xs text-sky-300 font-semibold mt-0.5">{viewPhotoCandidate.className}</p>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setViewPhotoCandidate(null)}
                className="w-1/2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = viewPhotoCandidate;
                  setViewPhotoCandidate(null);
                  handleSelectCandidate(chosen);
                }}
                className={`w-1/2 py-2.5 rounded-xl text-slate-950 text-xs font-black uppercase tracking-wider transition-all ${
                  isMpkStage
                    ? 'bg-gradient-to-r from-sky-400 to-cyan-300 hover:from-sky-300 hover:to-cyan-200'
                    : 'bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300'
                }`}
              >
                Pilih No. {viewPhotoCandidate.number}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL KONFIRMASI PILIHAN ================= */}
      {showConfirmModal && pendingCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div className={`relative w-full max-w-lg glass-panel rounded-3xl p-6 sm:p-7 border-2 shadow-[0_0_60px_rgba(0,0,0,0.85)] text-center ${
            isMpkStage ? 'border-sky-400/60' : 'border-amber-400/60'
          }`}>

            <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 flex items-center justify-center mx-auto mb-3 animate-bounce ${
              isMpkStage
                ? 'bg-sky-500/20 border-sky-400 text-sky-400 shadow-[0_0_30px_rgba(56,189,248,0.45)]'
                : 'bg-gradient-to-tr from-amber-500/20 via-amber-400/25 to-yellow-300/30 border-amber-400 text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.5)]'
            }`}>
              <AlertTriangle className="w-8 h-8 sm:w-10 sm:h-10 stroke-[2.5]" />
            </div>

            <h4 className="text-lg sm:text-2xl font-black text-white font-serif tracking-wider uppercase mb-1">
              {isMpkStage ? 'Konfirmasi Pilihan Ketua MPK' : 'Konfirmasi Pilihan Ketua OSIS'}
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto mb-4 leading-relaxed">
              {isMpkStage
                ? 'Pastikan pilihan Ketua OSIS & Ketua MPK Anda sudah benar sebelum dikirim ke kotak suara elektronik.'
                : 'Setelah mengonfirmasi Ketua OSIS, Anda akan melanjutkan ke pemilihan Ketua MPK.'}
            </p>

            {/* Candidate Card Preview */}
            <div className={`p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border-2 mb-4 flex items-center space-x-4 text-left shadow-xl ${
              isMpkStage ? 'border-sky-500/40' : 'border-amber-500/40'
            }`}>
              <div className={`w-20 h-24 rounded-xl overflow-hidden bg-slate-800 flex-shrink-0 border-2 ${
                isVectorAvatar(pendingCandidate.photo) ? 'p-1 flex items-center justify-center' : ''
              } ${
                isMpkStage ? 'border-sky-400/60' : 'border-amber-400/60'
              }`}>
                <img
                  src={pendingCandidate.photo}
                  alt={pendingCandidate.name}
                  className={getCandidatePhotoImgClass(pendingCandidate.photo)}
                />
              </div>
              <div className="flex-1 min-w-0">
                <span className={`inline-block px-2.5 py-0.5 text-[10px] sm:text-xs font-black uppercase rounded-md text-slate-950 mb-1 shadow-sm ${
                  isMpkStage ? 'bg-sky-400' : 'bg-amber-400'
                }`}>
                  {isMpkStage ? `Calon Ketua MPK No. ${pendingCandidate.number}` : `Calon Ketua OSIS No. ${pendingCandidate.number}`}
                </span>
                <h5 className="font-bold text-white text-base sm:text-lg truncate">
                  {pendingCandidate.name}
                </h5>
                <p className="text-xs sm:text-sm text-sky-300 font-semibold mt-0.5 truncate">
                  {pendingCandidate.className}
                </p>
              </div>
            </div>

            {/* Summary of OSIS choice when confirming MPK */}
            {isMpkStage && selectedOsisCandidate && (
              <div className="mb-4 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>
                  Ketua OSIS Pilihan Anda: <strong>No. {selectedOsisCandidate.number} - {selectedOsisCandidate.name}</strong>
                </span>
              </div>
            )}

            <p className="text-xs text-amber-300/90 mb-5 italic font-medium">
              "Pilihan Anda bersifat langsung, umum, bebas, rahasia, jujur, dan adil."
            </p>

            {/* Modal Buttons */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={isSubmitting}
                className="w-1/2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-bold transition-all shadow-md"
              >
                Periksa Lagi
              </button>

              <button
                type="button"
                onClick={handleConfirmVote}
                disabled={isSubmitting}
                className={`w-1/2 py-3 px-4 rounded-xl text-slate-950 text-xs sm:text-sm font-black tracking-wider uppercase transition-all flex items-center justify-center space-x-2 ${
                  isMpkStage
                    ? 'bg-gradient-to-r from-sky-400 via-cyan-300 to-sky-500 hover:from-sky-300 hover:to-cyan-400 shadow-glow-blue'
                    : 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 shadow-glow-gold'
                }`}
              >
                {isSubmitting ? (
                  <span>Mengirim...</span>
                ) : isMpkStage ? (
                  <>
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>Ya, Kirim Suara</span>
                  </>
                ) : (
                  <>
                    <span>Lanjut Pilih MPK</span>
                    <ArrowRight className="w-4 h-4 stroke-[3]" />
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
