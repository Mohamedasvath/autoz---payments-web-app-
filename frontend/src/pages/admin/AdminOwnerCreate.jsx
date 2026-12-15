import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import AutozLogo from '../../components/AutozLogo';

function normalizeIndianDigits(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

export default function AdminOwnerCreate() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    isActive: true,
    vehicleNumber: '',
    vehicleModel: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = form.name.trim();
    const digits = normalizeIndianDigits(form.phone);
    const trimmedEmail = form.email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setErrorMsg("Please enter the owner's full name (at least 2 characters).");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (trimmedEmail && !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address or leave it empty.');
      return;
    }
    if (form.password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/admin/owners', {
        name: trimmedName,
        phone: digits,
        email: trimmedEmail,
        password: form.password,
        confirmPassword: form.confirmPassword,
        isActive: form.isActive,
        vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
        vehicleModel: form.vehicleModel.trim(),
      });

      toast.success(`Owner account created for ${res.data?.owner?.name || trimmedName}`);
      navigate('/admin/owners', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to create owner account.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/admin/owners')}
          className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-full bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Owners</span>
        </button>

        <AutozLogo variant="wordmark" size={26} />
      </div>

      {/* Registration Card */}
      <motion.form
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        onSubmit={handleSubmit}
        noValidate
        className="rounded-[28px] bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-6 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.04)] space-y-4"
      >
        <div className="mb-2">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
            Owner Registration
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Create an Auto Owner account
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs sm:text-sm font-medium text-rose-700 dark:text-rose-300"
          >
            {errorMsg}
          </div>
        )}

        {/* 1. Full Name */}
        <div>
          <label
            htmlFor="reg-fullname"
            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
          >
            Full Name *
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="reg-fullname"
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              placeholder="Enter owner's full name"
              className="w-full h-12 pl-11 pr-4 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FFD600] transition"
            />
          </div>
        </div>

        {/* 2. Mobile Number */}
        <div>
          <label
            htmlFor="reg-mobile"
            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
          >
            Mobile Number *
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="reg-mobile"
              type="tel"
              required
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="Enter 10-digit mobile number"
              className="w-full h-12 pl-11 pr-4 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FFD600] transition"
            />
          </div>
        </div>

        {/* 3. Email Address (Optional) */}
        <div>
          <label
            htmlFor="reg-email"
            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
          >
            Email Address (Optional)
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="reg-email"
              type="email"
              value={form.email}
              onChange={handleChange('email')}
              placeholder="Enter email address"
              className="w-full h-12 pl-11 pr-4 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FFD600] transition"
            />
          </div>
        </div>

        {/* 4. Password & 5. Confirm Password */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={form.password}
                onChange={handleChange('password')}
                placeholder="Minimum 8 characters"
                className="w-full h-12 pl-11 pr-11 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FFD600] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-800 dark:hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-confirm-password"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Confirm Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="reg-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                required
                minLength={8}
                value={form.confirmPassword}
                onChange={handleChange('confirmPassword')}
                placeholder="Confirm password"
                className="w-full h-12 pl-11 pr-11 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FFD600] transition"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-800 dark:hover:text-white"
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* 6. Account Status (Active / Inactive) */}
        <div>
          <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
            Account Status
          </span>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F4F5F7] dark:bg-neutral-900 border border-neutral-200/60 dark:border-neutral-800">
            {[
              { value: true, label: 'Active' },
              { value: false, label: 'Inactive' },
            ].map((st) => (
              <button
                key={st.label}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, isActive: st.value }))}
                className={`h-10 rounded-xl text-xs font-semibold transition ${
                  form.isActive === st.value
                    ? st.value
                      ? 'bg-[#FFD600] text-neutral-950 shadow-2xs'
                      : 'bg-neutral-950 text-white dark:bg-neutral-700'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Auto Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <input
            type="text"
            value={form.vehicleNumber}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, vehicleNumber: e.target.value.toUpperCase() }))
            }
            placeholder="Vehicle Number (Optional)"
            className="w-full h-11 px-4 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-sm uppercase"
          />
          <input
            type="text"
            value={form.vehicleModel}
            onChange={handleChange('vehicleModel')}
            placeholder="Auto Model (Optional)"
            className="w-full h-11 px-4 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-sm"
          />
        </div>

        <motion.button
          whileTap={{ scale: 0.985 }}
          type="submit"
          disabled={submitting}
          className="w-full h-12 mt-2 rounded-2xl bg-[#FFD600] hover:bg-yellow-300 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 shadow-2xs transition disabled:opacity-60"
        >
          {submitting ? (
            <>
              <span className="w-4 h-4 rounded-full border-2 border-neutral-950 border-t-transparent animate-spin" />
              <span>Creating Owner Account...</span>
            </>
          ) : (
            <span>Create Owner Account</span>
          )}
        </motion.button>
      </motion.form>
    </div>
  );
}
