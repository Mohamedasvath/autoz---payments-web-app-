import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, LogIn, UserPlus } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import AutozLogo from '../components/AutozLogo';
import { triggerHaptic } from '../utils/haptics';

export default function AuthSelectPage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between ios-sky-wash relative overflow-hidden pt-safe pb-safe">
      {/* Top Bar */}
      <header className="relative z-10 max-w-md w-full mx-auto px-5 pt-4 sm:pt-6 flex items-center justify-between">
        <Link
          to="/welcome"
          aria-label="Back to Welcome"
          onClick={() => triggerHaptic('light')}
          className="w-10 h-10 rounded-full bg-white/90 dark:bg-[#192033]/90 backdrop-blur-md shadow-xs border border-white/80 dark:border-white/10 flex items-center justify-center text-neutral-900 dark:text-white active:scale-95 transition"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </Link>

        <span className="text-sm font-semibold text-neutral-900 dark:text-white">Account</span>

        <ThemeToggle compact />
      </header>

      {/* Distinct Two-Option Account Selector */}
      <main className="relative z-10 max-w-md w-full mx-auto px-5 my-auto py-6 space-y-6">
        {/* Compact Icon + Clear Heading */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center text-center"
        >
          <AutozLogo
            variant="icon"
            size={64}
            className="mb-4 drop-shadow-[0_12px_24px_rgba(0,122,255,0.22)]"
          />

         
          <p className="text-[13.5px] text-neutral-500 dark:text-neutral-400 mt-1.5 max-w-[280px]">
            Sign in to your existing shop or start a new AUTOZ ledger.
          </p>
        </motion.div>

        {/* Two Distinct Choice Cards */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3.5"
        >
          {/* Option 1: Existing Owner -> Log In */}
          <Link
            to="/login"
            onClick={() => triggerHaptic('medium')}
            className="group block rounded-[26px] ios-wallet-gradient text-white p-5 shadow-[0_14px_32px_rgba(0,122,255,0.26)] active:scale-[0.985] transition"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10.5px] font-semibold">
                  <LogIn className="w-3 h-3" />
                  <span>Login</span>
                </span>
                <h2 className="text-[20px] font-bold tracking-tight mt-2 leading-tight">
                  Log In
                </h2>
                <p className="text-xs text-sky-100/85 mt-1">
                  Open your shop dashboard &amp; payments
                </p>
              </div>

              <span className="inline-flex items-center gap-1 px-4 h-9.5 rounded-full bg-white text-neutral-950 text-xs font-bold shadow-sm group-hover:scale-[1.04] transition-transform shrink-0">
                <span>Sign In</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          {/* Option 2: New Shop -> Create Account */}
          <Link
            to="/register"
            onClick={() => triggerHaptic('light')}
            className="group block ios-card rounded-[26px] p-5 hover:border-[#007AFF]/40 active:scale-[0.985] transition"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEF5FF] dark:bg-[#007AFF]/18 text-[#007AFF] dark:text-sky-300 text-[10.5px] font-semibold">
                  <UserPlus className="w-3 h-3" />
                  <span>New Account</span>
                </span>
                <h2 className="text-[20px] font-bold tracking-tight text-neutral-950 dark:text-white mt-2 leading-tight">
                  Create Account
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Set up a private owner ledger in 1 minute
                </p>
              </div>

              <span className="inline-flex items-center gap-1 px-4 h-9.5 rounded-full bg-[#007AFF] text-white text-xs font-bold shadow-[0_6px_16px_rgba(0,122,255,0.28)] group-hover:scale-[1.04] transition-transform shrink-0">
                <span>Register</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        </motion.div>
      </main>

      {/* Subtle Bottom Legal Links */}
      <footer className="relative z-10 max-w-md w-full mx-auto px-5 pb-5 flex items-center justify-center gap-4 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400">
        <Link to="/terms" className="hover:text-[#007AFF] underline underline-offset-2">
          Terms &amp; Conditions
        </Link>
        <span aria-hidden="true">·</span>
        <Link to="/privacy" className="hover:text-[#007AFF] underline underline-offset-2">
          Privacy Policy
        </Link>
      </footer>
    </div>
  );
}
