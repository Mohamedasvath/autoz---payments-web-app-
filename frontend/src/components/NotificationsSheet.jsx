import { Bell, CheckCheck, IndianRupee, ShieldCheck, Wallet } from 'lucide-react';
import ModalSheet from './ModalSheet';
import { formatRelativeTime } from '../utils/formatters';

export default function NotificationsSheet({
  open,
  onClose,
  notifications = [],
  onMarkRead,
  onMarkAllRead,
}) {
  const iconFor = (type) => {
    if (type === 'earning') return <IndianRupee className="w-4 h-4 text-amber-600 dark:text-yellow-400" />;
    if (type === 'payment') return <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    if (type === 'account') return <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
    return <Bell className="w-4 h-4 text-neutral-500" />;
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Notifications"
      subtitle="Real-time updates for earnings, payments, and account activity"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
          {notifications.filter((n) => !n.isRead).length} unread
        </span>
        {notifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-yellow-400 hover:underline"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
          You have no notifications yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => !item.isRead && onMarkRead?.(item._id)}
              className={`w-full text-left p-3.5 rounded-2xl border transition flex items-start gap-3 ${item.isRead
                ? 'bg-neutral-50/70 dark:bg-neutral-900/40 border-neutral-200/60 dark:border-neutral-800/60'
                : 'bg-yellow-50/70 dark:bg-yellow-400/10 border-yellow-300/60 dark:border-yellow-400/30'
                }`}
            >
              <div className="w-9 h-9 rounded-2xl bg-white dark:bg-neutral-800 flex items-center justify-center shrink-0 shadow-2xs">
                {iconFor(item.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                    {item.title}
                  </p>
                  <span className="text-[11px] text-neutral-400 shrink-0">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5 leading-relaxed">
                  {item.message}
                </p>
              </div>
              {!item.isRead && <span className="w-2 h-2 rounded-full bg-yellow-400 mt-1.5 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </ModalSheet>
  );
}
