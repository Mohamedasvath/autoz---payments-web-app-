import { useId } from 'react';

export default function AutozLogo({
  variant = 'wordmark', // 'wordmark' | 'icon' | 'symbol'
  size = 34,
  textClassName = '',
  className = '',
  onDarkSurface = false,
}) {
  const uid = useId().replace(/:/g, '');
  const symId = `az-sym-${uid}`;

  if (variant === 'symbol') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        fill="none"
        role="img"
        aria-label="AUTOZ Auto-Rickshaw Emblem"
        className={`shrink-0 select-none ${className}`}
      >
        <defs>
          <linearGradient id={symId} x1="100" y1="120" x2="416" y2="396" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0A2472" />
            <stop offset="52%" stopColor="#007AFF" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill={`url(#${symId})`}
          d="M150 144 C205 124 300 124 358 138 C384 144 398 164 402 198 L412 310 C414 322 418 328 408 334 C394 304 354 306 344 338 C294 352 222 362 184 348 C176 318 148 298 118 296 C112 272 112 246 116 232 C122 204 132 174 142 156 C145 149 147 146 150 144 Z M158 166 L131 216 C128 221 130 226 136 226 L210 226 C216 226 220 223 221 218 L229 166 C230 160 226 156 220 156 L178 156 C169 156 162 159 158 166 Z M244 166 L236 328 C258 328 282 324 292 318 L292 164 Z M308 166 L306 248 L354 248 L350 198 C348 176 336 168 310 166 Z M146 260 A14 14 0 1 0 146 288 A14 14 0 1 0 146 260 Z"
        />
        <path
          fill={`url(#${symId})`}
          d="M102 328 C114 302 158 302 178 332 C182 338 176 344 170 340 C150 324 126 324 112 336 C106 340 99 334 102 328 Z"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill={`url(#${symId})`}
          d="M136 332 A32 32 0 1 1 135.9 332 Z M136 350 A14 14 0 1 0 136.1 350 Z"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill={`url(#${symId})`}
          d="M376 320 A28 28 0 1 1 375.9 320 Z M376 336 A12 12 0 1 0 376.1 336 Z"
        />
      </svg>
    );
  }

  const iconEl = (
    <img
      src="/images/autoz-brand-icon.jpg"
      alt="AUTOZ"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-[26%] object-cover shadow-[0_6px_16px_rgba(0,122,255,0.22)] ring-1 ring-black/[0.06] dark:ring-white/15 shrink-0 select-none ${
        variant === 'icon' ? className : ''
      }`}
    />
  );

  if (variant === 'icon') {
    return iconEl;
  }

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      {iconEl}
      <span
        className={`font-black tracking-[-0.03em] leading-none ${
          onDarkSurface ? 'text-white' : 'text-[#0F1D42] dark:text-white'
        } ${textClassName || 'text-[17px]'}`}
      >
        AUTOZ
      </span>
    </div>
  );
}
