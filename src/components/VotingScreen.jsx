import React, { useState } from 'react';
import { Check, Info, AlertTriangle, ArrowLeft, ShieldCheck, UserCheck } from 'lucide-react';

export default function VotingScreen({
  voter,
  candidates,
  onVoteSubmit,
  onBackToWelcome,
  isSubmitting
}) {
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [inspectCandidate, setInspectCandidate] = useState(null);

  const handleSelectCandidate = (candidate) => {
    setSelectedCandidate(candidate);
    setShowConfirmModal(true);
  };

  const handleConfirmVote = () => {
    if (!selectedCandidate) return;
    onVoteSubmit(selectedCandidate);
  };

  return (
    <div className="h-full w-full px-3 sm:px-6 py-1.5 sm:py-2 flex flex-col justify-between overflow-hidden">

      {/* ================= COMPACT HEADER BAR ================= */}
      <div className="flex-shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">

        {/* Back Button */}
        <button
          onClick={onBackToWelcome}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-400 hover:text-amber-300 transition-colors bg-slate-900/80 border border-slate-700 hover:border-amber-500/40 px-3 py-1.5 rounded-xl"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Kembali</span>
        </button>

        {/* Center Official Title */}
        <div className="text-center flex-1 px-2">
          <div className="flex items-center justify-center space-x-2">
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider gold-gradient-text font-serif">
              SURAT SUARA ELEKTRONIK • PEMILIHAN KETUA OSIS
            </span>
            <span className="hidden md:inline px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[9px] font-bold">
              SMKN 1 MAGELANG
            </span>
          </div>
          <p className="text-[10px] text-slate-400 truncate hidden sm:block">
            Sentuh tombol <strong className="text-amber-400">"PILIH"</strong> di bawah calon pilihan Anda untuk menentukan masa depan SKANISA
          </p>
        </div>

        {/* Active Voter Badge */}
        <div className="flex items-center space-x-2 bg-slate-900/90 border border-amber-500/30 px-3 py-1.5 rounded-xl shadow-sm flex-shrink-0">
          <UserCheck className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          <div className="text-[11px] leading-tight">
            <span className="text-slate-400 hidden md:inline">Pemilih: </span>
            <strong className="text-white font-bold">{voter.name}</strong>
            <span className="text-amber-300 font-semibold ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px]">
              {voter.className}
            </span>
          </div>
        </div>

      </div>

      {/* ================= KOTAK KANDIDAT (FIT FULL SCREEN DINAMIS) ================= */}
      <div className={`flex-1 min-h-0 my-1.5 sm:my-2 grid ${candidates.length <= 2 ? 'grid-cols-2 max-w-2xl mx-auto w-full' :
        candidates.length === 3 ? 'grid-cols-3 max-w-5xl mx-auto w-full' :
          candidates.length === 4 ? 'grid-cols-2 lg:grid-cols-4 w-full' :
            'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 w-full'
        } gap-2.5 sm:gap-3 lg:gap-4 items-stretch`}>
        {candidates.map((candidate) => (
          <div
            key={candidate.id}
            className="group relative min-h-0 h-full flex flex-col justify-between glass-card-candidate rounded-2xl p-2 sm:p-3 border border-slate-700/70 hover:border-amber-400/80 transition-all duration-300 shadow-xl overflow-hidden"
          >
            {/* Top row: Number Badge & Visi/Misi */}
            <div className="flex items-center justify-between mb-1.5">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-glow-gold flex items-center justify-center">
                <span className="font-serif font-black text-xs sm:text-sm text-slate-950">
                  {candidate.number}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setInspectCandidate(candidate)}
                className="flex items-center space-x-1 text-[10px] font-semibold text-sky-400 hover:text-sky-300 bg-sky-950/50 hover:bg-sky-900/60 border border-sky-500/30 px-2 py-1 rounded-lg transition-all"
                title="Lihat Visi dan Misi"
              >
                <Info className="w-3 h-3" />
                <span>Visi & Misi</span>
              </button>
            </div>

            {/* Candidate Photo Frame - Takes flexible height */}
            <div className="flex-1 min-h-0 w-full my-1 rounded-xl overflow-hidden bg-gradient-to-b from-slate-800/90 to-slate-950 border border-slate-700/80 flex items-center justify-center p-1 group-hover:border-amber-400/50 transition-colors relative">
              <img
                src={candidate.photo}
                alt={candidate.name}
                className="h-full max-h-full w-auto object-contain drop-shadow transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent pointer-events-none"></div>
            </div>

            {/* Candidate Name & Class (HANYA 1 NAMA) */}
            <div className="text-center my-1">
              <h3 className="text-xs sm:text-sm font-bold text-white font-serif tracking-wide truncate px-0.5">
                {candidate.name}
              </h3>

              <div className="mt-0.5">
                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold bg-sky-500/10 text-sky-300 border border-sky-500/20 truncate max-w-full">
                  {candidate.className}
                </span>
              </div>
            </div>

            {/* Big Action Button: PILIH NO. XX */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => handleSelectCandidate(candidate)}
                className="w-full py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs sm:text-sm tracking-wider uppercase shadow-glow-gold hover:shadow-glow-blue transition-all duration-300 flex items-center justify-center space-x-1.5 group/btn"
              >
                <Check className="w-4 h-4 stroke-[3] group-hover/btn:scale-110 transition-transform" />
                <span>PILIH NO. {candidate.number}</span>
              </button>
            </div>

          </div>
        ))}
      </div>

      {/* ================= COMPACT FOOTER ================= */}
      <div className="text-center text-[10px] text-slate-500 py-0.5 flex items-center justify-center space-x-2">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span>Si Voska • Komisi Pemilihan OSIS (KPU Pemilos) SMK Negeri 1 Magelang • Hak Suara Dijamin Luber Jurdil</span>
      </div>

      {/* ================= MODAL DETAIL VISI & MISI ================= */}
      {inspectCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg glass-panel rounded-3xl p-6 sm:p-7 border border-sky-500/40 shadow-2xl max-h-[88vh] overflow-y-auto">

            {/* Header Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/60 mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center font-serif font-black text-amber-300 text-lg">
                  {inspectCandidate.number}
                </div>
                <div>
                  <h4 className="font-bold text-white text-base">
                    {inspectCandidate.name}
                  </h4>
                  <p className="text-xs text-sky-400 font-medium">
                    {inspectCandidate.className}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectCandidate(null)}
                className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Visi */}
            <div className="mb-4">
              <h5 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1.5 flex items-center space-x-1.5">
                <span>Visi Calon Ketua OSIS</span>
              </h5>
              <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs sm:text-sm text-slate-200 leading-relaxed font-serif italic">
                "{inspectCandidate.vision}"
              </div>
            </div>

            {/* Misi */}
            <div className="mb-5">
              <h5 className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-1.5 flex items-center space-x-1.5">
                <span>Misi & Program Kerja</span>
              </h5>
              <ul className="space-y-2">
                {inspectCandidate.mission.map((item, idx) => (
                  <li key={idx} className="flex items-start space-x-2 text-xs text-slate-300">
                    <span className="flex-shrink-0 w-4 h-4 rounded-full bg-sky-950 border border-sky-500/40 flex items-center justify-center text-[10px] font-bold text-sky-300 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Action inside modal */}
            <div className="flex items-center space-x-3 pt-1">
              <button
                type="button"
                onClick={() => setInspectCandidate(null)}
                className="w-1/2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = inspectCandidate;
                  setInspectCandidate(null);
                  handleSelectCandidate(target);
                }}
                className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold tracking-wide uppercase transition-all shadow-glow-gold"
              >
                PILIH NO. {inspectCandidate.number}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ================= MODAL KONFIRMASI PILIHAN (DIPERBESAR & JELAS) ================= */}
      {showConfirmModal && selectedCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg glass-panel rounded-3xl p-6 sm:p-8 border-2 border-amber-400/60 shadow-[0_0_60px_rgba(0,0,0,0.85)] text-center">

            {/* Caution Warning Badge (Besar & Terang) */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-amber-500/20 via-amber-400/25 to-yellow-300/30 border-2 border-amber-400 text-amber-400 flex items-center justify-center mx-auto mb-4 shadow-[0_0_35px_rgba(245,158,11,0.5)] animate-bounce">
              <AlertTriangle className="w-10 h-10 sm:w-12 sm:h-12 text-amber-400 stroke-[2.5]" />
            </div>

            <h4 className="text-xl sm:text-2xl font-black text-white font-serif tracking-wider uppercase mb-1.5">
              Konfirmasi Pilihan Anda
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto mb-5 leading-relaxed">
              Pastikan pilihan Anda sudah benar sebelum dikirimkan ke kotak suara elektronik SKANISA.
            </p>

            {/* Candidate Card Preview (Besar & Jelas) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border-2 border-amber-500/40 mb-6 flex items-center space-x-4 text-left shadow-xl">
              <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-slate-800 flex-shrink-0 border-2 border-amber-400/60 p-1">
                <img
                  src={selectedCandidate.photo}
                  alt={selectedCandidate.name}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0">
                <span className="inline-block px-2.5 py-0.5 text-[10px] sm:text-xs font-black uppercase rounded-md bg-amber-400 text-slate-950 mb-1.5 shadow-sm">
                  Calon Ketua OSIS No. {selectedCandidate.number}
                </span>
                <h5 className="font-bold text-white text-base sm:text-lg truncate">
                  {selectedCandidate.name}
                </h5>
                <p className="text-xs sm:text-sm text-sky-300 font-semibold mt-0.5 truncate">
                  {selectedCandidate.className}
                </p>
              </div>
            </div>

            <p className="text-xs text-amber-300/90 mb-6 italic font-medium">
              "Pilihan Anda bersifat langsung, umum, bebas, rahasia, jujur, dan adil."
            </p>

            {/* Modal Buttons (Besar, Jelas, & Menggunakan 'PILIH') */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={isSubmitting}
                className="w-1/2 py-3.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-bold transition-all shadow-md"
              >
                Periksa Lagi
              </button>

              <button
                type="button"
                onClick={handleConfirmVote}
                disabled={isSubmitting}
                className="w-1/2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs sm:text-sm font-black tracking-wider uppercase transition-all shadow-glow-gold hover:shadow-[0_0_25px_rgba(245,158,11,0.6)] flex items-center justify-center space-x-2"
              >
                {isSubmitting ? (
                  <span>Mengirim...</span>
                ) : (
                  <>
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>Ya, Pilih</span>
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
