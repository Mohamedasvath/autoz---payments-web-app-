import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import AutozLogo from '../components/AutozLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { triggerHaptic } from '../utils/haptics';

function validateIdentifier(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { valid: false, message: 'Please enter your mobile number or email.' };
  }

  if (trimmed.includes('@')) {
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      return { valid: false, message: 'Please enter a valid email address.' };
    }
    return { valid: true, value: trimmed.toLowerCase() };
  }

  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

  if (!/^[6-9]\d{9}$/.test(digits)) {
    return { valid: false, message: 'Enter a valid 10-digit Indian mobile number or email.' };
  }
  return { valid: true, value: digits };
}

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const idRef = useRef(null);
  const passwordRef = useRef(null);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const clearFieldError = (field) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};

    const idCheck = validateIdentifier(identifier);
    if (!idCheck.valid) {
      errors.identifier = idCheck.message;
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstMsg = errors.identifier || errors.password;
      triggerHaptic('medium');
      toast.error(firstMsg);
      if (errors.identifier) idRef.current?.focus();
      else if (errors.password) passwordRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    triggerHaptic('medium');
    try {
      const owner = await login({ identifier: idCheck.value, password, rememberMe });
      triggerHaptic('success');
      toast.success(`Welcome back, ${owner.name}`);
      navigate('/owner', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Invalid email, phone number, or password.');
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col ios-sky-wash relative overflow-hidden pt-safe pb-safe">
      {/* Top Navigation Bar */}
      <header className="relative z-10 max-w-md w-full mx-auto px-5 pt-4 sm:pt-6 flex items-center justify-between">
        <Link
          to="/auth"
          aria-label="Back to account selection"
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
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Owner Sign In</span>
                  </div>
                  <h1 className="text-[26px] sm:text-[28px] font-bold tracking-[-0.03em] mt-2.5 leading-tight">
                    Log In
                  </h1>
                  <p className="text-xs text-sky-100/85 mt-0.5">
                    Access your daily shop payments
                  </p>
                </div>

                <div className="rounded-2xl bg-white/95 p-2 shadow-md shrink-0">
                  <img
                    src="/images/autoz-rickshaw-home.png"
                    alt="AUTOZ Auto-Rickshaw"
                    className="w-20 sm:w-24 h-auto object-contain select-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-full bg-[#0E1629]/65 text-[10.5px] font-semibold">
                    Your App Your Payments
                  </span>
                  
                </div>

                <Link
                  to="/register"
                  onClick={() => triggerHaptic('light')}
                  className="inline-flex items-center gap-1 px-3.5 h-8.5 rounded-full bg-white text-neutral-950 text-xs font-bold shadow-sm hover:bg-neutral-100 active:scale-95 transition shrink-0"
                >
                  <span>Register</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Clean Elevated Card-Style Form */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="ios-card rounded-[28px] p-5 sm:p-6"
        >
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Mobile or Email Input */}
            <div>
              <label
                htmlFor="owner-login-id"
                className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Mobile Number or Email *
              </label>
              <div
                className={`flex items-center gap-2.5 h-13 px-2 rounded-2xl border transition ${
                  fieldErrors.identifier
                    ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-400 ring-2 ring-rose-500/20'
                    : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08] focus-within:bg-white dark:focus-within:bg-[#1F273E] focus-within:border-[#007AFF] focus-within:ring-4 focus-within:ring-[#007AFF]/12'
                }`}
              >
                <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#252E47] text-[#007AFF] dark:text-sky-400 flex items-center justify-center shadow-2xs shrink-0">
                  <Phone className="w-4 h-4" />
                </span>
                <input
                  ref={idRef}
                  id="owner-login-id"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    clearFieldError('identifier');
                  }}
                  placeholder="9876543210 or owner@email.com"
                  aria-invalid={Boolean(fieldErrors.identifier)}
                  className="flex-1 h-full bg-transparent text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0 pr-2"
                />
              </div>
              {fieldErrors.identifier && (
                <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.identifier}
                </p>
              )}
            </div>

            {/* Password Input */}
            <div>
              <label
                htmlFor="owner-login-password"
                className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Password *
              </label>
              <div
                className={`flex items-center gap-2.5 h-13 px-2 rounded-2xl border transition ${
                  fieldErrors.password
                    ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-400 ring-2 ring-rose-500/20'
                    : 'bg-[#F3F6FB] dark:bg-[#1A2133] border-slate-200/80 dark:border-white/[0.08] focus-within:bg-white dark:focus-within:bg-[#1F273E] focus-within:border-[#007AFF] focus-within:ring-4 focus-within:ring-[#007AFF]/12'
                }`}
              >
                <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#252E47] text-[#007AFF] dark:text-sky-400 flex items-center justify-center shadow-2xs shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  ref={passwordRef}
                  id="owner-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                  }}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  className="flex-1 h-full bg-transparent text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition shrink-0 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={rememberMe}
                onClick={() => {
                  triggerHaptic('light');
                  setRememberMe((prev) => !prev);
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                <span
                  className={`w-4.5 h-4.5 rounded-md flex items-center justify-center border transition ${
                    rememberMe
                      ? 'bg-[#007AFF] border-[#007AFF] text-white'
                      : 'border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  {rememberMe && <Check className="w-3 h-3 stroke-[2.5]" />}
                </span>
                <span>Remember Me</span>
              </button>

              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#007AFF] dark:text-sky-400 hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Card-Matched Gradient Pill Action Button with White Pill Arrow */}
            <div className="pt-2 space-y-3">
              <motion.button
                whileTap={{ scale: 0.985 }}
                type="submit"
                disabled={submitting}
                className="group w-full h-13.5 rounded-full ios-wallet-gradient text-white font-semibold text-[15px] pl-6 pr-2 flex items-center justify-between shadow-[0_12px_26px_rgba(0,122,255,0.28)] disabled:opacity-60 transition cursor-pointer"
              >
                <span>{submitting ? 'Logging in...' : 'Log In'}</span>
                <span className="inline-flex items-center gap-1 px-4 h-9.5 rounded-full bg-white text-neutral-950 text-xs font-bold shadow-xs group-hover:scale-[1.03] transition-transform">
                  {submitting ? (
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-neutral-950 border-t-transparent animate-spin" />
                  ) : (
                    <>
                      <span>Enter</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </span>
              </motion.button>

              <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
                New to AUTOZ?{' '}
                <Link
                  to="/register"
                  onClick={() => triggerHaptic('light')}
                  className="font-bold text-[#007AFF] dark:text-sky-400 hover:underline"
                >
                  Create Account
                </Link>
              </p>
            </div>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
