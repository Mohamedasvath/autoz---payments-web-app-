import { useCallback, useEffect, useState } from 'react';
import { Archive, Calendar, Edit3, IndianRupee, Plus, RotateCcw, Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import { OwnerEarningModal } from '../../components/OwnerActionModals';
import { formatCurrency, formatDateLabel, getTodayISO, MONTH_OPTIONS } from '../../utils/formatters';

export default function OwnerEarnings() {
  const { settings } = useAuth();
  const toast = useToast();
  const symbol = settings?.currencySymbol || '₹';
  const dateFormat = settings?.dateFormat || 'dd MMM yyyy';
  const currentYear = Number(getTodayISO().slice(0, 4));

  const [earnings, setEarnings] = useState([]);
  const [dailyTotals, setDailyTotals] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState(String(currentYear));
  const [archivedFilter, setArchivedFilter] = useState('active');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const fetchEarnings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { archived: archivedFilter };
      if (search.trim()) params.search = search.trim();
      if (month) params.month = month;
      if (year) params.year = year;

      const res = await api.get('/owner/earnings', { params });
      setEarnings(res.data.earnings || []);
      setDailyTotals(res.data.dailyTotals || []);
      setTotalAmount(res.data.totalAmount || 0);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load earnings'));
    } finally {
      setLoading(false);
    }
  }, [search, month, year, archivedFilter]);

  useEffect(() => {
    fetchEarnings();
  }, [fetchEarnings]);

  const handleToggleArchive = async () => {
    if (!confirmItem) return;
    setArchiving(true);
    try {
      const res = await api.patch(`/owner/earnings/${confirmItem._id}/archive`);
      toast.success(res.data.message || 'Earning status updated');
      setConfirmItem(null);
      fetchEarnings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update earning status'));
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white">
            Daily Earnings
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Complete history of your recorded auto earnings
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-5 h-11 rounded-full bg-[#141414] hover:bg-neutral-800 dark:bg-[#FFD600] dark:hover:bg-yellow-300 text-white dark:text-neutral-950 text-sm font-semibold shadow-xs active:scale-95 transition"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          <span>Add Earning</span>
        </button>
      </div>

      {/* Filters Card */}
      <div className="ios-card p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by description or date (YYYY-MM-DD)..."
            className="ios-input h-11 pl-11 pr-4 text-sm"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-10 px-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25] text-xs font-semibold text-neutral-800 dark:text-neutral-200 focus:outline-none"
          >
            <option value="">All Months</option>
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="h-10 px-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25] text-xs font-semibold text-neutral-800 dark:text-neutral-200 focus:outline-none"
          >
            <option value="">All Years</option>
            {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={archivedFilter}
            onChange={(e) => setArchivedFilter(e.target.value)}
            className="h-10 px-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#1D1D25] text-xs font-semibold text-neutral-800 dark:text-neutral-200 focus:outline-none"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Filtered Total Strip */}
      <div className="rounded-[26px] bg-[#141418] text-white p-4 sm:p-5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#FFD600] text-neutral-950 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-neutral-400">Filtered Earnings Total</p>
            <p className="text-xl font-bold text-white tabular-nums">
              {formatCurrency(totalAmount, symbol)}
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-[#FFD600]">
          {earnings.length} entries
        </span>
      </div>

      {/* Daily Totals Horizontal Chips */}
      {dailyTotals.length > 0 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {dailyTotals.slice(0, 12).map((d) => (
            <div
              key={d.dateString}
              className="ios-card rounded-2xl shrink-0 px-4 py-3 min-w-[138px]"
            >
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                <Calendar className="w-3 h-3" />
                <span>{formatDateLabel(d.dateString, dateFormat)}</span>
              </div>
              <p className="text-sm font-bold text-neutral-950 dark:text-white tabular-nums mt-1">
                {formatCurrency(d.total, symbol)}
              </p>
              <p className="text-[10px] text-neutral-400">
                {d.entries} {d.entries === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* List */}
      {loading ? (
        <ListSkeleton rows={5} />
      ) : error ? (
        <div className="ios-card p-6 text-center text-sm text-rose-600">{error}</div>
      ) : earnings.length === 0 ? (
        <EmptyState
          title="No matching earnings"
          description="Try clearing the filters or tap Add Earning to record daily income."
        />
      ) : (
        <div className="space-y-2.5">
          {earnings.map((item) => (
            <div
              key={item._id}
              className="ios-card rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                  {item.description || 'Daily auto earning'}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {formatDateLabel(item.dateString || item.date, dateFormat)}
                  {item.editHistory?.length > 0 && ' · Edited'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-base font-bold text-neutral-950 dark:text-[#FFD600] tabular-nums">
                  +{formatCurrency(item.amount, symbol)}
                </span>
                <button
                  type="button"
                  aria-label="Edit earning"
                  onClick={() => {
                    setEditingItem({
                      ...item,
                      date: item.dateString || String(item.date || '').slice(0, 10),
                    });
                    setModalOpen(true);
                  }}
                  className="w-8 h-8 rounded-full bg-[#F2F2F7] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center hover:bg-neutral-200 dark:hover:bg-neutral-700 transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={item.isArchived ? 'Restore earning' : 'Archive earning'}
                  onClick={() => setConfirmItem(item)}
                  className="w-8 h-8 rounded-full bg-[#F2F2F7] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 transition"
                >
                  {item.isArchived ? (
                    <RotateCcw className="w-3.5 h-3.5" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <OwnerEarningModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        earning={editingItem}
        onSaved={fetchEarnings}
      />

      <ConfirmDialog
        open={Boolean(confirmItem)}
        onClose={() => setConfirmItem(null)}
        onConfirm={handleToggleArchive}
        loading={archiving}
        danger={!confirmItem?.isArchived}
        title={confirmItem?.isArchived ? 'Restore Earning Entry' : 'Archive Earning Entry'}
        message={
          confirmItem?.isArchived
            ? 'Restoring this entry will include it back in your earnings totals.'
            : 'Archiving keeps this entry in history without deleting records, and excludes it from active totals.'
        }
        confirmLabel={confirmItem?.isArchived ? 'Restore' : 'Archive'}
      />
    </div>
  );
}
