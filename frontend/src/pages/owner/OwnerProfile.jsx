import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Car,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  IndianRupee,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Phone,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import ModalSheet from '../../components/ModalSheet';
import { ProfileSkeleton } from '../../components/Skeletons';
import ConfirmDialog from '../../components/ConfirmDialog';
import api, { getApiErrorMessage } from '../../services/api';
import { formatDateLabel } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

function SettingsRow({
  icon: Icon,
  iconBg,
  label,
  value,
  onClick,
  to,
  trailing,
}) {
  const inner = (
    <>
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-8 h-8 rounded-[9px] flex items-center justify-center text-white shrink-0 shadow-2xs ${iconBg}`}
        >
          <Icon className="w-4 h-4 stroke-[2.1]" />
        </div>
        <span className="text-[14.5px] font-medium text-neutral-950 dark:text-white truncate">
          {label}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-3 max-w-[52%]">
        {trailing || (
          <>
            {value && (
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 truncate">
                {value}
              </span>
            )}
            {(onClick || to) && (
              <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
            )}
          </>
        )}
      </div>
    </>
  );

  const rowCls =
    'w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50/90 dark:hover:bg-white/[0.03] active:bg-slate-100/80 dark:active:bg-white/[0.06] transition';

  if (to) {
    return (
      <Link to={to} onClick={() => triggerHaptic('light')} className={rowCls}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={() => {
          triggerHaptic('light');
          onClick();
        }}
        className={rowCls}
      >
        {inner}
      </button>
    );
  }

  return <div className="w-full px-4 py-3.5 flex items-center justify-between">{inner}</div>;
}

export default function OwnerProfile() {
  const { user, settings, loading, setUser, logout } = useAuth();
  const { themeMode, setThemeMode } = useTheme();
  const toast = useToast();
  const dateFormat = settings?.dateFormat || 'dd MMM yyyy';

  const [activeSheet, setActiveSheet] = useState(null); // 'personal' | 'shop' | 'password' | null
  const [logoutOpen, setLogoutOpen] = useState(false);

  // Personal + Shop form state
  const [name, setName] = useState(user?.name || '');
  const [shopName, setShopName] = useState(user?.shopName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [vehicleNumber, setVehicleNumber] = useState(user?.vehicleNumber || '');
  const [vehicleModel, setVehicleModel] = useState(user?.vehicleModel || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setShopName(user?.shopName || '');
    setPhone(user?.phone || '');
    setEmail(user?.email || '');
    setVehicleNumber(user?.vehicleNumber || '');
    setVehicleModel(user?.vehicleModel || '');
  }, [user, activeSheet]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const cleanedName = name.trim();
    const cleanedPhone = phone.replace(/\D/g, '').slice(-10);

    if (cleanedName.length < 2) {
      toast.error('Please enter your owner name');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      toast.error('Please enter a valid 10-digit Indian phone number');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', {
        name: cleanedName,
        shopName: shopName.trim(),
        phone: cleanedPhone,
        email: email.trim(),
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        vehicleModel: vehicleModel.trim(),
      });
      setUser(res.data.user);
      triggerHaptic('success');
      toast.success('Settings saved');
      setActiveSheet(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update details'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', { currentPassword, newPassword });
      triggerHaptic('success');
      toast.success('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setActiveSheet(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to change password'));
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading && !user) {
    return (
      <div className="pt-4 sm:pt-6 max-w-2xl">
        <ProfileSkeleton />
      </div>
    );
  }

  const initials = (user?.name || 'AO')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="space-y-6 pt-4 sm:pt-6 max-w-2xl">
      <header>
        <h1 className="text-[28px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white">
          Settings
        </h1>
      </header>

      {/* Apple ID-Style Owner Profile Card */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('light');
          setActiveSheet('personal');
        }}
        className="w-full text-left ios-card p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-[#007AFF]/40 active:scale-[0.99] transition"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#1648D8] via-[#2878F0] to-[#63B5FF] text-white flex items-center justify-center text-xl font-bold shrink-0 shadow-[0_8px_20px_rgba(22,72,216,0.28)]">
            {initials || 'AO'}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-neutral-950 dark:text-white truncate">
              {user?.name}
            </h2>
            <p className="text-xs font-semibold text-[#007AFF] truncate mt-0.5">
              {user?.shopName || 'AUTOZ Shop Owner'}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
              {user?.phone ? `+91 ${user.phone}` : ''}
              {user?.email ? ` · ${user.email}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/images/autoz-symbol-transparent.png"
            alt="AUTOZ"
            className="hidden sm:block w-12 h-12 object-contain opacity-90 select-none"
          />
          <ChevronRight className="w-5 h-5 text-neutral-400" />
        </div>
      </button>

      {/* Group 1: Account & Shop */}
      <section className="space-y-1.5">
        <p className="px-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Account
        </p>
        <div className="ios-card rounded-[22px] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
          <SettingsRow
            icon={User}
            iconBg="bg-[#007AFF]"
            label="Personal Details"
            value={user?.name}
            onClick={() => setActiveSheet('personal')}
          />
          <SettingsRow
            icon={Building2}
            iconBg="bg-indigo-500"
            label="Shop & Vehicle Details"
            value={user?.shopName || user?.vehicleNumber || 'Set up'}
            onClick={() => setActiveSheet('shop')}
          />
          <SettingsRow
            icon={KeyRound}
            iconBg="bg-amber-500"
            label="Change Password"
            value="Update"
            onClick={() => setActiveSheet('password')}
          />
        </div>
      </section>

      {/* Group 2: Appearance & Preferences */}
      <section className="space-y-1.5">
        <p className="px-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Preferences
        </p>
        <div className="ios-card rounded-[22px] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
          <SettingsRow
            icon={themeMode === 'dark' ? Moon : Sun}
            iconBg="bg-violet-500"
            label="Appearance"
            trailing={
              <div className="inline-flex p-0.5 rounded-full bg-[#EEF2F9] dark:bg-[#1C2233]">
                {[
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'Auto', icon: Monitor },
                ].map(({ id, label, icon: Icon }) => {
                  const active = themeMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setThemeMode(id);
                      }}
                      className={`px-2.5 h-7 rounded-full flex items-center gap-1 text-[11px] font-semibold transition ${active
                        ? 'bg-white dark:bg-[#007AFF] text-[#007AFF] dark:text-white shadow-2xs'
                        : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            }
          />
          <SettingsRow
            icon={IndianRupee}
            iconBg="bg-emerald-500"
            label="Currency"
            value={`INR (${settings?.currencySymbol || '₹'})`}
          />
          <SettingsRow
            icon={Calendar}
            iconBg="bg-sky-500"
            label="Member Since"
            value={user?.createdAt ? formatDateLabel(user.createdAt, dateFormat) : '—'}
          />
          <SettingsRow
            icon={ShieldCheck}
            iconBg="bg-teal-500"
            label="Owner Data Isolation"
            trailing={
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                Protected
              </span>
            }
          />
        </div>
      </section>

      {/* Group 3: Legal & Privacy */}
      <section className="space-y-1.5">
        <p className="px-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Legal
        </p>
        <div className="ios-card rounded-[22px] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
          <SettingsRow
            icon={FileText}
            iconBg="bg-slate-600"
            label="Terms & Conditions"
            to="/terms"
          />
          <SettingsRow
            icon={Lock}
            iconBg="bg-[#1648D8]"
            label="Privacy Policy"
            to="/privacy"
          />
        </div>
      </section>

      {/* Standalone iOS Sign Out Button */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('medium');
          setLogoutOpen(true);
        }}
        className="w-full ios-card rounded-[22px] h-13 px-5 flex items-center justify-center gap-2 text-rose-600 dark:text-rose-400 text-sm font-semibold hover:bg-rose-50/70 dark:hover:bg-rose-500/10 active:scale-[0.99] transition"
      >
        <LogOut className="w-4 h-4" />
        <span>Log Out</span>
      </button>

      {/* Sheet 1: Edit Personal Details */}
      <ModalSheet
        open={activeSheet === 'personal'}
        onClose={() => setActiveSheet(null)}
        title="Personal Details"
        subtitle="Changes immediately update your dashboard greeting"
      >
        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Owner Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="ios-input pl-11 pr-4"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Phone Number *
            </label>
            <div className="flex h-12 rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] overflow-hidden">
              <span className="px-3.5 flex items-center gap-1.5 text-xs font-bold text-neutral-600 dark:text-neutral-300 border-r border-slate-300/60 dark:border-neutral-700">
                <Phone className="w-3.5 h-3.5 text-neutral-400" />
                +91
              </span>
              <input
                type="tel"
                required
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="flex-1 px-3.5 bg-transparent text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@example.com"
                className="ios-input pl-11 pr-4"
              />
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <button type="submit" disabled={savingProfile} className="ios-btn-primary">
              {savingProfile ? 'Saving...' : 'Save Details'}
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet(null)}
              className="ios-btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Sheet 2: Edit Shop & Vehicle Details */}
      <ModalSheet
        open={activeSheet === 'shop'}
        onClose={() => setActiveSheet(null)}
        title="Shop & Vehicle Details"
        subtitle="Shown on your profile and monthly statements"
      >
        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Business / Shop Name
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Sri Murugan Auto Works"
                className="ios-input pl-11 pr-4"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Vehicle Number (Optional)
            </label>
            <div className="relative">
              <Car className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                placeholder="e.g. TN 01 AB 1234"
                className="ios-input pl-11 pr-4 uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
              Vehicle / Shop Note (Optional)
            </label>
            <input
              type="text"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              placeholder="e.g. Bajaj RE Compact / Service Bay"
              className="ios-input px-4"
            />
          </div>

          <div className="pt-2 space-y-2">
            <button type="submit" disabled={savingProfile} className="ios-btn-primary">
              {savingProfile ? 'Saving...' : 'Save Shop Details'}
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet(null)}
              className="ios-btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Sheet 3: Change Password */}
      <ModalSheet
        open={activeSheet === 'password'}
        onClose={() => setActiveSheet(null)}
        title="Change Password"
        subtitle="Requires your current password to verify"
      >
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div className="relative">
            <input
              type={showCurrent ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="ios-input pl-4 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
            >
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="relative">
            <input
              type={showNew ? 'text' : 'password'}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="ios-input pl-4 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
            >
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <input
            type={showNew ? 'text' : 'password'}
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className="ios-input px-4"
          />

          <div className="pt-2 space-y-2">
            <button type="submit" disabled={savingPassword} className="ios-btn-primary">
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet(null)}
              className="ios-btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={logout}
        danger
        title="Log Out of AUTOZ?"
        message="You will need to log in again to access your shop payments."
        confirmLabel="Log Out"
      />
    </div>
  );
}
