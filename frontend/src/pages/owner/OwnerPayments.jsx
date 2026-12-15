import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Archive,
  Banknote,
  Calendar,
  CreditCard,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CardSkeleton, ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import { OwnerPaymentModal } from '../../components/OwnerActionModals';
import { formatCurrency, formatDateLabel } from '../../utils/formatters';

function getMethodIcon(method) {
  if (method === 'UPI') return Smartphone;
  if (method === 'Card') return CreditCard;
  return Banknote;
}

export default function OwnerPayments() {
  const { settings } = useAuth();
  const outlet = useOutletContext() || {};
  const { refreshVersion = 0 } = outlet;
  const toast = useToast();
  const symbol = settings?.currencySymbol || '₹';
  const dateFormat = settings?.dateFormat || 'dd MMM yyyy';

  const [payments, setPayments] = useState([]);
  const [filteredTotal, setFilteredTotal] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [method, setMethod] = useState('');
  const [search, setSearch] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [showDateRow, setShowDateRow] = useState(false);
  const [archivedFilter, setArchivedFilter] = useState('active');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { archived: archivedFilter };
      if (method) params.method = method;
      if (search.trim()) params.search = search.trim();
      if (filterDate) {
        params.startDate = filterDate;
        params.endDate = filterDate;
      }

      const res = await api.get('/owner/payments', { params });
      setPayments(res.data.payments || []);
      setFilteredTotal(res.data.filteredTotal || 0);
      setTotalCount(res.data.pagination?.total || 0);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load customer payments'));
    } finally {
      setLoading(false);
    }
  }, [method, search, filterDate, archivedFilter]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments, refreshVersion]);

  const handleToggleArchive = async () => {
    if (!confirmItem) return;
    setArchiving(true);
    try {
      const res = await api.patch(`/owner/payments/${confirmItem._id}/archive`);
      toast.success(res.data.message || 'Payment updated');
      setConfirmItem(null);
      fetchPayments();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update payment'));
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="space-y-5 pt-4 sm:pt-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white">
            Customers
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            Customer payment history
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-xs sm:text-sm font-semibold shadow-[0_6px_16px_rgba(0,122,255,0.28)] active:scale-95 transition"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          <span>Add Payment</span>
        </button>
      </header>

      {/* Search Pill with Circular iOS Blue Date-Filter Button (matching reference image!) */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 p-1.5 rounded-full bg-white/95 dark:bg-[#141926] border border-slate-200/75 dark:border-white/[0.08] shadow-[0_4px_18px_rgba(15,23,42,0.04)]">
          <Search className="w-4 h-4 text-neutral-400 ml-3 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name..."
            className="flex-1 h-9 bg-transparent text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="w-7 h-7 rounded-full bg-[#EEF2F9] dark:bg-neutral-800 text-neutral-500 flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowDateRow((v) => !v)}
            aria-label="Filter by date"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition shrink-0 ${showDateRow || filterDate
              ? 'bg-[#007AFF] text-white shadow-xs'
              : 'bg-[#007AFF] text-white'
              }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Optional Date & Archive Filter Drawer */}
        {(showDateRow || filterDate) && (
          <div className="ios-card p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 flex-1 min-w-[170px]">
              <Calendar className="w-4 h-4 text-[#007AFF] shrink-0" />
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                aria-label="Filter by payment date"
                className="flex-1 h-9 px-3 rounded-xl bg-[#EEF2F9] dark:bg-[#1C2233] text-xs font-semibold focus:outline-none"
              />
              {filterDate && (
                <button
                  type="button"
                  onClick={() => setFilterDate('')}
                  className="text-xs font-semibold text-[#007AFF]"
                >
                  Clear
                </button>
              )}
            </div>

            <select
              value={archivedFilter}
              onChange={(e) => setArchivedFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#EEF2F9] dark:bg-[#1C2233] text-xs font-semibold text-neutral-800 dark:text-neutral-200 focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        )}

        {/* Horizontal Payment Type Chips (matching reference pills) */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['', 'Cash', 'UPI', 'Card'].map((m) => {
            const active = method === m;
            return (
              <button
                key={m || 'all'}
                type="button"
                onClick={() => setMethod(m)}
                className={`shrink-0 px-4 h-9 rounded-full text-xs font-semibold transition ${active
                  ? 'bg-[#007AFF] text-white shadow-[0_4px_12px_rgba(0,122,255,0.25)]'
                  : 'bg-white/95 dark:bg-[#141926] text-neutral-700 dark:text-neutral-300 border border-slate-200/75 dark:border-white/[0.08]'
                  }`}
              >
                {m || 'All Payments'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Banner */}
      {loading ? (
        <div className="space-y-4">
          <CardSkeleton count={1} />
          <ListSkeleton rows={5} />
        </div>
      ) : error ? (
        <div className="ios-card p-6 text-center text-sm text-rose-600">{error}</div>
      ) : (
        <>
          <div className="ios-card p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Showing {totalCount} {totalCount === 1 ? 'customer' : 'customers'}
                {filterDate ? ` on ${formatDateLabel(filterDate, dateFormat)}` : ''}
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-neutral-950 dark:text-white tabular-nums mt-0.5">
                {formatCurrency(filteredTotal, symbol)}
              </p>
            </div>
            <img
              src="/images/autoz-rickshaw-customers.png"
              alt="Customer Auto Payments"
              className="w-20 sm:w-24 h-auto object-contain shrink-0 select-none"
            />
          </div>

          {payments.length === 0 ? (
            <EmptyState
              illustration="/images/autoz-rickshaw-customers.png"
              title="No customer payments found"
              description="Tap Add Payment to record Cash, UPI, or Card payments."
              actionLabel="Add Payment"
              onAction={() => {
                setEditingItem(null);
                setModalOpen(true);
              }}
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
                      <div className="w-10 h-10 rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] text-[#007AFF] flex items-center justify-center shrink-0">
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                          {title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="px-2 py-0.5 rounded-md bg-neutral-950 dark:bg-white/10 text-white text-[10px] font-semibold">
                            {item.method}
                          </span>
                          <span className="text-xs text-neutral-500 dark:text-neutral-400">
                            {formatDateLabel(item.dateString || item.date, dateFormat)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white tabular-nums">
                        {formatCurrency(item.amount, symbol)}
                      </span>
                      <button
                        type="button"
                        aria-label="Edit payment"
                        onClick={() => {
                          setEditingItem({
                            ...item,
                            date: item.dateString || String(item.date || '').slice(0, 10),
                          });
                          setModalOpen(true);
                        }}
                        className="w-8 h-8 rounded-full bg-[#EEF2F9] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-neutral-700 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={item.isArchived ? 'Restore payment' : 'Archive payment'}
                        onClick={() => setConfirmItem(item)}
                        className="w-8 h-8 rounded-full bg-[#EEF2F9] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 transition"
                      >
                        {item.isArchived ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Archive className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <OwnerPaymentModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        payment={editingItem}
        onSaved={fetchPayments}
      />

      <ConfirmDialog
        open={Boolean(confirmItem)}
        onClose={() => setConfirmItem(null)}
        onConfirm={handleToggleArchive}
        loading={archiving}
        danger={!confirmItem?.isArchived}
        title={confirmItem?.isArchived ? 'Restore Payment' : 'Archive Payment'}
        message={
          confirmItem?.isArchived
            ? 'Restoring this payment will include it back in your totals.'
            : 'Archiving removes it from active totals while preserving history.'
        }
        confirmLabel={confirmItem?.isArchived ? 'Restore' : 'Archive'}
      />
    </div>
  );
}
