import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Edit3,
  History,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AddEarningModal, RecordPaymentModal } from '../../components/AdminActionModals';
import ModalSheet from '../../components/ModalSheet';
import ConfirmDialog from '../../components/ConfirmDialog';
import { ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatDateLabel, getTodayISO, MONTH_OPTIONS } from '../../utils/formatters';

export default function AdminEntries({ defaultTab = 'earnings' }) {
  const { settings } = useAuth();
  const toast = useToast();
  const symbol = settings?.currencySymbol || '₹';
  const dateFmt = settings?.dateFormat || 'DD MMM YYYY';
  const currentYear = Number(getTodayISO().slice(0, 4));

  const [tab, setTab] = useState(defaultTab);
  const [owners, setOwners] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [dailyTotals, setDailyTotals] = useState([]);
  const [payments, setPayments] = useState([]);
  const [filteredTotal, setFilteredTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [ownerFilter, setOwnerFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState(String(currentYear));
  const [archivedFilter, setArchivedFilter] = useState('active');
  const [search, setSearch] = useState('');

  const [addEarningOpen, setAddEarningOpen] = useState(false);
  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);

  // Edit Earning
  const [editingEntry, setEditingEntry] = useState(null);
  const [editDate, setEditDate] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editReason, setEditReason] = useState('');

  // Edit Payment
  const [editingPayment, setEditingPayment] = useState(null);
  const [editPayDate, setEditPayDate] = useState('');
  const [editPayAmount, setEditPayAmount] = useState('');
  const [editPayMethod, setEditPayMethod] = useState('UPI');
  const [editPayRef, setEditPayRef] = useState('');
  const [editPayDesc, setEditPayDesc] = useState('');
  const [editPayReason, setEditPayReason] = useState('');

  const [savingEdit, setSavingEdit] = useState(false);
  const [historyEntry, setHistoryEntry] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'archive'|'delete', entity: 'earning'|'payment', item }

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const fetchOwners = useCallback(async () => {
    try {
      const res = await api.get('/admin/owners', { params: { archived: 'active' } });
      setOwners(res.data.owners || []);
    } catch {
      // ignore
    }
  }, []);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const params = { archived: archivedFilter };
      if (ownerFilter) params.ownerId = ownerFilter;
      if (month) params.month = month;
      if (year) params.year = year;
      if (search.trim()) params.search = search.trim();

      if (tab === 'earnings') {
        const res = await api.get('/admin/earnings', { params });
        setEarnings(res.data.earnings || []);
        setDailyTotals(res.data.dailyTotals || []);
        setFilteredTotal(res.data.totalAmount || 0);
      } else {
        if (methodFilter) params.method = methodFilter;
        const res = await api.get('/admin/payments', { params });
        setPayments(res.data.payments || []);
        setFilteredTotal(res.data.totalReceived || 0);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load entries'));
    } finally {
      setLoading(false);
    }
  }, [tab, ownerFilter, methodFilter, month, year, archivedFilter, search, toast]);

  useEffect(() => {
    fetchOwners();
  }, [fetchOwners]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  const openEditEarning = (entry) => {
    setEditingEntry(entry);
    setEditDate(entry.dateString);
    setEditAmount(String(entry.amount));
    setEditDescription(entry.description || '');
    setEditReason('');
  };

  const handleSaveEarningEdit = async (e) => {
    e.preventDefault();
    if (!editingEntry) return;
    setSavingEdit(true);
    try {
      await api.put(`/admin/earnings/${editingEntry._id}`, {
        date: editDate,
        amount: Number(editAmount),
        description: editDescription,
        reason: editReason || 'Updated by admin',
      });
      toast.success('Earning updated with audit trail');
      setEditingEntry(null);
      fetchEntries();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update earning'));
    } finally {
      setSavingEdit(false);
    }
  };

  const openEditPayment = (payment) => {
    setEditingPayment(payment);
    setEditPayDate(payment.dateString);
    setEditPayAmount(String(payment.amount));
    setEditPayMethod(payment.method);
    setEditPayRef(payment.transactionRef || '');
    setEditPayDesc(payment.description || '');
    setEditPayReason('');
  };

  const handleSavePaymentEdit = async (e) => {
    e.preventDefault();
    if (!editingPayment) return;
    setSavingEdit(true);
    try {
      await api.put(`/admin/payments/${editingPayment._id}`, {
        date: editPayDate,
        amount: Number(editPayAmount),
        method: editPayMethod,
        transactionRef: editPayRef,
        description: editPayDesc,
        reason: editPayReason || 'Updated by admin',
      });
      toast.success('Payment updated with audit trail');
      setEditingPayment(null);
      fetchEntries();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update payment'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmArchiveOrDelete = async () => {
    if (!confirmAction) return;
    const { type, entity, item } = confirmAction;
    setSavingEdit(true);
    try {
      const resource = entity === 'earning' ? 'earnings' : 'payments';
      if (type === 'archive') {
        const res = await api.patch(`/admin/${resource}/${item._id}/archive`);
        toast.success(res.data.message);
      } else {
        await api.delete(`/admin/${resource}/${item._id}`);
        toast.success(`${entity === 'earning' ? 'Earning' : 'Payment'} deleted`);
      }
      setConfirmAction(null);
      fetchEntries();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed'));
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
            {tab === 'earnings' ? 'Earnings Ledger' : 'Payments Ledger'}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            Audited CRUD management for daily earnings and settlements
          </p>
        </div>

        <button
          type="button"
          onClick={() => (tab === 'earnings' ? setAddEarningOpen(true) : setRecordPaymentOpen(true))}
          className={`inline-flex items-center gap-2 px-4 h-10 rounded-full text-xs sm:text-sm font-semibold active:scale-95 transition ${
            tab === 'earnings'
              ? 'bg-yellow-400 hover:bg-yellow-300 text-neutral-950'
              : 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
          }`}
        >
          {tab === 'earnings' ? <Plus className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
          <span>{tab === 'earnings' ? 'Add Earning' : 'Record Payment'}</span>
        </button>
      </div>

      {/* Tab Switcher */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-neutral-200/70 dark:bg-neutral-900 max-w-sm">
        {[
          { id: 'earnings', label: 'Daily Earnings' },
          { id: 'payments', label: 'Payments' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-9 rounded-xl text-xs sm:text-sm font-semibold transition ${
              tab === item.id
                ? 'bg-white dark:bg-[#1C1C22] text-neutral-950 dark:text-white shadow-2xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search owner, note, ref..."
              className="w-full h-10 pl-10 pr-3 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs"
            />
          </div>

          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="h-10 px-3 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs font-semibold"
          >
            <option value="">All Owners</option>
            {owners.map((o) => (
              <option key={o._id} value={o._id}>
                {o.name} {o.vehicleNumber ? `(${o.vehicleNumber})` : ''}
              </option>
            ))}
          </select>

          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-10 px-3 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs font-semibold"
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
            className="h-10 px-3 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs font-semibold"
          >
            <option value="">All Years</option>
            {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'active', label: 'Active' },
              { id: 'archived', label: 'Archived' },
            ].map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setArchivedFilter(a.id)}
                className={`px-3 h-7 rounded-full text-[11px] font-semibold ${
                  archivedFilter === a.id
                    ? 'bg-neutral-950 dark:bg-yellow-400 text-white dark:text-neutral-950'
                    : 'bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>

          {tab === 'payments' && (
            <div className="flex flex-wrap gap-1.5">
              {['', 'Cash', 'UPI', 'Bank Transfer'].map((m) => (
                <button
                  key={m || 'all'}
                  type="button"
                  onClick={() => setMethodFilter(m)}
                  className={`px-3 h-7 rounded-full text-[11px] font-semibold ${
                    methodFilter === m
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {m || 'All Methods'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filtered Total Strip */}
      <div className="rounded-2xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 px-4 py-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-500">
          {tab === 'earnings' ? 'Filtered Earnings Total' : 'Filtered Payments Total'}
        </span>
        <span className="text-base font-bold text-neutral-950 dark:text-yellow-400 tabular-nums">
          {formatCurrency(filteredTotal, symbol)}
        </span>
      </div>

      {/* Daily Totals strip */}
      {tab === 'earnings' && dailyTotals.length > 0 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {dailyTotals.slice(0, 10).map((d) => (
            <div
              key={d.dateString}
              className="shrink-0 rounded-2xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 px-3.5 py-2.5 min-w-[130px]"
            >
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                <Calendar className="w-3 h-3" />
                <span>{formatDateLabel(d.dateString, dateFmt)}</span>
              </div>
              <p className="text-sm font-bold text-neutral-950 dark:text-white tabular-nums mt-0.5">
                {formatCurrency(d.total, symbol)}
              </p>
              <p className="text-[10px] text-neutral-400">{d.entries} entries</p>
            </div>
          ))}
        </div>
      )}

      {/* List */}
      {loading ? (
        <ListSkeleton rows={5} />
      ) : tab === 'earnings' ? (
        earnings.length === 0 ? (
          <EmptyState
            title="No earnings entries"
            description="Add a daily earning entry for an auto owner."
            actionLabel="Add Earning"
            onAction={() => setAddEarningOpen(true)}
          />
        ) : (
          <div className="space-y-2.5">
            {earnings.map((item) => (
              <div
                key={item._id}
                className="rounded-2xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                      {item.ownerId?.name || 'Owner'}
                    </p>
                    {item.ownerId?.vehicleNumber && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                        {item.ownerId.vehicleNumber}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                    {formatDateLabel(item.dateString, dateFmt)}
                    {item.description ? ` · ${item.description}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-sm sm:text-base font-bold text-neutral-950 dark:text-yellow-400 tabular-nums mr-1">
                    {formatCurrency(item.amount, symbol)}
                  </span>
                  {item.editHistory?.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHistoryEntry({ type: 'earning', item })}
                      className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-500 flex items-center justify-center"
                      title="Edit history"
                    >
                      <History className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditEarning(item)}
                    className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 flex items-center justify-center"
                    title="Edit earning"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ type: 'archive', entity: 'earning', item })}
                    className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center"
                    title={item.isArchived ? 'Restore' : 'Archive'}
                  >
                    {item.isArchived ? (
                      <ArchiveRestore className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ type: 'delete', entity: 'earning', item })}
                    className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-600 flex items-center justify-center"
                    title="Delete earning"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : payments.length === 0 ? (
        <EmptyState
          title="No payment records"
          description="Record Cash, UPI, or Bank Transfer payments received from auto owners."
          actionLabel="Record Payment"
          onAction={() => setRecordPaymentOpen(true)}
        />
      ) : (
        <div className="space-y-2.5">
          {payments.map((item) => (
            <div
              key={item._id}
              className="rounded-2xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                    {item.ownerId?.name || 'Owner'}
                  </p>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    {item.method}
                  </span>
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                  {formatDateLabel(item.dateString, dateFmt)}
                  {item.transactionRef ? ` · Ref: ${item.transactionRef}` : ''}
                  {item.description ? ` · ${item.description}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-sm sm:text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mr-1">
                  {formatCurrency(item.amount, symbol)}
                </span>
                {item.editHistory?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistoryEntry({ type: 'payment', item })}
                    className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-500 flex items-center justify-center"
                    title="Edit history"
                  >
                    <History className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditPayment(item)}
                  className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 flex items-center justify-center"
                  title="Edit payment"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'archive', entity: 'payment', item })}
                  className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center"
                  title={item.isArchived ? 'Restore' : 'Archive'}
                >
                  {item.isArchived ? (
                    <ArchiveRestore className="w-3.5 h-3.5" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'delete', entity: 'payment', item })}
                  className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-600 flex items-center justify-center"
                  title="Delete payment"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Earning Modal */}
      <ModalSheet
        open={Boolean(editingEntry)}
        onClose={() => setEditingEntry(null)}
        title="Edit Earning Entry"
        subtitle="Original values are preserved in the audit trail"
      >
        <form onSubmit={handleSaveEarningEdit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-500 mb-1">Date</label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-500 mb-1">Amount ({symbol})</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">Description</label>
            <input
              type="text"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Reason for Change
            </label>
            <input
              type="text"
              required
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="e.g. Corrected meter reading"
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingEdit}
            className="w-full h-11 rounded-full bg-yellow-400 text-neutral-950 font-semibold text-sm"
          >
            {savingEdit ? 'Saving...' : 'Save Revision'}
          </button>
        </form>
      </ModalSheet>

      {/* Edit Payment Modal */}
      <ModalSheet
        open={Boolean(editingPayment)}
        onClose={() => setEditingPayment(null)}
        title="Edit Payment Record"
        subtitle="Changes are logged in the payment audit trail"
      >
        <form onSubmit={handleSavePaymentEdit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-500 mb-1">Date</label>
              <input
                type="date"
                required
                value={editPayDate}
                onChange={(e) => setEditPayDate(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-500 mb-1">Amount ({symbol})</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={editPayAmount}
                onChange={(e) => setEditPayAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">Method</label>
            <div className="grid grid-cols-3 gap-2">
              {['Cash', 'UPI', 'Bank Transfer'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setEditPayMethod(m)}
                  className={`h-10 rounded-xl text-xs font-semibold border transition ${
                    editPayMethod === m
                      ? 'bg-yellow-400 text-neutral-950 border-yellow-400'
                      : 'bg-[#F7F7F9] dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">Reference</label>
            <input
              type="text"
              value={editPayRef}
              onChange={(e) => setEditPayRef(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">Notes</label>
            <input
              type="text"
              value={editPayDesc}
              onChange={(e) => setEditPayDesc(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">Reason for Edit</label>
            <input
              type="text"
              required
              value={editPayReason}
              onChange={(e) => setEditPayReason(e.target.value)}
              placeholder="e.g. Updated UPI reference number"
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingEdit}
            className="w-full h-11 rounded-full bg-neutral-950 dark:bg-yellow-400 text-white dark:text-neutral-950 font-semibold text-sm"
          >
            {savingEdit ? 'Saving...' : 'Save Payment Revision'}
          </button>
        </form>
      </ModalSheet>

      {/* Audit History Modal */}
      <ModalSheet
        open={Boolean(historyEntry)}
        onClose={() => setHistoryEntry(null)}
        title="Revision Audit Trail"
        subtitle={historyEntry?.item?.ownerId?.name}
      >
        <div className="space-y-3">
          {(historyEntry?.item?.editHistory || []).map((rev, i) => (
            <div
              key={i}
              className="p-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs space-y-1"
            >
              <p className="font-semibold text-neutral-950 dark:text-white">
                {formatCurrency(rev.previousAmount, symbol)} &rarr; {formatCurrency(rev.newAmount, symbol)}
              </p>
              <p className="text-neutral-500">
                Date: {rev.previousDateString} &rarr; {rev.newDateString}
              </p>
              {rev.previousMethod && (
                <p className="text-neutral-500">
                  Method: {rev.previousMethod} &rarr; {rev.newMethod}
                </p>
              )}
              <p className="text-neutral-600 dark:text-neutral-300">Reason: {rev.reason}</p>
            </div>
          ))}
        </div>
      </ModalSheet>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmArchiveOrDelete}
        loading={savingEdit}
        title={
          confirmAction?.type === 'archive'
            ? confirmAction?.item?.isArchived
              ? 'Restore Record'
              : 'Archive Record'
            : 'Delete Record'
        }
        message={
          confirmAction?.type === 'archive'
            ? confirmAction?.item?.isArchived
              ? 'Restore this record to active financial totals?'
              : 'Archive this record? It will be excluded from active totals while remaining preserved.'
            : 'Permanently delete this record? An audit snapshot will remain in Activity History.'
        }
        confirmLabel={
          confirmAction?.type === 'archive'
            ? confirmAction?.item?.isArchived
              ? 'Restore'
              : 'Archive'
            : 'Delete'
        }
        danger={confirmAction?.type === 'delete'}
      />

      <AddEarningModal
        open={addEarningOpen}
        onClose={() => setAddEarningOpen(false)}
        owners={owners}
        defaultOwnerId={ownerFilter}
        onSaved={fetchEntries}
      />
      <RecordPaymentModal
        open={recordPaymentOpen}
        onClose={() => setRecordPaymentOpen(false)}
        owners={owners}
        defaultOwnerId={ownerFilter}
        onSaved={fetchEntries}
      />
    </div>
  );
}
