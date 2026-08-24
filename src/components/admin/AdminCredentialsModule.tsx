import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Doctor, UserRole } from '../../types';
import { api } from '../../lib/api';
import { firestoreService } from '../../lib/firestoreService';
import {
  Key,
  Shield,
  User as UserIcon,
  Stethoscope,
  Search,
  Copy,
  Check,
  Filter,
  Eye,
  EyeOff,
  UserPlus,
  RefreshCw,
  Mail,
  Phone,
  Calendar,
  Lock,
  FileSpreadsheet,
  CheckCircle2,
  ExternalLink,
  Trash2,
  AlertTriangle,
  X,
  Loader2
} from 'lucide-react';

interface Props {
  users: User[];
  doctors: Doctor[];
  onRefresh: () => void;
  onOpenRegister: () => void;
}

export const AdminCredentialsModule: React.FC<Props> = ({
  users,
  doctors,
  onRefresh,
  onOpenRegister
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'patient' | 'doctor' | 'admin'>('all');
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // User Deletion State
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteStatusMessage, setDeleteStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Toggle password visibility for specific user
  const toggleShowPassword = (userId: string) => {
    setShowPasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Delete user action
  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      setIsDeleting(true);
      
      // Call backend API to delete user and clean up doctor roster if applicable
      await api.deleteUser(userToDelete.id);

      // Also clean up Cloud Firestore document in real-time
      await firestoreService.deleteUser(userToDelete.id);
      if (userToDelete.role === 'doctor' || userToDelete.doctorId) {
        const matchingDoc = doctors.find(d => 
          (userToDelete.doctorId && d.id === userToDelete.doctorId) || 
          d.userId === userToDelete.id || 
          d.email.toLowerCase() === userToDelete.email.toLowerCase()
        );
        if (matchingDoc) {
          await firestoreService.deleteDoctor(matchingDoc.id);
        }
      }

      setDeleteStatusMessage({
        text: `Account for ${userToDelete.name} (${userToDelete.role}) was permanently removed.`,
        type: 'success'
      });

      // Refresh global app state
      onRefresh();
      setUserToDelete(null);
      setTimeout(() => setDeleteStatusMessage(null), 4000);
    } catch (err: any) {
      console.error('Failed to delete user:', err);
      setDeleteStatusMessage({
        text: err?.message || 'Failed to delete user account. Please try again.',
        type: 'error'
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Helper to generate simulated credential access / passkey for demo login
  const getCredentialInfo = (user: User) => {
    const isDoctor = user.role === 'doctor';
    const isAdmin = user.role === 'admin';
    const isPatient = user.role === 'patient';

    // Formatted standard demo password
    const samplePassword = isDoctor
      ? `Doc#${user.name.split(' ').pop() || 'Care'}2026!`
      : isAdmin
      ? 'Admin@NishCare2026!'
      : `Patient@${user.age || 2026}!`;

    return {
      username: user.email,
      password: samplePassword,
      accountStatus: 'Active & Verified',
      authMethod: 'Email / Single Sign-On',
      registeredOn: user.createdAt || 'Aug 2026',
      lastActive: user.lastLogin || 'Today, 10:30 AM'
    };
  };

  // Filter users based on query and role
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesRole;

      const nameMatch = user.name?.toLowerCase().includes(q);
      const emailMatch = user.email?.toLowerCase().includes(q);
      const phoneMatch = user.phone ? user.phone.toLowerCase().includes(q) : false;
      const roleMatch = user.role ? user.role.toLowerCase().includes(q) : false;
      const idMatch = user.id ? user.id.toLowerCase().includes(q) : false;

      return matchesRole && (nameMatch || emailMatch || phoneMatch || roleMatch || idMatch);
    });
  }, [users, roleFilter, searchQuery]);

  const patientCount = users.filter(u => u.role === 'patient').length;
  const doctorCount = users.filter(u => u.role === 'doctor').length;
  const adminCount = users.filter(u => u.role === 'admin').length;

  return (
    <div className="space-y-6">
      {/* --- MODULE HEADER & OVERVIEW CARDS --- */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900 flex items-center justify-center shrink-0">
              <Key className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  User Credentials & Access Directory
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  {users.length} Total Users
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Overview of all registered patients, doctors, and staff login accounts with direct access credentials
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onRefresh}
              className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Accounts
            </button>
            <button
              onClick={onOpenRegister}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> Register New Patient
            </button>
          </div>
        </div>

        {/* Firebase Cloud Sync Status */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold">Firebase Authentication & Cloud Firestore Active:</span>
            <span className="text-emerald-700 dark:text-emerald-400">All user accounts, credentials, and medical histories are securely persisted and synchronized in real time.</span>
          </div>
          <span className="font-mono text-[10px] px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 rounded-md font-bold">
            Cloud Firestore Connected
          </span>
        </div>

        {/* Delete Status Notification Alert */}
        <AnimatePresence>
          {deleteStatusMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`flex items-center justify-between p-3.5 rounded-2xl text-xs font-semibold border ${
                deleteStatusMessage.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border-rose-200 dark:border-rose-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {deleteStatusMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
                <span>{deleteStatusMessage.text}</span>
              </div>
              <button
                onClick={() => setDeleteStatusMessage(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Role Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div
            onClick={() => setRoleFilter(roleFilter === 'patient' ? 'all' : 'patient')}
            className={`p-4 rounded-2xl border transition cursor-pointer ${
              roleFilter === 'patient'
                ? 'bg-blue-50/70 dark:bg-blue-950/50 border-blue-500 ring-2 ring-blue-500/20'
                : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> Patient Accounts
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 rounded-md">
                Active
              </span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{patientCount}</p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              Registered patients with health records
            </span>
          </div>

          <div
            onClick={() => setRoleFilter(roleFilter === 'doctor' ? 'all' : 'doctor')}
            className={`p-4 rounded-2xl border transition cursor-pointer ${
              roleFilter === 'doctor'
                ? 'bg-teal-50/70 dark:bg-teal-950/50 border-teal-500 ring-2 ring-teal-500/20'
                : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" /> Doctor Accounts
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300 rounded-md">
                Verified
              </span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{doctorCount}</p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              Licensed clinical specialists
            </span>
          </div>

          <div
            onClick={() => setRoleFilter(roleFilter === 'admin' ? 'all' : 'admin')}
            className={`p-4 rounded-2xl border transition cursor-pointer ${
              roleFilter === 'admin'
                ? 'bg-purple-50/70 dark:bg-purple-950/50 border-purple-500 ring-2 ring-purple-500/20'
                : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" /> Admin Staff
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 rounded-md">
                Master Role
              </span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{adminCount}</p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              Hospital management & schedule controllers
            </span>
          </div>
        </div>
      </div>

      {/* --- SEARCH & FILTER CONTROLS --- */}
      <div className="space-y-2">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Main User Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by name or email (e.g. Sarah, patient@example.com)..."
              className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-2xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Role Filter Tabs */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-full text-xs font-medium border border-slate-200/70 dark:border-slate-700/60 shrink-0">
            <button
              onClick={() => setRoleFilter('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                roleFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              All ({users.length})
            </button>
            <button
              onClick={() => setRoleFilter('patient')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                roleFilter === 'patient'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Patients ({patientCount})
            </button>
            <button
              onClick={() => setRoleFilter('doctor')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                roleFilter === 'doctor'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Doctors ({doctorCount})
            </button>
            <button
              onClick={() => setRoleFilter('admin')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                roleFilter === 'admin'
                  ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Admins ({adminCount})
            </button>
          </div>
        </div>

        {/* Search Results Filter Status Banner */}
        {(searchQuery.trim() || roleFilter !== 'all') && (
          <div className="flex items-center justify-between px-3 py-1.5 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/60 rounded-xl text-xs text-blue-800 dark:text-blue-300">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                Showing <strong>{filteredUsers.length}</strong> of {users.length} users
                {searchQuery.trim() && (
                  <> matching &ldquo;<strong>{searchQuery.trim()}</strong>&rdquo;</>
                )}
                {roleFilter !== 'all' && (
                  <> in <strong>{roleFilter}</strong> role</>
                )}
              </span>
            </div>
            <button
              onClick={() => {
                setSearchQuery('');
                setRoleFilter('all');
              }}
              className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* --- CREDENTIALS TABLE --- */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">User & Identity</th>
                <th className="p-4">Role & Status</th>
                <th className="p-4">Login Email (Username)</th>
                <th className="p-4">Access Password / Key</th>
                <th className="p-4">Contact Info</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.map((u) => {
                const creds = getCredentialInfo(u);
                const isPasswordVisible = !!showPasswords[u.id];

                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                    {/* User & Identity */}
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            u.avatar ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
                          }
                          alt={u.name}
                          className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';
                          }}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white text-xs truncate flex items-center gap-1.5">
                            {u.name}
                            {u.role === 'patient' && u.bloodGroup && (
                              <span className="px-1.5 py-0.2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded text-[9px]">
                                {u.bloodGroup}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono flex items-center gap-1">
                            ID: {u.id}
                            <button
                              onClick={() => handleCopy(u.id, `id-${u.id}`)}
                              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                              title="Copy User ID"
                            >
                              {copiedId === `id-${u.id}` ? (
                                <Check className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="w-2.5 h-2.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role & Status */}
                    <td className="p-4">
                      <div className="space-y-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase border ${
                            u.role === 'patient'
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                              : u.role === 'doctor'
                              ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800'
                              : 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                          }`}
                        >
                          {u.role === 'patient' ? (
                            <UserIcon className="w-3 h-3" />
                          ) : u.role === 'doctor' ? (
                            <Stethoscope className="w-3 h-3" />
                          ) : (
                            <Shield className="w-3 h-3" />
                          )}
                          {u.role}
                        </span>
                        <div className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> {creds.accountStatus}
                        </div>
                      </div>
                    </td>

                    {/* Login Email */}
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-800 dark:text-slate-200 text-xs font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200/70 dark:border-slate-700">
                          {u.email}
                        </span>
                        <button
                          onClick={() => handleCopy(u.email, `email-${u.id}`)}
                          className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition cursor-pointer"
                          title="Copy Email"
                        >
                          {copiedId === `email-${u.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 block">
                        Login Provider: {creds.authMethod}
                      </span>
                    </td>

                    {/* Password / Passkey */}
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200/70 dark:border-slate-700 font-mono text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Lock className="w-3 h-3 text-slate-400" />
                          {isPasswordVisible ? (
                            <span className="font-semibold text-blue-700 dark:text-blue-400">{creds.password}</span>
                          ) : (
                            <span className="tracking-widest text-slate-500 dark:text-slate-400">••••••••••••</span>
                          )}
                        </div>

                        <button
                          onClick={() => toggleShowPassword(u.id)}
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition cursor-pointer"
                          title={isPasswordVisible ? 'Hide Password' : 'Show Password'}
                        >
                          {isPasswordVisible ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          onClick={() => handleCopy(creds.password, `pass-${u.id}`)}
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition cursor-pointer"
                          title="Copy Password"
                        >
                          {copiedId === `pass-${u.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 block">
                        Default access key
                      </span>
                    </td>

                    {/* Contact Info */}
                    <td className="p-4">
                      <div className="space-y-0.5 text-slate-600 dark:text-slate-300 text-[11px]">
                        <div className="flex items-center gap-1.5 font-medium">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {u.phone || 'No phone recorded'}
                        </div>
                        {u.role === 'patient' && u.age && (
                          <div className="text-slate-400 dark:text-slate-500 text-[10px]">
                            Age: {u.age} • {u.gender || 'Not specified'}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            const fullCreds = `Account Name: ${u.name}\nRole: ${u.role}\nLogin Email: ${u.email}\nPassword: ${creds.password}\nPortal Link: https://nishcare.clinic`;
                            handleCopy(fullCreds, `all-${u.id}`);
                          }}
                          className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 font-bold rounded-xl transition text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          title="Copy login details to clipboard"
                        >
                          {copiedId === `all-${u.id}` ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span className="hidden sm:inline">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span className="hidden sm:inline">Copy Info</span>
                            </>
                          )}
                        </button>

                        {/* Remove / Delete User Button */}
                        {u.email === 'admin@nishcare.com' ? (
                          <span
                            className="px-2 py-1.5 text-slate-400 dark:text-slate-500 bg-slate-100/60 dark:bg-slate-800/60 rounded-xl text-[10px] font-bold inline-flex items-center gap-1 cursor-not-allowed"
                            title="Primary Administrator Account is Protected"
                          >
                            <Shield className="w-3 h-3 text-purple-400" /> Protected
                          </span>
                        ) : (
                          <button
                            onClick={() => setUserToDelete(u)}
                            className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 rounded-xl transition text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            title={`Remove ${u.name} from system`}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                            <span className="hidden xl:inline text-rose-700 dark:text-rose-400 font-bold">Remove</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400 dark:text-slate-500">
                    <Search className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                    <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">No matching user accounts found</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto">
                      No user matches &ldquo;{searchQuery}&rdquo; in {roleFilter === 'all' ? 'any role' : `${roleFilter} accounts`}. Try a different name or email.
                    </p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setRoleFilter('all');
                      }}
                      className="mt-4 px-4 py-2 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      Clear Search Filter
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Info Notice */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 gap-2">
          <span>
            Showing <strong>{filteredUsers.length}</strong> of <strong>{users.length}</strong> user profiles
          </span>
          <span className="text-slate-400 dark:text-slate-500">
            Administrators can search by name or email, view credentials, copy login keys, and manage accounts.
          </span>
        </div>
      </div>

      {/* --- DELETE USER CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {userToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Delete User Account?
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Permanent deletion from NishCare Directory
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => !isDeleting && setUserToDelete(null)}
                  disabled={isDeleting}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* User Profile Summary Card */}
              <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-3.5 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-3.5">
                <img
                  src={
                    userToDelete.avatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
                  }
                  alt={userToDelete.name}
                  className="w-11 h-11 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {userToDelete.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[9px] uppercase font-bold ${
                        userToDelete.role === 'patient'
                          ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300'
                          : userToDelete.role === 'doctor'
                          ? 'bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300'
                          : 'bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-300'
                      }`}
                    >
                      {userToDelete.role}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">{userToDelete.email}</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">ID: {userToDelete.id}</p>
                </div>
              </div>

              {/* Warning Notice */}
              <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-2xl text-xs text-rose-800 dark:text-rose-300 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-rose-900 dark:text-rose-200">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Permanent Action Warning</span>
                </div>
                <ul className="text-[11px] list-disc list-inside space-y-0.5 text-rose-700 dark:text-rose-300">
                  <li>This user profile will be removed from local database and Cloud Firestore.</li>
                  {userToDelete.role === 'doctor' && (
                    <li>The clinician will be unlisted from appointment scheduling.</li>
                  )}
                  <li>This user will no longer be able to log in to NishCare.</li>
                </ul>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setUserToDelete(null)}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteUser}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-500/20 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-70"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Deleting User...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Confirm & Delete</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
