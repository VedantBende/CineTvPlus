import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import PageSkeleton from '../components/ui/PageSkeleton';
import { LiquidGlassPill } from '../components/ui/LiquidTabs';
import useLiquidPill from '../hooks/useLiquidPill';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const TMDB_IMG = 'https://image.tmdb.org/t/p';

// Relative time helper
const timeAgo = (date) => {
  if (!date) return 'Never';
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

// Access timer helper
const getAccessRemaining = (expiresAt, isPermanent) => {
  if (isPermanent) return { text: 'Permanent', type: 'permanent' };
  if (!expiresAt) return { text: '-', type: 'none' };
  
  const now = new Date();
  const expiry = new Date(expiresAt);
  
  if (expiry < now) return { text: 'Expired', type: 'expired' };
  
  const diffTime = expiry.getTime() - now.getTime();
  const totalMinutes = Math.floor(diffTime / (1000 * 60));
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  
  if (totalDays > 0) {
    const remainingHours = totalHours % 24;
    return { text: `${totalDays}d ${remainingHours}h Left`, type: 'normal' };
  } else {
    const remainingMinutes = totalMinutes % 60;
    return { text: `${totalHours}h ${remainingMinutes}m Left`, type: 'warning' };
  }
};

const DURATION_OPTIONS = [
  { label: '12 Hours', value: '12h' },
  { label: '24 Hours', value: '24h' },
  { label: '3 Days', value: '3d' },
  { label: '7 Days', value: '7d' },
  { label: '15 Days', value: '15d' },
  { label: '30 Days', value: '30d' },
  { label: '3 Months', value: '3m' },
  { label: '6 Months', value: '6m' },
  { label: '1 Year', value: '1y' },
  { label: 'Permanent', value: 'permanent' }
];

// Custom Dropdown Component
const CustomDropdown = ({ value, onChange, options, className = "", buttonClassName = "" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value) || options[0];

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        className={buttonClassName || "w-full btn-liquid-glass text-xs font-mono font-medium rounded-full focus:border-terracotta flex items-center justify-between py-1.5 px-3 outline-none cursor-pointer"}
      >
        <span>{selectedOption.label}</span>
        <svg className={`w-3.5 h-3.5 ml-2 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-[140px] bg-paper dark:bg-charcoal border border-ink/15 dark:border-white/15 rounded-2xl p-1 shadow-xl max-h-60 overflow-y-auto no-scrollbar">
          {options.map((opt) => (
            <div
              key={opt.value}
              onClick={(e) => {
                e.stopPropagation();
                onChange(opt.value);
                setIsOpen(false);
              }}
              className={`px-3 py-2 rounded-full font-mono text-xs cursor-pointer hover:bg-bone dark:hover:bg-obsidian transition-colors ${value === opt.value ? 'bg-terracotta/12 text-terracotta font-bold' : 'text-ink/80 dark:text-white/80'}`}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Icons
const SearchIcon = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>;
const CheckIcon = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>;
const XIcon = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>;
const AlertIcon = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>;
const UsersIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>;
const UserCheckIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>;
const ClockIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const ShieldExclamationIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>;
const CloseIcon = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>;

export default function AdminPage() {
  const { getToken } = useAuth();
  const { isSignedIn } = useUser();
  const mongoUser = useAuthStore(state => state.user);
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const { containerRef: statusTrackRef, setItemRef: setStatusRef, pillState: statusPill } = useLiquidPill(statusFilter);
  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState('permanent');
  const [toast, setToast] = useState(null);
  const [userActivity, setUserActivity] = useState(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const activityAbortRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (activityAbortRef.current) activityAbortRef.current.abort();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const res = await axios.get(`${API_URL}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data.users);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    if (!isSignedIn) {
      navigate('/login');
      return;
    }
    if (mongoUser) {
      if (mongoUser.role !== 'admin') {
        navigate('/');
        return;
      }
      fetchUsers();
    }
  }, [isSignedIn, mongoUser, navigate, fetchUsers]);

  const fetchActivity = useCallback(async (userId) => {
    if (activityAbortRef.current) {
      activityAbortRef.current.abort();
    }
    const controller = new AbortController();
    activityAbortRef.current = controller;

    try {
      setActivityLoading(true);
      setUserActivity(null);
      const token = await getToken();
      const res = await axios.get(`${API_URL}/admin/users/${userId}/activity`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setUserActivity(res.data);
      }
    } catch (err) {
      if (!axios.isCancel(err) && !controller.signal.aborted) {
        console.error('Failed to fetch user activity:', err);
        setUserActivity({ error: true });
      }
    } finally {
      if (!controller.signal.aborted) {
        setActivityLoading(false);
      }
    }
  }, [getToken]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  };

  const executeStatusChange = async () => {
    if (!confirmModal) return;
    const { userId, action } = confirmModal;

    try {
      setConfirmModal(null);
      const token = await getToken();
      const res = await axios.patch(
        `${API_URL}/admin/users/${userId}/${action}`,
        {
          accessDuration: action === 'approve' || action === 'extend' ? selectedDuration : undefined,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      await fetchUsers();

      const successMessages = {
        approve: 'User approved successfully',
        extend: 'User access modified',
        reject: 'User request rejected',
        revoke: 'User access revoked',
      };
      const toastTypes = {
        approve: 'success',
        extend: 'success',
        reject: 'error',
        revoke: 'warning',
      };

      showToast(successMessages[action], toastTypes[action]);

      // Replace drawer user with authoritative server response (syncs expiresAt/isPermanent/accessDuration)
      if (selectedUser && selectedUser._id === userId) {
        if (res.data?.user) {
          setSelectedUser(res.data.user);
        }
        if (action === 'extend') {
          fetchActivity(userId);
        }
      }
    } catch (err) {
      console.error(err);
      showToast(err.response?.data?.error || `Failed to ${action} user`, 'error');
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    try {
      const token = await getToken();
      await axios.delete(`${API_URL}/admin/users/${selectedUser._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast('User deleted successfully', 'success');
      setShowDeleteModal(false);
      setSelectedUser(null);
      setDeleteConfirmationText('');
      fetchUsers();
    } catch (err) {
      console.error(err);
      showToast(err.response?.data?.error || 'Failed to delete user', 'error');
    }
  };

  // Derived State
  const stats = useMemo(() => {
    return {
      total: users.length,
      approved: users.filter(u => u.status === 'approved').length,
      pending: users.filter(u => u.status === 'pending').length,
      revokedRejected: users.filter(u => ['revoked', 'rejected'].includes(u.status)).length
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesSearch = (u.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             u.email.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesFilter = statusFilter === 'all' || u.status === statusFilter;
      return matchesSearch && matchesFilter;
    });
  }, [users, searchQuery, statusFilter]);

  if (loading && users.length === 0) return <PageSkeleton type="admin" />;
  if (error) return <div className="min-h-screen py-12 bg-bone dark:bg-obsidian text-ink dark:text-paper text-center font-mono text-sm">{error}</div>;

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian py-5 sm:py-7 lg:py-8 font-sans transition-colors duration-200">
      {/* --- TOAST NOTIFICATION --- */}
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto z-50 sm:max-w-xs bg-ink dark:bg-paper text-paper dark:text-ink border border-white/15 dark:border-ink/15 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-mono font-semibold animate-card">
          <span className={`w-2 h-2 rounded-full shrink-0 ${toast.type === 'success' ? 'bg-emerald-400' : toast.type === 'warning' ? 'bg-ochre' : 'bg-terracotta'}`} />
          <span>{toast.message}</span>
        </div>
      )}

      <div className="container-custom max-w-6xl space-y-6">
        <div>
          <p className="font-cursive text-2xl text-terracotta dark:text-[#E56347] leading-none mb-1">Platform Governance</p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-ink dark:text-paper">
            Admin Dashboard
          </h1>
          <p className="font-serif italic text-sm sm:text-base text-ink/65 dark:text-white/60 mt-1">
            Monitor network activity and manage user access.
          </p>
        </div>

        {/* --- STATS CARDS --- */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/50 dark:text-white/50">Total Users</p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-ink dark:text-paper mt-1">{stats.total}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 text-ink/70 dark:text-white/70 shrink-0"><UsersIcon /></div>
          </div>
          <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sage dark:text-emerald-400">Approved</p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-sage dark:text-emerald-400 mt-1">{stats.approved}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-sage/12 border border-sage/25 text-sage dark:text-emerald-400 shrink-0"><UserCheckIcon /></div>
          </div>
          <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ochre">Pending</p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-ochre mt-1">{stats.pending}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-ochre/12 border border-ochre/25 text-ochre shrink-0"><ClockIcon /></div>
          </div>
          <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-terracotta dark:text-[#E56347]">Revoked / Rejected</p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-terracotta dark:text-[#E56347] mt-1">{stats.revokedRejected}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-terracotta/12 border border-terracotta/25 text-terracotta shrink-0"><ShieldExclamationIcon /></div>
          </div>
        </div>

        {/* --- SEARCH & FILTERS --- */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-3 bg-paper dark:bg-charcoal p-4 rounded-2xl border border-ink/10 dark:border-white/10">
          <div className="relative w-full md:w-80">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink/45 dark:text-white/45">
              <SearchIcon />
            </div>
            <input
              type="text"
              className="w-full bg-bone dark:bg-obsidian border border-ink/15 dark:border-white/15 text-ink dark:text-paper text-sm rounded-xl focus:border-terracotta block pl-10 p-2.5"
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-stretch gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={fetchUsers}
              className={`flex items-center justify-center px-3 rounded-full btn-liquid-glass shrink-0 cursor-pointer ${loading ? 'text-terracotta dark:text-[#E56347]' : ''}`}
              title="Refresh users list"
            >
              <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </button>
            <div
              ref={statusTrackRef}
              className="flex items-center gap-1 liquid-glass-track p-1 rounded-full overflow-x-auto w-full md:w-auto no-scrollbar"
            >
              <LiquidGlassPill pillState={statusPill} className="rounded-full" />
              {['all', 'pending', 'approved', 'revoked', 'rejected'].map(filter => (
              <button
                key={filter}
                ref={setStatusRef(filter)}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`relative z-10 h-8 px-3 font-mono text-xs font-semibold rounded-full capitalize transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                  statusFilter === filter
                    ? 'text-paper dark:text-white'
                    : 'text-ink/65 dark:text-white/65 hover:text-ink dark:hover:text-white'
                }`}
              >
                {filter}
              </button>
            ))}
            </div>
          </div>
        </div>

        {/* --- USERS TABLE --- */}
        <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 rounded-2xl overflow-hidden min-h-[360px]">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-ink/85 dark:text-paper/85">
              <thead className="bg-bone/70 dark:bg-obsidian/70 border-b border-ink/10 dark:border-white/10 text-ink/55 dark:text-white/55 font-mono text-[10px] uppercase tracking-[0.16em]">
                <tr>
                  <th className="px-5 py-4 font-semibold">User Details</th>
                  <th className="px-5 py-4 font-semibold text-center">Role</th>
                  <th className="px-5 py-4 font-semibold text-center">Status</th>
                  <th className="px-5 py-4 font-semibold text-center">Access Duration</th>
                  <th className="px-5 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8 dark:divide-white/8 text-sm">
                {filteredUsers.map((u, idx) => (
                  <tr
                    key={u._id}
                    className="hover:bg-bone/50 dark:hover:bg-obsidian/50 transition-colors animate-card group cursor-pointer"
                    style={{ animationDelay: `${idx * 30}ms` }}
                    onClick={() => { setSelectedUser(u); fetchActivity(u._id); }}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center">
                        <div className="h-9 w-9 rounded-xl bg-ink dark:bg-terracotta text-paper flex items-center justify-center font-display font-bold text-xs shrink-0">
                          {u.name ? u.name.charAt(0).toUpperCase() : u.email.charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-3">
                          <div className="font-sans font-semibold text-ink dark:text-paper">{u.name || 'Anonymous User'}</div>
                          <div className="font-mono text-ink/55 dark:text-white/55 text-xs">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full inline-flex font-mono text-[10px] font-bold uppercase ${
                        u.role === 'admin' ? 'bg-terracotta/15 text-terracotta border border-terracotta/25' : 'bg-bone dark:bg-obsidian text-ink/70 dark:text-white/70 border border-ink/10 dark:border-white/10'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 font-mono text-[10px] font-bold ${
                        u.status === 'approved' ? 'bg-sage/15 text-sage dark:text-emerald-400 border border-sage/25' :
                        u.status === 'pending' ? 'bg-ochre/15 text-ochre border border-ochre/25 animate-pulse' :
                        u.status === 'revoked' ? 'bg-ochre/15 text-ochre border border-ochre/25' :
                        'bg-terracotta/15 text-terracotta border border-terracotta/25'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          u.status === 'approved' ? 'bg-sage dark:bg-emerald-400' : u.status === 'pending' ? 'bg-ochre' : u.status === 'revoked' ? 'bg-ochre' : 'bg-terracotta'
                        }`} />
                        {u.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {(() => {
                        if (u.status === 'pending' || (u.status !== 'approved' && u.status !== 'revoked')) {
                          return <span className="text-ink/35 dark:text-white/35">—</span>;
                        }
                        const access = getAccessRemaining(u.expiresAt, u.isPermanent);
                        return (
                          <span className={`inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                            access.type === 'permanent' ? 'bg-sage/15 text-sage dark:text-emerald-400 border border-sage/25' :
                            access.type === 'expired' ? 'bg-terracotta/15 text-terracotta border border-terracotta/25' :
                            access.type === 'warning' ? 'bg-ochre/15 text-ochre border border-ochre/25' :
                            'bg-bone dark:bg-obsidian text-ink/75 dark:text-white/75 border border-ink/12 dark:border-white/12'
                          }`}>
                            {access.text}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setSelectedDuration(u.accessDuration || 'permanent'); setConfirmModal({ userId: u._id, action: 'approve', name: u.email }); }}
                        disabled={(u.status === 'approved' && u.role !== 'admin') || u.role === 'admin'}
                        className="btn-liquid-sage disabled:opacity-30 px-3 py-1.5 rounded-full inline-flex items-center gap-1 font-mono text-xs font-semibold cursor-pointer"
                      >
                        <CheckIcon /> <span className="hidden xl:inline">{u.status === 'revoked' ? 'Re-Approve' : 'Approve'}</span>
                      </button>

                      {u.status === 'approved' ? (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setConfirmModal({ userId: u._id, action: 'revoke', name: u.email }); }}
                          disabled={u.role === 'admin'}
                          className="btn-liquid-ochre disabled:opacity-30 px-3 py-1.5 rounded-full inline-flex items-center gap-1 font-mono text-xs font-semibold cursor-pointer"
                        >
                          <AlertIcon /> <span className="hidden xl:inline">Revoke</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setConfirmModal({ userId: u._id, action: 'reject', name: u.email }); }}
                          disabled={u.status === 'rejected' || u.role === 'admin' || u.status === 'revoked'}
                          className="btn-liquid-primary disabled:opacity-30 px-3 py-1.5 rounded-full inline-flex items-center gap-1 font-mono text-xs font-semibold cursor-pointer"
                        >
                           <XIcon /> <span className="hidden xl:inline">Reject</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Empty States */}
            {users.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center py-20 text-ink/50 dark:text-white/50">
                <UsersIcon />
                <p className="font-serif italic text-base mt-3">No users found in the database.</p>
              </div>
            )}
            {users.length > 0 && filteredUsers.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-ink/50 dark:text-white/50">
                <SearchIcon />
                <p className="font-serif italic text-base mt-3">No users match your filters.</p>
                <button type="button" onClick={() => { setSearchQuery(''); setStatusFilter('all'); }} className="mt-3 px-4 py-1.5 rounded-full btn-liquid-glass text-terracotta dark:text-[#E56347] font-mono text-xs font-semibold cursor-pointer">
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- CONFIRMATION MODAL --- */}
      {confirmModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 bg-obsidian/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-paper dark:bg-charcoal border border-ink/15 dark:border-white/15 rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-card space-y-4">
            <div>
              <h3 className="font-display font-bold text-lg uppercase text-ink dark:text-paper mb-1.5">{confirmModal.action === 'extend' ? 'Modify Access?' : `${confirmModal.action} User?`}</h3>
              <p className="text-ink/70 dark:text-white/70 text-sm">
                Are you sure you want to {confirmModal.action === 'extend' ? 'modify access' : confirmModal.action} for <span className="text-ink dark:text-paper font-semibold">{confirmModal.name}</span>?
              </p>
            </div>

            {(confirmModal.action === 'approve' || confirmModal.action === 'extend') && (
              <div>
                <label className="block font-mono text-xs uppercase tracking-wider text-ink/60 dark:text-white/60 mb-1.5">Access Duration</label>
                <CustomDropdown
                  value={selectedDuration}
                  onChange={(val) => setSelectedDuration(val)}
                  options={DURATION_OPTIONS}
                  className="w-full"
                  buttonClassName="w-full btn-liquid-glass text-sm font-mono rounded-full focus:border-terracotta flex items-center justify-between px-3.5 py-2.5 outline-none cursor-pointer"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-full btn-liquid-glass font-mono text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeStatusChange}
                className={`px-4 py-2 rounded-full font-mono text-xs font-semibold cursor-pointer ${
                  confirmModal.action === 'approve' ? 'btn-liquid-sage' :
                  confirmModal.action === 'revoke' ? 'btn-liquid-ochre' :
                  'btn-liquid-primary'
                }`}
              >
                Yes, {confirmModal.action}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- DELETE USER MODAL --- */}
      {showDeleteModal && selectedUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 bg-obsidian/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-paper dark:bg-charcoal border border-rose-500/35 rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-card space-y-4">
            <div>
              <h3 className="font-display font-bold text-lg uppercase text-rose-600 dark:text-rose-400 mb-1.5">Delete User?</h3>
              <p className="text-ink/70 dark:text-white/70 text-sm mb-3">
                This action is <span className="font-bold text-rose-600 dark:text-rose-400">irreversible</span>. It will permanently delete <span className="text-ink dark:text-paper font-semibold">{selectedUser.email}</span>'s account and data.
              </p>
              <p className="font-mono text-xs text-ink/70 dark:text-white/70 mb-1.5">
                Type <strong className="text-ink dark:text-paper">DELETE</strong> to confirm:
              </p>
              <input
                type="text"
                className="w-full bg-bone dark:bg-obsidian border border-ink/15 dark:border-white/15 text-ink dark:text-paper font-mono text-sm rounded-xl focus:border-terracotta block p-2.5"
                placeholder="DELETE"
                value={deleteConfirmationText}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^[A-Z]*$/.test(val)) {
                    setDeleteConfirmationText(val);
                  }
                }}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmationText('');
                }}
                className="px-4 py-2 rounded-full btn-liquid-glass font-mono text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={deleteConfirmationText !== 'DELETE'}
                className="px-4 py-2 rounded-full font-mono text-xs font-semibold btn-liquid-danger disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- USER DETAILS DRAWER --- */}
      {selectedUser && (
        <div className="fixed inset-0 z-[90] flex justify-end">
          <div className="absolute inset-0 bg-obsidian/65 backdrop-blur-sm animate-fade-in" onClick={() => { setSelectedUser(null); setUserActivity(null); }} />

          <div className="relative w-full max-w-md bg-paper dark:bg-charcoal border-l border-ink/12 dark:border-white/12 shadow-2xl h-full flex flex-col">
            <div className="p-5 sm:p-6 border-b border-ink/10 dark:border-white/10 flex justify-between items-center">
              <h2 className="font-display font-bold text-lg uppercase text-ink dark:text-paper">User Details</h2>
              <button type="button" onClick={() => { setSelectedUser(null); setUserActivity(null); }} className="p-2 hover:text-terracotta rounded-full btn-liquid-glass cursor-pointer">
                <CloseIcon />
              </button>
            </div>

            <div className="p-5 sm:p-6 flex-1 overflow-y-auto space-y-6">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-ink dark:bg-terracotta text-paper flex items-center justify-center font-display text-xl font-extrabold shrink-0">
                  {selectedUser.name ? selectedUser.name.charAt(0).toUpperCase() : selectedUser.email.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-lg text-ink dark:text-paper truncate">{selectedUser.name || 'Anonymous User'}</h3>
                  <p className="font-mono text-xs text-ink/55 dark:text-white/55 truncate">{selectedUser.email}</p>
                </div>
              </div>

              <div>
                <p className="font-mono text-[10px] font-bold text-ink/45 dark:text-white/45 uppercase tracking-[0.16em] mb-2">Platform Access</p>
                <div className="bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 rounded-2xl p-4 space-y-3 font-mono text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-ink/55 dark:text-white/55">Role</span>
                    <span className="text-ink dark:text-paper font-bold capitalize">{selectedUser.role}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink/55 dark:text-white/55">Status</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      selectedUser.status === 'approved' ? 'text-sage dark:text-emerald-400 bg-sage/15' :
                      selectedUser.status === 'pending' ? 'text-ochre bg-ochre/15' :
                      selectedUser.status === 'revoked' ? 'text-ochre bg-ochre/15' :
                      'text-terracotta bg-terracotta/15'
                    }`}>
                      {selectedUser.status}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink/55 dark:text-white/55">Access Duration</span>
                    {(() => {
                      if (selectedUser.status !== 'approved' && selectedUser.status !== 'revoked') return <span className="text-ink/35 dark:text-white/35">—</span>;
                      const access = getAccessRemaining(selectedUser.expiresAt, selectedUser.isPermanent);
                      return (
                        <span className="font-bold text-ink dark:text-paper uppercase">
                          {access.text}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink/55 dark:text-white/55">Join Date</span>
                    <span className="text-ink dark:text-paper font-semibold">{new Date(selectedUser.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
              </div>

              <div>
                <p className="font-mono text-[10px] font-bold text-ink/45 dark:text-white/45 uppercase tracking-[0.16em] mb-2">Activity</p>

                {activityLoading && (
                  <div className="space-y-3 animate-pulse">
                    <div className="bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 rounded-2xl p-4 h-16" />
                    <div className="bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 rounded-2xl p-4 h-32" />
                  </div>
                )}

                {!activityLoading && userActivity?.error && (
                  <div className="bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 rounded-2xl p-4 text-center">
                    <p className="text-ink/60 dark:text-white/60 text-xs font-mono">Failed to load activity.</p>
                    <button
                      type="button"
                      onClick={() => fetchActivity(selectedUser._id)}
                      className="mt-2 px-3.5 py-1 rounded-full btn-liquid-glass text-terracotta dark:text-[#E56347] font-mono text-xs font-semibold cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {!activityLoading && userActivity && !userActivity.error && (
                  <div className="space-y-4">
                    <div className="bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 rounded-2xl p-4">
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="text-ink/55 dark:text-white/55">Last Login</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 text-ink/70 dark:text-white/70">
                          {timeAgo(userActivity.lastLogin)}
                        </span>
                      </div>
                      <p className="font-mono text-xs font-semibold text-ink dark:text-paper mt-2">
                        {userActivity.lastLogin
                          ? new Date(userActivity.lastLogin).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : 'Never logged in'}
                      </p>
                    </div>

                    <div className="bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 rounded-2xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-mono text-xs text-ink/55 dark:text-white/55">Currently Watching</span>
                        {userActivity.currentlyWatching?.length > 0 && (
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-sage/15 text-sage dark:text-emerald-400">
                            {userActivity.currentlyWatching.length} active
                          </span>
                        )}
                      </div>
                      {userActivity.currentlyWatching?.length > 0 ? (
                        <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                          {userActivity.currentlyWatching.map((item) => (
                            <div key={item._id} className="flex-shrink-0 w-[86px]">
                              <div className="relative w-[86px] h-[128px] rounded-xl overflow-hidden border border-ink/10 dark:border-white/10 mb-1.5">
                                {item.posterPath ? (
                                  <img
                                    src={item.posterPath.startsWith('http') ? item.posterPath : `${TMDB_IMG}/w185${item.posterPath}`}
                                    alt={item.title}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-paper dark:bg-charcoal flex items-center justify-center text-ink/30 dark:text-white/30 font-mono text-xs">
                                    N/A
                                  </div>
                                )}
                                <div className="absolute top-1 left-1 bg-obsidian/80 font-mono text-[8px] font-bold uppercase text-paper px-1.5 py-0.5 rounded">
                                  {item.mediaType === 'anime' || item.isAnime ? 'ANIME' : item.mediaType === 'tv' ? 'TV' : 'MOV'}
                                </div>
                              </div>
                              <p className="text-[11px] font-medium text-ink dark:text-paper truncate" title={item.title}>{item.title || 'Unknown'}</p>
                              {item.mediaType === 'tv' && item.season && (
                                <p className="font-mono text-[10px] text-ink/50 dark:text-white/50">S{item.season} E{item.episode || '?'}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="font-serif italic text-xs text-ink/55 dark:text-white/55">Not watching anything right now.</p>
                      )}
                    </div>
                  </div>
                )}

                {!activityLoading && !userActivity && (
                  <div className="bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 rounded-2xl p-4">
                    <p className="font-serif italic text-xs text-ink/55 dark:text-white/55">Select a user to view their activity.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6 border-t border-ink/10 dark:border-white/10 bg-bone/50 dark:bg-obsidian/50">
              <p className="font-mono text-[10px] font-bold text-ink/45 dark:text-white/45 uppercase tracking-[0.16em] mb-3">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => { setSelectedDuration(selectedUser.accessDuration || 'permanent'); setConfirmModal({ userId: selectedUser._id, action: 'approve', name: selectedUser.email }); }}
                  disabled={(selectedUser.status === 'approved' && selectedUser.role !== 'admin') || selectedUser.role === 'admin'}
                  className="btn-liquid-sage disabled:opacity-30 py-2.5 rounded-full font-mono text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckIcon /> {selectedUser.status === 'revoked' ? 'Re-Approve' : 'Approve'}
                </button>
                {selectedUser.status === 'approved' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => { setSelectedDuration(selectedUser.accessDuration || 'permanent'); setConfirmModal({ userId: selectedUser._id, action: 'extend', name: selectedUser.email }); }}
                      disabled={selectedUser.role === 'admin'}
                      className="btn-liquid-glass disabled:opacity-30 py-2.5 rounded-full font-mono text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ClockIcon /> Modify
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmModal({ userId: selectedUser._id, action: 'revoke', name: selectedUser.email })}
                      disabled={selectedUser.role === 'admin'}
                      className="btn-liquid-ochre disabled:opacity-30 py-2.5 rounded-full font-mono text-xs font-semibold flex items-center justify-center gap-1.5 col-span-2 cursor-pointer"
                    >
                      <AlertIcon /> Revoke Immediately
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmModal({ userId: selectedUser._id, action: 'reject', name: selectedUser.email })}
                    disabled={selectedUser.status === 'rejected' || selectedUser.role === 'admin' || selectedUser.status === 'revoked'}
                    className="btn-liquid-primary disabled:opacity-30 py-2.5 rounded-full font-mono text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <XIcon /> Reject
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirmationText('');
                    setShowDeleteModal(true);
                  }}
                  disabled={selectedUser.role === 'admin'}
                  className="btn-liquid-danger disabled:opacity-30 py-2.5 rounded-full font-mono text-xs font-semibold flex items-center justify-center gap-1.5 col-span-2 cursor-pointer"
                >
                  <ShieldExclamationIcon /> Delete User Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
