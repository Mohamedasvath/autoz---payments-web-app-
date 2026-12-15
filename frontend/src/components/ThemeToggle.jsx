import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ compact = false }) {
  const { isDark, toggleTheme } = useTheme();

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className="w-10 h-10 rounded-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-800/90 text-neutral-700 dark:text-yellow-400 border border-neutral-200/70 dark:border-neutral-700/70 active:scale-95 transition"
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
      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200/70 dark:border-neutral-700/60 text-sm font-medium text-neutral-800 dark:text-neutral-200 active:scale-[0.99] transition"
    >
      <span className="flex items-center gap-2.5">
        {isDark ? <Moon className="w-4 h-4 text-yellow-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
        <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
      </span>
      <span
        className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center ${
          isDark ? 'bg-yellow-400 justify-end' : 'bg-neutral-300 justify-start'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  );
}
