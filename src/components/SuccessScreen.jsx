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
    <div className="relative min-h-[calc(100vh-80px)] flex flex-col justify-center items-center py-10 px-4 sm:px-6 lg:px-8">
      
      {/* Background Decorative Halos */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-amber-500/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[400px] h-[200px] bg-sky-500/15 rounded-full blur-[90px] pointer-events-none"></div>

      <div className="relative w-full max-w-2xl mx-auto flex flex-col items-center text-center">
        
        {/* Animated Golden Trophy / Checkmark Badge */}
        <div className="relative mb-6 group">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-200 p-1 shadow-glow-gold animate-pulseGlow flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-[#0b192c] flex items-center justify-center border border-amber-300/40">
              <CheckCircle2 className="w-14 h-14 sm:w-16 sm:h-16 text-amber-400 stroke-[2.5]" />
            </div>
          </div>
          {/* Sparkle badge */}
          <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md animate-bounce">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        {/* Success Status Tag */}
        <div className="inline-flex items-center space-x-2 px-4 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold uppercase tracking-widest mb-3">
          <ShieldCheck className="w-4 h-4" />
          <span>HAK SUARA TELAH BERHASIL DICATAT SECARA SAH</span>
        </div>

        {/* Main Heading */}
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white font-serif tracking-wide mb-2">
          Terima Kasih, <span className="gold-gradient-text">{voter?.name || 'Siswa SKANISA'}</span>!
        </h2>
        
        <p className="text-xs sm:text-sm text-sky-300 font-semibold mb-6">
          Kelas: {voter?.className || 'SMKN 1 Magelang'}
        </p>

        {/* Dynamic Kata-kata Mutiara Box (Editable via Admin) */}
        <div className="relative w-full glass-panel rounded-3xl p-6 sm:p-8 border border-amber-500/30 shadow-card-lux mb-8">
          <Quote className="w-8 h-8 text-amber-400/40 mb-3 mx-auto" />
          
          <blockquote className="text-base sm:text-lg font-serif italic text-slate-100 leading-relaxed font-medium">
            "{quote || 'Selamat anda telah berpartisipasi dan mensukseskan program pemilos SMKN 1 Magelang.'}"
          </blockquote>

          <div className="mt-4 pt-4 border-t border-slate-700/60 flex items-center justify-center space-x-2 text-xs text-amber-300/80 font-semibold">
            <span>Komisi Pemilihan OSIS (Pemilos) • SMK Negeri 1 Magelang</span>
          </div>
        </div>

        {/* Auto-redirect Countdown Card */}
        <div className="w-full max-w-md bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 shadow-lg flex flex-col items-center">
          <div className="flex items-center space-x-2 text-xs text-slate-300 mb-2">
            <span>Otomatis kembali ke halaman awal dalam:</span>
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500 text-slate-950 font-black text-sm">
              {countdown}
            </span>
            <span>detik</span>
          </div>

          {/* Progress Bar (Dynamic duration) */}
          <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden mb-3">
            <div
              className="bg-gradient-to-r from-amber-500 to-sky-400 h-2 rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${(countdown / totalDuration) * 100}%` }}
            ></div>
          </div>

          {/* Manual Return Button */}
          <button
            onClick={onResetToWelcome}
            className="flex items-center space-x-2 text-xs font-semibold text-slate-400 hover:text-amber-300 transition-colors pt-1"
          >
            <span>Kembali Sekarang (Untuk Pemilih Berikutnya)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </div>
  );
}
