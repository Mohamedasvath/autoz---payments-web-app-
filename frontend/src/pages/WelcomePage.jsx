import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

export default function WelcomePage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="h-[100dvh] w-full bg-[#0A0A0C] flex justify-center overflow-hidden">
      <div className="w-full max-w-md h-full flex flex-col bg-[#0A0A0C] overflow-hidden">
        {/* Bold Cobalt Rounded-Bottom Hero Panel — fills exact remaining height */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex-1 min-h-0 bg-[#164A94] rounded-b-[32px] overflow-hidden flex flex-col pt-safe"
        >
          {/* Headline & Subtitle */}
          <div className="relative z-10 shrink-0 px-6 pt-7 sm:pt-11 pb-2">
            <h1 className="font-display font-extrabold uppercase text-[46px] sm:text-[62px] leading-[0.88] tracking-[-0.01em] text-white">
              TRACK.
              <br />
              COLLECT.
              <br />
              GROW.
            </h1>

            <p className="mt-3 text-[13px] sm:text-[13.5px] leading-snug sm:leading-relaxed text-white/85 max-w-[265px]">
              Record daily Cash, UPI, and Card payments, view monthly totals, and stay on top of every ride. All in one place.
            </p>
          </div>

          {/* Flexible Cobalt Isometric Illustration (never pushes page taller) */}
          <div className="relative flex-1 min-h-[120px] w-full -mb-0.5 overflow-hidden">
            <img
              src="/images/autoz-cobalt-hero.jpg"
              alt="AUTOZ Auto-Rickshaw"
              className="absolute inset-0 w-full h-full object-cover object-[50%_76%] select-none pointer-events-none"
            />
          </div>
        </motion.section>

        {/* Compact Obsidian Action Dock — always visible without scrolling */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="shrink-0 px-6 pt-5 pb-5 sm:pt-6 sm:pb-8 pb-safe space-y-2.5 sm:space-y-3"
        >
          <Link
            to="/auth"
            onClick={() => triggerHaptic('medium')}
            className="w-full h-[50px] sm:h-[54px] rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[15px] font-semibold flex items-center justify-center gap-2 active:scale-[0.985] transition"
          >
            <span>Get started</span>
            <ArrowRight className="w-4 h-4 stroke-[2.3]" />
          </Link>

          <div className="flex items-center gap-3 px-2" aria-hidden="true">
            <span className="flex-1 h-px bg-white/[0.08]" />
            <span className="text-[11px] font-medium text-[#8E8E93]">or</span>
            <span className="flex-1 h-px bg-white/[0.08]" />
          </div>

          <Link
            to="/login"
            onClick={() => triggerHaptic('light')}
            className="w-full h-[50px] sm:h-[54px] rounded-full bg-[#17171A] hover:bg-[#222226] border border-white/[0.08] text-white text-[15px] font-medium flex items-center justify-center active:scale-[0.985] transition"
          >
            I already have an account
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
