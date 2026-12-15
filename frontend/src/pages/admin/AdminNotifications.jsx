import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, IndianRupee, ShieldCheck, Wallet } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatRelativeTime } from '../../utils/formatters';

export default function AdminNotifications() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications', { params: { limit: 60 } });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not mark as read'));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update notifications'));
    }
  };

  const iconFor = (type) => {
    if (type === 'earning') return <IndianRupee className="w-4 h-4 text-amber-600 dark:text-yellow-400" />;
    if (type === 'payment') return <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    if (type === 'account') return <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
    return <Bell className="w-4 h-4 text-neutral-500" />;
  };

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
            Notifications
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-neutral-950 dark:bg-yellow-400 text-white dark:text-neutral-950 text-xs font-semibold"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      <div className="flex gap-2">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: `Unread (${unreadCount})` },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-4 h-9 rounded-full text-xs font-semibold transition ${
              filter === f.id
                ? 'bg-yellow-400 text-neutral-950'
                : 'bg-white dark:bg-[#16161C] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No notifications"
          description={filter === 'unread' ? 'You are all caught up.' : 'System and ledger notifications will appear here.'}
        />
      ) : (
        <div className="space-y-2.5">
          {visible.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => !item.isRead && handleMarkRead(item._id)}
              className={`w-full text-left p-4 rounded-2xl border transition flex items-start gap-3 ${
                item.isRead
                  ? 'bg-white dark:bg-[#16161C] border-neutral-200/80 dark:border-neutral-800'
                  : 'bg-yellow-50/70 dark:bg-yellow-400/10 border-yellow-300/70 dark:border-yellow-400/30'
              }`}
            >
              <div className="w-10 h-10 rounded-2xl bg-[#F4F4F6] dark:bg-neutral-800 flex items-center justify-center shrink-0">
                {iconFor(item.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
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
    </div>
  );
}
