import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Eye, EyeOff, Lock, Phone } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { triggerHaptic } from '../utils/haptics';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmed = identifier.trim();
    if (!trimmed) {
      setErrorMsg('Please enter your email or phone number.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    triggerHaptic('medium');
    try {
      const owner = await login({ identifier: trimmed, password, rememberMe });
      triggerHaptic('success');
      toast.success(`Welcome back, ${owner.name}`);
      navigate('/owner', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Invalid email, phone number, or password.');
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
          aria-label="Back to account selection"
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
            <img
              src="/images/autoz-rickshaw-splash.png"
              alt="AUTOZ Auto Rickshaw"
              className="w-28 h-auto object-contain mb-2 drop-shadow-[0_12px_20px_rgba(22,72,216,0.18)] select-none"
            />
            <h1 className="text-[25px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white leading-tight">
              Log In
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              Sign in to your AUTOZ shop account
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

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="owner-login-id"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Email / Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="owner-login-id"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter email or phone number"
                  className="ios-input pl-11 pr-4"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="owner-login-password"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="owner-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="ios-input pl-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={rememberMe}
                onClick={() => {
                  triggerHaptic('light');
                  setRememberMe((prev) => !prev);
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-300"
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
                className="text-xs font-semibold text-[#007AFF] hover:underline"
              >
                Forgot Password?
              </Link>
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
                    <span>Logging in...</span>
                  </>
                ) : (
                  <span>Login</span>
                )}
              </motion.button>

              <Link to="/register" className="ios-btn-secondary">
                Create Account
              </Link>
            </div>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
