import { motion } from 'framer-motion';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'neutral',
  badge,
  delay = 0,
}) {
  const accentMap = {
    yellow: 'bg-[#FFD600]/22 text-amber-800 dark:bg-yellow-400/15 dark:text-yellow-300',
    green: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    rose: 'bg-rose-500/12 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    blue: 'bg-sky-500/12 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    neutral: 'bg-[#F2F2F7] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay }}
      className="ios-card p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 leading-tight">
          {title}
        </span>
        {Icon && (
          <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${accentMap[accent]}`}>
            <Icon className="w-4.5 h-4.5" />
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 dark:text-white tabular-nums truncate">
          {value}
        </p>
        {badge}
      </div>

      {subtitle && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1.5 truncate">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
