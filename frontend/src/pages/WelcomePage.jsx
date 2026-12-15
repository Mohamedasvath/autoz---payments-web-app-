import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { triggerHaptic } from '../utils/haptics';

export default function WelcomePage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between ios-sky-wash relative overflow-hidden pt-safe pb-safe">
      {/* Subtle Apple iOS ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#007AFF]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 -left-24 w-64 h-64 rounded-full bg-indigo-400/15 blur-3xl"
      />

      {/* Native iOS Top Bar */}
      <header className="relative z-10 max-w-md w-full mx-auto px-5 pt-4 sm:pt-6 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-white/95 dark:bg-[#192033] shadow-xs flex items-center justify-center p-1.5 border border-white/80 dark:border-white/10">
            <img src="/images/autoz-icon.png" alt="AUTOZ" className="w-full h-full object-contain" />
          </div>
          <span className="text-[17px] font-black tracking-[-0.03em] text-neutral-950 dark:text-white">
            AUTOZ
          </span>
        </div>

        <ThemeToggle compact />
      </header>

      {/* Mobile App Container: Centered Hero Image Top + Elevated Bottom Card */}
      <main className="relative z-10 max-w-md w-full mx-auto px-5 flex-1 flex flex-col justify-between pb-5 sm:pb-8">
        {/* Clean Uncluttered 3D Hero Stage */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 flex flex-col items-center justify-center py-4"
        >
          <div className="relative flex flex-col items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute w-60 h-40 rounded-full bg-[#007AFF]/16 dark:bg-[#007AFF]/24 blur-2xl"
            />
            <motion.img
              animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              src="/images/autoz-rickshaw-home.png"
              alt="AUTOZ Auto-Rickshaw Earnings"
              className="relative z-10 w-[268px] sm:w-[300px] h-auto object-contain drop-shadow-[0_18px_28px_rgba(22,72,216,0.2)] select-none"
            />
            <div
              aria-hidden="true"
              className="w-44 h-3 rounded-full bg-[#0055D4]/15 dark:bg-black/50 blur-md mt-1"
            />
          </div>
        </motion.div>

        {/* Centered Onboarding Card */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="ios-card rounded-[32px] p-6 sm:p-7 text-center"
        >
         

          <h1 className="mt-3.5 text-[27px] sm:text-[30px] font-bold tracking-[-0.03em] leading-[1.15] text-neutral-950 dark:text-white">
            Track every payment.{' '}
            <span className="text-[#007AFF] dark:text-sky-400">Effortlessly.</span>
          </h1>

          <p className="mt-2.5 text-[13.5px] text-black dark:text-neutral-400 leading-relaxed max-w-[290px] mx-auto">
            Manage daily Cash, UPI, and Card collections in one clean calendar.
          </p>

          <div className="mt-6 space-y-3">
            <Link
              to="/auth"
              onClick={() => triggerHaptic('medium')}
              className="ios-btn-primary h-[52px] text-[15px]"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4.5 h-4.5" />
            </Link>

            <p className="text-xs text-neutral-500 dark:text-neutral-400 pt-0.5">
              Already have an account?{' '}
              <Link
                to="/login"
                onClick={() => triggerHaptic('light')}
                className="font-semibold text-[#007AFF] hover:underline"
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
