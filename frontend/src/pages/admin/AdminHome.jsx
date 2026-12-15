import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  IndianRupee,
  Plus,
  RefreshCw,
  Search,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Wifi,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import EarningsChart from '../../components/EarningsChart';
import { AddEarningModal, RecordPaymentModal } from '../../components/AdminActionModals';
import { CardSkeleton, ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatDateLabel, formatRelativeTime, getTodayISO } from '../../utils/formatters';

export default function AdminHome() {
  const { settings } = useAuth();
  const navigate = useNavigate();
  const symbol = settings?.currencySymbol || '₹';
  const dateFmt = settings?.dateFormat || 'DD MMM YYYY';
  const currentYear = Number(getTodayISO().slice(0, 4));

  const [data, setData] = useState(null);
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [chartMode, setChartMode] = useState('monthly');
  const [chartYear, setChartYear] = useState(currentYear);
  const [ownerSearch, setOwnerSearch] = useState('');

  const [earningModalOpen, setEarningModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, ownersRes] = await Promise.all([
        api.get('/admin/dashboard', { params: { year: chartYear } }),
        api.get('/admin/owners', { params: { status: 'active' } }),
      ]);
      setData(dashRes.data);
      setOwners(ownersRes.data.owners || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, [chartYear]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <CardSkeleton count={4} />
        <ListSkeleton rows={5} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-6 text-center">
        <p className="text-sm text-rose-600 mb-3">{error}</p>
        <button
          type="button"
          onClick={fetchDashboard}
          className="px-5 h-10 rounded-full bg-neutral-950 dark:bg-yellow-400 text-white dark:text-neutral-950 text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const filteredOwners = (data?.ownerSummaries || []).filter((o) => {
    if (!ownerSearch.trim()) return true;
    const q = ownerSearch.toLowerCase();
    return (
      o.name?.toLowerCase().includes(q) ||
      o.vehicleNumber?.toLowerCase().includes(q) ||
      o.email?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Reference-Inspired Curved Yellow Greeting Header + Pending Balance Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-[28px] bg-[#FFD600] text-neutral-950 p-5 sm:p-6 shadow-xs"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950">
              {new Date().getHours() < 12
                ? 'Good Morning'
                : new Date().getHours() < 17
                ? 'Good Afternoon'
                : 'Good Evening'}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-neutral-900/75 mt-0.5">
              {settings?.companyName || 'AUTOZ Fleet'} &middot; {formatDateLabel(data?.today, dateFmt)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/10 text-xs font-bold text-neutral-950 shrink-0">
            <Wifi className="w-3.5 h-3.5" />
            Online
          </span>
        </div>

        {/* Translucent Status Strip (exact reference silhouette) */}
        <div className="mt-4 px-4 py-3 rounded-2xl bg-black/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-black/10 flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4 text-neutral-950" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-neutral-950 truncate">
                Pending Fleet Balance: {formatCurrency(stats.pendingBalance, symbol)}
              </p>
              <p className="text-[11px] font-medium text-neutral-900/75 truncate">
                {stats.activeOwners ?? 0} active owners &middot; {stats.earningCount ?? 0} earnings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchDashboard}
            className="px-3 h-8 rounded-full bg-neutral-950 text-[#FFD600] text-[11px] font-bold shrink-0 active:scale-95 transition"
          >
            Sync
          </button>
        </div>
      </motion.section>

      {/* Reference-Inspired 2x2 Quick Action Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'Add\nEarning',
            icon: Plus,
            bg: 'bg-yellow-400/25 text-amber-800 dark:text-yellow-300',
            onClick: () => setEarningModalOpen(true),
          },
          {
            label: 'Record\nPayment',
            icon: Wallet,
            bg: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
            onClick: () => setPaymentModalOpen(true),
          },
          {
            label: 'Add New\nOwner',
            icon: UserPlus,
            bg: 'bg-neutral-950 text-[#FFD600] dark:bg-[#FFD600] dark:text-neutral-950',
            onClick: () => navigate('/admin/owners/create'),
          },
          {
            label: 'View\nReports',
            icon: FileText,
            bg: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
            onClick: () => navigate('/admin/reports'),
          },
        ].map((tile) => {
          const Icon = tile.icon;
          return (
            <motion.button
              key={tile.label}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={tile.onClick}
              className="rounded-2xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 text-left flex flex-col justify-between min-h-[104px] shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-yellow-400/70 transition"
            >
              <span className="text-sm font-bold text-neutral-950 dark:text-white whitespace-pre-line leading-tight">
                {tile.label}
              </span>
              <div className="flex justify-end mt-2">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${tile.bg}`}>
                  <Icon className="w-5 h-5 stroke-[2]" />
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* 6 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <StatCard
          title="Total Earnings"
          value={formatCurrency(stats.totalEarnings, symbol)}
          subtitle={`${stats.earningCount || 0} recorded entries`}
          icon={TrendingUp}
          accent="yellow"
          delay={0.02}
        />
        <StatCard
          title="Today's Earnings"
          value={formatCurrency(stats.todayEarnings, symbol)}
          subtitle={formatDateLabel(data?.today, dateFmt)}
          icon={IndianRupee}
          accent="neutral"
          delay={0.04}
        />
        <StatCard
          title="Current Month"
          value={formatCurrency(stats.monthEarnings, symbol)}
          subtitle={`Prev: ${formatCurrency(stats.previousMonthEarnings, symbol)}`}
          icon={CalendarDays}
          accent="neutral"
          delay={0.06}
        />
        <StatCard
          title="Total Received"
          value={formatCurrency(stats.totalReceived, symbol)}
          subtitle={`${stats.paymentCount || 0} confirmed payments`}
          icon={Wallet}
          accent="green"
          delay={0.08}
        />
        <StatCard
          title="Total Pending"
          value={formatCurrency(stats.pendingBalance, symbol)}
          subtitle="Earnings minus received"
          icon={Clock}
          accent="rose"
          delay={0.1}
        />
        <StatCard
          title="Active Owners"
          value={String(stats.activeOwners ?? 0)}
          subtitle={`${stats.totalOwners ?? 0} total owners`}
          icon={Users}
          accent="yellow"
          delay={0.12}
        />
      </div>

      {/* Charts */}
      <section className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
              {chartMode === 'monthly' ? `Monthly Performance (${chartYear})` : 'Yearly Comparison'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Earnings vs confirmed payments
            </p>
          </div>
          <div className="flex items-center gap-2">
            {chartMode === 'monthly' && (
              <select
                value={chartYear}
                onChange={(e) => setChartYear(Number(e.target.value))}
                className="h-8 px-2.5 rounded-xl bg-[#F4F4F6] dark:bg-neutral-800 text-xs font-semibold"
              >
                {[currentYear - 1, currentYear, currentYear + 1].map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            )}
            <div className="inline-flex p-0.5 rounded-xl bg-[#F4F4F6] dark:bg-neutral-800">
              {['monthly', 'yearly'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setChartMode(m)}
                  className={`px-3 h-7 rounded-lg text-xs font-semibold capitalize transition ${
                    chartMode === m
                      ? 'bg-white dark:bg-neutral-700 text-neutral-950 dark:text-white shadow-2xs'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <EarningsChart
          data={chartMode === 'monthly' ? data?.monthlyChart : data?.yearlyChart}
          mode={chartMode}
          currencySymbol={symbol}
          height={250}
        />
      </section>

      {/* Owner Balances & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
              Owner Balances
            </h2>
            <div className="relative w-full sm:w-52">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ownerSearch}
                onChange={(e) => setOwnerSearch(e.target.value)}
                placeholder="Search owner..."
                className="w-full h-9 pl-8 pr-3 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs"
              />
            </div>
          </div>

          {filteredOwners.length === 0 ? (
            <EmptyState
              title="No owners yet"
              description="Create an auto owner record to begin tracking daily earnings."
              actionLabel="Add Owner"
              onAction={() => navigate('/admin/owners?create=1')}
            />
          ) : (
            <div className="space-y-2">
              {filteredOwners.map((owner) => (
                <button
                  key={owner._id}
                  type="button"
                  onClick={() => navigate(`/admin/owners?ownerId=${owner._id}`)}
                  className="w-full text-left px-4 py-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900/70 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
                      {owner.name}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {owner.vehicleNumber || owner.email}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-neutral-950 dark:text-yellow-400 tabular-nums">
                      {formatCurrency(owner.pendingBalance, symbol)}
                    </p>
                    <p className="text-[11px] text-neutral-400 tabular-nums">
                      Earned {formatCurrency(owner.totalEarnings, symbol)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-500" />
              <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                Activity
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/activity')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            >
              All <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {(data?.recentActivity || []).length === 0 ? (
            <p className="text-sm text-neutral-500 py-8 text-center">No recent activity.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentActivity.slice(0, 6).map((log) => (
                <div
                  key={log._id}
                  className="px-3.5 py-2.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900/70 text-xs"
                >
                  <p className="font-medium text-neutral-800 dark:text-neutral-200 leading-snug">
                    {log.summary}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    {formatRelativeTime(log.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* History Rows (matching reference History list cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <section className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
              Recent Earnings
            </h2>
            <button
              type="button"
              onClick={() => navigate('/admin/entries')}
              className="text-xs font-semibold text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
            >
              View all
            </button>
          </div>
          {(data?.recentEarnings || []).length === 0 ? (
            <p className="text-sm text-neutral-500 py-6 text-center">No earnings entries yet.</p>
          ) : (
            <div className="space-y-2">
              {data.recentEarnings.slice(0, 5).map((e) => (
                <div
                  key={e._id}
                  className="px-4 py-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900/70 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-neutral-950 dark:text-white truncate">
                      {e.ownerId?.name || 'Owner'}
                    </p>
                    <p className="text-neutral-500 truncate mt-0.5">
                      {formatDateLabel(e.dateString, dateFmt)}
                      {e.description ? ` · ${e.description}` : ''}
                    </p>
                  </div>
                  <span className="font-bold text-neutral-950 dark:text-yellow-400 tabular-nums shrink-0">
                    +{formatCurrency(e.amount, symbol)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
              Recent Payments
            </h2>
            <button
              type="button"
              onClick={() => navigate('/admin/payments')}
              className="text-xs font-semibold text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
            >
              View all
            </button>
          </div>
          {(data?.recentPayments || []).length === 0 ? (
            <p className="text-sm text-neutral-500 py-6 text-center">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {data.recentPayments.slice(0, 5).map((p) => (
                <div
                  key={p._id}
                  className="px-4 py-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900/70 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-neutral-950 dark:text-white truncate">
                      {p.ownerId?.name || 'Owner'}
                    </p>
                    <p className="text-neutral-500 truncate mt-0.5">
                      {formatDateLabel(p.dateString, dateFmt)} · {p.method}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                    {formatCurrency(p.amount, symbol)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <AddEarningModal
        open={earningModalOpen}
        onClose={() => setEarningModalOpen(false)}
        owners={owners}
        onSaved={fetchDashboard}
      />
      <RecordPaymentModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        owners={owners}
        onSaved={fetchDashboard}
      />
    </div>
  );
}
