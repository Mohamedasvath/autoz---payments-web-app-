import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  FileSpreadsheet,
  Plus,
  Smartphone,
  Users,
} from 'lucide-react';
import api, { downloadAuthenticatedFile, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ModalSheet from '../../components/ModalSheet';
import { CalendarSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatDateLabel, getTodayISO, MONTH_OPTIONS } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function getMethodIcon(method) {
  if (method === 'UPI') return Smartphone;
  if (method === 'Card') return CreditCard;
  return Banknote;
}

function formatCompactRupee(amount, symbol = '₹') {
  const num = Number(amount || 0);
  if (num <= 0) return '';
  if (num >= 100000) return `${symbol}${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) {
    const k = num / 1000;
    return `${symbol}${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `${symbol}${Math.round(num)}`;
}

export default function OwnerMonthly() {
  const { settings } = useAuth();
  const outlet = useOutletContext() || {};
  const { openAddPayment, refreshVersion = 0 } = outlet;
  const toast = useToast();
  const symbol = settings?.currencySymbol || '₹';
  const dateFormat = settings?.dateFormat || 'dd MMM yyyy';

  const todayISO = getTodayISO();
  const [todayYear, todayMonth] = todayISO.split('-').map(Number);

  const [month, setMonth] = useState(todayMonth);
  const [year, setYear] = useState(todayYear);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);

  // Selected calendar day bottom sheet
  const [selectedDateString, setSelectedDateString] = useState(null);

  const fetchMonthly = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/owner/monthly', { params: { month, year } });
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load monthly records'));
    } finally {
      setLoading(false);
    }
  }, [month, year, toast]);

  useEffect(() => {
    fetchMonthly();
  }, [fetchMonthly, refreshVersion]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadAuthenticatedFile(
        '/owner/reports/pdf',
        { periodType: 'monthly', month, year },
        `autoz-${year}-${String(month).padStart(2, '0')}.pdf`
      );
      toast.success('Monthly PDF downloaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to download PDF'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    setDownloadingExcel(true);
    try {
      await downloadAuthenticatedFile(
        '/owner/reports/excel',
        { periodType: 'monthly', month, year },
        `autoz-${year}-${String(month).padStart(2, '0')}.xlsx`
      );
      toast.success('Monthly Excel downloaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to export Excel'));
    } finally {
      setDownloadingExcel(false);
    }
  };

  const selected = data?.selected || {};
  const payments = data?.payments || [];
  const calendarDays = data?.calendarDays || [];
  const monthLabel = MONTH_OPTIONS.find((m) => m.value === month)?.label || '';

  const dayMap = useMemo(() => {
    const map = new Map();
    for (const d of calendarDays) {
      map.set(d.dateString, d);
    }
    return map;
  }, [calendarDays]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= totalDays; d += 1) {
      const ds = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        dateString: ds,
        info: dayMap.get(ds) || null,
      });
    }
    return cells;
  }, [year, month, dayMap]);

  const selectedDayInfo = selectedDateString ? dayMap.get(selectedDateString) || null : null;

  return (
    <div className="space-y-5 pt-4 sm:pt-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white">
            Monthly
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            Tap any date to view customer payments
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={downloadingExcel}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-white/95 dark:bg-[#141926] border border-slate-200/80 dark:border-white/10 text-xs font-semibold text-neutral-800 dark:text-neutral-200 active:scale-95 transition disabled:opacity-60"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
            <span>{downloadingExcel ? '...' : 'Excel'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-xs font-semibold shadow-xs active:scale-95 transition disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloadingPdf ? '...' : 'PDF'}</span>
          </button>
        </div>
      </header>

      {loading ? (
        <CalendarSkeleton />
      ) : (
        <>
          {/* Prominent Total Monthly Collection Card above Calendar */}
          <div className="rounded-[26px] ios-wallet-gradient text-white p-5 sm:p-6 shadow-[0_14px_34px_rgba(0,122,255,0.24)]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-medium text-white/80">Monthly Collection</p>
                <p className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] tabular-nums mt-1">
                  {formatCurrency(selected.totalIncome ?? 0, symbol)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/95 p-1.5 shadow-md shrink-0">
                <img
                  src="/images/autoz-rickshaw-monthly.png"
                  alt="Monthly Collection Auto Rickshaw"
                  className="w-20 sm:w-24 h-auto object-contain select-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/15">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65">
                  Cash {formatCurrency(selected.cashTotal ?? 0, symbol)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65">
                  UPI {formatCurrency(selected.upiTotal ?? 0, symbol)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65">
                  Card {formatCurrency(selected.cardTotal ?? 0, symbol)}
                </span>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/18 text-xs font-semibold">
                <Users className="w-3.5 h-3.5" />
                <span>
                  {selected.customerCount || 0}{' '}
                  {(selected.customerCount || 0) === 1 ? 'Customer' : 'Customers'}
                </span>
              </span>
            </div>
          </div>

          {/* Interactive Monthly Calendar with Daily Earnings Inside Each Date */}
          <section className="ios-card p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white">
                  {monthLabel} {year}
                </h2>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Daily totals appear inside each date
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  className="w-9 h-9 rounded-full bg-[#EEF2F9] dark:bg-[#1C2233] text-neutral-800 dark:text-neutral-200 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-neutral-700 active:scale-95 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  className="w-9 h-9 rounded-full bg-[#EEF2F9] dark:bg-[#1C2233] text-neutral-800 dark:text-neutral-200 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-neutral-700 active:scale-95 transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {WEEKDAYS.map((w) => (
                <span key={w} className="text-[11px] font-semibold text-neutral-400 py-1">
                  {w}
                </span>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${year}-${month}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="grid grid-cols-7 gap-1.5"
              >
                {calendarCells.map((cell, idx) => {
                  if (!cell) {
                    return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
                  }

                  const isToday = cell.dateString === todayISO;
                  const hasCollection = Boolean(cell.info && cell.info.total > 0);

                  return (
                    <button
                      key={cell.dateString}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setSelectedDateString(cell.dateString);
                      }}
                      className={`h-14 sm:h-16 rounded-2xl p-1 flex flex-col items-center justify-between transition active:scale-95 relative ${hasCollection
                        ? 'bg-[#EBF4FF] dark:bg-[#007AFF]/18 text-neutral-950 dark:text-white border border-[#007AFF]/25'
                        : 'bg-[#F6F8FC] dark:bg-[#1C2233]/55 text-neutral-400 dark:text-neutral-500 border border-transparent'
                        } ${isToday ? 'ring-2 ring-[#007AFF]' : ''}`}
                    >
                      <span
                        className={`text-[11px] font-bold leading-none mt-0.5 ${isToday
                          ? 'px-1.5 py-0.5 rounded-full bg-[#007AFF] text-white'
                          : hasCollection
                            ? 'text-neutral-950 dark:text-white'
                            : 'text-neutral-400 dark:text-neutral-500'
                          }`}
                      >
                        {cell.day}
                      </span>

                      {hasCollection ? (
                        <span className="text-[9.5px] sm:text-[10.5px] font-bold text-[#007AFF] dark:text-sky-300 tabular-nums leading-tight truncate max-w-full px-0.5">
                          {formatCompactRupee(cell.info.total, symbol)}
                        </span>
                      ) : (
                        <span className="text-[9px] text-neutral-300 dark:text-neutral-600 leading-tight">
                          —
                        </span>
                      )}

                      <span
                        className={`w-1.5 h-1.5 rounded-full mb-0.5 ${hasCollection ? 'bg-[#007AFF]' : 'bg-transparent'
                          }`}
                      />
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </section>

          {/* Simple Monthly Breakdown Cards */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="ios-card rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <Banknote className="w-3.5 h-3.5 text-[#007AFF]" />
                <span>Cash</span>
              </div>
              <p className="text-base sm:text-xl font-bold text-neutral-950 dark:text-white tabular-nums mt-1.5">
                {formatCurrency(selected.cashTotal ?? 0, symbol)}
              </p>
            </div>

            <div className="ios-card rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
                <span>UPI</span>
              </div>
              <p className="text-base sm:text-xl font-bold text-neutral-950 dark:text-white tabular-nums mt-1.5">
                {formatCurrency(selected.upiTotal ?? 0, symbol)}
              </p>
            </div>

            <div className="ios-card rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <CreditCard className="w-3.5 h-3.5 text-indigo-500" />
                <span>Card</span>
              </div>
              <p className="text-base sm:text-xl font-bold text-neutral-950 dark:text-white tabular-nums mt-1.5">
                {formatCurrency(selected.cardTotal ?? 0, symbol)}
              </p>
            </div>
          </div>

          {/* Individual Customers in Selected Month */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-neutral-950 dark:text-white px-1">
              Customers in {monthLabel} {year} ({payments.length})
            </h2>

            {payments.length === 0 ? (
              <EmptyState
                illustration="/images/autoz-rickshaw-monthly.png"
                title={`No payments in ${monthLabel} ${year}`}
                description="Tap any date on the calendar or tap + to add a customer payment."
              />
            ) : (
              <div className="ios-card divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
                {payments.map((item) => {
                  const Icon = getMethodIcon(item.method);
                  const title =
                    item.customerName || item.description || item.transactionRef || 'Customer Payment';
                  return (
                    <div key={item._id} className="p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] text-[#007AFF] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                            {title}
                          </p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            {item.method} · {formatDateLabel(item.dateString || item.date, dateFormat)}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-neutral-950 dark:text-white tabular-nums shrink-0">
                        {formatCurrency(item.amount, symbol)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Selected Date Bottom Sheet */}
      <ModalSheet
        open={Boolean(selectedDateString)}
        onClose={() => setSelectedDateString(null)}
        title={selectedDateString ? formatDateLabel(selectedDateString, dateFormat) : ''}
        subtitle={
          selectedDayInfo
            ? `${selectedDayInfo.customerCount} ${selectedDayInfo.customerCount === 1 ? 'customer' : 'customers'
            } recorded`
            : 'No collection recorded on this date'
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl ios-wallet-gradient text-white p-4">
            <p className="text-xs text-white/80">Total Earnings</p>
            <p className="text-2xl font-bold tabular-nums mt-0.5">
              {formatCurrency(selectedDayInfo?.total ?? 0, symbol)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] p-3">
              <p className="text-[11px] font-medium text-neutral-500">Cash</p>
              <p className="text-sm font-bold text-neutral-950 dark:text-white tabular-nums mt-0.5">
                {formatCurrency(selectedDayInfo?.cashTotal ?? 0, symbol)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] p-3">
              <p className="text-[11px] font-medium text-neutral-500">UPI</p>
              <p className="text-sm font-bold text-neutral-950 dark:text-white tabular-nums mt-0.5">
                {formatCurrency(selectedDayInfo?.upiTotal ?? 0, symbol)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] p-3">
              <p className="text-[11px] font-medium text-neutral-500">Card</p>
              <p className="text-sm font-bold text-neutral-950 dark:text-white tabular-nums mt-0.5">
                {formatCurrency(selectedDayInfo?.cardTotal ?? 0, symbol)}
              </p>
            </div>
          </div>

          {(selectedDayInfo?.payments || []).length === 0 ? (
            <div className="text-center py-4 text-xs text-neutral-500">
              No Collection — tap below to record a payment for this date.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/[0.06] max-h-60 overflow-y-auto rounded-2xl border border-slate-100 dark:border-white/[0.06]">
              {selectedDayInfo.payments.map((p) => (
                <div key={p._id} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                      {p.customerName || p.description || 'Customer Payment'}
                    </p>
                    <p className="text-[11px] text-neutral-500">{p.method}</p>
                  </div>
                  <span className="text-sm font-bold text-neutral-950 dark:text-white tabular-nums shrink-0">
                    {formatCurrency(p.amount, symbol)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              const targetDate = selectedDateString;
              setSelectedDateString(null);
              openAddPayment?.('Cash', targetDate);
            }}
            className="ios-btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Add Payment for This Date</span>
          </button>
        </div>
      </ModalSheet>
    </div>
  );
}
