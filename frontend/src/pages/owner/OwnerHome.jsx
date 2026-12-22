import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Banknote,
  Bell,
  Building2,
  Calendar,
  ChevronRight,
  CreditCard,
  Plus,
  Smartphone,
  Users,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/ThemeToggle';
import { CardSkeleton, DashboardHeroSkeleton, ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatDateLabel, getTodayISO } from '../../utils/formatters';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getMethodIcon(method) {
  if (method === 'UPI') return Smartphone;
  if (method === 'Card') return CreditCard;
  return Banknote;
}

export default function OwnerHome() {
  const { user, settings } = useAuth();
  const outlet = useOutletContext() || {};
  const { openAddPayment, refreshVersion = 0, openNotifications, unreadCount = 0 } = outlet;
  const symbol = settings?.currencySymbol || '₹';
  const dateFormat = settings?.dateFormat || 'dd MMM yyyy';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/owner/dashboard');
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard, refreshVersion]);

  const stats = data?.stats || {};
  const recentPayments = data?.recentPayments || [];
  const todayDateStr = data?.today || getTodayISO();
  const todayPayments =
    data?.todayPayments ||
    recentPayments.filter((item) => (item.dateString || '').slice(0, 10) === todayDateStr);
  const todayEarnings = (data?.recentEarnings || []).filter(
    (item) => (item.dateString || '').slice(0, 10) === todayDateStr
  );
  const todayRecords = [
    ...todayPayments.map((item) => ({ ...item, _recordType: 'payment' })),
    ...todayEarnings.map((item) => ({ ...item, _recordType: 'earning' })),
  ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const rawName = (user?.name || data?.owner?.name || 'Owner').trim();
  const displayName = rawName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  const shopName = user?.shopName || data?.owner?.shopName || 'AUTOZ Shop';
  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="space-y-5 pt-3 sm:pt-5">
      {/* Bold Cobalt Rounded Hero Banner (matching reference style) */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[28px] bg-[#164A94] text-white p-5 sm:p-6"
      >
        {/* Top Utility Row */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link
            to="/owner/settings"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/30 text-white active:scale-[0.98] transition min-w-0 max-w-[62%]"
          >
            <Building2 className="w-3.5 h-3.5 text-white/85 shrink-0" />
            <span className="text-xs font-semibold truncate">{shopName}</span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openNotifications}
              aria-label="Notifications"
              className="relative w-9.5 h-9.5 rounded-full bg-black/20 hover:bg-black/30 text-white flex items-center justify-center active:scale-95 transition cursor-pointer"
            >
              <Bell className="w-4 h-4 stroke-[2]" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-white ring-2 ring-[#164A94]" />
              )}
            </button>
            <div className="md:hidden">
              <ThemeToggle compact />
            </div>
            <Link
              to="/owner/settings"
              aria-label="Owner settings"
              className="w-9.5 h-9.5 rounded-full bg-white text-[#0A0A0C] flex items-center justify-center text-xs font-bold active:scale-95 transition shrink-0"
            >
              {initials || 'AO'}
            </Link>
          </div>
        </div>

        {/* Condensed Greeting + Full Owner Name + AUTOZ Isometric Graphic */}
        <div className="relative z-10 mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] sm:text-[12px] font-medium uppercase tracking-wider text-white/75">
              {getTimeGreeting()} · {todayFormatted}
            </p>
            <h1 className="font-display font-extrabold uppercase text-[38px] sm:text-[44px] leading-[0.95] text-white mt-1 break-words">
              {displayName}
            </h1>
          </div>

          <div className="w-full h-[112px] sm:w-[185px] sm:h-[108px] rounded-2xl overflow-hidden shrink-0 border border-white/10 bg-[#164A94]">
            <img
              src="/images/autoz-cobalt-hero.jpg"
              alt="AUTOZ Auto-Rickshaw"
              className="w-full h-full object-cover object-[50%_74%] select-none pointer-events-none"
            />
          </div>
        </div>

        {/* Today's Collection Highlight + White Primary Pill CTA */}
        <div className="relative z-10 mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-white/75">
              Today&apos;s Collection
            </p>
            <p className="font-display font-extrabold text-[46px] sm:text-[54px] leading-[0.95] text-white tabular-nums mt-1">
              {formatCurrency(stats.todayReceived ?? 0, symbol)}
            </p>
            <p className="text-xs text-white/80 mt-1.5">
              {stats.todayPaymentCount || 0}{' '}
              {(stats.todayPaymentCount || 0) === 1 ? 'payment today' : 'payments today'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => openAddPayment?.('Cash')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 h-12 rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[14.5px] font-semibold active:scale-95 transition shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.6]" />
            <span>Add Payment</span>
          </button>
        </div>
      </motion.header>

      {loading && !data ? (
        <div className="space-y-5">
          <DashboardHeroSkeleton />
          <CardSkeleton count={2} />
          <ListSkeleton rows={4} />
        </div>
      ) : error && !data ? (
        <div className="ios-card border-rose-500/30 p-6 text-center">
          <p className="text-sm font-medium text-rose-500 mb-3">{error}</p>
          <button type="button" onClick={fetchDashboard} className="ios-btn-primary max-w-xs mx-auto">
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* This Month's Earnings Summary Card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="ios-card p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-[#8E8E93]">
                  <Calendar className="w-3.5 h-3.5 text-[#1B4F9C] dark:text-[#6EA2F5]" />
                  <span>This Month&apos;s Earnings</span>
                </div>
                <p className="font-display font-extrabold text-[40px] sm:text-[46px] leading-none text-[#0A0A0C] dark:text-white tabular-nums mt-2">
                  {formatCurrency(stats.monthReceived ?? 0, symbol)}
                </p>
              </div>

              <Link
                to="/owner/monthly"
                className="inline-flex items-center gap-1 px-4 h-9.5 rounded-full bg-[#1B4F9C] hover:bg-[#154182] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#0A0A0C] text-xs font-semibold active:scale-95 transition shrink-0"
              >
                <span>Calendar</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: 'Cash', value: stats.monthBreakdown?.Cash ?? 0 },
                { label: 'UPI', value: stats.monthBreakdown?.UPI ?? 0 },
                { label: 'Card', value: stats.monthBreakdown?.Card ?? 0 },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-2xl bg-[#F2F4F8] dark:bg-[#1F1F23] px-3 py-2.5 border border-transparent dark:border-white/[0.05]"
                >
                  <p className="text-[11px] font-medium text-neutral-500 dark:text-[#8E8E93]">
                    {m.label}
                  </p>
                  <p className="text-[13.5px] font-bold text-[#0A0A0C] dark:text-white tabular-nums mt-0.5 truncate">
                    {formatCurrency(m.value, symbol)}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* 2-Card Summary: Total Customers & Quick Add */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Link
              to="/owner/customers"
              className="ios-card p-4 sm:p-5 hover:border-[#1B4F9C]/40 dark:hover:border-white/20 transition group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-neutral-500 dark:text-[#8E8E93]">
                  Total Customers
                </span>
                <div className="w-8 h-8 rounded-full bg-[#EAECEF] dark:bg-[#222226] text-[#1B4F9C] dark:text-white flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <p className="font-display font-extrabold text-[34px] leading-none text-[#0A0A0C] dark:text-white tabular-nums">
                {stats.paymentCount || 0}
              </p>
              <p className="text-xs text-neutral-500 dark:text-[#8E8E93] mt-2 flex items-center gap-1">
                <span>View history</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </p>
            </Link>

            <div className="ios-card p-4 sm:p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-neutral-500 dark:text-[#8E8E93] mb-2">
                Quick Add Type
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'Cash', icon: Banknote },
                  { id: 'UPI', icon: Smartphone },
                  { id: 'Card', icon: CreditCard },
                ].map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openAddPayment?.(id)}
                    className="h-12 rounded-2xl bg-[#EAECEF] hover:bg-[#1B4F9C] hover:text-white dark:bg-[#222226] dark:hover:bg-white dark:hover:text-[#0A0A0C] text-[#0A0A0C] dark:text-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition active:scale-95 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{id}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Today's Earning Records */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display font-bold uppercase text-[20px] tracking-wide text-[#0A0A0C] dark:text-white">
                Today&apos;s Records
              </h2>
              <span className="text-xs font-semibold text-[#1B4F9C] dark:text-[#6EA2F5] tabular-nums">
                {todayRecords.length} {todayRecords.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {todayRecords.length === 0 ? (
              <div className="ios-card p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#0A0A0C] dark:text-white">
                    No records added today
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-[#8E8E93] mt-0.5">
                    Tap Add Payment to log today&apos;s first earning.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openAddPayment?.('Cash')}
                  className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-[#1B4F9C] dark:bg-white text-white dark:text-[#0A0A0C] text-xs font-semibold shrink-0 active:scale-95 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            ) : (
              <div className="ios-card divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
                {todayRecords.map((item) => {
                  const isEarning = item._recordType === 'earning';
                  const Icon = getMethodIcon(item.method);
                  const title = isEarning
                    ? item.description || 'Daily Earning'
                    : item.customerName || item.description || item.transactionRef || 'Customer Payment';
                  const timeLabel = item.createdAt
                    ? new Date(item.createdAt).toLocaleTimeString('en-IN', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })
                    : 'Today';
                  return (
                    <div key={`${item._recordType}-${item._id}`} className="p-4 flex items-center justify-between gap-3">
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
                              {isEarning ? 'Earning' : item.method}
                            </span>
                            <span className="text-xs text-neutral-500 dark:text-[#8E8E93]">
                              {timeLabel}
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

          {/* Recent Payment Activity */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display font-bold uppercase text-[20px] tracking-wide text-[#0A0A0C] dark:text-white">
                Recent Payments
              </h2>
              <Link
                to="/owner/customers"
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#1B4F9C] dark:text-[#6EA2F5]"
              >
                See all <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentPayments.length === 0 ? (
              <EmptyState
                title="No customer payments yet"
                description="Tap Add Payment to save your first Cash, UPI, or Card payment."
                actionLabel="Add Payment"
                onAction={() => openAddPayment?.('Cash')}
              />
            ) : (
              <div className="ios-card divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
                {recentPayments.slice(0, 6).map((item) => {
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
    </div>
  );
}
