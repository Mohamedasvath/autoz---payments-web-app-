import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ compact = false }) {
  const { isDark, toggleTheme } = useTheme();

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className="w-10 h-10 rounded-full flex items-center justify-center bg-black/[0.06] hover:bg-black/[0.1] dark:bg-white/[0.1] dark:hover:bg-white/[0.16] text-neutral-900 dark:text-white border border-black/[0.06] dark:border-white/[0.1] active:scale-95 transition cursor-pointer"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Light mode' : 'Dark mode'}
      >
        {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="w-full flex items-center justify-between px-4 py-2.5 rounded-full bg-[#EAECEF] dark:bg-[#1A1A1D] border border-transparent dark:border-white/[0.08] text-xs font-semibold text-neutral-900 dark:text-white active:scale-[0.99] transition cursor-pointer"
    >
      <span className="flex items-center gap-2.5">
        {isDark ? <Moon className="w-4 h-4 text-[#6EA2F5]" /> : <Sun className="w-4 h-4 text-[#1B4F9C]" />}
        <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
      </span>
      <span
        className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center ${
          isDark ? 'bg-[#1B4F9C] justify-end' : 'bg-neutral-300 justify-start'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  );
}
