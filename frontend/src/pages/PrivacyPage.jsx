import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

const PRIVACY_SECTIONS = [
  {
    title: '1. Information AUTOZ Collects',
    body: 'AUTOZ collects only the information you provide when creating your owner account, updating your shop profile, and manually logging customer payment entries.',
  },
  {
    title: '2. Owner Account Information',
    body: 'When you sign up, we store your full name, phone number, optional email address, and account status/timestamps so you can sign in and personalize your dashboard.',
  },
  {
    title: '3. Business Information',
    body: 'We store your shop or business name and optional vehicle details so your records clearly reflect your business identity.',
  },
  {
    title: '4. Customer Names & Payment Records',
    body: 'Each payment entry stores the customer name, amount, payment type (Cash, UPI, or Card), and payment date that you submit, allowing AUTOZ to display daily collections, customer history, and monthly calendar summaries.',
  },
  {
    title: '5. How Data Is Stored (MongoDB Usage)',
    body: 'Your profile, customer payment records, activity history, and notifications are stored in separate MongoDB collections linked directly to your unique owner account ID.',
  },
  {
    title: '6. Data Security Practices',
    body: 'Account passwords are hashed using bcrypt before saving to MongoDB and are never returned to the client. Authenticated sessions use signed JSON Web Tokens (JWT) and cookies, and backend queries filter strictly by your verified owner ID so other accounts cannot view your records.',
  },
  {
    title: '7. Data Access & Deletion Requests',
    body: 'You can inspect, edit, or archive your payment records and update your personal details directly inside the app. To request permanent account or data removal, contact our support team using the contact details below.',
  },
  {
    title: '8. Contact Information',
    body: 'For privacy questions or data requests, email support@autoz.app or refer to the contact details in Settings.',
  },
];

export default function PrivacyPage() {
  const navigate = useNavigate();

  const handleBack = () => {
    triggerHaptic('light');
    if (window.history.length > 1) navigate(-1);
    else navigate('/auth');
  };

  return (
    <div className="min-h-screen ios-page-mist flex flex-col pt-safe pb-safe">
      {/* iOS Sticky Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#131724]/90 backdrop-blur-2xl border-b border-slate-200/70 dark:border-white/[0.08]">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#007AFF] active:opacity-70 transition"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
            <span>Back</span>
          </button>

          <h1 className="text-sm sm:text-base font-semibold text-neutral-950 dark:text-white truncate">
            Privacy Policy
          </h1>

          <div className="w-12" aria-hidden="true" />
        </div>
      </header>

      <main className="max-w-2xl w-full mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="ios-card p-5 sm:p-7 space-y-5"
        >
          <div className="pb-4 border-b border-slate-100 dark:border-white/[0.08]">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
              AUTOZ Privacy Policy
            </h2>
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mt-1">
              Last Updated: December 11, 2026
            </p>
          </div>

          <div className="space-y-5">
            {PRIVACY_SECTIONS.map((sec) => (
              <section key={sec.title} className="space-y-1.5">
                <h3 className="text-sm font-bold text-neutral-950 dark:text-white">{sec.title}</h3>
                <p className="text-[13.5px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08]">
            <button type="button" onClick={handleBack} className="ios-btn-secondary">
              Back
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
