import { useEffect, useState } from 'react';
import { Activity, KeyRound, LogOut, Settings, User } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ThemeToggle from '../../components/ThemeToggle';
import ConfirmDialog from '../../components/ConfirmDialog';
import { formatRelativeTime } from '../../utils/formatters';

export default function AdminMore() {
  const { user, settings, setSettings, setUser, logout } = useAuth();
  const toast = useToast();

  const [appSettings, setAppSettings] = useState({
    companyName: settings?.companyName || 'Autoz Fleet',
    currencySymbol: settings?.currencySymbol || '₹',
    defaultDailyTarget: settings?.defaultDailyTarget || 1000,
    supportPhone: settings?.supportPhone || '',
    supportEmail: settings?.supportEmail || '',
    address: settings?.address || '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [logs, setLogs] = useState([]);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/admin/settings'), api.get('/admin/activity', { params: { limit: 25 } })])
      .then(([sRes, aRes]) => {
        if (sRes.data.settings) setAppSettings(sRes.data.settings);
        setLogs(aRes.data.logs || []);
      })
      .catch(() => {});
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.put('/admin/settings', appSettings);
      setSettings(res.data.settings);
      toast.success('Application settings updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update settings'));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', { name, phone });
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
    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', { currentPassword, newPassword });
      toast.success('Password updated');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update password'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
          Settings &amp; Activity
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Application configuration, audit logs, and admin security
        </p>
      </div>

      {/* Appearance */}
      <div className="rounded-3xl bg-white dark:bg-[#16161B] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">Appearance</h2>
        <ThemeToggle />
      </div>

      {/* App Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-3xl bg-white dark:bg-[#16161B] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Application Settings
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Fleet / Company Name
            </label>
            <input
              type="text"
              required
              value={appSettings.companyName || ''}
              onChange={(e) => setAppSettings({ ...appSettings, companyName: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Currency Symbol
            </label>
            <input
              type="text"
              required
              maxLength={5}
              value={appSettings.currencySymbol || '₹'}
              onChange={(e) => setAppSettings({ ...appSettings, currencySymbol: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Support Email
            </label>
            <input
              type="email"
              value={appSettings.supportEmail || ''}
              onChange={(e) => setAppSettings({ ...appSettings, supportEmail: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 mb-1">
              Support Phone
            </label>
            <input
              type="text"
              value={appSettings.supportPhone || ''}
              onChange={(e) => setAppSettings({ ...appSettings, supportPhone: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingSettings}
          className="px-5 h-11 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-neutral-950 text-sm font-semibold active:scale-95 transition disabled:opacity-60"
        >
          {savingSettings ? 'Saving...' : 'Save App Settings'}
        </button>
      </form>

      {/* Admin Profile & Password */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-3xl bg-white dark:bg-[#16161B] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Admin Profile</h2>
          </div>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
          />
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full h-11 rounded-2xl bg-neutral-900 dark:bg-neutral-800 text-white text-sm font-semibold"
          >
            {savingProfile ? 'Saving...' : 'Update Profile'}
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="rounded-3xl bg-white dark:bg-[#16161B] border border-neutral-200/80 dark:border-neutral-800 p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Change Password</h2>
          </div>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="w-full h-11 px-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
          />
          <button
            type="submit"
            disabled={savingPassword}
            className="w-full h-11 rounded-2xl bg-neutral-900 dark:bg-neutral-800 text-white text-sm font-semibold"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Activity Log */}
      <div className="rounded-3xl bg-white dark:bg-[#16161B] border border-neutral-200/80 dark:border-neutral-800 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-semibold">Audit Activity Log</h2>
        </div>
        {logs.length === 0 ? (
          <p className="text-xs text-neutral-400 py-4">No activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
            {logs.map((log) => (
              <div key={log._id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <span className="text-neutral-800 dark:text-neutral-200">{log.summary}</span>
                <span className="text-neutral-400 shrink-0">{formatRelativeTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setLogoutOpen(true)}
        className="w-full h-12 rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold text-sm flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" />
        <span>Sign Out</span>
      </button>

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
