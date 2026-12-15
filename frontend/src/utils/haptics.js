export function triggerHaptic(type = 'light') {
  try {
    if (typeof window === 'undefined' || !navigator?.vibrate) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return;

    if (type === 'success') {
      navigator.vibrate([12, 24, 14]);
    } else if (type === 'medium') {
      navigator.vibrate(14);
    } else {
      navigator.vibrate(8);
    }
  } catch {
    // ignore unsupported environments
  }
}
