import { useEffect, useState } from 'react';
import ModalSheet from './ModalSheet';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { getTodayISO } from '../utils/formatters';

export function AddEarningModal({ open, onClose, owners = [], defaultOwnerId = '', onSaved }) {
  const toast = useToast();
  const [ownerId, setOwnerId] = useState(defaultOwnerId);
  const [date, setDate] = useState(getTodayISO());
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setOwnerId(defaultOwnerId || owners[0]?._id || '');
      setDate(getTodayISO());
      setAmount('');
      setDescription('');
    }
  }, [open, defaultOwnerId, owners]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/earnings', {
        ownerId,
        date,
        amount: Number(amount),
        description,
      });
      toast.success('Daily earning added');
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to add earning'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Add Daily Earning"
      subtitle="Multiple entries per day are automatically totalled"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
            Auto Owner
          </label>
          <select
            required
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
          >
            <option value="">Select auto owner</option>
            {owners.map((owner) => (
              <option key={owner._id} value={owner._id}>
                {owner.name} {owner.vehicleNumber ? `(${owner.vehicleNumber})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Earnings Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Amount (₹)
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 850"
              className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
            Description (Optional)
          </label>
          <input
            type="text"
            maxLength={240}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Morning shift, Airport trip, Daily meter..."
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !ownerId}
          className="w-full h-12 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-neutral-950 font-semibold text-sm active:scale-[0.99] transition disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Earning Entry'}
        </button>
      </form>
    </ModalSheet>
  );
}

export function RecordPaymentModal({ open, onClose, owners = [], defaultOwnerId = '', onSaved }) {
  const toast = useToast();
  const [ownerId, setOwnerId] = useState(defaultOwnerId);
  const [date, setDate] = useState(getTodayISO());
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setOwnerId(defaultOwnerId || owners[0]?._id || '');
      setDate(getTodayISO());
      setAmount('');
      setMethod('UPI');
      setTransactionRef('');
      setDescription('');
    }
  }, [open, defaultOwnerId, owners]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const idempotencyKey = `${ownerId}-${date}-${amount}-${method}-${Date.now()}`;
      await api.post('/admin/payments', {
        ownerId,
        date,
        amount: Number(amount),
        method,
        transactionRef,
        description,
        idempotencyKey,
      });
      toast.success('Payment recorded successfully');
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to record payment'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Record Payment Received"
      subtitle="Payments reduce pending balance without altering total earnings"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
            Auto Owner
          </label>
          <select
            required
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
          >
            <option value="">Select auto owner</option>
            {owners.map((owner) => (
              <option key={owner._id} value={owner._id}>
                {owner.name} {owner.vehicleNumber ? `(${owner.vehicleNumber})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Payment Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Amount (₹)
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 500"
              className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
            Payment Method
          </label>
          <div className="grid grid-cols-3 gap-2">
            {['Cash', 'UPI', 'Bank Transfer'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`h-10 rounded-xl text-xs font-semibold border transition ${
                  method === m
                    ? 'bg-yellow-400 text-neutral-950 border-yellow-400'
                    : 'bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
            Transaction Reference (Optional)
          </label>
          <input
            type="text"
            maxLength={100}
            value={transactionRef}
            onChange={(e) => setTransactionRef(e.target.value)}
            placeholder="UTR / UPI Ref / Receipt #"
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
            Description (Optional)
          </label>
          <input
            type="text"
            maxLength={240}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Weekly settlement, cash handover..."
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-400"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !ownerId}
          className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm active:scale-[0.99] transition disabled:opacity-60"
        >
          {saving ? 'Recording...' : 'Confirm Payment'}
        </button>
      </form>
    </ModalSheet>
  );
}
