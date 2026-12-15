import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, LogIn, UserPlus } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { triggerHaptic } from '../utils/haptics';

export default function AuthSelectPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between ios-sky-wash relative overflow-hidden pt-safe pb-safe">
      {/* Apple iOS 16 Navigation Bar */}
      <header className="relative z-10 max-w-md w-full mx-auto px-5 pt-4 sm:pt-6 flex items-center justify-between">
        <Link
          to="/welcome"
          aria-label="Back to Get Started"
          onClick={() => triggerHaptic('light')}
          className="w-10 h-10 rounded-full bg-white/85 dark:bg-[#192033]/90 backdrop-blur-md shadow-xs flex items-center justify-center text-neutral-900 dark:text-white active:scale-95 transition"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </Link>

        <span className="text-sm font-semibold text-neutral-900 dark:text-white">Account</span>

        <ThemeToggle compact />
      </header>

      {/* Center Welcome Card */}
      <main className="relative z-10 max-w-md w-full mx-auto px-5 my-auto py-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="ios-card rounded-[32px] p-6 sm:p-8 text-center"
        >
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-3xl bg-white dark:bg-[#1C2233] shadow-[0_10px_26px_rgba(0,122,255,0.14)] border border-slate-100 dark:border-white/10 flex items-center justify-center p-2.5 mb-5">
              <img src="/images/autoz-icon.png" alt="AUTOZ" className="w-full h-full object-contain" />
            </div>

            <h1 className="text-[28px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white leading-tight">
              Welcome to AUTOZ
            </h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1.5">
              Your business, beautifully organized.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <Link
              to="/login"
              onClick={() => triggerHaptic('light')}
              className="ios-btn-primary"
            >
              <LogIn className="w-4.5 h-4.5" />
              <span>Log In</span>
            </Link>

            <Link
              to="/register"
              onClick={() => triggerHaptic('light')}
              className="ios-btn-secondary"
            >
              <UserPlus className="w-4.5 h-4.5 text-[#007AFF]" />
              <span>Create Account</span>
            </Link>
          </div>

          <div className="mt-7 pt-5 border-t border-slate-100 dark:border-white/[0.08] space-y-3">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#007AFF] hover:underline">
                Log In
              </Link>{' '}
              · New to AUTOZ?{' '}
              <Link to="/register" className="font-semibold text-[#007AFF] hover:underline">
                Create Account
              </Link>
            </p>

            <div className="flex items-center justify-center gap-4 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              <Link to="/terms" className="hover:text-[#007AFF] underline underline-offset-2">
                Terms &amp; Conditions
              </Link>
              <span>·</span>
              <Link to="/privacy" className="hover:text-[#007AFF] underline underline-offset-2">
                Privacy Policy
              </Link>
            </div>
          </div>
        </motion.div>
      </main>

      <div className="h-4" aria-hidden="true" />
    </div>
  );
}
