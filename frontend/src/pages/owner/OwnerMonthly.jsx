import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Banknote,
  Calendar,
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

function formatCompactAmount(amount, symbol = '₹') {
  const num = Number(amount || 0);
  if (num <= 0) return '';
  if (num >= 100000) return `${symbol}${(num / 100000).toFixed(1)}L`;
  if (num >= 10000) return `${symbol}${Math.round(num / 1000)}k`;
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
    <div className="space-y-5 pt-3 sm:pt-5">
      {/* Bold Cobalt Hero Header with Prominent Mobile-Clear Total */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[28px] bg-[#164A94] text-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/75">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {monthLabel} {year}
              </span>
            </div>
            <h1 className="font-display font-extrabold uppercase text-[38px] sm:text-[44px] leading-[0.95] text-white mt-1">
              Monthly
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={downloadingExcel}
              className="inline-flex items-center gap-1.5 px-3.5 h-9.5 rounded-full bg-black/20 hover:bg-black/30 text-white text-xs font-semibold active:scale-95 transition disabled:opacity-60 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
              <span>{downloadingExcel ? '...' : 'Excel'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-1.5 px-4 h-9.5 rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-xs font-semibold active:scale-95 transition disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingPdf ? '...' : 'PDF'}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
              Total Monthly Collection
            </p>
            <p className="font-display font-extrabold text-[48px] sm:text-[56px] leading-[0.95] text-white tabular-nums mt-1 break-all">
              {formatCurrency(selected.totalIncome ?? 0, symbol)}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/20 text-xs font-semibold text-white">
            <Users className="w-3.5 h-3.5" />
            <span>
              {selected.customerCount || 0}{' '}
              {(selected.customerCount || 0) === 1 ? 'Customer' : 'Customers'}
            </span>
          </span>
        </div>
      </motion.header>

      {loading ? (
        <CalendarSkeleton />
      ) : (
        <>
          {/* Mobile-Clear Breakdown Rows (No Crowded Truncated 3-Col Text!) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {[
              { label: 'Cash', value: selected.cashTotal ?? 0, icon: Banknote },
              { label: 'UPI', value: selected.upiTotal ?? 0, icon: Smartphone },
              { label: 'Card', value: selected.cardTotal ?? 0, icon: CreditCard },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="ios-card px-4 py-3.5 flex sm:flex-col items-center sm:items-start justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-[#EAECEF] dark:bg-[#222226] text-[#1B4F9C] dark:text-white flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-[#8E8E93]">
                    {label}
                  </span>
                </div>

                <p className="font-display font-extrabold text-[28px] sm:text-[32px] leading-none text-[#0A0A0C] dark:text-white tabular-nums">
                  {formatCurrency(value, symbol)}
                </p>
              </div>
            ))}
          </div>

          {/* Interactive Monthly Calendar — Clear Amounts on Mobile */}
          <section className="ios-card p-3 sm:p-5">
            <div className="flex items-center justify-between px-1 mb-3.5">
              <div>
                <h2 className="font-display font-bold uppercase text-[24px] leading-none text-[#0A0A0C] dark:text-white">
                  {monthLabel} {year}
                </h2>
                <p className="text-[11px] text-neutral-500 dark:text-[#8E8E93] mt-1">
                  Tap any date to view details
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  className="w-9 h-9 rounded-full bg-[#EAECEF] dark:bg-[#222226] text-[#0A0A0C] dark:text-white flex items-center justify-center hover:bg-slate-200 dark:hover:bg-[#2E2E34] active:scale-95 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  className="w-9 h-9 rounded-full bg-[#EAECEF] dark:bg-[#222226] text-[#0A0A0C] dark:text-white flex items-center justify-center hover:bg-slate-200 dark:hover:bg-[#2E2E34] active:scale-95 transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {WEEKDAYS.map((w) => (
                <span
                  key={w}
                  className="text-[11px] font-semibold uppercase text-neutral-400 dark:text-[#636366] py-1"
                >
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
                className="grid grid-cols-7 gap-1 sm:gap-1.5"
              >
                {calendarCells.map((cell, idx) => {
                  if (!cell) {
                    return <div key={`empty-${idx}`} className="h-[58px] sm:h-[68px]" />;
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
                      className={`h-[58px] sm:h-[68px] rounded-xl sm:rounded-2xl px-0.5 py-1.5 flex flex-col items-center justify-between transition active:scale-95 cursor-pointer ${
                        hasCollection
                          ? 'bg-[#164A94] text-white'
                          : 'bg-[#F2F4F8] dark:bg-[#1F1F23] text-neutral-500 dark:text-[#636366]'
                      } ${isToday ? 'ring-2 ring-[#1B4F9C] dark:ring-white' : ''}`}
                    >
                      <span
                        className={`text-[11.5px] font-bold leading-none ${
                          hasCollection
                            ? 'text-white'
                            : isToday
                              ? 'text-[#1B4F9C] dark:text-white'
                              : 'text-neutral-500 dark:text-[#8E8E93]'
                        }`}
                      >
                        {cell.day}
                      </span>

                      {hasCollection ? (
                        <span className="text-[10.5px] sm:text-[12px] font-bold text-white tabular-nums leading-none tracking-tight whitespace-nowrap">
                          {formatCompactAmount(cell.info.total, symbol)}
                        </span>
                      ) : (
                        <span className="text-[10px] opacity-40 leading-none">—</span>
                      )}

                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          hasCollection ? 'bg-white/90' : 'bg-transparent'
                        }`}
                      />
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </section>

          {/* Individual Customers in Selected Month */}
          <section className="space-y-3">
            <h2 className="font-display font-bold uppercase text-[20px] tracking-wide text-[#0A0A0C] dark:text-white px-1">
              {monthLabel} {year} Payments ({payments.length})
            </h2>

            {payments.length === 0 ? (
              <EmptyState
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
                        <div className="w-10 h-10 rounded-full bg-[#EAECEF] dark:bg-[#222226] text-[#1B4F9C] dark:text-white flex items-center justify-center shrink-0">
                          <Icon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0A0A0C] dark:text-white truncate">
                            {title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="px-2 py-0.5 rounded-full bg-[#1B4F9C]/12 dark:bg-white/10 text-[#1B4F9C] dark:text-white text-[10px] font-semibold">
                              {item.method}
                            </span>
                            <span className="text-xs text-neutral-500 dark:text-[#8E8E93]">
                              {formatDateLabel(item.dateString || item.date, dateFormat)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="font-display font-bold text-[22px] text-[#0A0A0C] dark:text-white tabular-nums shrink-0">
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
            ? `${selectedDayInfo.customerCount} ${
                selectedDayInfo.customerCount === 1 ? 'customer' : 'customers'
              } recorded`
            : 'No collection recorded on this date'
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#164A94] text-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
              Total Earnings
            </p>
            <p className="font-display font-extrabold text-[40px] leading-none tabular-nums mt-1">
              {formatCurrency(selectedDayInfo?.total ?? 0, symbol)}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { label: 'Cash', value: selectedDayInfo?.cashTotal ?? 0 },
              { label: 'UPI', value: selectedDayInfo?.upiTotal ?? 0 },
              { label: 'Card', value: selectedDayInfo?.cardTotal ?? 0 },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-2xl bg-[#EAECEF] dark:bg-[#222226] px-3.5 py-2.5 flex sm:flex-col items-center sm:items-start justify-between"
              >
                <p className="text-xs font-medium text-neutral-500 dark:text-[#8E8E93]">{m.label}</p>
                <p className="font-display font-bold text-[22px] text-[#0A0A0C] dark:text-white tabular-nums">
                  {formatCurrency(m.value, symbol)}
                </p>
              </div>
            ))}
          </div>

          {(selectedDayInfo?.payments || []).length === 0 ? (
            <div className="text-center py-4 text-xs text-neutral-500 dark:text-[#8E8E93]">
              No collection — tap below to record a payment for this date.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/[0.06] max-h-60 overflow-y-auto rounded-2xl border border-slate-200/80 dark:border-white/[0.08]">
              {selectedDayInfo.payments.map((p) => (
                <div key={p._id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0A0A0C] dark:text-white truncate">
                      {p.customerName || p.description || 'Customer Payment'}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-[#8E8E93]">{p.method}</p>
                  </div>
                  <span className="font-display font-bold text-[20px] text-[#0A0A0C] dark:text-white tabular-nums shrink-0">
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
