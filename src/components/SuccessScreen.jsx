import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Sparkles, Quote, ArrowRight, ShieldCheck } from 'lucide-react';

export default function SuccessScreen({ voter, quote, quoteDuration = 3, onResetToWelcome }) {
  const totalDuration = Math.max(1, parseInt(quoteDuration, 10) || 3);
  const [countdown, setCountdown] = useState(totalDuration);

  // Trigger celebration confetti on mount
  useEffect(() => {
    // Primary burst
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#f59e0b', '#0284c7', '#ffffff', '#10b981', '#fbbf24']
    });

    // Secondary delayed burst
    const timer1 = setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#f59e0b', '#38bdf8', '#fbbf24']
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#f59e0b', '#38bdf8', '#fbbf24']
      });
    }, 400);

    return () => clearTimeout(timer1);
  }, []);

  // 3-second countdown timer to auto-return to WelcomeScreen
  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onResetToWelcome();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [onResetToWelcome]);

  return (
    <div className="relative h-full w-full flex flex-col justify-center items-center py-2 sm:py-4 px-3 sm:px-6 lg:px-8 overflow-hidden">
      
      {/* Background Decorative Halos (lightweight radial gradients) */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_60%_45%_at_50%_45%,rgba(245,158,11,0.12),transparent_70%),radial-gradient(ellipse_45%_30%_at_50%_30%,rgba(14,165,233,0.14),transparent_70%)]"></div>

      <div className="relative w-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center max-h-full">
        
        {/* Animated Golden Trophy / Checkmark Badge */}
        <div className="relative mb-2.5 sm:mb-4 group flex-shrink-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-200 p-1 shadow-glow-gold animate-pulseGlow flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-[#0b192c] flex items-center justify-center border border-amber-300/40">
              <CheckCircle2 className="w-9 h-9 sm:w-12 sm:h-12 text-amber-400 stroke-[2.5]" />
            </div>
          </div>
          {/* Sparkle badge */}
          <div className="absolute -top-1 -right-1 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md animate-bounce">
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>

        {/* Success Status Tag */}
        <div className="inline-flex items-center space-x-1.5 px-3 py-0.5 sm:py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-1.5 sm:mb-2 flex-shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
          <span>HAK SUARA TELAH BERHASIL DICATAT SECARA SAH</span>
        </div>

        {/* Main Heading */}
        <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white font-serif tracking-wide text-center leading-snug mb-1 flex-shrink-0">
          <span className="block">Terima Kasih</span>
          <span className="block gold-gradient-text mt-0.5">{voter?.name || 'Siswa SKANISA'}</span>
        </h2>
        
        <p className="text-xs sm:text-sm text-sky-300 font-semibold mb-3 sm:mb-4 flex-shrink-0">
          Kelas: {voter?.className || 'SMKN 1 Magelang'}
        </p>

        {/* Dynamic Kata-kata Mutiara Box (Editable via Admin) */}
        <div className="relative w-full glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-amber-500/30 shadow-card-lux mb-3 sm:mb-4 flex-shrink-0">
          <Quote className="w-6 h-6 sm:w-7 sm:h-7 text-amber-400/40 mb-1.5 sm:mb-2 mx-auto" />
          
          <blockquote className="text-xs sm:text-sm md:text-base font-serif italic text-slate-100 leading-relaxed font-medium">
            "{quote || 'Selamat anda telah berpartisipasi dan mensukseskan program pemilos SMKN 1 Magelang.'}"
          </blockquote>

          <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-slate-700/60 flex items-center justify-center space-x-2 text-[11px] sm:text-xs text-amber-300/80 font-semibold">
            <span>Komisi Pemilihan OSIS (Pemilos) • SMK Negeri 1 Magelang</span>
          </div>
        </div>

        {/* Auto-redirect Countdown Card */}
        <div className="w-full max-w-md bg-slate-900/90 border border-slate-700/80 rounded-2xl p-3 sm:p-3.5 shadow-lg flex flex-col items-center flex-shrink-0">
          <div className="flex items-center space-x-2 text-xs text-slate-300 mb-2">
            <span>Otomatis kembali ke halaman awal dalam:</span>
            <span className="inline-flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-amber-500 text-slate-950 font-black text-xs sm:text-sm">
              {countdown}
            </span>
            <span>detik</span>
          </div>

          {/* Progress Bar (Dynamic duration) */}
          <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden mb-2">
            <div
              className="bg-gradient-to-r from-amber-500 to-sky-400 h-2 rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${(countdown / totalDuration) * 100}%` }}
            ></div>
          </div>

          {/* Manual Return Button */}
          <button
            onClick={onResetToWelcome}
            className="flex items-center space-x-2 text-xs font-semibold text-slate-400 hover:text-amber-300 transition-colors pt-0.5"
          >
            <span>Kembali Sekarang (Untuk Pemilih Berikutnya)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
}
