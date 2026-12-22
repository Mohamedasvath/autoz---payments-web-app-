import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, LogIn, UserPlus } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

export default function AuthSelectPage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="min-h-[100dvh] w-full bg-[#0A0A0C] flex justify-center overflow-hidden">
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col bg-[#0A0A0C]">
        {/* Cobalt Blue Rounded-Bottom Hero Banner */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex-1 min-h-[54dvh] bg-[#164A94] rounded-b-[34px] overflow-hidden flex flex-col justify-between pt-safe"
        >
          {/* Minimal Back Button */}
          <div className="relative z-10 px-5 pt-4 sm:pt-6 flex items-center justify-between">
            <Link
              to="/welcome"
              aria-label="Back to Welcome"
              onClick={() => triggerHaptic('light')}
              className="w-10 h-10 rounded-full bg-black/20 hover:bg-black/30 text-white flex items-center justify-center active:scale-95 transition"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </Link>
            <span className="font-display text-[20px] font-bold tracking-wide text-white uppercase">
              AUTOZ
            </span>
            <div className="w-10" aria-hidden="true" />
          </div>

          {/* Bold Condensed Headline */}
          <div className="relative z-10 px-6 pt-3">
            <h1 className="font-display font-extrabold uppercase text-[52px] sm:text-[60px] leading-[0.88] tracking-[-0.01em] text-white">
              YOUR SHOP.
              <br />
              YOUR MONEY.
              <br />
              YOUR APP.
            </h1>
            <p className="mt-3 text-[13.5px] leading-relaxed text-white/85 max-w-[270px]">
              Sign in to continue tracking daily collections or create a new owner account in a minute.
            </p>
          </div>

          {/* Cobalt Isometric Illustration */}
          <div className="relative w-full mt-1 -mb-1">
            <img
              src="/images/autoz-cobalt-hero.jpg"
              alt="AUTOZ Auto-Rickshaw"
              className="w-full h-[185px] sm:h-[215px] object-cover object-[50%_78%] select-none pointer-events-none"
            />
          </div>
        </motion.section>

        {/* Obsidian Bottom Action Sheet */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="px-6 pt-7 pb-7 sm:pb-9 pb-safe space-y-3.5"
        >
          <p className="text-[12px] font-medium text-[#8E8E93] px-1">
            Choose how you&apos;d like to continue
          </p>

          <Link
            to="/login"
            onClick={() => triggerHaptic('medium')}
            className="w-full h-[54px] rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[15px] font-semibold flex items-center justify-center gap-2 active:scale-[0.985] transition"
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
            className="w-full h-[54px] rounded-full bg-[#17171A] hover:bg-[#222226] border border-white/[0.08] text-white text-[15px] font-medium flex items-center justify-center gap-2 active:scale-[0.985] transition"
          >
            <UserPlus className="w-4 h-4 stroke-[2]" />
            <span>Create new account</span>
          </Link>

          <div className="pt-2 flex items-center justify-center gap-3 text-[11.5px] font-medium text-[#8E8E93]">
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
