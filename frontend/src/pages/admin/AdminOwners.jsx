import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Archive,
  ArchiveRestore,
  Car,
  Edit3,
  Eye,
  KeyRound,
  Mail,
  Phone,
  Plus,
  Power,
  Search,
  UserPlus,
  Wallet,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ModalSheet from '../../components/ModalSheet';
import ConfirmDialog from '../../components/ConfirmDialog';
import { AddEarningModal, RecordPaymentModal } from '../../components/AdminActionModals';
import { ListSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import { formatCurrency, formatDateLabel } from '../../utils/formatters';

export default function AdminOwners() {
  const { settings } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const symbol = settings?.currencySymbol || '₹';
  const dateFmt = settings?.dateFormat || 'DD MMM YYYY';

  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive' | 'archived'

  const [editingOwner, setEditingOwner] = useState(null);
  const [detailOwner, setDetailOwner] = useState(null);
  const [detailData, setDetailData] = useState(null);

  const [statusToggleTarget, setStatusToggleTarget] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [resetPwdTarget, setResetPwdTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const [quickEarningOwner, setQuickEarningOwner] = useState(null);
  const [quickPaymentOwner, setQuickPaymentOwner] = useState(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    vehicleNumber: '',
    vehicleModel: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchOwners = useCallback(async () => {
    setLoading(true);
    try {
      const params = { search: search.trim() };
      if (statusFilter === 'archived') {
        params.archived = 'archived';
      } else {
        params.archived = 'active';
        params.status = statusFilter;
      }
      const res = await api.get('/admin/owners', { params });
      setOwners(res.data.owners || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load owners'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => {
    fetchOwners();
  }, [fetchOwners]);

  const openOwnerDetails = useCallback(
    async (ownerId) => {
      try {
        const res = await api.get(`/admin/owners/${ownerId}`);
        setDetailOwner(res.data.owner);
        setDetailData(res.data);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load owner details'));
      }
    },
    [toast]
  );

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      navigate('/admin/owners/create', { replace: true });
      return;
    }
    const oid = searchParams.get('ownerId');
    if (oid) {
      openOwnerDetails(oid);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openOwnerDetails, navigate]);

  const openEditModal = (owner) => {
    setEditingOwner(owner);
    setForm({
      name: owner.name || '',
      phone: owner.phone || '',
      email: owner.email || '',
      vehicleNumber: owner.vehicleNumber || '',
      vehicleModel: owner.vehicleModel || '',
      notes: owner.notes || '',
    });
  };

  const handleEditOwner = async (e) => {
    e.preventDefault();
    if (!editingOwner) return;
    setSaving(true);
    try {
      await api.put(`/admin/owners/${editingOwner._id}`, form);
      toast.success('Owner details updated');
      setEditingOwner(null);
      fetchOwners();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update owner'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusToggleTarget) return;
    setSaving(true);
    try {
      const res = await api.patch(`/admin/owners/${statusToggleTarget._id}/status`);
      toast.success(res.data.message);
      setStatusToggleTarget(null);
      fetchOwners();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status'));
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!archiveTarget) return;
    setSaving(true);
    try {
      const res = await api.patch(`/admin/owners/${archiveTarget._id}/archive`);
      toast.success(res.data.message);
      setArchiveTarget(null);
      fetchOwners();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update archive status'));
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetPwdTarget) return;
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/admin/owners/${resetPwdTarget._id}/reset-password`, { newPassword });
      toast.success(`Password reset for ${resetPwdTarget.name}`);
      setResetPwdTarget(null);
      setNewPassword('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to reset password'));
    } finally {
      setSaving(false);
    }
  };

  const formatCreatedDate = (iso) => {
    if (!iso) return '-';
    return formatDateLabel(String(iso).slice(0, 10), dateFmt);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
            Owner Management
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            View, edit, activate/deactivate, and reset passwords for Auto Owners
          </p>
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={() => navigate('/admin/owners/create')}
          className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-[#FFD600] hover:bg-yellow-300 text-neutral-950 text-xs sm:text-sm font-bold transition"
        >
          <UserPlus className="w-4 h-4 stroke-[2.2]" />
          <span>Add New Owner</span>
        </motion.button>
      </div>

      {/* Search & Status Filters */}
      <div className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search owners by name or mobile number..."
            className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'inactive', label: 'Inactive' },
            { id: 'archived', label: 'Archived' },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-3.5 h-10 rounded-full text-xs font-semibold transition ${
                statusFilter === st.id
                  ? 'bg-[#FFD600] text-neutral-950'
                  : 'bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Owner List / Table */}
      {loading ? (
        <ListSkeleton rows={4} />
      ) : owners.length === 0 ? (
        <EmptyState
          title={statusFilter === 'archived' ? 'No archived owners' : 'No auto owners found'}
          description={
            statusFilter === 'archived'
              ? 'Archived owner records will appear here with their full financial history intact.'
              : 'Add a new Auto Owner account to begin tracking daily earnings and payments.'
          }
          actionLabel={statusFilter === 'archived' ? undefined : 'Add New Owner'}
          onAction={statusFilter === 'archived' ? undefined : () => navigate('/admin/owners/create')}
        />
      ) : (
        <>
          {/* Desktop / Tablet Clean Table */}
          <div className="hidden md:block rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-100 dark:border-neutral-800 bg-[#FAFAFC] dark:bg-neutral-900/50 text-neutral-500 dark:text-neutral-400">
                    <th className="py-3.5 px-4 font-semibold">Owner Name</th>
                    <th className="py-3.5 px-4 font-semibold">Mobile Number</th>
                    <th className="py-3.5 px-4 font-semibold">Email Address</th>
                    <th className="py-3.5 px-4 font-semibold">Account Status</th>
                    <th className="py-3.5 px-4 font-semibold">Created Date</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {owners.map((owner) => (
                    <tr
                      key={owner._id}
                      className="hover:bg-[#FAFAFC] dark:hover:bg-neutral-900/40 transition"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#FFD600] text-neutral-950 flex items-center justify-center font-bold text-xs shrink-0">
                            {owner.name?.charAt(0)?.toUpperCase() || 'A'}
                          </div>
                          <div>
                            <p className="font-semibold text-neutral-950 dark:text-white text-sm">
                              {owner.name}
                            </p>
                            {owner.vehicleNumber && (
                              <p className="text-[11px] text-neutral-400">{owner.vehicleNumber}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-neutral-800 dark:text-neutral-200 tabular-nums">
                        {owner.phone || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-neutral-500 dark:text-neutral-400">
                        {owner.email || '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            owner.isArchived
                              ? 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                              : owner.isActive
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {owner.isArchived ? 'Archived' : owner.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {formatCreatedDate(owner.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openOwnerDetails(owner._id)}
                            className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 flex items-center justify-center hover:bg-yellow-400 hover:text-neutral-950 transition"
                            title="View Owner"
                            aria-label="View Owner"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(owner)}
                            className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 flex items-center justify-center hover:bg-neutral-200 dark:hover:bg-neutral-700 transition"
                            title="Edit Owner"
                            aria-label="Edit Owner"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {!owner.isArchived && (
                            <button
                              type="button"
                              onClick={() => setStatusToggleTarget(owner)}
                              className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                                owner.isActive
                                  ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600'
                                  : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600'
                              }`}
                              title={owner.isActive ? 'Deactivate Owner' : 'Activate Owner'}
                              aria-label={owner.isActive ? 'Deactivate Owner' : 'Activate Owner'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setResetPwdTarget(owner);
                              setNewPassword('');
                            }}
                            className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 flex items-center justify-center hover:bg-neutral-200 dark:hover:bg-neutral-700 transition"
                            title="Reset Password"
                            aria-label="Reset Password"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(owner)}
                            className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center"
                            title={owner.isArchived ? 'Restore Owner' : 'Archive Owner'}
                            aria-label={owner.isArchived ? 'Restore Owner' : 'Archive Owner'}
                          >
                            {owner.isArchived ? (
                              <ArchiveRestore className="w-3.5 h-3.5" />
                            ) : (
                              <Archive className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Clean Cards */}
          <div className="md:hidden space-y-3">
            {owners.map((owner) => {
              const fin = owner.financials || {};
              return (
                <div
                  key={owner._id}
                  className="rounded-3xl bg-white dark:bg-[#16161C] border border-neutral-200/80 dark:border-neutral-800 p-4 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openOwnerDetails(owner._id)}
                      className="text-left min-w-0 flex-1 flex items-start gap-3"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-[#FFD600] text-neutral-950 flex items-center justify-center font-bold text-sm shrink-0">
                        {owner.name?.charAt(0)?.toUpperCase() || 'A'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-neutral-950 dark:text-white truncate">
                            {owner.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              owner.isArchived
                                ? 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                                : owner.isActive
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {owner.isArchived ? 'Archived' : owner.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
                          {owner.phone || '-'}
                        </p>
                        {owner.email && (
                          <p className="text-[11px] text-neutral-400 truncate">{owner.email}</p>
                        )}
                        <p className="text-[11px] text-neutral-400 mt-0.5">
                          Added {formatCreatedDate(owner.createdAt)}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(owner)}
                        className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center"
                        aria-label="Edit Owner"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetPwdTarget(owner);
                          setNewPassword('');
                        }}
                        className="w-8 h-8 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center"
                        aria-label="Reset Password"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      {!owner.isArchived && (
                        <button
                          type="button"
                          onClick={() => setStatusToggleTarget(owner)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            owner.isActive
                              ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600'
                              : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600'
                          }`}
                          aria-label={owner.isActive ? 'Deactivate Owner' : 'Activate Owner'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900/70 text-xs">
                    <div>
                      <p className="text-[10px] text-neutral-400">Earned</p>
                      <p className="font-bold tabular-nums">{formatCurrency(fin.totalEarnings, symbol)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400">Received</p>
                      <p className="font-bold text-emerald-600 tabular-nums">
                        {formatCurrency(fin.totalReceived, symbol)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400">Pending</p>
                      <p className="font-bold text-amber-600 tabular-nums">
                        {formatCurrency(fin.pendingBalance, symbol)}
                      </p>
                    </div>
                  </div>

                  {!owner.isArchived && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuickEarningOwner(owner._id)}
                        className="flex-1 h-9 rounded-full bg-[#FFD600] text-neutral-950 text-xs font-semibold flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Earning
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickPaymentOwner(owner._id)}
                        className="flex-1 h-9 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold flex items-center justify-center gap-1"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        Payment
                      </button>
                      <button
                        type="button"
                        onClick={() => openOwnerDetails(owner._id)}
                        className="px-3.5 h-9 rounded-full bg-[#F4F4F6] dark:bg-neutral-800 text-xs font-semibold"
                      >
                        View
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Edit Owner Modal */}
      <ModalSheet
        open={Boolean(editingOwner)}
        onClose={() => setEditingOwner(null)}
        title="Edit Owner Details"
        subtitle={editingOwner?.name}
      >
        <form onSubmit={handleEditOwner} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
                Email Address (Optional)
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
                Vehicle Number
              </label>
              <input
                type="text"
                value={form.vehicleNumber}
                onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })}
                className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1">
                Auto Model
              </label>
              <input
                type="text"
                value={form.vehicleModel}
                onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full bg-[#FFD600] text-neutral-950 font-bold text-sm disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </ModalSheet>

      {/* View Owner Details Modal */}
      <ModalSheet
        open={Boolean(detailOwner)}
        onClose={() => {
          setDetailOwner(null);
          setDetailData(null);
        }}
        title={detailOwner?.name || 'Owner Details'}
        subtitle={detailOwner?.vehicleNumber || detailOwner?.phone || detailOwner?.email}
        maxWidth="max-w-xl"
      >
        {detailData && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 text-xs text-neutral-500">
              {detailOwner.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> {detailOwner.phone}
                </span>
              )}
              {detailOwner.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> {detailOwner.email}
                </span>
              )}
              {detailOwner.vehicleNumber && (
                <span className="inline-flex items-center gap-1">
                  <Car className="w-3.5 h-3.5" /> {detailOwner.vehicleNumber}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900">
                <p className="text-[11px] text-neutral-400">Earned</p>
                <p className="text-sm font-bold tabular-nums">
                  {formatCurrency(detailData.financials?.totalEarnings, symbol)}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-500/10">
                <p className="text-[11px] text-emerald-600">Received</p>
                <p className="text-sm font-bold text-emerald-600 tabular-nums">
                  {formatCurrency(detailData.financials?.totalReceived, symbol)}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-yellow-400/20">
                <p className="text-[11px] text-amber-800 dark:text-yellow-300">Pending</p>
                <p className="text-sm font-bold tabular-nums">
                  {formatCurrency(detailData.financials?.pendingBalance, symbol)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                Recent Earnings
              </h4>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-40 overflow-y-auto">
                {(detailData.earnings || []).length === 0 ? (
                  <p className="text-xs text-neutral-400 py-2">No earnings recorded yet.</p>
                ) : (
                  detailData.earnings.map((e) => (
                    <div key={e._id} className="py-2 flex justify-between text-xs">
                      <span>
                        {formatDateLabel(e.dateString, dateFmt)} · {e.description || 'Daily earning'}
                      </span>
                      <span className="font-bold tabular-nums">{formatCurrency(e.amount, symbol)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                Recent Payments
              </h4>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-40 overflow-y-auto">
                {(detailData.payments || []).length === 0 ? (
                  <p className="text-xs text-neutral-400 py-2">No payments recorded yet.</p>
                ) : (
                  detailData.payments.map((p) => (
                    <div key={p._id} className="py-2 flex justify-between text-xs">
                      <span>
                        {formatDateLabel(p.dateString, dateFmt)} · {p.method}
                      </span>
                      <span className="font-bold text-emerald-600 tabular-nums">
                        {formatCurrency(p.amount, symbol)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Reset Owner Password Modal */}
      <ModalSheet
        open={Boolean(resetPwdTarget)}
        onClose={() => {
          setResetPwdTarget(null);
          setNewPassword('');
        }}
        title="Reset Owner Password"
        subtitle={resetPwdTarget?.name}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 8 characters)"
            className="w-full h-11 px-3.5 rounded-2xl bg-[#F7F7F9] dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full h-11 rounded-full bg-[#FFD600] text-neutral-950 font-bold text-sm"
          >
            {saving ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={Boolean(statusToggleTarget)}
        onClose={() => setStatusToggleTarget(null)}
        onConfirm={handleToggleStatus}
        loading={saving}
        title={statusToggleTarget?.isActive ? 'Deactivate Owner' : 'Activate Owner'}
        message={`Are you sure you want to ${
          statusToggleTarget?.isActive ? 'deactivate' : 'activate'
        } ${statusToggleTarget?.name}? Financial history will remain preserved.`}
        confirmLabel={statusToggleTarget?.isActive ? 'Deactivate' : 'Activate'}
        danger={Boolean(statusToggleTarget?.isActive)}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveToggle}
        loading={saving}
        title={archiveTarget?.isArchived ? 'Restore Owner' : 'Archive Owner'}
        message={
          archiveTarget?.isArchived
            ? `Restore ${archiveTarget?.name} back to active fleet records?`
            : `Archive ${archiveTarget?.name}? Their earnings and payment history will be preserved.`
        }
        confirmLabel={archiveTarget?.isArchived ? 'Restore' : 'Archive'}
      />

      <AddEarningModal
        open={Boolean(quickEarningOwner)}
        onClose={() => setQuickEarningOwner(null)}
        owners={owners}
        defaultOwnerId={quickEarningOwner || ''}
        onSaved={fetchOwners}
      />
      <RecordPaymentModal
        open={Boolean(quickPaymentOwner)}
        onClose={() => setQuickPaymentOwner(null)}
        owners={owners}
        defaultOwnerId={quickPaymentOwner || ''}
        onSaved={fetchOwners}
      />
    </div>
  );
}
