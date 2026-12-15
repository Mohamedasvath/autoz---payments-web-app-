import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

const TERMS_SECTIONS = [
  {
    number: '1',
    title: 'Introduction',
    body: 'These Terms & Conditions govern your use of the AUTOZ web application, designed to help vehicle shop owners record customer payments, view daily collections, and track monthly income.',
  },
  {
    number: '2',
    title: 'Account Registration',
    body: 'You must register using accurate owner details, including your full name, business or shop name, a valid phone number, and password. Only authorized business owners should create and operate accounts.',
  },
  {
    number: '3',
    title: 'Owner Responsibilities',
    body: 'As an account owner, you are responsible for managing entries made under your login and ensuring that your use of AUTOZ complies with applicable local business and recordkeeping practices.',
  },
  {
    number: '4',
    title: 'Customer Information',
    body: 'Customer names and payment details you record inside AUTOZ belong to your shop records. Please ensure you have appropriate permission before storing customer details and enter only necessary information.',
  },
  {
    number: '5',
    title: 'Payment Records',
    body: 'AUTOZ is a manual bookkeeping and payment tracking ledger for Cash, UPI, and Card payments recorded by the owner. AUTOZ does not process, clear, or settle financial transactions directly.',
  },
  {
    number: '6',
    title: 'Data Accuracy',
    body: 'Daily totals, customer history, and monthly calendar summaries are calculated directly from the amounts and dates entered by you. Always verify entries when archiving or updating payment records.',
  },
  {
    number: '7',
    title: 'Account Security',
    body: 'Keep your password confidential and do not share your sign-in session with unauthorized individuals. If you suspect unauthorized account activity, change your password promptly in Settings.',
  },
  {
    number: '8',
    title: 'Service Availability',
    body: 'We aim to keep AUTOZ reliable and accessible, but occasional maintenance, connectivity interruptions, or updates may temporarily affect availability.',
  },
  {
    number: '9',
    title: 'Data Privacy',
    body: 'Your account information and recorded shop payment entries are handled in accordance with our Privacy Policy, which explains what data is stored in MongoDB and how it is isolated per owner.',
  },
  {
    number: '10',
    title: 'Changes to Terms',
    body: 'We may update these Terms & Conditions from time to time as AUTOZ evolves. Continued use of the application after updates indicates acceptance of the revised terms.',
  },
  {
    number: '11',
    title: 'Contact Information',
    body: 'For questions about these Terms & Conditions, contact support@autoz.app or reach out through the support details listed in your account settings.',
  },
];

export default function TermsPage() {
  const navigate = useNavigate();

  const handleBack = () => {
    triggerHaptic('light');
    if (window.history.length > 1) navigate(-1);
    else navigate('/auth');
  };

  const handleAccept = () => {
    triggerHaptic('success');
    try {
      const existing = JSON.parse(sessionStorage.getItem('autoz_reg_draft') || '{}');
      sessionStorage.setItem(
        'autoz_reg_draft',
        JSON.stringify({ ...existing, agreedTerms: true })
      );
    } catch {
      // ignore storage failure
    }
    navigate('/register', { state: { acceptedTerms: true } });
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
            Terms &amp; Conditions
          </h1>

          <div className="w-12" aria-hidden="true" />
        </div>
      </header>

      {/* Scrollable Legal Content */}
      <main className="max-w-2xl w-full mx-auto px-4 py-6 space-y-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="ios-card p-5 sm:p-7 space-y-5"
        >
          <div className="pb-4 border-b border-slate-100 dark:border-white/[0.08]">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
              AUTOZ Terms &amp; Conditions
            </h2>
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mt-1">
              Last Updated: December 11, 2026
            </p>
          </div>

          <div className="space-y-5">
            {TERMS_SECTIONS.map((sec) => (
              <section key={sec.number} className="space-y-1.5">
                <h3 className="text-sm font-bold text-neutral-950 dark:text-white">
                  {sec.number}. {sec.title}
                </h3>
                <p className="text-[13.5px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08] flex flex-col sm:flex-row gap-2.5">
            <button type="button" onClick={handleAccept} className="ios-btn-primary">
              <CheckCircle2 className="w-4 h-4" />
              <span>Accept &amp; Continue</span>
            </button>
            <button type="button" onClick={handleBack} className="ios-btn-secondary">
              Back
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
