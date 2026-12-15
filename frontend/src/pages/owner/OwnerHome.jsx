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
  Moon,
  Plus,
  Smartphone,
  Sun,
  Sunset,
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
  if (hour < 12) return { text: 'Good Morning', Icon: Sun, tint: 'text-amber-500' };
  if (hour < 17) return { text: 'Good Afternoon', Icon: Sun, tint: 'text-sky-500' };
  if (hour < 20) return { text: 'Good Evening', Icon: Sunset, tint: 'text-indigo-500' };
  return { text: 'Good Evening', Icon: Moon, tint: 'text-indigo-400' };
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
  const greeting = getTimeGreeting();
  const GreetingIcon = greeting.Icon;
  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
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
    <div className="space-y-5 pt-4 sm:pt-6">
      {/* Apple iOS 16 Top Utility Bar + Greeting / Name / Date Section */}
      <header className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/owner/settings"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/85 dark:bg-[#1C2233]/90 backdrop-blur-md border border-white/80 dark:border-white/10 shadow-[0_2px_10px_rgba(15,23,42,0.05)] active:scale-[0.98] transition min-w-0 max-w-[65%]"
          >
            <Building2 className="w-3.5 h-3.5 text-[#007AFF] dark:text-sky-400 shrink-0" />
            <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate">
              {shopName}
            </span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openNotifications}
              aria-label="Notifications"
              className="relative w-10 h-10 rounded-full bg-white/90 dark:bg-[#1C2233] text-neutral-800 dark:text-neutral-200 border border-white/80 dark:border-white/10 shadow-xs flex items-center justify-center active:scale-95 transition"
            >
              <Bell className="w-4.5 h-4.5 stroke-[1.8]" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#007AFF] ring-2 ring-white dark:ring-[#1C2233]" />
              )}
            </button>
            <div className="md:hidden">
              <ThemeToggle compact />
            </div>
            <Link
              to="/owner/settings"
              aria-label="Owner settings"
              className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1648D8] to-[#2878F0] text-white flex items-center justify-center text-xs font-bold ring-2 ring-white dark:ring-[#1C2233] shadow-[0_6px_16px_rgba(22,72,216,0.28)] active:scale-95 transition shrink-0"
            >
              {initials || 'AO'}
            </Link>
          </div>
        </div>

        {/* Dedicated iOS Greeting -> Owner Name -> Date Section */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="px-0.5"
        >
          <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-[-0.01em] text-[#007AFF] dark:text-[#63B5FF]">
            <GreetingIcon className={`w-4 h-4 ${greeting.tint} shrink-0`} />
            <span>{greeting.text}</span>
          </div>

          <h1 className="mt-0.5 text-[31px] sm:text-[35px] font-bold tracking-[-0.035em] text-neutral-950 dark:text-white leading-[1.1] truncate">
            {displayName}
          </h1>

          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 dark:bg-white/[0.08] backdrop-blur-md border border-slate-200/75 dark:border-white/10 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
            <Calendar className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#63B5FF] shrink-0" />
            <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
              {todayFormatted}
            </span>
          </div>
        </motion.div>
      </header>

      {loading && !data ? (
        <div className="space-y-5">
          <DashboardHeroSkeleton />
          <CardSkeleton count={2} />
          <ListSkeleton rows={4} />
        </div>
      ) : error && !data ? (
        <div className="ios-card border-rose-200 dark:border-rose-500/30 p-6 text-center">
          <p className="text-sm font-medium text-rose-600 dark:text-rose-400 mb-3">{error}</p>
          <button type="button" onClick={fetchDashboard} className="ios-btn-primary max-w-xs mx-auto">
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* Today's Total Collection + Quick Add Payment Card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="ios-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#EEF5FF] dark:bg-[#1E3A8A]/35 flex items-center justify-center p-1.5 shrink-0">
                <img
                  src="/images/autoz-rickshaw-splash.png"
                  alt="AUTOZ Rickshaw"
                  className="w-full h-full object-contain select-none"
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  Today&apos;s Total Collection
                </p>
                <p className="text-3xl sm:text-[36px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white tabular-nums mt-1 leading-none">
                  {formatCurrency(stats.todayReceived ?? 0, symbol)}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-2">
                  {stats.todayPaymentCount || 0}{' '}
                  {(stats.todayPaymentCount || 0) === 1 ? 'customer today' : 'customers today'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openAddPayment?.('Cash')}
              className="inline-flex items-center justify-center gap-2 px-6 h-12 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-sm font-semibold shadow-[0_8px_20px_rgba(0,122,255,0.28)] active:scale-95 transition shrink-0"
            >
              <Plus className="w-4.5 h-4.5" strokeWidth={2.5} />
              <span>Add Payment</span>
            </button>
          </motion.div>

          {/* Layered Apple Wallet Style Monthly Earnings Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="pt-3"
          >
            <div className="relative">
              <div
                aria-hidden="true"
                className="mx-6 h-4 -mt-3 rounded-t-[20px] bg-[#A5D2FF]/55 dark:bg-[#1E3A8A]/40"
              />
              <div
                aria-hidden="true"
                className="mx-3 h-4 -mt-2 rounded-t-[22px] bg-[#66B2FF]/70 dark:bg-[#1D4ED8]/55"
              />

              <div className="relative -mt-1.5 rounded-[26px] ios-wallet-gradient text-white p-5 sm:p-6 shadow-[0_14px_34px_rgba(0,122,255,0.28)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>This Month&apos;s Earnings</span>
                    </div>
                    <p className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] tabular-nums mt-3">
                      {formatCurrency(stats.monthReceived ?? 0, symbol)}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/95 p-2 shadow-md shrink-0">
                    <img
                      src="/images/autoz-rickshaw-home.png"
                      alt="AUTOZ Monthly Earnings Rickshaw"
                      className="w-24 sm:w-28 h-auto object-contain select-none"
                    />
                  </div>
                </div>

                {/* Method Chips + Overlapping White Action Pill */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65 text-[11px] font-semibold backdrop-blur-xs">
                      Cash {formatCurrency(stats.monthBreakdown?.Cash ?? 0, symbol)}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65 text-[11px] font-semibold backdrop-blur-xs">
                      UPI {formatCurrency(stats.monthBreakdown?.UPI ?? 0, symbol)}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65 text-[11px] font-semibold backdrop-blur-xs">
                      Card {formatCurrency(stats.monthBreakdown?.Card ?? 0, symbol)}
                    </span>
                  </div>

                  <Link
                    to="/owner/monthly"
                    className="inline-flex items-center gap-1 px-4 h-9 rounded-full bg-white text-neutral-950 text-xs font-bold shadow-sm hover:bg-neutral-100 active:scale-95 transition shrink-0"
                  >
                    <span>Calendar</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Clean 2-Card Summary: Total Customer Count & Quick Payment Type Entry */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Link
              to="/owner/customers"
              className="ios-card p-4 sm:p-5 hover:border-[#007AFF]/40 transition group"
            >
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Total Customers
                </span>
                <div className="w-8 h-8 rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] text-[#007AFF] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white tabular-nums">
                {stats.paymentCount || 0}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 flex items-center gap-1">
                <span>View history</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </p>
            </Link>

            <div className="ios-card p-4 sm:p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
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
                    className="h-12 rounded-2xl bg-[#EEF2F9] hover:bg-[#007AFF] hover:text-white dark:bg-[#1C2233] text-neutral-800 dark:text-neutral-200 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition active:scale-95"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{id}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Today Earning Records */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-base font-bold text-neutral-950 dark:text-white">
                Today&apos;s Earning Records
              </h2>
              <span className="text-xs font-semibold text-[#007AFF] tabular-nums">
                {todayRecords.length} {todayRecords.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {todayRecords.length === 0 ? (
              <div className="ios-card p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                    No records added today
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Tap Add Payment to record today&apos;s first earning.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openAddPayment?.('Cash')}
                  className="inline-flex items-center gap-1.5 px-4 h-9 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-xs font-semibold shrink-0 active:scale-95 transition"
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
                        <div className="w-10 h-10 rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] text-[#007AFF] flex items-center justify-center shrink-0">
                          <Icon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                            {title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="px-2 py-0.5 rounded-md bg-neutral-950 dark:bg-white/10 text-white text-[10px] font-semibold">
                              {isEarning ? 'Earning' : item.method}
                            </span>
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">
                              {timeLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white tabular-nums shrink-0">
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
              <h2 className="text-base font-bold text-neutral-950 dark:text-white">
                Recent Payments
              </h2>
              <Link
                to="/owner/customers"
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#007AFF]"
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
                      <span className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white tabular-nums shrink-0">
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
