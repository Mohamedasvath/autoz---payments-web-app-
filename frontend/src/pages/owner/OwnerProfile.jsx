import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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

function SettingsRow({ icon: Icon, label, value, onClick, to, trailing }) {
  const inner = (
    <>
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-[#EAECEF] dark:bg-[#222226] text-[#1B4F9C] dark:text-white flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 stroke-[2]" />
        </div>
        <span className="text-[14.5px] font-medium text-[#0A0A0C] dark:text-white truncate">
          {label}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-3 max-w-[54%]">
        {trailing || (
          <>
            {value && (
              <span className="text-xs font-medium text-neutral-500 dark:text-[#8E8E93] truncate">
                {value}
              </span>
            )}
            {(onClick || to) && (
              <ChevronRight className="w-4 h-4 text-neutral-400 dark:text-[#636366] shrink-0" />
            )}
          </>
        )}
      </div>
    </>
  );

  const rowCls =
    'w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] active:bg-slate-100 dark:active:bg-white/[0.06] transition cursor-pointer';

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

  const [name, setName] = useState(user?.name || '');
  const [shopName, setShopName] = useState(user?.shopName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [vehicleNumber, setVehicleNumber] = useState(user?.vehicleNumber || '');
  const [vehicleModel, setVehicleModel] = useState(user?.vehicleModel || '');
  const [savingProfile, setSavingProfile] = useState(false);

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
    <div className="space-y-5 pt-3 sm:pt-5 max-w-2xl">
      {/* Bold Cobalt Profile Hero Card (matching Home / Customers / Monthly) */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[28px] bg-[#164A94] text-white p-5 sm:p-6"
      >
        <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
          Account &amp; Preferences
        </p>
        <h1 className="font-display font-extrabold uppercase text-[38px] sm:text-[44px] leading-[0.95] text-white mt-1">
          Settings
        </h1>

        <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-full bg-white text-[#0A0A0C] flex items-center justify-center font-display font-extrabold text-[22px] shrink-0">
              {initials || 'AO'}
            </div>
            <div className="min-w-0">
              <h2 className="text-[17px] font-bold text-white truncate">{user?.name}</h2>
              <p className="text-xs font-medium text-white/80 truncate">
                {user?.shopName || 'AUTOZ Shop Owner'}
              </p>
              <p className="text-[11.5px] text-white/65 truncate mt-0.5">
                {user?.phone ? `+91 ${user.phone}` : ''}
                {user?.email ? ` · ${user.email}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setActiveSheet('personal');
            }}
            className="px-4 h-9 rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-xs font-semibold shrink-0 active:scale-95 transition cursor-pointer"
          >
            Edit
          </button>
        </div>
      </motion.header>

      {/* Group 1: Account */}
      <section className="space-y-2">
        <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-[#8E8E93]">
          Account
        </p>
        <div className="ios-card divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
          <SettingsRow
            icon={User}
            label="Personal Details"
            value={user?.name}
            onClick={() => setActiveSheet('personal')}
          />
          <SettingsRow
            icon={Building2}
            label="Shop & Vehicle Details"
            value={user?.shopName || user?.vehicleNumber || 'Set up'}
            onClick={() => setActiveSheet('shop')}
          />
          <SettingsRow
            icon={KeyRound}
            label="Change Password"
            value="Update"
            onClick={() => setActiveSheet('password')}
          />
        </div>
      </section>

      {/* Group 2: Preferences */}
      <section className="space-y-2">
        <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-[#8E8E93]">
          Preferences
        </p>
        <div className="ios-card divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
          <SettingsRow
            icon={themeMode === 'dark' ? Moon : Sun}
            label="Appearance"
            trailing={
              <div className="inline-flex p-0.5 rounded-full bg-[#EAECEF] dark:bg-[#222226]">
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
                      className={`px-2.5 h-7 rounded-full flex items-center gap-1 text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-[#1B4F9C] dark:bg-white text-white dark:text-[#0A0A0C]'
                          : 'text-neutral-600 dark:text-[#8E8E93]'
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
            label="Currency"
            value={`INR (${settings?.currencySymbol || '₹'})`}
          />
          <SettingsRow
            icon={Calendar}
            label="Member Since"
            value={user?.createdAt ? formatDateLabel(user.createdAt, dateFormat) : '—'}
          />
          <SettingsRow
            icon={ShieldCheck}
            label="Owner Data Isolation"
            trailing={
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                Protected
              </span>
            }
          />
        </div>
      </section>

      {/* Group 3: Legal */}
      <section className="space-y-2">
        <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-[#8E8E93]">
          Legal
        </p>
        <div className="ios-card divide-y divide-slate-100 dark:divide-white/[0.06] overflow-hidden">
          <SettingsRow icon={FileText} label="Terms & Conditions" to="/terms" />
          <SettingsRow icon={Lock} label="Privacy Policy" to="/privacy" />
        </div>
      </section>

      {/* High-Contrast Log Out Pill */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('medium');
          setLogoutOpen(true);
        }}
        className="w-full h-[52px] rounded-full bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/25 flex items-center justify-center gap-2 text-rose-600 dark:text-rose-400 text-[15px] font-semibold active:scale-[0.985] transition cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Log out</span>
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
            <label className="block text-xs font-medium text-neutral-500 dark:text-[#8E8E93] mb-1.5">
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
            <label className="block text-xs font-medium text-neutral-500 dark:text-[#8E8E93] mb-1.5">
              Phone Number *
            </label>
            <div className="flex h-13 rounded-2xl bg-[#EAECEF] dark:bg-[#1A1A1D] overflow-hidden">
              <span className="px-3.5 flex items-center gap-1.5 text-xs font-bold text-neutral-600 dark:text-[#A1A1AA] border-r border-slate-300/60 dark:border-white/[0.08]">
                <Phone className="w-3.5 h-3.5" />
                +91
              </span>
              <input
                type="tel"
                required
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="flex-1 px-3.5 bg-transparent text-sm text-[#0A0A0C] dark:text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500 dark:text-[#8E8E93] mb-1.5">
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
            <label className="block text-xs font-medium text-neutral-500 dark:text-[#8E8E93] mb-1.5">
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
            <label className="block text-xs font-medium text-neutral-500 dark:text-[#8E8E93] mb-1.5">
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
            <label className="block text-xs font-medium text-neutral-500 dark:text-[#8E8E93] mb-1.5">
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
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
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
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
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
