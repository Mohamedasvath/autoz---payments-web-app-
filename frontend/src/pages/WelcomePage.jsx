import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

export default function WelcomePage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="min-h-[100dvh] w-full bg-[#0A0A0C] flex justify-center overflow-hidden">
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col bg-[#0A0A0C]">
        {/* Bold Cobalt Rounded-Bottom Hero Panel (exact reference style) */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex-1 min-h-[60dvh] bg-[#164A94] rounded-b-[34px] overflow-hidden flex flex-col justify-between pt-safe"
        >
          {/* Headline & Subtitle */}
          <div className="relative z-10 px-6 pt-10 sm:pt-12">
            <h1 className="font-display font-extrabold uppercase text-[58px] sm:text-[66px] leading-[0.88] tracking-[-0.01em] text-white">
              TRACK.
              <br />
              COLLECT.
              <br />
              GROW.
            </h1>

            <p className="mt-4 text-[13.5px] leading-relaxed text-white/85 max-w-[270px]">
              Record daily Cash, UPI, and Card payments, view monthly totals, and stay on top of every ride. All in one place.
            </p>
          </div>

          {/* Cobalt Isometric Auto-Rickshaw Illustration */}
          <div className="relative w-full mt-2 -mb-1">
            <img
              src="/images/autoz-cobalt-hero.jpg"
              alt="AUTOZ Auto-Rickshaw"
              className="w-full h-[210px] sm:h-[245px] object-cover object-[50%_78%] select-none pointer-events-none"
            />
          </div>
        </motion.section>

        {/* Deep Obsidian Action Dock */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="px-6 pt-7 pb-8 sm:pb-10 pb-safe space-y-3.5"
        >
          <Link
            to="/auth"
            onClick={() => triggerHaptic('medium')}
            className="w-full h-[54px] rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[15px] font-semibold flex items-center justify-center gap-2 active:scale-[0.985] transition"
          >
            <span>Get started</span>
            <ArrowRight className="w-4 h-4 stroke-[2.3]" />
          </Link>

          <div className="flex items-center gap-3 px-2 py-0.5" aria-hidden="true">
            <span className="flex-1 h-px bg-white/[0.08]" />
            <span className="text-[11px] font-medium text-[#8E8E93]">or</span>
            <span className="flex-1 h-px bg-white/[0.08]" />
          </div>

          <Link
            to="/login"
            onClick={() => triggerHaptic('light')}
            className="w-full h-[54px] rounded-full bg-[#17171A] hover:bg-[#222226] border border-white/[0.08] text-white text-[15px] font-medium flex items-center justify-center active:scale-[0.985] transition"
          >
            I already have an account
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
