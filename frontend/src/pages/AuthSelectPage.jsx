import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, LogIn, UserPlus } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

export default function AuthSelectPage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="h-[100dvh] w-full bg-[#0A0A0C] flex justify-center overflow-hidden">
      <div className="w-full max-w-md h-full flex flex-col bg-[#0A0A0C] overflow-hidden">
        {/* Cobalt Blue Rounded-Bottom Hero Banner — fills exact remaining height */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex-1 min-h-0 bg-[#164A94] rounded-b-[32px] overflow-hidden flex flex-col pt-safe"
        >
          {/* Minimal Back Button */}
          <div className="relative z-10 shrink-0 px-5 pt-3.5 sm:pt-5 flex items-center justify-between">
            <Link
              to="/welcome"
              aria-label="Back to Welcome"
              onClick={() => triggerHaptic('light')}
              className="w-9.5 h-9.5 rounded-full bg-black/20 hover:bg-black/30 text-white flex items-center justify-center active:scale-95 transition"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </Link>
            <span className="font-display text-[19px] font-bold tracking-wide text-white uppercase">
              AUTOZ
            </span>
            <div className="w-9.5" aria-hidden="true" />
          </div>

          {/* Bold Condensed Headline */}
          <div className="relative z-10 shrink-0 px-6 pt-3 sm:pt-4 pb-1.5">
            <h1 className="font-display font-extrabold uppercase text-[42px] sm:text-[54px] leading-[0.88] tracking-[-0.01em] text-white">
              YOUR SHOP.
              <br />
              YOUR MONEY.
              <br />
              YOUR APP.
            </h1>
            <p className="mt-2.5 text-[12.5px] sm:text-[13px] leading-snug text-white/85 max-w-[265px]">
              Sign in to track daily collections or create a new owner account in a minute.
            </p>
          </div>

          {/* Flexible Cobalt Isometric Illustration */}
          <div className="relative flex-1 min-h-[110px] w-full -mb-0.5 overflow-hidden">
            <img
              src="/images/autoz-cobalt-hero.jpg"
              alt="AUTOZ Auto-Rickshaw"
              className="absolute inset-0 w-full h-full object-cover object-[50%_76%] select-none pointer-events-none"
            />
          </div>
        </motion.section>

        {/* Compact Obsidian Bottom Action Sheet — always above the fold */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="shrink-0 px-6 pt-4.5 pb-5 sm:pt-6 sm:pb-7 pb-safe space-y-2.5 sm:space-y-3"
        >
          <p className="text-[11.5px] font-medium text-[#8E8E93] px-1">
            Choose how you&apos;d like to continue
          </p>

          <Link
            to="/login"
            onClick={() => triggerHaptic('medium')}
            className="w-full h-[50px] sm:h-[54px] rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[15px] font-semibold flex items-center justify-center gap-2 active:scale-[0.985] transition"
          >
            <LogIn className="w-4 h-4 stroke-[2.2]" />
            <span>Sign in</span>
          </Link>

          <div className="flex items-center gap-3 px-2" aria-hidden="true">
            <span className="flex-1 h-px bg-white/[0.08]" />
            <span className="text-[11px] font-medium text-[#8E8E93]">or</span>
            <span className="flex-1 h-px bg-white/[0.08]" />
          </div>

          <Link
            to="/register"
            onClick={() => triggerHaptic('light')}
            className="w-full h-[50px] sm:h-[54px] rounded-full bg-[#17171A] hover:bg-[#222226] border border-white/[0.08] text-white text-[15px] font-medium flex items-center justify-center gap-2 active:scale-[0.985] transition"
          >
            <UserPlus className="w-4 h-4 stroke-[2]" />
            <span>Create new account</span>
          </Link>

          <div className="pt-1 flex items-center justify-center gap-3 text-[11px] font-medium text-[#8E8E93]">
            <Link to="/terms" className="hover:text-white transition underline underline-offset-2">
              Terms &amp; Conditions
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/privacy" className="hover:text-white transition underline underline-offset-2">
              Privacy Policy
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
