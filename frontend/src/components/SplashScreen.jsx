import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function SplashScreen({ onComplete }) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete?.();
    }, 1250);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => onComplete?.()}
      style={{
        background:
          'linear-gradient(180deg, #0047CC 0%, #0958E6 32%, #1D7BFF 62%, #8BC7FF 84%, #F2F7FF 95%, #FFFFFF 100%)',
      }}
      className="fixed inset-0 z-50 flex items-center justify-center px-6 pt-safe pb-safe overflow-hidden select-none cursor-pointer"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center gap-3"
      >
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white shadow-[0_6px_18px_rgba(0,40,140,0.22)] flex items-center justify-center p-2 shrink-0">
          <img
            src="/images/autoz-symbol-transparent.png"
            alt="Autoz"
            className="w-full h-full object-contain"
          />
        </div>

        <span
          style={{
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", "Inter", sans-serif',
          }}
          className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.025em] text-white leading-none"
        >
          Autoz
        </span>
      </motion.div>
    </motion.div>
  );
}
