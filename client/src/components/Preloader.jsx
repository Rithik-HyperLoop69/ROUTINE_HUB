import React, { useEffect, useState } from 'react';
import { GraduationCap, RotateCw, ArrowRight } from 'lucide-react';
import './Preloader.css';

const PARTICLES = [
  { left: '16%', top: '24%', delay: '0s', cyan: false },
  { left: '82%', top: '22%', delay: '1.1s', cyan: true },
  { left: '24%', top: '74%', delay: '2.2s', cyan: true },
  { left: '76%', top: '72%', delay: '0.6s', cyan: false },
  { left: '38%', top: '18%', delay: '1.7s', cyan: false },
  { left: '64%', top: '80%', delay: '2.8s', cyan: true },
];

export default function Preloader({
  isReady,
  error,
  onRetry,
  onDismiss,
  onFinish,
}) {
  const [exiting, setExiting] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  // Lock body scroll only while preloader is blocking, and always restore cleanly
  useEffect(() => {
    if (isReady || unmounted) {
      document.body.style.overflow = '';
      return undefined;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isReady, unmounted]);

  // Trigger smooth fade-out once actual app initialization is ready
  useEffect(() => {
    if (!isReady || exiting || unmounted) return undefined;
    setExiting(true);
    const timer = setTimeout(() => {
      setUnmounted(true);
      onFinish?.();
    }, 520);
    return () => clearTimeout(timer);
  }, [isReady, exiting, unmounted, onFinish]);

  if (unmounted) return null;

  return (
    <div
      className={`preloader-root ${exiting ? 'preloader-root--exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Routine HUB"
    >
      <div className="preloader-grid" />

      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className={`preloader-particle ${p.cyan ? 'preloader-particle--cyan' : ''}`}
          style={{ left: p.left, top: p.top, animationDelay: p.delay }}
        />
      ))}

      <div className="relative z-10 flex flex-col items-center px-6 text-center preloader-emblem">
        {/* Central Geometric Emblem + Circular Orbital Ring */}
        <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
          <div className="preloader-core-glow absolute inset-2 rounded-full bg-gradient-to-tr from-emerald-500/25 via-teal-400/15 to-cyan-400/25 blur-xl" />

          <svg viewBox="0 0 140 140" className="w-full h-full" fill="none">
            <defs>
              <linearGradient id="preOrbitGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#22d3ee" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="preHexGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>

            {/* Outer subtle track */}
            <circle cx="70" cy="70" r="62" stroke="rgba(52, 211, 153, 0.12)" strokeWidth="1" />

            {/* Smooth clockwise orbital arc */}
            <g className="preloader-orbit-cw">
              <circle
                cx="70"
                cy="70"
                r="62"
                stroke="url(#preOrbitGrad)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="130 260"
              />
            </g>

            {/* Counter-clockwise inner dashed reticle */}
            <g className="preloader-orbit-ccw">
              <circle
                cx="70"
                cy="70"
                r="52"
                stroke="rgba(34, 211, 238, 0.22)"
                strokeWidth="1"
                strokeDasharray="4 10"
              />
            </g>

            {/* Hexagonal geometric frame */}
            <polygon
              points="70,26 108,48 108,92 70,114 32,92 32,48"
              fill="rgba(10, 20, 28, 0.9)"
              stroke="url(#preHexGrad)"
              strokeWidth="1.8"
              strokeLinejoin="round"
              className="preloader-hex-draw"
            />
          </svg>

          {/* Existing Brand Icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/25">
              <GraduationCap className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Brand Name */}
        <div className="mt-5 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-100 font-display">
          Routine <span className="text-emerald-400">HUB</span>
        </div>

        {/* Status Indicator or Graceful Error Recovery */}
        {!error ? (
          <div className="mt-3 flex items-center gap-2 text-[11px] sm:text-xs font-mono-code tracking-[0.22em] text-emerald-300/90 uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 preloader-status-dot" />
            <span>{exiting ? 'READY' : 'INITIALIZING...'}</span>
          </div>
        ) : (
          <div className="mt-4 max-w-xs space-y-3">
            <p className="text-xs text-rose-300/90 leading-relaxed">{error}</p>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="px-3.5 py-2 rounded-xl bg-[#0e1a24] hover:bg-[#142432] border border-slate-700 text-slate-200 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
