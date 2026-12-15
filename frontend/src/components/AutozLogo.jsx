import { useTheme } from '../context/ThemeContext';

export default function AutozLogo({
  variant = 'wordmark', // 'wordmark' | 'icon' | 'symbol'
  forceLightSurface = false,
  size = 36,
  className = '',
}) {
  const { isDark } = useTheme();

  if (variant === 'symbol') {
    return (
      <img
        src="/images/autoz-symbol-transparent.png"
        alt="AUTOZ Auto Rickshaw"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`shrink-0 object-contain select-none ${className}`}
      />
    );
  }

  if (variant === 'icon') {
    return (
      <img
        src="/images/autoz-icon.png"
        alt="AUTOZ"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`shrink-0 object-contain select-none ${className}`}
      />
    );
  }

  const useDarkWordmark = isDark && !forceLightSurface;
  const src = useDarkWordmark ? '/images/autoz-wordmark-dark.png' : '/images/autoz-wordmark.png';

  return (
    <img
      src={src}
      alt="AUTOZ"
      style={{ height: size, width: 'auto' }}
      className={`shrink-0 object-contain select-none ${className}`}
    />
  );
}
