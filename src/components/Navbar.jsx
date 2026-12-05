import React, { useState, useEffect } from 'react';
import { Shield, Clock, Lock, CheckCircle2, School } from 'lucide-react';

export default function Navbar({ onOpenAdmin, votingOpen }) {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentTime.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const formattedTime = currentTime.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return (
    <header className="flex-shrink-0 z-40 w-full border-b border-amber-500/20 bg-[#071324]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between">
        
        {/* Brand / Logo Resmi SKANISA (Segilima Tanpa Background Putih) */}
        <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0 flex-1 mr-2">
          <div className="relative group cursor-pointer flex items-center justify-center flex-shrink-0">
            <img 
              src="/assets/images/skanisa-logo.png" 
              alt="Logo Resmi SMKN 1 Magelang" 
              className="w-9 h-9 sm:w-11 sm:h-11 object-contain drop-shadow-[0_4px_12px_rgba(245,158,11,0.35)] transition-transform duration-300 group-hover:scale-110"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center space-x-2">
              <span className="font-serif font-black tracking-wider text-lg sm:text-xl gold-gradient-text whitespace-nowrap">
                Si Voska
              </span>
              <span className="px-1.5 py-0.5 text-[9px] uppercase font-bold tracking-widest rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 flex-shrink-0">
                E-Voting
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium tracking-wide truncate">
              Sistem Voting SKANISA • SMK Negeri 1 Magelang
            </p>
          </div>
        </div>

        {/* Center Badge: Status Bilik Suara */}
        <div className="hidden md:flex items-center space-x-3 bg-slate-900/60 border border-slate-700/60 rounded-full px-4 py-1.5 shadow-inner">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${votingOpen ? 'bg-emerald-400' : 'bg-rose-400'} opacity-75`}></span>
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${votingOpen ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
          </span>
          <span className="text-xs font-semibold text-slate-300">
            {votingOpen ? 'Bilik Suara Aktif (Luber Jurdil)' : 'Sesi Pemilihan Ditutup'}
          </span>
          <span className="text-slate-600">|</span>
          <div className="flex items-center space-x-1.5 text-xs text-amber-300 font-mono">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>{formattedDate}, {formattedTime} WIB</span>
          </div>
        </div>

        {/* Right Action: Admin Access */}
        <div className="flex items-center space-x-3 flex-shrink-0">
          <button
            onClick={onOpenAdmin}
            className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 text-slate-300 hover:text-amber-300 border border-slate-700/70 hover:border-amber-500/40 text-xs font-semibold transition-all shadow-sm hover:shadow-glow-gold group"
            title="Masuk ke Panel Admin & Rekapitulasi"
          >
            <Lock className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-400 transition-colors" />
            <span>Panel Admin</span>
          </button>
        </div>

      </div>
    </header>
  );
}
