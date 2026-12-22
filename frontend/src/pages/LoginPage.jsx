import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Check, Eye, EyeOff } from 'lucide-react';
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

function validatePassword(raw) {
  if (!raw || !raw.trim()) {
    return { valid: false, message: 'Please enter your password.' };
  }
  return { valid: true };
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
  const [submitError, setSubmitError] = useState('');

  const clearFieldError = (field) => {
    if (submitError) setSubmitError('');
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const handleIdentifierBlur = () => {
    const check = validateIdentifier(identifier);
    setFieldErrors((prev) => ({ ...prev, identifier: check.valid ? '' : check.message }));
  };

  const handlePasswordBlur = () => {
    const check = validatePassword(password);
    setFieldErrors((prev) => ({ ...prev, password: check.valid ? '' : check.message }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const errors = {};
    const idCheck = validateIdentifier(identifier);
    if (!idCheck.valid) {
      errors.identifier = idCheck.message;
    }
    const pwCheck = validatePassword(password);
    if (!pwCheck.valid) {
      errors.password = pwCheck.message;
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
      const msg = getApiErrorMessage(err, 'Invalid mobile number, email, or password.');
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0A0A0C] flex justify-center overflow-x-hidden">
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col bg-[#0A0A0C]">
        {/* Cobalt Blue Rounded-Bottom Hero Header */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="relative bg-[#164A94] rounded-b-[34px] overflow-hidden flex flex-col justify-between pt-safe"
        >
          <div className="relative z-10 px-5 pt-4 sm:pt-5 flex items-center justify-between">
            <Link
              to="/auth"
              aria-label="Back to account selection"
              onClick={() => triggerHaptic('light')}
              className="w-10 h-10 rounded-full bg-black/20 hover:bg-black/30 text-white flex items-center justify-center active:scale-95 transition"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </Link>
            <span className="font-display text-[19px] font-bold tracking-wide text-white uppercase">
              AUTOZ
            </span>
            <div className="w-10" aria-hidden="true" />
          </div>

          <div className="relative z-10 px-6 pt-3">
            <h1 className="font-display font-extrabold uppercase text-[48px] sm:text-[54px] leading-[0.88] tracking-[-0.01em] text-white">
              SIGN IN.
              <br />
              TRACK.
              <br />
              COLLECT.
            </h1>
            <p className="mt-2.5 text-[13px] leading-relaxed text-white/85 max-w-[260px]">
              Access your daily collections, customer records, and monthly calendar.
            </p>
          </div>

          <div className="relative w-full mt-1 -mb-1">
            <img
              src="/images/autoz-cobalt-hero.jpg"
              alt="AUTOZ Auto-Rickshaw"
              className="w-full h-[140px] sm:h-[160px] object-cover object-[50%_78%] select-none pointer-events-none"
            />
          </div>
        </motion.section>

        {/* Obsidian Dark Form Section */}
        <motion.main
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 px-6 pt-6 pb-8 pb-safe flex flex-col justify-between"
        >
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="owner-login-id"
                className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1"
              >
                Mobile Number or Email
              </label>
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
                onBlur={handleIdentifierBlur}
                placeholder="9876543210 or owner@email.com"
                aria-invalid={Boolean(fieldErrors.identifier)}
                className={`w-full h-[52px] px-4 rounded-2xl bg-[#17171A] text-[15px] text-white placeholder:text-[#636366] border transition focus:outline-none ${
                  fieldErrors.identifier
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-white/[0.06] focus:border-white/30'
                }`}
              />
              {fieldErrors.identifier && (
                <p className="mt-1.5 text-[11.5px] font-medium text-rose-400 px-1">
                  {fieldErrors.identifier}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5 px-1">
                <label
                  htmlFor="owner-login-password"
                  className="block text-[12px] font-medium text-[#8E8E93]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[12px] font-medium text-[#6EA2F5] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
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
                  onBlur={handlePasswordBlur}
                  placeholder="Enter your password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  className={`w-full h-[52px] pl-4 pr-12 rounded-2xl bg-[#17171A] text-[15px] text-white placeholder:text-[#636366] border transition focus:outline-none ${
                    fieldErrors.password
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-white/[0.06] focus:border-white/30'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white transition cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-[11.5px] font-medium text-rose-400 px-1">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="button"
              role="checkbox"
              aria-checked={rememberMe}
              onClick={() => {
                triggerHaptic('light');
                setRememberMe((prev) => !prev);
              }}
              className="inline-flex items-center gap-2.5 text-[12.5px] font-medium text-[#A1A1AA] px-1 cursor-pointer"
            >
              <span
                className={`w-4.5 h-4.5 rounded-md flex items-center justify-center border transition ${
                  rememberMe
                    ? 'bg-white border-white text-[#0A0A0C]'
                    : 'border-white/25 bg-transparent'
                }`}
              >
                {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span>Remember me</span>
            </button>

            {submitError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-xs font-medium text-rose-300"
              >
                {submitError}
              </div>
            )}

            <div className="pt-2 space-y-3.5">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-[54px] rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[15px] font-semibold flex items-center justify-center gap-2 active:scale-[0.985] transition disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <span className="w-4 h-4 rounded-full border-2 border-[#0A0A0C] border-t-transparent animate-spin" />
                ) : (
                  'Sign in'
                )}
              </button>

              <div className="flex items-center gap-3 px-2" aria-hidden="true">
                <span className="flex-1 h-px bg-white/[0.08]" />
                <span className="text-[11px] font-medium text-[#8E8E93]">or</span>
                <span className="flex-1 h-px bg-white/[0.08]" />
              </div>

              <Link
                to="/register"
                onClick={() => triggerHaptic('light')}
                className="w-full h-[54px] rounded-full bg-[#17171A] hover:bg-[#222226] border border-white/[0.08] text-white text-[15px] font-medium flex items-center justify-center active:scale-[0.985] transition"
              >
                Create new account
              </Link>
            </div>
          </form>
        </motion.main>
      </div>
    </div>
  );
}
