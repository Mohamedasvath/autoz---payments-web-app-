import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Home,
  LogOut,
  Plus,
  Settings,
  Users,
} from 'lucide-react';
import AutozLogo from '../components/AutozLogo';
import ThemeToggle from '../components/ThemeToggle';
import NotificationsSheet from '../components/NotificationsSheet';
import ConfirmDialog from '../components/ConfirmDialog';
import { OwnerPaymentModal } from '../components/OwnerActionModals';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const LEFT_NAV_ITEMS = [
  { to: '/owner', label: 'Home', icon: Home, end: true },
  { to: '/owner/customers', label: 'Customers', icon: Users },
];

const RIGHT_NAV_ITEMS = [
  { to: '/owner/monthly', label: 'Monthly', icon: Calendar },
  { to: '/owner/settings', label: 'Settings', icon: Settings },
];

const ALL_NAV_ITEMS = [...LEFT_NAV_ITEMS, ...RIGHT_NAV_ITEMS];

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentDefaultMethod, setPaymentDefaultMethod] = useState('Cash');
  const [paymentDefaultDate, setPaymentDefaultDate] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);

  const openAddPayment = useCallback((defaultMethod = 'Cash', defaultDate = '') => {
    setPaymentDefaultMethod(defaultMethod);
    setPaymentDefaultDate(defaultDate);
    setPaymentModalOpen(true);
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // background polling
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    return () => clearInterval(timer);
  }, [fetchNotifications, location.pathname, refreshVersion]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const isTabActive = (item) => {
    if (item.end) return location.pathname === item.to;
    return location.pathname.startsWith(item.to);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F2F4F8] dark:bg-[#0A0A0C] transition-colors duration-200">
      {/* Desktop Obsidian Sidebar */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 84 : 256 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="hidden md:flex md:flex-col md:fixed md:inset-y-0 z-30 bg-white dark:bg-[#111113] border-r border-slate-200/80 dark:border-white/[0.07] px-3.5 py-5 overflow-hidden"
      >
        <div className="px-2 mb-5 flex items-center justify-between gap-2">
          {sidebarCollapsed ? (
            <AutozLogo variant="icon" size={34} />
          ) : (
            <div className="flex items-center gap-2.5">
              <AutozLogo variant="icon" size={32} />
              <span className="font-display text-[24px] font-extrabold uppercase tracking-wide text-[#0A0A0C] dark:text-white leading-none">
                AUTOZ
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[#EAECEF] dark:bg-[#1C1C1F] text-neutral-700 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-[#26262B] transition shrink-0 cursor-pointer"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4 stroke-[2]" />
            ) : (
              <ChevronLeft className="w-4 h-4 stroke-[2]" />
            )}
          </button>
        </div>

        {/* High-Contrast Primary Add Payment Pill */}
        <button
          type="button"
          onClick={() => openAddPayment('Cash')}
          className={`mb-5 h-11 rounded-full bg-[#1B4F9C] hover:bg-[#154182] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#0A0A0C] font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer ${
            sidebarCollapsed ? 'px-0' : 'px-4'
          }`}
          title="Add Payment"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          {!sidebarCollapsed && <span>Add Payment</span>}
        </button>

        <nav className="flex-1 space-y-1.5 overflow-y-auto" aria-label="Sidebar Navigation">
          {ALL_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isTabActive(item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={sidebarCollapsed ? item.label : undefined}
                className={`relative flex items-center ${
                  sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-4'
                } h-11 rounded-full text-sm font-semibold transition-colors ${
                  active
                    ? 'text-white'
                    : 'text-neutral-600 dark:text-[#8E8E93] hover:text-neutral-950 dark:hover:text-white hover:bg-[#EAECEF]/80 dark:hover:bg-white/[0.05]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktopSidebarPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#1B4F9C]"
                  />
                )}
                <Icon className="relative z-10 w-[18px] h-[18px] stroke-[2] shrink-0" />
                {!sidebarCollapsed && <span className="relative z-10 truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.07] space-y-2.5">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-full bg-[#EAECEF] dark:bg-[#1A1A1D] border border-transparent dark:border-white/[0.06] text-xs font-semibold text-neutral-900 dark:text-white cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Bell className="w-4 h-4" />
                <span>Notifications</span>
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1B4F9C] text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          )}

          {!sidebarCollapsed && <ThemeToggle />}

          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'justify-center' : 'justify-between gap-2 px-3.5'
            } py-2.5 rounded-2xl bg-[#EAECEF]/80 dark:bg-[#17171A] border border-slate-200/70 dark:border-white/[0.06]`}
          >
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0A0A0C] dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-[#8E8E93] truncate">
                  {user?.shopName || user?.phone || user?.email}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-500 dark:text-[#8E8E93] hover:text-rose-500 hover:bg-rose-500/10 transition shrink-0 cursor-pointer"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4 stroke-[1.9]" />
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main
        className={`flex-1 min-w-0 transition-[padding] duration-200 ${
          sidebarCollapsed ? 'md:pl-[84px]' : 'md:pl-[256px]'
        }`}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-safe pb-28 md:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Outlet
                context={{
                  openAddPayment,
                  refreshVersion,
                  openNotifications: () => setNotifOpen(true),
                  unreadCount,
                }}
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Bold Obsidian Mobile Bottom Tab Bar + High-Contrast Add (+) Pill */}
      <nav
        aria-label="Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-2xl border-t border-slate-200/80 dark:border-white/[0.08] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 max-w-md mx-auto px-1 items-center relative">
          {LEFT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isTabActive(item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="flex flex-col items-center justify-center gap-1 h-12 rounded-2xl active:scale-95 transition-transform"
              >
                <Icon
                  className={`w-[21px] h-[21px] transition-colors ${
                    active
                      ? 'text-[#1B4F9C] dark:text-white stroke-[2.3]'
                      : 'text-neutral-400 dark:text-[#636366] stroke-[1.8]'
                  }`}
                />
                <span
                  className={`text-[10.5px] leading-none transition-colors ${
                    active
                      ? 'font-bold text-[#1B4F9C] dark:text-white'
                      : 'font-medium text-neutral-500 dark:text-[#636366]'
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}

          {/* Centered Bold Add Payment (+) FAB */}
          <div className="flex justify-center items-center">
            <button
              type="button"
              onClick={() => openAddPayment('Cash')}
              aria-label="Add Customer Payment"
              className="w-13 h-13 -mt-6 rounded-full bg-[#1B4F9C] hover:bg-[#154182] dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#0A0A0C] flex items-center justify-center ring-[5px] ring-[#F2F4F8] dark:ring-[#0A0A0C] active:scale-90 transition-transform cursor-pointer"
            >
              <Plus className="w-6 h-6" strokeWidth={2.6} />
            </button>
          </div>

          {RIGHT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isTabActive(item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="flex flex-col items-center justify-center gap-1 h-12 rounded-2xl active:scale-95 transition-transform"
              >
                <Icon
                  className={`w-[21px] h-[21px] transition-colors ${
                    active
                      ? 'text-[#1B4F9C] dark:text-white stroke-[2.3]'
                      : 'text-neutral-400 dark:text-[#636366] stroke-[1.8]'
                  }`}
                />
                <span
                  className={`text-[10.5px] leading-none transition-colors ${
                    active
                      ? 'font-bold text-[#1B4F9C] dark:text-white'
                      : 'font-medium text-neutral-500 dark:text-[#636366]'
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <OwnerPaymentModal
        open={paymentModalOpen}
        defaultMethod={paymentDefaultMethod}
        defaultDate={paymentDefaultDate}
        onClose={() => setPaymentModalOpen(false)}
        onSaved={() => setRefreshVersion((v) => v + 1)}
      />

      <NotificationsSheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
      />

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
        }}
        title="Sign Out"
        message="Are you sure you want to sign out of AUTOZ?"
        confirmLabel="Sign Out"
        danger
      />
    </div>
  );
}
