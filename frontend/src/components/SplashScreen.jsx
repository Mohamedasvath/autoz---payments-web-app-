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
      className="fixed inset-0 z-50 flex flex-col bg-[#0A0A0C] text-white overflow-hidden select-none cursor-pointer"
    >
      {/* Top Cobalt Poster Canvas (mirrors app's signature split geometry) */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { y: -24, opacity: 0.92 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex-1 bg-[#164A94] rounded-b-[38px] overflow-hidden flex flex-col justify-between pt-safe"
      >
        {/* Subtle Architectural Graphic Grid Lines */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.11]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="autoz-splash-grid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path
                d="M 44 0 L 0 0 0 44"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="0.75"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#autoz-splash-grid)" />
        </svg>

        {/* Top Editorial Meta Strip */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="relative z-10 px-6 sm:px-8 pt-6 sm:pt-8 flex items-center justify-between"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/20 border border-white/15 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/90">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E85D2A]" />
            
          </span>

          
        </motion.div>

        {/* Center Graphic Brand Lockup */}
        <div className="relative z-10 px-6 sm:px-8 flex flex-col items-center text-center my-auto py-6">
          {/* Bold Offset Vector Emblem Tile */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.78, rotate: -6 }
            }
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="relative mb-5"
          >
            {/* Hard Graphic Offset Shadow */}
            <div
              aria-hidden="true"
              className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[22px] bg-[#0A0A0C]"
            />
            <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-[22px] bg-white border-2 border-[#0A0A0C] flex items-center justify-center p-2.5">
              <AutozLogo variant="symbol" size={48} />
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
                  duration: 0.45,
                  delay: 0.14 + idx * 0.055,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-display font-extrabold uppercase text-[76px] sm:text-[96px] leading-[0.86] tracking-[0.01em] text-white"
              >
                {letter}
              </motion.span>
            ))}
          </div>

          {/* Accent Rule + Bold Tagline */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.44, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 flex items-center gap-2.5"
          >
            <span className="h-[2px] w-6 rounded-full bg-[#E85D2A]" />
            
            <span className="h-[2px] w-6 rounded-full bg-[#E85D2A]" />
          </motion.div>
        </div>

        {/* Lower Isometric Rickshaw Visual Accent */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.56, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full flex justify-center -mb-1"
        >
          <img
            src="/images/autoz-cobalt-hero.jpg"
            alt="AUTOZ Auto-Rickshaw"
            className="w-full max-w-md h-[160px] sm:h-[195px] object-cover object-[50%_76%] pointer-events-none"
          />
        </motion.div>
      </motion.div>

      {/* Bottom Obsidian Progress Dock */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: 0.18 }}
        className="w-full max-w-md mx-auto px-7 py-7 pb-safe flex flex-col gap-3"
      >
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E8E93]">
         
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
