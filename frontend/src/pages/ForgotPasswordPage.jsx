import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Phone } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!identifier.trim()) {
      setErrorMsg('Please enter your registered mobile number or email.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { identifier: identifier.trim() });
      setInfoMsg(res.data?.message || 'Recovery code issued.');
      setStep(2);
      toast.success('Recovery code generated');
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to start password recovery.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (code.trim().length !== 6) {
      setErrorMsg('Please enter the 6-digit recovery code.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/reset-password', {
        identifier: identifier.trim(),
        code: code.trim(),
        newPassword,
        confirmPassword,
      });
      toast.success(res.data?.message || 'Password updated');
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Invalid or expired recovery code.');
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
          to="/login"
          aria-label="Back to login"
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
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="ios-card rounded-[32px] p-6 sm:p-7"
        >
          <div className="flex flex-col items-center text-center mb-6">
            <h1 className="text-[24px] font-bold tracking-[-0.03em] text-neutral-950 dark:text-white">
              Reset Password
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              {step === 1
                ? 'Enter your registered mobile number or email'
                : 'Enter the 6-digit recovery code and your new password'}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {infoMsg}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Mobile Number or Email
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter your mobile number or email"
                    className="ios-input pl-11 pr-4"
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="ios-btn-primary">
                {submitting ? 'Sending Code...' : 'Request Recovery Code'}
              </button>

              <Link to="/login" className="ios-btn-secondary">
                Back to Sign In
              </Link>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  6-Digit Recovery Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit code"
                    className="ios-input pl-11 pr-4 tracking-widest"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="ios-input pl-11 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="ios-input px-4"
                />
              </div>

              <button type="submit" disabled={submitting} className="ios-btn-primary">
                {submitting ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}
        </motion.div>
      </main>
    </div>
  );
}
