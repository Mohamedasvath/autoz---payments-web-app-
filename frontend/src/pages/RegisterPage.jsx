import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Building2, Check, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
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

  const initialDraft = loadDraft();
  const [name, setName] = useState(initialDraft.name || '');
  const [shopName, setShopName] = useState(initialDraft.shopName || '');
  const [email, setEmail] = useState(initialDraft.email || '');
  const [phone, setPhone] = useState(initialDraft.phone || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(
    Boolean(location.state?.acceptedTerms || initialDraft.agreedTerms)
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (location.state?.acceptedTerms) {
      setAgreedTerms(true);
    }
  }, [location.state]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        'autoz_reg_draft',
        JSON.stringify({ name, shopName, email, phone, agreedTerms })
      );
    } catch {
      // ignore
    }
  }, [name, shopName, email, phone, agreedTerms]);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedShop = shopName.trim();
    const digits = normalizeIndianDigits(phone);
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your owner full name (at least 2 characters).');
      return;
    }
    if (!trimmedShop) {
      setErrorMsg('Please enter your business or shop name.');
      return;
    }
    if (trimmedEmail && !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setErrorMsg('Please enter a valid 10-digit Indian phone number.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }
    if (!agreedTerms) {
      setErrorMsg('Please agree to the Terms & Conditions and Privacy Policy to continue.');
      return;
    }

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
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col ios-sky-wash relative overflow-hidden pt-safe pb-safe">
      <header className="relative z-10 max-w-md w-full mx-auto px-5 pt-4 sm:pt-6 flex items-center justify-between">
        <Link
          to="/auth"
          aria-label="Back to account options"
          onClick={() => triggerHaptic('light')}
          className="w-10 h-10 rounded-full bg-white/85 dark:bg-[#192033]/90 backdrop-blur-md shadow-xs flex items-center justify-center text-neutral-900 dark:text-white active:scale-95 transition"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </Link>

        <div className="inline-flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-white dark:bg-[#192033] shadow-xs flex items-center justify-center p-1">
            <img src="/images/autoz-icon.png" alt="AUTOZ" className="w-full h-full object-contain" />
          </div>
          <span className="text-base font-black tracking-[-0.03em] text-neutral-950 dark:text-white">
            AUTOZ
          </span>
        </div>

        <ThemeToggle compact />
      </header>

      <main className="relative z-10 max-w-md w-full mx-auto px-5 my-auto py-4">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="ios-card rounded-[30px] p-6 sm:p-7"
        >
          <div className="flex flex-col items-center text-center mb-5">
            <h1 className="text-[24px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white">
              Create Your Account
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              Set up your shop owner profile
            </p>
          </div>

          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs sm:text-sm font-medium text-rose-700 dark:text-rose-300"
            >
              {errorMsg}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Owner Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="ios-input pl-11 pr-4"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-shop-name"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Business / Shop Name *
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-shop-name"
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Sri Murugan Auto Works"
                  className="ios-input pl-11 pr-4"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="ios-input pl-11 pr-4"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Phone Number *
              </label>
              <div className="flex items-center rounded-2xl bg-[#EEF2F9] dark:bg-[#1C2233] focus-within:ring-2 focus-within:ring-[#007AFF]/30 transition overflow-hidden">
                <span className="inline-flex items-center gap-1.5 pl-3.5 pr-3 h-12 text-xs font-bold text-neutral-700 dark:text-neutral-300 border-r border-slate-300/60 dark:border-neutral-700/70 shrink-0">
                  <Phone className="w-3.5 h-3.5 text-neutral-400" />
                  +91
                </span>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  maxLength={14}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full h-12 px-3.5 bg-transparent text-[15px] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none"
                />
              </div>
            </div>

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
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="ios-input pl-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {password && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 rounded-full transition-colors ${
                          strength.score >= level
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

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="ios-input pl-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Required Terms & Privacy Checkbox */}
            <div className="pt-1">
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={agreedTerms}
                  onClick={() => {
                    triggerHaptic('light');
                    setAgreedTerms((prev) => !prev);
                  }}
                  className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition ${
                    agreedTerms
                      ? 'bg-[#007AFF] border-[#007AFF] text-white'
                      : 'bg-white dark:bg-[#1C2233] border-slate-300 dark:border-neutral-700'
                  }`}
                >
                  {agreedTerms && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </button>
                <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                  I agree to the{' '}
                  <Link to="/terms" className="font-semibold text-[#007AFF] hover:underline">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="font-semibold text-[#007AFF] hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <motion.button
                whileTap={{ scale: 0.985 }}
                type="submit"
                disabled={submitting}
                className="ios-btn-primary"
              >
                {submitting ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <span>Create Account</span>
                )}
              </motion.button>

              <Link to="/login" className="ios-btn-secondary">
                Already have an account? Log In
              </Link>
            </div>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
