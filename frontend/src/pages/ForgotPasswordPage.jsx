import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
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
    <div className="min-h-[100dvh] w-full bg-[#0A0A0C] flex justify-center overflow-x-hidden">
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col bg-[#0A0A0C]">
        {/* Cobalt Blue Header */}
        <section className="relative bg-[#164A94] rounded-b-[34px] px-6 pt-safe pb-8">
          <div className="pt-4 sm:pt-5 flex items-center justify-between">
            <Link
              to="/login"
              aria-label="Back to login"
              className="w-10 h-10 rounded-full bg-black/20 hover:bg-black/30 text-white flex items-center justify-center active:scale-95 transition"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </Link>
            <span className="font-display text-[19px] font-bold tracking-wide text-white uppercase">
              AUTOZ
            </span>
            <div className="w-10" aria-hidden="true" />
          </div>

          <h1 className="mt-5 font-display font-extrabold uppercase text-[44px] sm:text-[50px] leading-[0.9] text-white">
            RESET
            <br />
            PASSWORD.
          </h1>
          <p className="mt-2.5 text-[13px] text-white/85">
            {step === 1
              ? 'Enter your registered mobile number or email to get a recovery code.'
              : 'Enter the 6-digit code and choose a new password.'}
          </p>
        </section>

        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex-1 px-6 pt-6 pb-8 pb-safe space-y-4"
        >
          {errorMsg && (
            <div
              role="alert"
              className="px-4 py-3 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-xs font-medium text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="px-4 py-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 text-xs font-medium text-emerald-300">
              {infoMsg}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1">
                  Mobile Number or Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your mobile number or email"
                  className="w-full h-[52px] px-4 rounded-2xl bg-[#17171A] border border-white/[0.06] focus:border-white/30 text-[15px] text-white placeholder:text-[#636366] focus:outline-none transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-[54px] rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[15px] font-semibold active:scale-[0.985] transition disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Sending Code...' : 'Request Recovery Code'}
              </button>

              <Link
                to="/login"
                className="w-full h-[54px] rounded-full bg-[#17171A] hover:bg-[#222226] border border-white/[0.08] text-white text-[15px] font-medium flex items-center justify-center transition"
              >
                Back to Sign in
              </Link>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1">
                  6-Digit Recovery Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit code"
                  className="w-full h-[52px] px-4 rounded-2xl bg-[#17171A] border border-white/[0.06] focus:border-white/30 text-[15px] text-white placeholder:text-[#636366] tracking-widest focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full h-[52px] pl-4 pr-12 rounded-2xl bg-[#17171A] border border-white/[0.06] focus:border-white/30 text-[15px] text-white placeholder:text-[#636366] focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#8E8E93] mb-1.5 px-1">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full h-[52px] px-4 rounded-2xl bg-[#17171A] border border-white/[0.06] focus:border-white/30 text-[15px] text-white placeholder:text-[#636366] focus:outline-none transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-[54px] rounded-full bg-white hover:bg-neutral-100 text-[#0A0A0C] text-[15px] font-semibold active:scale-[0.985] transition disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}
        </motion.main>
      </div>
    </div>
  );
}
