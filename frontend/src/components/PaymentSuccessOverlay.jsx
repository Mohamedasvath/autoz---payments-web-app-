import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Banknote, Calendar, CheckCircle2, CreditCard, Smartphone, User } from 'lucide-react';
import { formatCurrency, formatDateLabel } from '../utils/formatters';

function getMethodVisual(method) {
  if (method === 'UPI') {
    return {
      Icon: Smartphone,
      badge: 'bg-[#E6F1FF] text-[#154182] dark:bg-[#0A84FF]/20 dark:text-[#63B5FF]',
    };
  }
  if (method === 'Card') {
    return {
      Icon: CreditCard,
      badge: 'bg-[#EFEAFF] text-[#5856D6] dark:bg-[#5E5CE6]/20 dark:text-[#A5A4FF]',
    };
  }
  return {
    Icon: Banknote,
    badge: 'bg-[#E8F8EE] text-[#15803D] dark:bg-[#30D158]/20 dark:text-[#4ADE80]',
  };
}

const SPARKS = [
  { angle: -65, dist: 64, color: '#22C55E', size: 7, delay: 0.22 },
  { angle: -25, dist: 72, color: '#1B4F9C', size: 6, delay: 0.25 },
  { angle: 20, dist: 66, color: '#F59E0B', size: 6, delay: 0.24 },
  { angle: 65, dist: 68, color: '#22C55E', size: 7, delay: 0.28 },
  { angle: 115, dist: 64, color: '#38BDF8', size: 6, delay: 0.23 },
  { angle: 160, dist: 72, color: '#16A34A', size: 6, delay: 0.26 },
  { angle: -115, dist: 68, color: '#1B4F9C', size: 7, delay: 0.24 },
  { angle: -158, dist: 66, color: '#F59E0B', size: 5, delay: 0.27 },
];

