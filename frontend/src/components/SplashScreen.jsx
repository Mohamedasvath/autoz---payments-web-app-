import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import AutozLogo from './AutozLogo';

const WORDMARK = ['A', 'U', 'T', 'O', 'Z'];

export default function SplashScreen({ onComplete }) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete?.();
    }, 1850);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => onComplete?.()}
      className="fixed inset-0 z-50 h-[100dvh] w-full flex flex-col bg-[#0A0A0C] text-white overflow-hidden select-none cursor-pointer"
    >
      {/* Top Cobalt Poster Canvas — fits strictly within viewport */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { y: -20, opacity: 0.92 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex-1 min-h-0 bg-[#164A94] rounded-b-[34px] overflow-hidden flex flex-col justify-between pt-safe"
      >
        {/* Subtle Architectural Graphic Grid Lines */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.11]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="autoz-splash-grid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#FFFFFF" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#autoz-splash-grid)" />
        </svg>

        {/* Top Editorial Meta Strip */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.08 }}
          className="relative z-10 shrink-0 px-6 sm:px-8 pt-5 sm:pt-7 flex items-center justify-between"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/20 border border-white/15 text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/90">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E85D2A]" />
            <span>Owner Edition</span>
          </span>

          <span className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65 tabular-nums">
            EST. 2026
          </span>
        </motion.div>

        {/* Center Graphic Brand Lockup */}
        <div className="relative z-10 shrink-0 px-6 sm:px-8 flex flex-col items-center text-center py-4 sm:py-6">
          {/* Bold Offset Vector Emblem Tile */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.78, rotate: -6 }
            }
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative mb-4"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[20px] bg-[#0A0A0C]"
            />
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-[20px] bg-white border-2 border-[#0A0A0C] flex items-center justify-center p-2.5">
              <AutozLogo variant="symbol" size={44} />
            </div>
          </motion.div>

          {/* Masked Kinetic Staggered Display Wordmark */}
          <div className="overflow-hidden flex items-center justify-center">
            {WORDMARK.map((letter, idx) => (
              <motion.span
                key={letter}
                initial={prefersReducedMotion ? { opacity: 1 } : { y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{
                  duration: 0.44,
                  delay: 0.14 + idx * 0.055,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-display font-extrabold uppercase text-[64px] sm:text-[90px] leading-[0.86] tracking-[0.01em] text-white"
              >
                {letter}
              </motion.span>
            ))}
          </div>

          {/* Accent Rule + Bold Tagline */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.44, ease: [0.22, 1, 0.36, 1] }}
            className="mt-3 flex items-center gap-2.5"
          >
            <span className="h-[2px] w-5 sm:w-6 rounded-full bg-[#E85D2A]" />
            <span className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.2em] text-white/90">
              Track · Collect · Grow
            </span>
            <span className="h-[2px] w-5 sm:w-6 rounded-full bg-[#E85D2A]" />
          </motion.div>
        </div>

        {/* Flexible Lower Isometric Rickshaw Visual Accent */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.52, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex-1 min-h-[110px] max-h-[210px] w-full flex justify-center -mb-0.5 overflow-hidden"
        >
          <img
            src="/images/autoz-cobalt-hero.jpg"
            alt="AUTOZ Auto-Rickshaw"
            className="w-full max-w-md h-full object-cover object-[50%_76%] pointer-events-none"
          />
        </motion.div>
      </motion.div>

      {/* Bottom Obsidian Progress Dock */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.32, delay: 0.16 }}
        className="shrink-0 w-full max-w-md mx-auto px-7 py-5 sm:py-6 pb-safe flex flex-col gap-2.5"
      >
        <div className="flex items-center justify-between text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E8E93]">
          <span>Daily Payment Ledger</span>
          <span className="text-white/80">AUTOZ</span>
        </div>

        <div className="w-full h-[3px] rounded-full bg-white/15 overflow-hidden">
          <motion.div
            initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '0% 50%' }}
            className="h-full w-full rounded-full bg-white"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
