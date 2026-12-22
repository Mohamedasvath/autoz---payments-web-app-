export default function AutozLogo({
  variant = 'wordmark', // 'wordmark' | 'icon' | 'symbol'
  size = 34,
  textClassName = '',
  className = '',
  onDarkSurface = false,
}) {
  const symbolFill = onDarkSurface ? '#FFFFFF' : '#164A94';
  const cutoutFill = onDarkSurface ? '#164A94' : '#FFFFFF';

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
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill={symbolFill}
          d="M150 144 C205 124 300 124 358 138 C384 144 398 164 402 198 L412 310 C414 322 418 328 408 334 C394 304 354 306 344 338 C294 352 222 362 184 348 C176 318 148 298 118 296 C112 272 112 246 116 232 C122 204 132 174 142 156 C145 149 147 146 150 144 Z M158 166 L131 216 C128 221 130 226 136 226 L210 226 C216 226 220 223 221 218 L229 166 C230 160 226 156 220 156 L178 156 C169 156 162 159 158 166 Z M244 166 L236 328 C258 328 282 324 292 318 L292 164 Z M308 166 L306 248 L354 248 L350 198 C348 176 336 168 310 166 Z"
        />
        {/* Signature Burnt-Orange Headlight Accent */}
        <circle cx="146" cy="274" r="15" fill="#E85D2A" />
        {/* Front Mudguard */}
        <path
          fill={symbolFill}
          d="M102 328 C114 302 158 302 178 332 C182 338 176 344 170 340 C150 324 126 324 112 336 C106 340 99 334 102 328 Z"
        />
        {/* Front Wheel */}
        <circle cx="136" cy="364" r="32" fill={symbolFill} />
        <circle cx="136" cy="364" r="13" fill={cutoutFill} />
        {/* Rear Wheel */}
        <circle cx="376" cy="348" r="28" fill={symbolFill} />
        <circle cx="376" cy="348" r="11" fill={cutoutFill} />
      </svg>
    );
  }

  const iconEl = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      role="img"
      aria-label="AUTOZ Icon"
      className={`shrink-0 select-none ${variant === 'icon' ? className : ''}`}
    >
      {/* Matte Cobalt Graphic Tile with Bold Ink Border */}
      <rect x="16" y="16" width="480" height="480" rx="124" fill="#164A94" stroke="#0A0A0C" strokeWidth="18" />

      {/* Crisp White Auto-Rickshaw Silhouette */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill="#FFFFFF"
        d="M150 144 C205 124 300 124 358 138 C384 144 398 164 402 198 L412 310 C414 322 418 328 408 334 C394 304 354 306 344 338 C294 352 222 362 184 348 C176 318 148 298 118 296 C112 272 112 246 116 232 C122 204 132 174 142 156 C145 149 147 146 150 144 Z M158 166 L131 216 C128 221 130 226 136 226 L210 226 C216 226 220 223 221 218 L229 166 C230 160 226 156 220 156 L178 156 C169 156 162 159 158 166 Z M244 166 L236 328 C258 328 282 324 292 318 L292 164 Z M308 166 L306 248 L354 248 L350 198 C348 176 336 168 310 166 Z"
      />
      {/* Headlight Burnt-Orange Accent */}
      <circle cx="146" cy="274" r="15" fill="#E85D2A" />
      {/* Front Mudguard */}
      <path
        fill="#FFFFFF"
        d="M102 328 C114 302 158 302 178 332 C182 338 176 344 170 340 C150 324 126 324 112 336 C106 340 99 334 102 328 Z"
      />
      {/* Wheels */}
      <circle cx="136" cy="364" r="32" fill="#FFFFFF" />
      <circle cx="136" cy="364" r="13" fill="#0A0A0C" />
      <circle cx="376" cy="348" r="28" fill="#FFFFFF" />
      <circle cx="376" cy="348" r="11" fill="#0A0A0C" />
    </svg>
  );

  if (variant === 'icon') {
    return iconEl;
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {iconEl}
      <span
        className={`font-display font-extrabold uppercase tracking-[0.02em] leading-none ${
          onDarkSurface ? 'text-white' : 'text-[#0A0A0C] dark:text-white'
        } ${textClassName || 'text-[22px]'}`}
      >
        AUTOZ
      </span>
    </div>
  );
}
