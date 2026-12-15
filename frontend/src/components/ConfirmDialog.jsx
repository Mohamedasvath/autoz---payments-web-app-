import ModalSheet from './ModalSheet';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  loading = false,
}) {
  return (
    <ModalSheet open={open} onClose={onClose} title={title} maxWidth="max-w-sm">
      <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mb-6">{message}</p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="flex-1 h-11 rounded-2xl border border-neutral-200 dark:border-neutral-700 text-sm font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`flex-1 h-11 rounded-2xl text-sm font-semibold transition active:scale-[0.98] disabled:opacity-60 ${danger
            ? 'bg-rose-600 text-white hover:bg-rose-700'
            : 'bg-yellow-400 text-neutral-950 hover:bg-yellow-300'
            }`}
        >
          {loading ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </ModalSheet>
  );
}
