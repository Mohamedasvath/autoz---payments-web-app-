import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { triggerHaptic } from '../utils/haptics';
import {
  clearRegisterDraft,
  getRegisterDraft,
  setRegisterDraft,
} from '../utils/registerDraft';

function normalizeIndianDigits(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', barClass: 'bg-white/10', textClass: '' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', barClass: 'bg-rose-500', textClass: 'text-rose-400' };
  if (score === 2) return { score: 2, label: 'Fair', barClass: 'bg-amber-400', textClass: 'text-amber-400' };
  if (score === 3) return { score: 3, label: 'Good', barClass: 'bg-[#6EA2F5]', textClass: 'text-[#6EA2F5]' };
  return { score: 4, label: 'Strong', barClass: 'bg-emerald-400', textClass: 'text-emerald-400' };
}

function validateRegisterField(field, values) {
  const { name, shopName, phone, email, password, confirmPassword, hasReadTerms, agreedTerms } = values;
  switch (field) {
    case 'name':
      return String(name || '').trim().length < 2
        ? 'Owner full name must be at least 2 characters.'
        : '';
    case 'shopName':
      return String(shopName || '').trim().length < 2
        ? 'Please enter your business or shop name.'
        : '';
    case 'phone': {
      const digits = normalizeIndianDigits(phone);
      return !/^[6-9]\d{9}$/.test(digits)
        ? 'Enter a valid 10-digit Indian mobile number.'
        : '';
    }
    case 'email': {
      const trimmedEmail = String(email || '').trim();
      return trimmedEmail && !/^\S+@\S+\.\S+$/.test(trimmedEmail)
        ? 'Please enter a valid email address.'
        : '';
    }
    case 'password':
      if (!password || !password.trim()) return 'Please create a password.';
      if (password.length < 8) return 'Password must be at least 8 characters long.';
      return '';
    case 'confirmPassword':
      if (!confirmPassword) return 'Please re-enter your password to confirm.';
      if (password !== confirmPassword) return 'Passwords do not match.';
      return '';
    case 'terms':
      return !hasReadTerms || !agreedTerms
        ? 'Please open, read, and accept the Terms & Conditions.'
        : '';
    default:
      return '';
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

  const initialDraft = getRegisterDraft();
  const [name, setName] = useState(initialDraft.name);
  const [shopName, setShopName] = useState(initialDraft.shopName);
  const [email, setEmail] = useState(initialDraft.email);
  const [phone, setPhone] = useState(initialDraft.phone);
  const [password, setPassword] = useState(initialDraft.password);
  const [confirmPassword, setConfirmPassword] = useState(initialDraft.confirmPassword);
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
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (location.state?.acceptedTerms || location.state?.hasReadTerms) {
      setHasReadTerms(true);
      setAgreedTerms(true);
      setFieldErrors((prev) => (prev.terms ? { ...prev, terms: '' } : prev));
    }
  }, [location.state]);

  // Persist non-sensitive fields in sessionStorage & keep password/confirmPassword in memory across Terms navigation
  useEffect(() => {
    setRegisterDraft({
      name,
      shopName,
      email,
      phone,
      password,
      confirmPassword,
      hasReadTerms,
      agreedTerms,
    });
  }, [name, shopName, email, phone, password, confirmPassword, hasReadTerms, agreedTerms]);

  const currentValues = {
    name,
    shopName,
    phone,
    email,
    password,
    confirmPassword,
    hasReadTerms,
    agreedTerms,
  };

  const clearFieldError = (field) => {
    if (submitError) setSubmitError('');
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  };

  const handleFieldBlur = (field) => {
    const err = validateRegisterField(field, currentValues);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const saveDraftNow = () => {
    setRegisterDraft(currentValues);
  };

  const openTermsPage = () => {
    triggerHaptic('light');
    saveDraftNow();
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
  const passwordsMismatch = Boolean(confirmPassword) && password !== confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const fields = ['name', 'shopName', 'phone', 'email', 'password', 'confirmPassword', 'terms'];
    const errors = {};
    for (const f of fields) {
      const msg = validateRegisterField(f, currentValues);
      if (msg) errors[f] = msg;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstMsg = fields.map((f) => errors[f]).find(Boolean);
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
        name: name.trim(),
        shopName: shopName.trim(),
        phone: normalizeIndianDigits(phone),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        acceptedTerms: true,
      });
      clearRegisterDraft();
      triggerHaptic('success');
      toast.success(`Welcome to AUTOZ, ${owner.name}!`);
      navigate('/owner', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to create account. Please try again.');
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = (hasErr) =>
    `w-full h-[50px] px-4 rounded-2xl bg-[#17171A] text-[15px] text-white placeholder:text-[#636366] border transition focus:outline-none ${
      hasErr ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-white/[0.06] focus:border-white/30'
    }`;

  return (
    <div className="min-h-[100dvh] w-full bg-[#0A0A0C] flex justify-center overflow-x-hidden">
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col bg-[#0A0A0C]">
        {/* Cobalt Blue Header */}
        <motion.section
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="relative bg-[#164A94] rounded-b-[34px] px-6 pt-safe pb-7 overflow-hidden"
        >
          <div className="pt-4 sm:pt-5 flex items-center justify-between">
            <Link
              to="/auth"
              aria-label="Back to account options"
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

          <h1 className="mt-4 font-display font-extrabold uppercase text-[46px] sm:text-[52px] leading-[0.88] text-white">
            CREATE
            <br />
            ACCOUNT.
          </h1>
          <p className="mt-2.5 text-[13px] text-white/85 max-w-[260px]">
            Set up your private shop ledger in under a minute.
          </p>
        </motion.section>

        {/* Obsidian Dark Registration Form */}
        <motion.main
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 px-6 pt-6 pb-10 pb-safe"
        >
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reg-name" className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1">
                Owner Full Name *
              </label>
              <input
                ref={nameRef}
                id="reg-name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError('name');
                }}
                onBlur={() => handleFieldBlur('name')}
                placeholder="Enter your full name"
                aria-invalid={Boolean(fieldErrors.name)}
                className={inputCls(fieldErrors.name)}
              />
              {fieldErrors.name && (
                <p className="mt-1 text-[11.5px] font-medium text-rose-400 px-1">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-shop-name" className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1">
                Business / Shop Name *
              </label>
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
                onBlur={() => handleFieldBlur('shopName')}
                placeholder="Enter your business name"
                aria-invalid={Boolean(fieldErrors.shopName)}
                className={inputCls(fieldErrors.shopName)}
              />
              {fieldErrors.shopName && (
                <p className="mt-1 text-[11.5px] font-medium text-rose-400 px-1">{fieldErrors.shopName}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1">
                Mobile Number *
              </label>
              <div
                className={`flex items-center h-[50px] rounded-2xl bg-[#17171A] border transition overflow-hidden ${
                  fieldErrors.phone
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-white/[0.06] focus-within:border-white/30'
                }`}
              >
                <span className="h-full px-3.5 bg-white/[0.04] border-r border-white/[0.06] text-[#A1A1AA] text-[13px] font-semibold inline-flex items-center shrink-0">
                  +91
                </span>
                <input
                  ref={phoneRef}
                  id="reg-phone"
                  type="tel"
                  required
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={14}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearFieldError('phone');
                  }}
                  onBlur={() => handleFieldBlur('phone')}
                  placeholder="10-digit mobile number"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className="flex-1 h-full px-3.5 bg-transparent text-[15px] text-white placeholder:text-[#636366] focus:outline-none min-w-0"
                />
              </div>
              {fieldErrors.phone && (
                <p className="mt-1 text-[11.5px] font-medium text-rose-400 px-1">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5 px-1">
                <label htmlFor="reg-email" className="block text-[12px] font-medium text-[#8E8E93]">
                  Email Address
                </label>
                <span className="text-[11px] text-[#636366]">Optional</span>
              </div>
              <input
                ref={emailRef}
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                onBlur={() => handleFieldBlur('email')}
                placeholder="owner@example.com"
                aria-invalid={Boolean(fieldErrors.email)}
                className={inputCls(fieldErrors.email)}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-[11.5px] font-medium text-rose-400 px-1">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1">
                Password *
              </label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setPassword(nextVal);
                    clearFieldError('password');
                    if (confirmPassword && nextVal === confirmPassword) {
                      clearFieldError('confirmPassword');
                    }
                  }}
                  onBlur={() => handleFieldBlur('password')}
                  placeholder="Minimum 8 characters"
                  aria-invalid={Boolean(fieldErrors.password)}
                  className={`${inputCls(fieldErrors.password)} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-[11.5px] font-medium text-rose-400 px-1">{fieldErrors.password}</p>
              )}

              {password && (
                <div className="mt-2 space-y-1 px-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1 rounded-full transition-colors ${
                          strength.score >= level ? strength.barClass : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8E8E93]">Password strength</span>
                    <span className={`font-semibold ${strength.textClass}`}>{strength.label}</span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5 px-1">
                <label htmlFor="reg-confirm" className="block text-[12px] font-medium text-[#8E8E93]">
                  Confirm Password *
                </label>
                {passwordsMatch && (
                  <span className="text-[11px] font-semibold text-emerald-400">Matches</span>
                )}
                {passwordsMismatch && (
                  <span className="text-[11px] font-semibold text-rose-400">Does not match</span>
                )}
              </div>
              <div className="relative">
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
                  onBlur={() => handleFieldBlur('confirmPassword')}
                  placeholder="Re-enter your password"
                  aria-invalid={Boolean(fieldErrors.confirmPassword || passwordsMismatch)}
                  className={`${inputCls(fieldErrors.confirmPassword || passwordsMismatch)} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-[11.5px] font-medium text-rose-400 px-1">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            {/* Terms & Conditions Box — keeps password intact in memory when visiting /terms */}
            <div
              className={`p-3.5 rounded-2xl border transition ${
                fieldErrors.terms
                  ? 'bg-rose-500/10 border-rose-500/40'
                  : agreedTerms && hasReadTerms
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-[#17171A] border-white/[0.06]'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={agreedTerms}
                  onClick={handleTermsCheckboxClick}
                  className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition cursor-pointer ${
                    agreedTerms
                      ? 'bg-white border-white text-[#0A0A0C]'
                      : 'bg-transparent border-white/25'
                  }`}
                >
                  {agreedTerms && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-xs leading-relaxed text-[#D4D4D8]">
                    I agree to the{' '}
                    <Link
                      to="/terms"
                      onClick={() => {
                        triggerHaptic('light');
                        saveDraftNow();
                      }}
                      className="font-semibold text-[#6EA2F5] hover:underline"
                    >
                      Terms &amp; Conditions
                    </Link>{' '}
                    and{' '}
                    <Link
                      to="/privacy"
                      onClick={() => {
                        triggerHaptic('light');
                        saveDraftNow();
                      }}
                      className="font-semibold text-[#6EA2F5] hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>

                  <div className="mt-1.5">
                    {hasReadTerms ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Terms read — your form details are saved</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={openTermsPage}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#6EA2F5] hover:underline cursor-pointer"
                      >
                        <span>Read Terms &amp; Conditions</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {fieldErrors.terms && (
                <p className="mt-1.5 text-[11.5px] font-medium text-rose-400">{fieldErrors.terms}</p>
              )}
            </div>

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
                className="w-full h-[54px] rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[15px] font-semibold flex items-center justify-center active:scale-[0.985] transition disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <span className="w-4 h-4 rounded-full border-2 border-[#0A0A0C] border-t-transparent animate-spin" />
                ) : (
                  'Create account'
                )}
              </button>

              <p className="text-center text-[12.5px] text-[#8E8E93]">
                Already have an account?{' '}
                <Link
                  to="/login"
                  onClick={() => triggerHaptic('light')}
                  className="font-semibold text-white hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </form>
        </motion.main>
      </div>
    </div>
  );
}
