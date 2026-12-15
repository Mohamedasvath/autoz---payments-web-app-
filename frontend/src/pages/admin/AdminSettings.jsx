import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  ChevronRight,
  Database,
  Download,
  KeyRound,
  Laptop,
  LogOut,
  Moon,
  Settings as SettingsIcon,
  ShieldCheck,
  Sun,
  User,
  Wallet,
} from 'lucide-react';
import api, { downloadAuthenticatedFile, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import { formatRelativeTime } from '../../utils/formatters';

export default function AdminSettings() {
  const { user, settings, setSettings, setUser, updateStoredToken, logout } = useAuth();
  const { themeMode, setThemeMode } = useTheme();
  const toast = useToast();

  // Admin profile
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // App & Notification preferences
  const [appPrefs, setAppPrefs] = useState({
    companyName: settings?.companyName || 'Autoz Fleet',
    currencySymbol: settings?.currencySymbol || '₹',
    dateFormat: settings?.dateFormat || 'DD MMM YYYY',
    defaultDailyTarget: settings?.defaultDailyTarget || 1000,
    supportPhone: settings?.supportPhone || '',
    supportEmail: settings?.supportEmail || '',
    address: settings?.address || '',
    notificationPrefs: settings?.notificationPrefs || {
      earningAlerts: true,
      paymentAlerts: true,
      securityAlerts: true,
    },
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Data backup summary
  const [backup, setBackup] = useState(null);
  const [exportingBackup, setExportingBackup] = useState(false);

  // Confirm dialogs
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [revokeSessionsOpen, setRevokeSessionsOpen] = useState(false);
  const [revokingSessions, setRevokingSessions] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/admin/settings'), api.get('/admin/backup/summary')])
      .then(([sRes, bRes]) => {
        if (sRes.data.settings) {
          setAppPrefs((prev) => ({
            ...prev,
            ...sRes.data.settings,
            notificationPrefs: {
              ...prev.notificationPrefs,
              ...(sRes.data.settings.notificationPrefs || {}),
            },
          }));
        }
        if (bRes.data.backup) {
          setBackup(bRes.data.backup);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', { name, email, phone });
      setUser(res.data.user);
      toast.success('Admin profile updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await api.put('/auth/change-password', { currentPassword, newPassword });
      if (res.data?.token) updateStoredToken(res.data.token);
      toast.success('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to change password'));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await api.put('/admin/settings', appPrefs);
      setSettings(res.data.settings);
      toast.success('Application preferences saved');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save settings'));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleToggleNotifPref = async (key) => {
    const nextPrefs = {
      ...appPrefs.notificationPrefs,
      [key]: !appPrefs.notificationPrefs[key],
    };
    setAppPrefs((prev) => ({ ...prev, notificationPrefs: nextPrefs }));
    try {
      const res = await api.put('/admin/settings', { notificationPrefs: nextPrefs });
      setSettings(res.data.settings);
      toast.success('Notification preference updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save notification preference'));
    }
  };

  const handleRevokeSessions = async () => {
    setRevokingSessions(true);
    try {
      const res = await api.post('/auth/logout-all');
      if (res.data?.token) updateStoredToken(res.data.token);
      toast.success('All other active sessions invalidated');
      setRevokeSessionsOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to invalidate sessions'));
    } finally {
      setRevokingSessions(false);
    }
  };

  const handleExportBackup = async () => {
    setExportingBackup(true);
    try {
      await downloadAuthenticatedFile('/admin/backup/export', {}, 'autoz-backup.json');
      toast.success('Backup exported successfully');
      const bRes = await api.get('/admin/backup/summary');
      if (bRes.data.backup) setBackup(bRes.data.backup);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to export backup'));
    } finally {
      setExportingBackup(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
          Profile, theme, preferences, security, and fleet data backup
        </p>
      </div>

      {/* Quick Access Hub (surfaces Payments, Notifications, Activity History cleanly on Mobile & Desktop) */}
      <section className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
        {[
          {
            to: '/admin/payments',
            label: 'Payments Ledger',
            desc: 'Record, edit, archive, and review settlements',
            icon: Wallet,
          },
          {
            to: '/admin/notifications',
            label: 'Notifications',
            desc: 'View alerts for earnings, payments, and security',
            icon: Bell,
          },
          {
            to: '/admin/activity',
            label: 'Activity History',
            desc: 'Inspect full administrative audit log',
            icon: Activity,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F7F7F9] dark:hover:bg-neutral-900/60 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#F4F4F6] dark:bg-neutral-800 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-neutral-800 dark:text-yellow-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                    {item.label}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {item.desc}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
            </Link>
          );
        })}
      </section>

      {/* Appearance: Light / Dark / System Default */}
      <section className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">Appearance</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Choose Light, Dark, or follow your device System Default
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#F4F4F6] dark:bg-neutral-900">
          {[
            { id: 'light', label: 'Light', icon: Sun },
            { id: 'dark', label: 'Dark', icon: Moon },
            { id: 'system', label: 'System', icon: Laptop },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setThemeMode(opt.id)}
                className={`h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  active
                    ? 'bg-white dark:bg-[#22222A] text-neutral-950 dark:text-yellow-400 shadow-2xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Admin Profile Management */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">Admin Profile</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-500 mb-1">Admin Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="px-5 h-10 rounded-full bg-neutral-950 dark:bg-yellow-400 text-white dark:text-neutral-950 text-xs sm:text-sm font-semibold disabled:opacity-60"
        >
          {savingProfile ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      {/* Application, Currency & Date Format Preferences */}
      <form
        onSubmit={handleSavePreferences}
        className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <SettingsIcon className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Application, Currency &amp; Date Format
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Fleet / Organization Name
            </label>
            <input
              type="text"
              required
              value={appPrefs.companyName || ''}
              onChange={(e) => setAppPrefs({ ...appPrefs, companyName: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Daily Target ({appPrefs.currencySymbol || '₹'})
            </label>
            <input
              type="number"
              min="0"
              value={appPrefs.defaultDailyTarget ?? 1000}
              onChange={(e) =>
                setAppPrefs({ ...appPrefs, defaultDailyTarget: Number(e.target.value) })
              }
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Currency Symbol
            </label>
            <select
              value={appPrefs.currencySymbol || '₹'}
              onChange={(e) => setAppPrefs({ ...appPrefs, currencySymbol: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            >
              <option value="₹">₹ (INR)</option>
              <option value="$">$ (USD)</option>
              <option value="€">€ (EUR)</option>
              <option value="£">£ (GBP)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Date Format
            </label>
            <select
              value={appPrefs.dateFormat || 'DD MMM YYYY'}
              onChange={(e) => setAppPrefs({ ...appPrefs, dateFormat: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            >
              <option value="DD MMM YYYY">10 Dec 2026 (DD MMM YYYY)</option>
              <option value="DD/MM/YYYY">10/12/2026 (DD/MM/YYYY)</option>
              <option value="YYYY-MM-DD">2026-12-10 (YYYY-MM-DD)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Support Email
            </label>
            <input
              type="email"
              value={appPrefs.supportEmail || ''}
              onChange={(e) => setAppPrefs({ ...appPrefs, supportEmail: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Support Phone
            </label>
            <input
              type="text"
              value={appPrefs.supportPhone || ''}
              onChange={(e) => setAppPrefs({ ...appPrefs, supportPhone: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPrefs}
          className="px-5 h-10 rounded-full bg-yellow-400 hover:bg-yellow-300 text-neutral-950 text-xs sm:text-sm font-semibold disabled:opacity-60"
        >
          {savingPrefs ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>

      {/* Notification Preferences */}
      <section className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
            Notification Preferences
          </h2>
        </div>

        {[
          {
            key: 'earningAlerts',
            title: 'Daily Earnings Alerts',
            desc: 'Log in-app notifications when earnings are added or revised',
          },
          {
            key: 'paymentAlerts',
            title: 'Payment Settlement Alerts',
            desc: 'Log notifications when Cash, UPI, or Bank Transfer payments are recorded',
          },
          {
            key: 'securityAlerts',
            title: 'Security & Password Alerts',
            desc: 'Notify on password updates and session revocations',
          },
        ].map((item) => {
          const enabled = Boolean(appPrefs.notificationPrefs?.[item.key]);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleToggleNotifPref(item.key)}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900/70 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-neutral-950 dark:text-white">{item.title}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{item.desc}</p>
              </div>
              <span
                className={`w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 transition-colors ${
                  enabled ? 'bg-yellow-400 justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
              </span>
            </button>
          );
        })}
      </section>

      {/* Security: Password Change & Session Management */}
      <section className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-5">
        <form onSubmit={handleChangePassword} className="space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
              Security &amp; Password
            </h2>
          </div>

          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="px-5 h-10 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs sm:text-sm font-semibold disabled:opacity-60"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-neutral-950 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Session Management
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Invalidate JWT sessions on all other devices
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRevokeSessionsOpen(true)}
            className="px-4 h-9 rounded-full border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            Revoke Other Sessions
          </button>
        </div>
      </section>

      {/* Data Backup Information */}
      <section className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-amber-500" />
            <div>
              <h2 className="text-sm font-semibold text-neutral-950 dark:text-white">
                Data Backup &amp; Storage
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                MongoDB Atlas status: {backup?.databaseStatus || 'Connected'}
                {backup?.lastBackupExportAt
                  ? ` · Last export ${formatRelativeTime(backup.lastBackupExportAt)}`
                  : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportBackup}
            disabled={exportingBackup}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-yellow-400 hover:bg-yellow-300 text-neutral-950 text-xs font-semibold disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingBackup ? 'Exporting...' : 'Export JSON Backup'}</span>
          </button>
        </div>

        {backup && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900">
              <p className="text-neutral-400">Active Owners</p>
              <p className="text-base font-bold tabular-nums mt-0.5">{backup.ownersCount}</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900">
              <p className="text-neutral-400">Archived Owners</p>
              <p className="text-base font-bold tabular-nums mt-0.5">{backup.archivedOwnersCount}</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900">
              <p className="text-neutral-400">Earnings Records</p>
              <p className="text-base font-bold tabular-nums mt-0.5">{backup.earningsCount}</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900">
              <p className="text-neutral-400">Payment Records</p>
              <p className="text-base font-bold tabular-nums mt-0.5">{backup.paymentsCount}</p>
            </div>
          </div>
        )}
      </section>

      {/* Sign Out */}
      <button
        type="button"
        onClick={() => setLogoutOpen(true)}
        className="w-full h-12 rounded-full border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition"
      >
        <LogOut className="w-4 h-4" />
        <span>Sign Out</span>
      </button>

      <ConfirmDialog
        open={revokeSessionsOpen}
        onClose={() => setRevokeSessionsOpen(false)}
        onConfirm={handleRevokeSessions}
        loading={revokingSessions}
        title="Revoke Other Sessions"
        message="This will sign out all other browsers and devices using your administrator account while keeping this session active."
        confirmLabel="Revoke Sessions"
      />

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={logout}
        title="Sign Out"
        message="Are you sure you want to sign out of Autoz?"
        confirmLabel="Sign Out"
        danger
      />
    </div>
  );
}
