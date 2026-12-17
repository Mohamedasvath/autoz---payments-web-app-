import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import AutozLogo from '../components/AutozLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { triggerHaptic } from '../utils/haptics';

function normalizeIndianDigits(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', barClass: 'bg-slate-200 dark:bg-neutral-800', textClass: '' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', barClass: 'bg-rose-500', textClass: 'text-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', barClass: 'bg-amber-500', textClass: 'text-amber-600' };
  if (score === 3) return { score: 3, label: 'Good', barClass: 'bg-[#007AFF]', textClass: 'text-[#007AFF]' };
  return { score: 4, label: 'Strong', barClass: 'bg-emerald-500', textClass: 'text-emerald-600' };
}

function loadDraft() {
  try {
    return JSON.parse(sessionStorage.getItem('autoz_reg_draft') || '{}');
  } catch {
    return {};
  }
}

export default function RegisterPage() {
  const { registerOwner } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const nameRef = useRef(null);
  const shopRef = useRef(null);
  const phoneRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const initialDraft = loadDraft();
  const [name, setName] = useState(initialDraft.name || '');
  const [shopName, setShopName] = useState(initialDraft.shopName || '');
  const [email, setEmail] = useState(initialDraft.email || '');
  const [phone, setPhone] = useState(initialDraft.phone || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasReadTerms, setHasReadTerms] = useState(
    Boolean(location.state?.hasReadTerms || location.state?.acceptedTerms || initialDraft.hasReadTerms)
  );
  const [agreedTerms, setAgreedTerms] = useState(
    Boolean(location.state?.acceptedTerms || initialDraft.agreedTerms)
  );

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (location.state?.acceptedTerms || location.state?.hasReadTerms) {
      setHasReadTerms(true);
      setAgreedTerms(true);
    }
  }, [location.state]);

  const saveDraft = (overrides = {}) => {
    try {
      sessionStorage.setItem(
        'autoz_reg_draft',
        JSON.stringify({
          name,
          shopName,
          email,
          phone,
          hasReadTerms,
          agreedTerms,
          ...overrides,
        })
      );
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    saveDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, shopName, email, phone, hasReadTerms, agreedTerms]);

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const openTermsPage = () => {
    triggerHaptic('light');
    saveDraft();
    navigate('/terms');
  };

  const handleTermsCheckboxClick = () => {
    if (!hasReadTerms) {
      toast.info('Please read Terms & Conditions first.');
      openTermsPage();
      return;
    }
    triggerHaptic('light');
    setAgreedTerms((prev) => !prev);
    clearFieldError('terms');
  };

  const strength = getPasswordStrength(password);
  const passwordsMatch = Boolean(confirmPassword) && password === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};

    const trimmedName = name.trim();
    const trimmedShop = shopName.trim();
    const digits = normalizeIndianDigits(phone);
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      errors.name = 'Owner full name must be at least 2 characters.';
    }
    if (trimmedShop.length < 2) {
      errors.shopName = 'Please enter your business or shop name.';
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      errors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (trimmedEmail && !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    }
    if (!confirmPassword) {
      errors.confirmPassword = 'Please re-enter your password to confirm.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Password and Confirm Password do not match.';
    }
    if (!hasReadTerms || !agreedTerms) {
      errors.terms = 'Please open, read, and accept the Terms & Conditions.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstMsg =
        errors.name ||
        errors.shopName ||
        errors.phone ||
        errors.email ||
        errors.password ||
        errors.confirmPassword ||
        errors.terms;
      triggerHaptic('medium');
      toast.error(firstMsg);

      if (errors.name) nameRef.current?.focus();
      else if (errors.shopName) shopRef.current?.focus();
      else if (errors.phone) phoneRef.current?.focus();
      else if (errors.email) emailRef.current?.focus();
      else if (errors.password) passwordRef.current?.focus();
      else if (errors.confirmPassword) confirmRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    triggerHaptic('medium');
    try {
      const owner = await registerOwner({
        name: trimmedName,
        shopName: trimmedShop,
        phone: digits,
        email: trimmedEmail,
        password,
        confirmPassword,
        acceptedTerms: true,
      });
      try {
        sessionStorage.removeItem('autoz_reg_draft');
      } catch {
        // ignore
      }
      triggerHaptic('success');
      toast.success(`Welcome to AUTOZ, ${owner.name}!`);
      navigate('/owner', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to create account. Please try again.');
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col ios-sky-wash relative overflow-hidden pt-safe pb-safe">
      {/* Top Bar */}
      <header className="relative z-10 max-w-md w-full mx-auto px-5 pt-4 sm:pt-6 flex items-center justify-between">
        <Link
          to="/auth"
          aria-label="Back to account options"
          onClick={() => triggerHaptic('light')}
          className="w-10 h-10 rounded-full bg-white/90 dark:bg-[#192033]/90 backdrop-blur-md shadow-xs border border-white/80 dark:border-white/10 flex items-center justify-center text-neutral-900 dark:text-white active:scale-95 transition"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </Link>

        <AutozLogo variant="wordmark" size={30} textClassName="text-[17px]" />

        <ThemeToggle compact />
      </header>

      <main className="relative z-10 max-w-md w-full mx-auto px-5 my-auto py-5 space-y-4">
        {/* Layered Wallet-Style Blue Hero Card (matching uploaded reference) */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="pt-2.5"
        >
          <div className="relative">
            <div
              aria-hidden="true"
              className="mx-6 h-3.5 -mt-3 rounded-t-[20px] bg-[#A5D2FF]/55 dark:bg-[#1E3A8A]/40"
            />
            <div
              aria-hidden="true"
              className="mx-3 h-3.5 -mt-2 rounded-t-[22px] bg-[#66B2FF]/70 dark:bg-[#1D4ED8]/55"
            />

            <div className="relative -mt-1.5 rounded-[26px] ios-wallet-gradient text-white p-5 shadow-[0_14px_34px_rgba(0,122,255,0.28)]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>New Shop Ledger</span>
                  </div>
                  <h1 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.03em] mt-2.5 leading-tight">
                    Create Account
                  </h1>
                  <p className="text-xs text-sky-100/85 mt-0.5">
                    Set up your owner profile in 1 minute
                  </p>
                </div>

                <div className="rounded-2xl bg-white/95 p-2 shadow-md shrink-0">
                  <img
                    src="/images/autoz-rickshaw-home.png"
                    alt="AUTOZ New Shop Account"
                    className="w-20 sm:w-24 h-auto object-contain select-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65 text-[10.5px] font-semibold">
                    Private Records
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65 text-[10.5px] font-semibold">
                    Monthly Reports
                  </span>
                </div>

                <Link
                  to="/login"
                  onClick={() => triggerHaptic('light')}
                  className="inline-flex items-center gap-1 px-3.5 h-8.5 rounded-full bg-white text-neutral-950 text-xs font-bold shadow-sm hover:bg-neutral-100 active:scale-95 transition shrink-0"
                >
                  <span>Log In</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Clean Card-Style Form with Elevated Inputs */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="ios-card rounded-[28px] p-5 sm:p-6"
        >
          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {/* Owner Full Name */}
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Owner Full Name *
              </label>
              <div
                className={`flex items-center gap-2.5 h-13 px-2 rounded-2xl border transition ${fieldErrors.name
                  ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-400 ring-2 ring-rose-500/20'
                  : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08] focus-within:bg-white dark:focus-within:bg-[#1F273E] focus-within:border-[#007AFF] focus-within:ring-4 focus-within:ring-[#007AFF]/12'
                  }`}
              >
                <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#252E47] text-[#007AFF] dark:text-sky-400 flex items-center justify-center shadow-2xs shrink-0">
                  <User className="w-4 h-4" />
                </span>
                <input
                  ref={nameRef}
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError('name');
                  }}
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  className="flex-1 h-full bg-transparent text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0 pr-2"
                />
              </div>
              {fieldErrors.name && (
                <p className="mt-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            {/* Shop Name */}
            <div>
              <label
                htmlFor="reg-shop-name"
                className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Business / Shop Name *
              </label>
              <div
                className={`flex items-center gap-2.5 h-13 px-2 rounded-2xl border transition ${fieldErrors.shopName
                  ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-400 ring-2 ring-rose-500/20'
                  : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08] focus-within:bg-white dark:focus-within:bg-[#1F273E] focus-within:border-[#007AFF] focus-within:ring-4 focus-within:ring-[#007AFF]/12'
                  }`}
              >
                <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#252E47] text-[#007AFF] dark:text-sky-400 flex items-center justify-center shadow-2xs shrink-0">
                  <Building2 className="w-4 h-4" />
                </span>
                <input
                  ref={shopRef}
                  id="reg-shop-name"
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => {
                    setShopName(e.target.value);
                    clearFieldError('shopName');
                  }}
                  placeholder="e.g. Sri Murugan Auto Works"
                  aria-invalid={Boolean(fieldErrors.shopName)}
                  className="flex-1 h-full bg-transparent text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0 pr-2"
                />
              </div>
              {fieldErrors.shopName && (
                <p className="mt-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.shopName}
                </p>
              )}
            </div>

            {/* Mobile Number */}
            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Mobile Number *
              </label>
              <div
                className={`flex items-center gap-2 h-13 px-2 rounded-2xl border transition ${fieldErrors.phone
                  ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-400 ring-2 ring-rose-500/20'
                  : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08] focus-within:bg-white dark:focus-within:bg-[#1F273E] focus-within:border-[#007AFF] focus-within:ring-4 focus-within:ring-[#007AFF]/12'
                  }`}
              >
                <span className="h-9 px-2.5 rounded-xl bg-white dark:bg-[#252E47] text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1.5 text-xs font-bold shadow-2xs shrink-0">
                  <Phone className="w-3.5 h-3.5 text-[#007AFF] dark:text-sky-400" />
                  +91
                </span>
                <input
                  ref={phoneRef}
                  id="reg-phone"
                  type="tel"
                  required
                  inputMode="numeric"
                  maxLength={14}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearFieldError('phone');
                  }}
                  placeholder="10-digit mobile number"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className="flex-1 h-full bg-transparent text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0 pr-2"
                />
              </div>
              {fieldErrors.phone && (
                <p className="mt-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            {/* Email (Optional) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300"
                >
                  Email Address
                </label>
                <span className="text-[11px] font-medium text-neutral-400">Optional</span>
              </div>
              <div
                className={`flex items-center gap-2.5 h-13 px-2 rounded-2xl border transition ${fieldErrors.email
                  ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-400 ring-2 ring-rose-500/20'
                  : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08] focus-within:bg-white dark:focus-within:bg-[#1F273E] focus-within:border-[#007AFF] focus-within:ring-4 focus-within:ring-[#007AFF]/12'
                  }`}
              >
                <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#252E47] text-[#007AFF] dark:text-sky-400 flex items-center justify-center shadow-2xs shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  ref={emailRef}
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="owner@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className="flex-1 h-full bg-transparent text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0 pr-2"
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Password *
              </label>
              <div
                className={`flex items-center gap-2.5 h-13 px-2 rounded-2xl border transition ${fieldErrors.password
                  ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-400 ring-2 ring-rose-500/20'
                  : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08] focus-within:bg-white dark:focus-within:bg-[#1F273E] focus-within:border-[#007AFF] focus-within:ring-4 focus-within:ring-[#007AFF]/12'
                  }`}
              >
                <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#252E47] text-[#007AFF] dark:text-sky-400 flex items-center justify-center shadow-2xs shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  ref={passwordRef}
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                  }}
                  placeholder="Minimum 8 characters"
                  aria-invalid={Boolean(fieldErrors.password)}
                  className="flex-1 h-full bg-transparent text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white shrink-0 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.password}
                </p>
              )}

              {password && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 rounded-full transition-colors ${strength.score >= level
                          ? strength.barClass
                          : 'bg-slate-200 dark:bg-neutral-800'
                          }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-500 dark:text-neutral-400">Password strength</span>
                    <span className={`font-semibold ${strength.textClass}`}>{strength.label}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="reg-confirm"
                  className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300"
                >
                  Confirm Password *
                </label>
                {passwordsMatch && (
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Matches
                  </span>
                )}
              </div>
              <div
                className={`flex items-center gap-2.5 h-13 px-2 rounded-2xl border transition ${fieldErrors.confirmPassword
                  ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-400 ring-2 ring-rose-500/20'
                  : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08] focus-within:bg-white dark:focus-within:bg-[#1F273E] focus-within:border-[#007AFF] focus-within:ring-4 focus-within:ring-[#007AFF]/12'
                  }`}
              >
                <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#252E47] text-[#007AFF] dark:text-sky-400 flex items-center justify-center shadow-2xs shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  ref={confirmRef}
                  id="reg-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  placeholder="Re-enter your password"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  className="flex-1 h-full bg-transparent text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white shrink-0 cursor-pointer"
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            {/* Terms & Conditions Card (Clicking Terms opens /terms page) */}
            <div
              className={`p-3.5 rounded-2xl border transition ${fieldErrors.terms
                ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/40'
                : agreedTerms && hasReadTerms
                  ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                  : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08]'
                }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={agreedTerms}
                  onClick={handleTermsCheckboxClick}
                  className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition cursor-pointer ${agreedTerms
                    ? 'bg-[#007AFF] border-[#007AFF] text-white'
                    : 'bg-white dark:bg-[#1C2233] border-slate-300 dark:border-neutral-700'
                    }`}
                >
                  {agreedTerms && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-200">
                    I agree to the{' '}
                    <Link
                      to="/terms"
                      onClick={() => {
                        triggerHaptic('light');
                        saveDraft();
                      }}
                      className="font-bold text-[#007AFF] dark:text-sky-400 hover:underline"
                    >
                      Terms &amp; Conditions
                    </Link>{' '}
                    and{' '}
                    <Link
                      to="/privacy"
                      onClick={() => {
                        triggerHaptic('light');
                        saveDraft();
                      }}
                      className="font-bold text-[#007AFF] dark:text-sky-400 hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    {hasReadTerms ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Terms read</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={openTermsPage}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#007AFF] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        <span>Read Terms &amp; Conditions</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {fieldErrors.terms && (
                <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.terms}
                </p>
              )}
            </div>

            {/* Card-Matched Gradient Pill Action Button with White Pill Arrow */}
            <div className="pt-2 space-y-3">
              <motion.button
                whileTap={{ scale: 0.985 }}
                type="submit"
                disabled={submitting}
                className="group w-full h-13.5 rounded-full ios-wallet-gradient text-white font-semibold text-[15px] pl-6 pr-2 flex items-center justify-between shadow-[0_12px_26px_rgba(0,122,255,0.28)] disabled:opacity-60 transition cursor-pointer"
              >
                <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
                <span className="inline-flex items-center gap-1 px-4 h-9.5 rounded-full bg-white text-neutral-950 text-xs font-bold shadow-xs group-hover:scale-[1.03] transition-transform">
                  {submitting ? (
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-neutral-950 border-t-transparent animate-spin" />
                  ) : (
                    <>
                      <span>Continue</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </span>
              </motion.button>

              <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
                Already have an account?{' '}
                <Link
                  to="/login"
                  onClick={() => triggerHaptic('light')}
                  className="font-bold text-[#007AFF] dark:text-sky-400 hover:underline"
                >
                  Log In
                </Link>
              </p>
            </div>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
