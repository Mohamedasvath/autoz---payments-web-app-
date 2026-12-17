import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronsRight, Gauge } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import AutozLogo from '../components/AutozLogo';
import { triggerHaptic } from '../utils/haptics';

export default function WelcomePage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between bg-gradient-to-b from-[#E8F2FF] via-[#F4F8FF] to-[#F4F5F7] dark:from-[#0C1833] dark:via-[#0B0E17] dark:to-[#080A10] relative overflow-hidden pt-safe pb-safe transition-colors duration-200">
      {/* Subtle Top Atmospheric AUTOZ Blue Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[380px] h-[240px] rounded-full bg-[#007AFF]/20 dark:bg-[#007AFF]/18 blur-3xl"
      />

      {/* Minimal Header */}
      <header className="relative z-20 max-w-md w-full mx-auto px-5 pt-4 sm:pt-6 flex items-center justify-between">
        <AutozLogo variant="wordmark" size={34} textClassName="text-[18px]" />

        <ThemeToggle compact />
      </header>

      {/* Screen-1 Editorial Composition */}
      <main className="relative z-10 max-w-md w-full mx-auto px-5 flex-1 flex flex-col justify-between pb-6 pt-2">
        {/* Giant Watermark + 3D Auto Hero Stage */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex-1 flex flex-col items-center justify-center min-h-[210px] sm:min-h-[245px]"
        >
          {/* Faded Giant Brand Watermark */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none text-[78px] sm:text-[92px] font-black tracking-[-0.05em] leading-none text-[#0F1D42]/[0.06] dark:text-white/[0.06] -mb-8 sm:-mb-10"
          >
            AUTOZ
          </span>

          <div className="relative z-10 flex flex-col items-center">
            <motion.img
              animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              src="/images/autoz-rickshaw-splash.png"
              alt="AUTOZ Auto-Rickshaw"
              className="w-[240px] sm:w-[270px] h-auto object-contain drop-shadow-[0_18px_28px_rgba(22,72,216,0.22)] select-none"
            />
            <div
              aria-hidden="true"
              className="w-44 h-3 rounded-full bg-[#007AFF]/25 dark:bg-[#38BDF8]/20 blur-md -mt-2"
            />
          </div>
        </motion.div>

        {/* Bold Left-Aligned Headline + AUTOZ Blue Highlight + Navy Capsule CTA */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6 pt-2"
        >
          <div className="space-y-2.5">
            <h1 className="text-[36px] sm:text-[42px] font-extrabold tracking-[-0.035em] leading-[1.06] text-[#0F1D42] dark:text-white">
              <span className="inline-flex items-center gap-2.5">
                <span>Track</span>
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-[#141D33] shadow-[0_4px_14px_rgba(0,122,255,0.16)] border border-[#007AFF]/15 dark:border-[#38BDF8]/25 align-middle">
                  <span className="w-7 h-7 rounded-full border-2 border-[#63B5FF] bg-[#007AFF] text-white flex items-center justify-center">
                    <Gauge className="w-3.5 h-3.5" />
                  </span>
                </span>
              </span>
              <br />
              Every Daily
              <br />
              Payment{' '}
              <span className="relative inline-block bg-gradient-to-r from-[#007AFF] to-[#1648D8] text-white px-2.5 py-0.5 rounded-[10px] shadow-[0_6px_16px_rgba(0,122,255,0.28)]">
                Fast!
              </span>
            </h1>

            <p className="text-[13.5px] font-medium text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-[300px]">
              Manage customer Cash, UPI, and Card collections in one clean calendar.
            </p>
          </div>

          {/* Dark Navy Capsule with Vibrant AUTOZ Blue Circular Arrow */}
          <div className="space-y-3">
            <Link
              to="/auth"
              onClick={() => triggerHaptic('medium')}
              className="group w-full h-[62px] rounded-full bg-[#302bcc] hover:bg-[#0A1430] dark:bg-[#141F3D] dark:hover:bg-[#1A284D] text-white pl-6 pr-2 flex items-center justify-between shadow-[0_14px_30px_rgba(15,29,66,0.24)] border border-white/10 active:scale-[0.985] transition"
            >
              <span className="text-[15px] font-semibold tracking-tight">Get Started Today</span>
              <span className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2878F0] to-[#007AFF] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(0,122,255,0.4)] group-hover:scale-105 transition-transform">
                <ChevronsRight className="w-5 h-5 stroke-[2.3]" />
              </span>
            </Link>

            <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
              Already have an account?{' '}
              <Link
                to="/login"
                onClick={() => triggerHaptic('light')}
                className="font-bold text-[#007AFF] dark:text-[#63B5FF] underline underline-offset-2"
              >
                Log In
              </Link>
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
