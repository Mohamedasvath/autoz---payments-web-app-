export default function EmptyState({
  title = 'Nothing here yet',
  description = 'Records will appear here once added.',
  actionLabel,
  onAction,
  illustration = '/images/autoz-rickshaw-splash.png',
}) {
  return (
    <div className="ios-card flex flex-col items-center justify-center text-center py-10 px-6">
      <img
        src={illustration}
        alt="AUTOZ Auto Rickshaw"
        className="w-24 h-20 object-contain mb-3 opacity-95 drop-shadow-xs select-none"
      />
      <h3 className="text-base font-semibold text-neutral-950 dark:text-white">{title}</h3>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-5 h-10 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-sm font-semibold active:scale-95 transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
