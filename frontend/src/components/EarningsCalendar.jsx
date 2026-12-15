import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCurrency, MONTH_OPTIONS } from '../utils/formatters';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function EarningsCalendar({
  year,
  month,
  days = [],
  selectedDay,
  onSelectDay,
  onChangeMonth,
  currencySymbol = '₹',
}) {
  const dayMap = new Map(days.map((d) => [d.dateString, d]));
  const firstDayWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthLabel = MONTH_OPTIONS.find((m) => m.value === month)?.label || '';

  const cells = [];
  for (let i = 0; i < firstDayWeekday; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= totalDays; d += 1) {
    const dateString = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, dateString, data: dayMap.get(dateString) || null });
  }

  const handlePrev = () => {
    if (month === 1) onChangeMonth(year - 1, 12);
    else onChangeMonth(year, month - 1);
  };

  const handleNext = () => {
    if (month === 12) onChangeMonth(year + 1, 1);
    else onChangeMonth(year, month + 1);
  };

  const selectedInfo = selectedDay ? dayMap.get(selectedDay) : null;

  return (
    <div className="ios-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-neutral-950 dark:text-white">
            Earnings Calendar
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {monthLabel} {year}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F2F2F7] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F2F2F7] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {WEEKDAYS.map((w) => (
          <span key={w} className="text-[11px] font-semibold text-neutral-400 py-1">
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-9" />;
          }
          const isSelected = selectedDay === cell.dateString;
          const hasData = Boolean(cell.data && cell.data.total > 0);
          return (
            <button
              key={cell.dateString}
              type="button"
              onClick={() => onSelectDay?.(cell.dateString)}
              className={`h-9 rounded-2xl flex flex-col items-center justify-center text-xs font-semibold transition relative ${
                isSelected
                  ? 'bg-[#141414] text-white dark:bg-[#FFD600] dark:text-neutral-950 shadow-xs'
                  : hasData
                  ? 'bg-[#FFD600]/22 text-neutral-950 dark:bg-yellow-400/15 dark:text-yellow-300'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-[#F2F2F7] dark:hover:bg-neutral-800/70'
              }`}
            >
              <span>{cell.day}</span>
              {hasData && !isSelected && (
                <span className="w-1 h-1 rounded-full bg-amber-500 dark:bg-yellow-400 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {selectedDay && (
        <div className="mt-4 pt-3 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between text-xs">
          <span className="text-neutral-500 dark:text-neutral-400">
            Selected: <strong className="text-neutral-900 dark:text-white">{selectedDay}</strong>
          </span>
          <span className="font-bold text-neutral-950 dark:text-yellow-400 tabular-nums">
            {selectedInfo
              ? `${formatCurrency(selectedInfo.total, currencySymbol)} (${selectedInfo.count} ${
                  selectedInfo.count === 1 ? 'entry' : 'entries'
                })`
              : formatCurrency(0, currencySymbol)}
          </span>
        </div>
      )}
    </div>
  );
}
