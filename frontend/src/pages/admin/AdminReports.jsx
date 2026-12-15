import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import api, { downloadAuthenticatedFile, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CardSkeleton, ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatDateLabel, getTodayISO, MONTH_OPTIONS } from '../../utils/formatters';

export default function AdminReports() {
  const { settings } = useAuth();
  const toast = useToast();
  const symbol = settings?.currencySymbol || '₹';
  const dateFmt = settings?.dateFormat || 'DD MMM YYYY';
  const [todayYear, todayMonth] = getTodayISO().split('-').map(Number);

  const [owners, setOwners] = useState([]);
  const [ownerId, setOwnerId] = useState('all');
  const [periodType, setPeriodType] = useState('monthly');
  const [month, setMonth] = useState(todayMonth);
  const [year, setYear] = useState(todayYear);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    api
      .get('/admin/owners')
      .then((res) => setOwners(res.data.owners || []))
      .catch(() => {});
  }, []);

  const buildParams = useCallback(() => {
    const params = { ownerId, periodType };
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
  }, [ownerId, periodType, month, year, startDate, endDate]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/reports/summary', { params: buildParams() });
      setReport(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load financial report'));
    } finally {
      setLoading(false);
    }
  }, [buildParams, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExport = async (format) => {
    setExporting(format);
    try {
      const endpoint = format === 'pdf' ? '/admin/reports/pdf' : '/admin/reports/excel';
      const fallback = format === 'pdf' ? 'autoz-report.pdf' : 'autoz-report.xlsx';
      await downloadAuthenticatedFile(endpoint, buildParams(), fallback);
      toast.success(`${format.toUpperCase()} report downloaded`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, `Failed to export ${format.toUpperCase()}`));
    } finally {
      setExporting('');
    }
  };

  const summary = report?.summary || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
            Financial Reports
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            Overall, owner-wise, monthly, and yearly statements
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-yellow-400 hover:bg-yellow-300 text-neutral-950 text-xs sm:text-sm font-semibold active:scale-95 transition disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{exporting === 'pdf' ? 'Exporting...' : 'PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('excel')}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs sm:text-sm font-semibold active:scale-95 transition disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{exporting === 'excel' ? 'Exporting...' : 'Excel'}</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Scope</label>
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="w-full h-10 px-3.5 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs font-semibold"
            >
              <option value="all">Overall Fleet (All Owners)</option>
              {owners.map((o) => (
                <option key={o._id} value={o._id}>
                  {o.name} {o.vehicleNumber ? `(${o.vehicleNumber})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Period</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'monthly', label: 'Month' },
                { id: 'yearly', label: 'Year' },
                { id: 'all', label: 'All' },
                { id: 'custom', label: 'Range' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriodType(p.id)}
                  className={`h-10 rounded-full text-xs font-semibold transition ${
                    periodType === p.id
                      ? 'bg-neutral-950 text-white dark:bg-yellow-400 dark:text-neutral-950'
                      : 'bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {periodType === 'monthly' && (
          <div className="grid grid-cols-2 gap-3">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="h-10 px-3.5 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs font-semibold"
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
              className="h-10 px-3.5 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs font-semibold"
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
            className="w-full h-10 px-3.5 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs font-semibold"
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
              className="h-10 px-3.5 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-10 px-3.5 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs"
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
          <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500 mb-3">
              <FileText className="w-4 h-4 text-amber-500" />
              <span>Report Period: {report?.periodLabel}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900">
                <p className="text-xs text-neutral-500">Total Earnings</p>
                <p className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums mt-1">
                  {formatCurrency(summary.totalEarnings, symbol)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10">
                <p className="text-xs text-emerald-700 dark:text-emerald-300">Total Received</p>
                <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                  {formatCurrency(summary.totalReceived, symbol)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-yellow-400/20 dark:bg-yellow-400/12">
                <p className="text-xs text-amber-800 dark:text-yellow-300">Pending Balance</p>
                <p className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums mt-1">
                  {formatCurrency(summary.pendingBalance, symbol)}
                </p>
              </div>
            </div>
          </div>

          {report?.ownerBreakdown?.length > 0 && (
            <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 sm:p-5 overflow-x-auto">
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white mb-3">
                Owner-wise Breakdown
              </h3>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-neutral-400 border-b border-neutral-100 dark:border-neutral-800">
                    <th className="pb-2 font-semibold">Owner</th>
                    <th className="pb-2 font-semibold">Vehicle</th>
                    <th className="pb-2 font-semibold text-right">Earnings</th>
                    <th className="pb-2 font-semibold text-right">Received</th>
                    <th className="pb-2 font-semibold text-right">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {report.ownerBreakdown.map((row) => (
                    <tr key={row.ownerId}>
                      <td className="py-2.5 font-semibold text-neutral-950 dark:text-white">
                        {row.name}
                      </td>
                      <td className="py-2.5 text-neutral-500">{row.vehicleNumber || '-'}</td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatCurrency(row.totalEarnings, symbol)}
                      </td>
                      <td className="py-2.5 text-right text-emerald-600 tabular-nums">
                        {formatCurrency(row.totalReceived, symbol)}
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums">
                        {formatCurrency(row.pendingBalance, symbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(report?.earnings?.length || 0) === 0 && (report?.payments?.length || 0) === 0 ? (
            <EmptyState
              title="No transactions in selected period"
              description="Try selecting a different month, year, or owner scope."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4">
                <h3 className="text-sm font-semibold mb-3">
                  Earnings ({report?.earnings?.length || 0})
                </h3>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
                  {(report?.earnings || []).map((e) => (
                    <div key={e._id} className="py-2 flex justify-between text-xs">
                      <div>
                        <p className="font-semibold text-neutral-950 dark:text-white">
                          {e.ownerId?.name || 'Owner'}
                        </p>
                        <p className="text-neutral-400">
                          {formatDateLabel(e.dateString, dateFmt)} {e.description ? `· ${e.description}` : ''}
                        </p>
                      </div>
                      <span className="font-bold tabular-nums">{formatCurrency(e.amount, symbol)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4">
                <h3 className="text-sm font-semibold mb-3">
                  Payments ({report?.payments?.length || 0})
                </h3>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
                  {(report?.payments || []).map((p) => (
                    <div key={p._id} className="py-2 flex justify-between text-xs">
                      <div>
                        <p className="font-semibold text-neutral-950 dark:text-white">
                          {p.ownerId?.name || 'Owner'} · {p.method}
                        </p>
                        <p className="text-neutral-400">{formatDateLabel(p.dateString, dateFmt)}</p>
                      </div>
                      <span className="font-bold text-emerald-600 tabular-nums">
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
