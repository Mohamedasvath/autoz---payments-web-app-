import { useCallback, useEffect, useState } from 'react';
import { Activity, Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatRelativeTime } from '../../utils/formatters';

export default function AdminActivity() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/activity', { params: { limit: 100 } });
      setLogs(res.data.logs || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load activity history'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filtered = logs.filter((log) => {
    if (entityFilter !== 'all' && log.entityType !== entityFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      log.summary?.toLowerCase().includes(q) ||
      log.action?.toLowerCase().includes(q) ||
      log.actorId?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
          Activity History
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
          Complete audit trail across owners, earnings, payments, and settings
        </p>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit summaries or actions..."
            className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'user', 'earning', 'payment', 'setting', 'system'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setEntityFilter(type)}
              className={`px-3 h-10 rounded-full text-xs font-semibold capitalize transition ${
                entityFilter === type
                  ? 'bg-yellow-400 text-neutral-950'
                  : 'bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No activity logs found"
          description="Actions performed by the administrator will be recorded here."
        />
      ) : (
        <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800">
          {filtered.map((log) => (
            <div key={log._id} className="p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#F4F4F6] dark:bg-neutral-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Activity className="w-4 h-4 text-amber-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-neutral-950 dark:text-white leading-snug">
                    {log.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-neutral-400">
                    <span className="px-2 py-0.5 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 font-semibold text-neutral-600 dark:text-neutral-300">
                      {log.action}
                    </span>
                    {log.actorId?.name && <span>by {log.actorId.name}</span>}
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-neutral-400 shrink-0">
                {formatRelativeTime(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
