import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import api, { downloadAuthenticatedFile, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CardSkeleton, ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatDateLabel, getTodayISO, MONTH_OPTIONS } from '../../utils/formatters';

export default function OwnerReports() {
  const { user, settings } = useAuth();
  const toast = useToast();
  const symbol = settings?.currencySymbol || '₹';
  const dateFormat = settings?.dateFormat || 'dd MMM yyyy';
  const [todayYear, todayMonth] = getTodayISO().split('-').map(Number);

  const [periodType, setPeriodType] = useState('monthly');
  const [month, setMonth] = useState(todayMonth);
  const [year, setYear] = useState(todayYear);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);

  const buildParams = useCallback(() => {
    const params = { periodType };
    if (periodType === 'monthly') {
      params.month = month;
      params.year = year;
    } else if (periodType === 'yearly') {
      params.year = year;
    } else if (periodType === 'custom') {
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
    }
    return params;
  }, [periodType, month, year, startDate, endDate]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/owner/reports/summary', { params: buildParams() });
      setReport(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load statement'));
    } finally {
      setLoading(false);
    }
  }, [buildParams, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadAuthenticatedFile('/owner/reports/pdf', buildParams(), 'autoz-statement.pdf');
      toast.success('PDF statement downloaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to download PDF'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    setDownloadingExcel(true);
    try {
      await downloadAuthenticatedFile('/owner/reports/excel', buildParams(), 'autoz-statement.xlsx');
      toast.success('Excel statement downloaded');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to export Excel'));
    } finally {
      setDownloadingExcel(false);
    }
  };

  const summary = report?.summary || {};
  const ownerName = user?.name || report?.owner?.name || 'Owner';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white">
            Statements &amp; Reports
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Personal earnings and payment statements for {ownerName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={downloadingExcel}
            className="inline-flex items-center gap-2 px-4 h-11 rounded-full bg-white/95 dark:bg-[#1C1C24] border border-black/[0.06] dark:border-white/[0.08] text-neutral-900 dark:text-white text-sm font-semibold active:scale-95 transition disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>{downloadingExcel ? 'Exporting...' : 'Export Excel'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-2 px-5 h-11 rounded-full bg-[#141414] hover:bg-neutral-800 dark:bg-[#FFD600] dark:hover:bg-yellow-300 text-white dark:text-neutral-950 text-sm font-semibold shadow-xs active:scale-95 transition disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
          </button>
        </div>
      </div>

      {/* Period Filter Card */}
      <div className="ios-card p-4 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'monthly', label: 'Monthly' },
            { id: 'yearly', label: 'Yearly' },
            { id: 'all', label: 'All Time' },
            { id: 'custom', label: 'Custom Range' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriodType(p.id)}
              className={`h-10 rounded-full text-xs font-semibold transition ${
                periodType === p.id
                  ? 'bg-[#141414] text-white dark:bg-[#FFD600] dark:text-neutral-950'
                  : 'bg-[#F2F2F7] dark:bg-[#1D1D25] text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {periodType === 'monthly' && (
          <div className="grid grid-cols-2 gap-3">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="h-10 px-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25] text-xs font-semibold focus:outline-none"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-10 px-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25] text-xs font-semibold focus:outline-none"
            >
              {[todayYear - 2, todayYear - 1, todayYear, todayYear + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        )}

        {periodType === 'yearly' && (
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-full h-10 px-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25] text-xs font-semibold focus:outline-none"
          >
            {[todayYear - 2, todayYear - 1, todayYear, todayYear + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        )}

        {periodType === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-10 px-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25] text-xs"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-10 px-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25] text-xs"
            />
          </div>
        )}
      </div>

      {loading ? (
        <>
          <CardSkeleton count={3} />
          <ListSkeleton rows={4} />
        </>
      ) : (
        <>
          <div className="ios-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-500" />
                <span>Statement Period: {report?.periodLabel}</span>
              </div>
              <span className="text-neutral-800 dark:text-neutral-200">{ownerName}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25]">
                <p className="text-xs text-neutral-500">Earnings Summary</p>
                <p className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums mt-1">
                  {formatCurrency(summary.totalEarnings, symbol)}
                </p>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  {summary.earningCount || 0} entries
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/90 dark:bg-emerald-500/10">
                <p className="text-xs text-emerald-700 dark:text-emerald-300">Payment Summary</p>
                <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                  {formatCurrency(summary.totalReceived, symbol)}
                </p>
                <p className="text-[11px] text-emerald-600/70 dark:text-emerald-400/70 mt-0.5">
                  {summary.paymentCount || 0} payments
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#141418] text-white">
                <p className="text-xs text-neutral-400">Period Net Balance</p>
                <p className="text-xl font-bold text-[#FFD600] tabular-nums mt-1">
                  {formatCurrency(summary.pendingBalance, symbol)}
                </p>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  All-time pending: {formatCurrency(summary.allTimePendingBalance, symbol)}
                </p>
              </div>
            </div>
          </div>

          {(report?.earnings?.length || 0) === 0 && (report?.payments?.length || 0) === 0 ? (
            <EmptyState
              title="No transactions in this period"
              description="Switch to another month or year to inspect previous statements."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="ios-card p-5">
                <h3 className="text-sm font-semibold text-neutral-950 dark:text-white mb-3">
                  Earnings ({report?.earnings?.length || 0})
                </h3>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] max-h-80 overflow-y-auto">
                  {(report?.earnings || []).map((e) => (
                    <div key={e._id} className="py-2.5 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-medium text-neutral-950 dark:text-white">
                          {e.description || 'Daily earning'}
                        </p>
                        <p className="text-neutral-400">
                          {formatDateLabel(e.dateString || e.date, dateFormat)}
                        </p>
                      </div>
                      <span className="font-bold tabular-nums">
                        {formatCurrency(e.amount, symbol)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ios-card p-5">
                <h3 className="text-sm font-semibold text-neutral-950 dark:text-white mb-3">
                  Payments ({report?.payments?.length || 0})
                </h3>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] max-h-80 overflow-y-auto">
                  {(report?.payments || []).map((p) => (
                    <div key={p._id} className="py-2.5 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-medium text-neutral-950 dark:text-white">
                          {p.method} {p.transactionRef ? `· ${p.transactionRef}` : ''}
                        </p>
                        <p className="text-neutral-400">
                          {formatDateLabel(p.dateString || p.date, dateFormat)}
                        </p>
                      </div>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatCurrency(p.amount, symbol)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
