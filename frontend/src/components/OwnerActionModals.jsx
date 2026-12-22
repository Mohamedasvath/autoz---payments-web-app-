import { useEffect, useState } from 'react';
import { Banknote, Calendar, CreditCard, Smartphone, User } from 'lucide-react';
import ModalSheet from './ModalSheet';
import PaymentSuccessOverlay from './PaymentSuccessOverlay';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getTodayISO } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptics';

const PAYMENT_OPTIONS = [
  { id: 'Cash', label: 'Cash', icon: Banknote },
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'Card', label: 'Card', icon: CreditCard },
];

export function OwnerPaymentModal({
  open,
  onClose,
  payment = null,
  defaultMethod = 'Cash',
  defaultDate = '',
  onSaved,
}) {
  const toast = useToast();
  const { settings } = useAuth();
  const isEdit = Boolean(payment?._id);

  const [customerName, setCustomerName] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(defaultMethod || 'Cash');
  const [date, setDate] = useState(defaultDate || getTodayISO());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [successReceipt, setSuccessReceipt] = useState(null);

  useEffect(() => {
    if (open) {
      if (payment?._id) {
        setCustomerName(payment.customerName || payment.description || '');
        setAmount(String(payment.amount ?? ''));
        setMethod(['Cash', 'UPI', 'Card'].includes(payment.method) ? payment.method : 'Cash');
        setDate(payment.dateString || getTodayISO());
        setShowDatePicker(false);
      } else {
        setCustomerName('');
        setAmount('');
        setMethod(['Cash', 'UPI', 'Card'].includes(defaultMethod) ? defaultMethod : 'Cash');
        setDate(defaultDate || getTodayISO());
        setShowDatePicker(Boolean(defaultDate && defaultDate !== getTodayISO()));
        setIdempotencyKey(`own-pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      }
    }
  }, [open, payment, defaultMethod, defaultDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedCustomer = customerName.trim();
    if (!cleanedCustomer) {
      toast.error('Please enter customer name');
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Please enter a valid amount greater than 0');
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/owner/payments/${payment._id}`, {
          customerName: cleanedCustomer,
          amount: numericAmount,
          method,
          date,
        });
        toast.success('Payment updated');
        triggerHaptic('success');
        onSaved?.();
        onClose();
      } else {
        await api.post('/owner/payments', {
          customerName: cleanedCustomer,
          amount: numericAmount,
          method,
          date,
          idempotencyKey,
        });
        triggerHaptic('success');
        onSaved?.();
        onClose();
        setSuccessReceipt({
          amount: numericAmount,
          customerName: cleanedCustomer,
          method,
          date,
        });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, isEdit ? 'Failed to update payment' : 'Failed to save payment'));
    } finally {
      setSaving(false);
    }
  };

  const todayISO = getTodayISO();

  return (
    <>
      <ModalSheet
        open={open}
        onClose={onClose}
        title={isEdit ? 'Edit Customer Payment' : 'Add Payment'}
        subtitle="Enter customer name, amount, and payment type"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="pay-customer-name"
            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
          >
            Customer Name *
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="pay-customer-name"
              type="text"
              required
              autoFocus
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="customer name"
              maxLength={120}
              className="ios-input pl-11 pr-4"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="pay-amount"
            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
          >
            Amount (₹) *
          </label>
          <input
            id="pay-amount"
            type="number"
            required
            min="1"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="ios-input px-4 text-lg font-bold tabular-nums"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
            Payment Type *
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            {PAYMENT_OPTIONS.map(({ id, label, icon: Icon }) => {
              const active = method === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethod(id)}
                  className={`h-20 rounded-2xl flex flex-col items-center justify-center gap-1.5 border transition active:scale-[0.97] ${
                    active
                      ? 'bg-[#1B4F9C] text-white border-[#1B4F9C] shadow-[0_6px_18px_rgba(0,122,255,0.28)]'
                      : 'bg-[#EEF2F9] dark:bg-[#1C2233] text-neutral-700 dark:text-neutral-300 border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${active ? 'text-white' : 'text-neutral-500 dark:text-neutral-400'}`}
                  />
                  <span className="text-xs font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          {!showDatePicker && !isEdit ? (
            <button
              type="button"
              onClick={() => setShowDatePicker(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4F9C] hover:underline transition"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Date: {date === todayISO ? 'Today' : date} (Change)</span>
            </button>
          ) : (
            <div>
              <label
                htmlFor="pay-date"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Date
              </label>
              <input
                id="pay-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="ios-input px-4 text-sm"
              />
            </div>
          )}
        </div>

        <div className="pt-2 space-y-2">
          <button type="submit" disabled={saving} className="ios-btn-primary">
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Payment'}
          </button>
          <button type="button" onClick={onClose} className="ios-btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </ModalSheet>

      <PaymentSuccessOverlay
        data={successReceipt}
        currencySymbol={settings?.currencySymbol || '₹'}
        dateFormat={settings?.dateFormat || 'dd MMM yyyy'}
        onClose={() => setSuccessReceipt(null)}
      />
    </>
  );
}