export default function PaymentSuccessOverlay({
  data,
  currencySymbol = '₹',
  dateFormat = 'dd MMM yyyy',
  onClose,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [displayAmount, setDisplayAmount] = useState(0);

  const targetAmount = Number(data?.amount || 0);
  const hasDecimals = Math.round(targetAmount * 100) % 100 !== 0;

  // Smooth GPay / PhonePe counting-up animation
  useEffect(() => {
    if (!data) return undefined;

    if (prefersReducedMotion || targetAmount <= 0) {
      setDisplayAmount(targetAmount);
      return undefined;
    }

    let frameId = 0;
    const duration = 760;
    const startDelay = 160;
    const startTime = performance.now() + startDelay;

    setDisplayAmount(0);

    const tick = (now) => {
      if (now < startTime) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Quintic ease-out for crisp landing on exact amount
      const eased = 1 - Math.pow(1 - progress, 4);
      const current = targetAmount * eased;
      setDisplayAmount(hasDecimals ? Math.round(current * 100) / 100 : Math.round(current));

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayAmount(targetAmount);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [data, targetAmount, hasDecimals, prefersReducedMotion]);

  // Auto-dismiss after celebration completes so user returns directly to updated UI
  useEffect(() => {
    if (!data) return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, 2500);
    return () => clearTimeout(timer);
  }, [data, onClose]);

  const visual = getMethodVisual(data?.method);
  const MethodIcon = visual.Icon;

  const formattedDisplay = formatCurrency(displayAmount, currencySymbol);

  const overlay = (
    <AnimatePresence>
      {data && (
        <motion.div
          key="payment-success-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Payment Successful"
          className="fixed inset-0 z-[80] flex flex-col items-center justify-between px-6 py-10 pt-safe pb-safe bg-gradient-to-b from-[#ECF7FF] via-white to-[#F5F9FF] dark:from-[#0C1D3A] dark:via-[#0B0E17] dark:to-[#0B0E17] select-none"
        >
          {/* Top Autoz Indicator */}
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 dark:bg-white/[0.08] border border-slate-200/70 dark:border-white/10 shadow-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
            <span className="text-[11px] font-semibold tracking-[0.02em] text-neutral-700 dark:text-neutral-200">
              Autoz Ledger Entry Confirmed
            </span>
          </motion.div>

          {/* Center GPay / PhonePe Celebratory Checkmark + Counting Amount */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-col items-center text-center w-full max-w-sm"
          >
            {/* Animated Concentric Pulse + Celebratory Sparkles + SVG Checkmark */}
            <div className="relative flex items-center justify-center w-36 h-36">
              {!prefersReducedMotion && (
                <>
                  <motion.span
                    initial={{ scale: 0.65, opacity: 0.6 }}
                    animate={{ scale: 1.65, opacity: 0 }}
                    transition={{ duration: 1.1, ease: 'easeOut' }}
                    className="absolute w-24 h-24 rounded-full bg-[#22C55E]/25"
                  />
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0.45 }}
                    animate={{ scale: 1.95, opacity: 0 }}
                    transition={{ duration: 1.35, delay: 0.12, ease: 'easeOut' }}
                    className="absolute w-24 h-24 rounded-full border-2 border-[#22C55E]/35"
                  />

                  {SPARKS.map((spark, i) => {
                    const rad = (spark.angle * Math.PI) / 180;
                    const tx = Math.cos(rad) * spark.dist;
                    const ty = Math.sin(rad) * spark.dist;
                    return (
                      <motion.span
                        key={i}
                        initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                        animate={{
                          x: tx,
                          y: ty,
                          scale: [0, 1.15, 0],
                          opacity: [0, 1, 0],
                        }}
                        transition={{
                          duration: 0.78,
                          delay: spark.delay,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        style={{
                          width: spark.size,
                          height: spark.size,
                          backgroundColor: spark.color,
                        }}
                        className="absolute rounded-full pointer-events-none"
                      />
                    );
                  })}
                </>
              )}

              {/* Checkmark Badge */}
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20, mass: 0.8 }}
                className="relative w-24 h-24 rounded-full bg-gradient-to-br from-[#22C55E] to-[#16A34A] shadow-[0_18px_42px_rgba(22,163,74,0.38)] ring-4 ring-white dark:ring-[#0B0E17] flex items-center justify-center"
              >
                <svg
                  viewBox="0 0 52 52"
                  className="w-12 h-12 text-white"
                  fill="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M14 27.5 L22.5 36 L38.5 17.5"
                    stroke="currentColor"
                    strokeWidth="4.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.42, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
              </motion.div>
            </div>

            {/* Payment Successful Heading */}
            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mt-3 text-[23px] sm:text-[26px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white"
            >
              Payment Successful
            </motion.h2>

            {/* Smooth Counting-Up Exact Amount */}
            <motion.p
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.38, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 text-[44px] sm:text-[52px] font-bold tracking-[-0.04em] text-neutral-950 dark:text-white tabular-nums leading-none"
            >
              {formattedDisplay}
            </motion.p>

            {/* Clean iOS Summary Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 w-full rounded-[24px] bg-white/95 dark:bg-[#141926]/95 border border-slate-200/80 dark:border-white/[0.08] shadow-[0_12px_32px_rgba(15,23,42,0.06)] p-4 space-y-3 text-left"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#EEF5FF] dark:bg-[#0A84FF]/20 text-[#1B4F9C] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      Customer
                    </p>
                    <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                      {data.customerName}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${visual.badge}`}
                >
                  <MethodIcon className="w-3.5 h-3.5" />
                  <span>{data.method}</span>
                </span>
              </div>

              <div className="pt-2.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#1B4F9C]" />
                  <span>Recorded Date</span>
                </span>
                <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                  {formatDateLabel(data.date, dateFormat)}
                </span>
              </div>
            </motion.div>
          </div>

          {/* Bottom Done Action */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.32 }}
            className="w-full max-w-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="w-full h-12 rounded-full bg-[#1B4F9C] hover:bg-[#154182] text-white font-semibold text-[15px] shadow-[0_10px_24px_rgba(0,122,255,0.28)] active:scale-[0.98] transition"
            >
              Done
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(overlay, document.body);
}
