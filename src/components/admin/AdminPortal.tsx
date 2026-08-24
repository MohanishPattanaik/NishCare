import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { Doctor, Appointment, User, EmailLog } from '../../types';
import { api } from '../../lib/api';
import { AdminScheduleMasterView } from './AdminScheduleMasterView';
import { AdminCredentialsModule } from './AdminCredentialsModule';
import {
  Shield,
  UserPlus,
  Users,
  Calendar,
  Clock,
  Mail,
  RefreshCw,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Activity,
  X,
  Stethoscope,
  Upload,
  Camera,
  Image as ImageIcon,
  Check,
  Sparkles,
  Key
} from 'lucide-react';

const PRESET_CLINICAL_AVATARS = [
  { label: 'Dr. Maya Lin (Cardiology)', url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&auto=format&fit=crop&q=80' },
  { label: 'Dr. James Wilson (Neurology)', url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=300&auto=format&fit=crop&q=80' },
  { label: 'Dr. Sarah Chen (Pediatrics)', url: 'https://images.unsplash.com/photo-1594824813501-48408f654b9d?w=300&auto=format&fit=crop&q=80' },
  { label: 'Dr. David Miller (Orthopedics)', url: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=300&auto=format&fit=crop&q=80' },
  { label: 'Dr. Anita Patel (Dermatology)', url: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&auto=format&fit=crop&q=80' },
  { label: 'Dr. Marcus Vance (Oncology)', url: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=300&auto=format&fit=crop&q=80' }
];

interface Props {
  doctors: Doctor[];
  appointments: Appointment[];
  users: User[];
  onRefresh: () => void;
  onOpenEmails: () => void;
  onOpenCalendar: () => void;
  onOpenRegister?: () => void;
}

export const AdminPortal: React.FC<Props> = ({
  doctors,
  appointments,
  users,
  onRefresh,
  onOpenEmails,
  onOpenCalendar,
  onOpenRegister
}) => {
  const [activeTab, setActiveTab] = useState<'doctors' | 'schedules' | 'leaves' | 'appointments' | 'credentials'>('credentials');

  // New Doctor Modal
  const [showNewDocModal, setShowNewDocModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Doctor | null>(null);

  // Form State
  const [docName, setDocName] = useState('');
  const [docAvatar, setDocAvatar] = useState('');
  const [avatarMethod, setAvatarMethod] = useState<'upload' | 'preset' | 'url'>('upload');
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [specialization, setSpecialization] = useState('General Medicine');
  const [qualifications, setQualifications] = useState('MD, MBBS');
  const [experienceYears, setExperienceYears] = useState(10);
  const [consultationFee, setConsultationFee] = useState(100);
  const [roomNumber, setRoomNumber] = useState('Suite 101');
  const [bio, setBio] = useState('');
  const [workingStart, setWorkingStart] = useState('09:00');
  const [workingEnd, setWorkingEnd] = useState('17:00');
  const [slotDuration, setSlotDuration] = useState(30);
  const [savingDoc, setSavingDoc] = useState(false);

  // Leave Manager on Admin
  const [selectedDocForLeave, setSelectedDocForLeave] = useState<Doctor | null>(doctors[0] || null);
  const [adminLeaveDate, setAdminLeaveDate] = useState('');
  const [leaveLoading, setLeaveLoading] = useState(false);

  // Open Edit Doctor
  const openEditDoctor = (doc: Doctor) => {
    setEditingDoc(doc);
    setDocName(doc.name);
    setDocAvatar(doc.avatar || '');
    setCustomAvatarUrl(doc.avatar || '');
    setAvatarUploadError(null);
    setSpecialization(doc.specialization);
    setQualifications(doc.qualifications);
    setExperienceYears(doc.experienceYears);
    setConsultationFee(doc.consultationFee);
    setRoomNumber(doc.roomNumber);
    setBio(doc.bio);
    setWorkingStart(doc.workingHours?.start || '09:00');
    setWorkingEnd(doc.workingHours?.end || '17:00');
    setSlotDuration(doc.slotDurationMinutes || 30);
    setShowNewDocModal(true);
  };

  const resetDocForm = () => {
    setEditingDoc(null);
    setDocName('');
    setDocAvatar('');
    setCustomAvatarUrl('');
    setAvatarUploadError(null);
    setSpecialization('General Medicine');
    setQualifications('MD, MBBS');
    setExperienceYears(10);
    setConsultationFee(100);
    setRoomNumber('Suite 101');
    setBio('');
    setWorkingStart('09:00');
    setWorkingEnd('17:00');
    setSlotDuration(30);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setAvatarUploadError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setAvatarUploadError('Image exceeds 8MB. Please choose a smaller photo.');
      return;
    }

    setAvatarUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDocAvatar(reader.result);
      }
    };
    reader.onerror = () => {
      setAvatarUploadError('Failed to read file from local disk.');
    };
    reader.readAsDataURL(file);
  };

  // Submit Create or Edit Doctor
  const handleSubmitDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingDoc(true);
      const chosenAvatar = docAvatar.trim() || customAvatarUrl.trim() || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80';
      const payload: Partial<Doctor> = {
        name: docName,
        avatar: chosenAvatar,
        specialization,
        qualifications,
        experienceYears: Number(experienceYears),
        consultationFee: Number(consultationFee),
        roomNumber,
        bio: bio || `Specialist in ${specialization} with over ${experienceYears} years of clinical excellence.`,
        workingHours: { start: workingStart, end: workingEnd },
        slotDurationMinutes: Number(slotDuration),
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      };

      if (editingDoc) {
        await api.updateDoctor(editingDoc.id, payload);
      } else {
        await api.createDoctor(payload);
      }

      setShowNewDocModal(false);
      resetDocForm();
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to save doctor profile');
    } finally {
      setSavingDoc(false);
    }
  };

  // Admin add leave for doctor
  const handleAddDoctorLeave = async () => {
    if (!selectedDocForLeave || !adminLeaveDate) return;
    if (selectedDocForLeave.leaveDates.includes(adminLeaveDate)) {
      alert('This date is already marked as leave for this doctor.');
      return;
    }

    try {
      setLeaveLoading(true);
      const updatedLeaves = [...selectedDocForLeave.leaveDates, adminLeaveDate];
      await api.updateDoctor(selectedDocForLeave.id, { leaveDates: updatedLeaves });
      setAdminLeaveDate('');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to update leave');
    } finally {
      setLeaveLoading(false);
    }
  };

  const handleRemoveDoctorLeave = async (docId: string, date: string) => {
    const doc = doctors.find(d => d.id === docId);
    if (!doc) return;
    try {
      setLeaveLoading(true);
      const updatedLeaves = doc.leaveDates.filter(d => d !== date);
      await api.updateDoctor(doc.id, { leaveDates: updatedLeaves });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to update leave');
    } finally {
      setLeaveLoading(false);
    }
  };

  // Metrics
  const totalAppointments = appointments.length;
  const confirmedCount = appointments.filter(a => a.status === 'confirmed').length;
  const completedCount = appointments.filter(a => a.status === 'completed').length;
  const conflictCount = appointments.filter(a => a.status === 'reschedule_required').length;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-1 transition-colors">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active Doctors</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Stethoscope className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{doctors.length}</p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">Across {new Set(doctors.map(d => d.specialization)).size} Specialties</span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-1 transition-colors">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Confirmed Bookings</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{confirmedCount}</p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Out of {totalAppointments} total visits</span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-1 transition-colors">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Leave Conflicts</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">{conflictCount}</p>
          <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">Automatic patient alerts active</span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-1 transition-colors">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Completed Care Plans</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">{completedCount}</p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">AI summaries synthesized</span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-full text-xs font-medium border border-slate-200/70 dark:border-slate-700/60">
          <button
            onClick={() => setActiveTab('credentials')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'credentials'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Key className="w-3.5 h-3.5" /> Credentials & Users ({users.length})
          </button>

          <button
            onClick={() => setActiveTab('doctors')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'doctors'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" /> Doctor Profiles ({doctors.length})
          </button>

          <button
            onClick={() => setActiveTab('schedules')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'schedules'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Master Schedules & Slots
          </button>

          <button
            onClick={() => setActiveTab('leaves')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'leaves'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Leaves & Conflicts
          </button>

          <button
            onClick={() => setActiveTab('appointments')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'appointments'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Appointments Ledger ({appointments.length})
          </button>
        </div>

        {activeTab === 'doctors' && (
          <button
            onClick={() => {
              resetDocForm();
              setShowNewDocModal(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" /> Create Doctor Profile
          </button>
        )}
      </div>

      {/* --- TAB 0: CREDENTIALS & USER ACCESS DIRECTORY --- */}
      {activeTab === 'credentials' && (
        <AdminCredentialsModule
          users={users}
          doctors={doctors}
          onRefresh={onRefresh}
          onOpenRegister={onOpenRegister || (() => {})}
        />
      )}

      {/* --- TAB 1: DOCTORS MANAGEMENT --- */}
      {activeTab === 'doctors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {doctors.map((doc, idx) => (
            <div
              key={`${doc.id}-${idx}`}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <img
                    src={doc.avatar}
                    alt={doc.name}
                    className="w-12 h-12 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                  />
                  <div className="flex-1 truncate">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {doc.name?.startsWith('Dr.') ? doc.name : `Dr. ${doc.name || 'Physician'}`}
                    </h4>
                    <p className="text-xs font-bold text-blue-600 dark:text-blue-400 truncate">{doc.specialization || 'General Medicine'}</p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">{doc.qualifications || 'MD, Medical Board Certified'}</p>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400 dark:text-slate-500">Clinic Room:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{doc.roomNumber}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 dark:text-slate-500">Working Hours:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{doc.workingHours?.start} - {doc.workingHours?.end}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 dark:text-slate-500">Slot Duration:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{doc.slotDurationMinutes} minutes</strong>
                  </div>
                </div>

                {doc.leaveDates && doc.leaveDates.length > 0 && (
                  <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 font-medium">
                    Approved Leaves: {doc.leaveDates.join(', ')}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  onClick={() => openEditDoctor(doc)}
                  className="px-3.5 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-xl border border-blue-200 dark:border-blue-800 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Edit2 className="w-3 h-3" /> Edit Profile & Schedule
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* --- TAB 2: MASTER SCHEDULES & AVAILABILITY --- */}
      {activeTab === 'schedules' && (
        <AdminScheduleMasterView doctors={doctors} onRefresh={onRefresh} />
      )}

      {/* --- TAB 3: LEAVE MANAGEMENT & CONFLICTS --- */}
      {activeTab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Add Leave Form */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Approve Physician Leave</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Automated conflict analysis & notification</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Doctor</label>
              <select
                value={selectedDocForLeave?.id || ''}
                onChange={e => setSelectedDocForLeave(doctors.find(d => d.id === e.target.value) || null)}
                className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {doctors.map((d, idx) => (
                  <option key={`${d.id}-${idx}`} value={d.id}>
                    {d.name?.startsWith('Dr.') ? d.name : `Dr. ${d.name || 'Physician'}`} ({d.specialization || 'General Medicine'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Leave Date</label>
              <input
                type="date"
                value={adminLeaveDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => setAdminLeaveDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <button
              onClick={handleAddDoctorLeave}
              disabled={!adminLeaveDate || leaveLoading}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Approve & Enforce Leave
            </button>
          </div>

          {/* Active Doctor Leaves Matrix */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Clinic-Wide Doctor Leaves Schedule</h3>
              <span className="text-xs text-slate-400 dark:text-slate-500">All registered absences</span>
            </div>

            <div className="space-y-3">
              {doctors.filter(d => d.leaveDates && d.leaveDates.length > 0).length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 py-8 text-center">No physician leaves logged in system.</p>
              ) : (
                doctors.map((doc, idx) => {
                  if (!doc.leaveDates || doc.leaveDates.length === 0) return null;
                  return (
                    <div key={`${doc.id}-${idx}`} className="p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <strong className="text-xs font-bold text-slate-900 dark:text-white">Dr. {doc.name} ({doc.specialization})</strong>
                        <span className="text-[10px] text-amber-700 dark:text-amber-300 font-bold bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-900/60">
                          {doc.leaveDates.length} Days Approved
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {doc.leaveDates.map(d => (
                          <div key={d} className="flex items-center gap-1 bg-white dark:bg-slate-800 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs shadow-2xs font-medium text-slate-900 dark:text-white">
                            <span>📅 {d}</span>
                            <button
                              onClick={() => handleRemoveDoctorLeave(doc.id, d)}
                              className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 ml-1.5 cursor-pointer"
                              title="Cancel leave"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 4: MASTER APPOINTMENTS LEDGER --- */}
      {activeTab === 'appointments' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Clinic Appointments Ledger</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Real-time database sync</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/70 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Patient</th>
                  <th className="p-3.5">Doctor</th>
                  <th className="p-3.5">Date & Time</th>
                  <th className="p-3.5">AI Triage</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {appointments.map(apt => (
                  <tr key={apt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition">
                    <td className="p-3.5">
                      <strong className="text-slate-900 dark:text-white block">{apt.patientName}</strong>
                      <span className="text-slate-400 dark:text-slate-500 text-[11px]">{apt.patientEmail}</span>
                    </td>
                    <td className="p-3.5">
                      <strong className="text-slate-800 dark:text-slate-200 block">Dr. {apt.doctorName}</strong>
                      <span className="text-blue-600 dark:text-blue-400 text-[11px] font-medium">{apt.doctorSpecialization}</span>
                    </td>
                    <td className="p-3.5">
                      <div className="text-slate-800 dark:text-slate-200 font-semibold">{apt.date}</div>
                      <div className="text-slate-500 dark:text-slate-400">{apt.timeSlot} ({apt.durationMinutes}m)</div>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] border ${
                        apt.aiPreVisitSummary?.urgencyLevel === 'High' || apt.aiPreVisitSummary?.urgencyLevel === 'Emergency'
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900'
                          : apt.aiPreVisitSummary?.urgencyLevel === 'Medium'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                      }`}>
                        {apt.aiPreVisitSummary?.urgencyLevel || 'Standard'}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase border ${
                        apt.status === 'confirmed'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                          : apt.status === 'reschedule_required'
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900 animate-pulse'
                          : apt.status === 'completed'
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}>
                        {apt.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      {apt.status !== 'cancelled' && (
                        <button
                          onClick={async () => {
                            if (confirm('Cancel this appointment?')) {
                              await api.cancelAppointment(apt.id, 'Administrative cancellation');
                              onRefresh();
                            }
                          }}
                          className="text-xs text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- CREATE / EDIT DOCTOR MODAL --- */}
      {showNewDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingDoc ? `Edit Doctor: Dr. ${editingDoc.name}` : 'Add New Doctor Profile'}
              </h3>
              <button onClick={() => setShowNewDocModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitDoctor} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* --- PROFILE PICTURE UPLOAD SECTION --- */}
              <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Doctor Profile Picture
                  </label>
                  <div className="flex items-center bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-lg text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setAvatarMethod('upload')}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                        avatarMethod === 'upload' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      File Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvatarMethod('preset')}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                        avatarMethod === 'preset' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      Presets
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvatarMethod('url')}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                        avatarMethod === 'url' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      Image URL
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Live Avatar Preview */}
                  <div className="relative group shrink-0">
                    <img
                      src={docAvatar || customAvatarUrl || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80'}
                      alt="Doctor Profile Preview"
                      className="w-20 h-20 rounded-2xl object-cover ring-2 ring-blue-500/30 shadow-md bg-white dark:bg-slate-800"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80';
                      }}
                    />
                    {docAvatar && (
                      <button
                        type="button"
                        onClick={() => {
                          setDocAvatar('');
                          setCustomAvatarUrl('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-xs hover:bg-rose-600 transition cursor-pointer"
                        title="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Method Content */}
                  <div className="flex-1 w-full space-y-2">
                    {avatarMethod === 'upload' && (
                      <div className="space-y-1.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png, image/jpeg, image/webp, image/gif"
                          onChange={handleFileUpload}
                          className="hidden"
                          id="doctor-avatar-file"
                        />
                        <label
                          htmlFor="doctor-avatar-file"
                          className="w-full flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 rounded-xl bg-white dark:bg-slate-800 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition cursor-pointer text-center"
                        >
                          <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-1" />
                          <span className="font-bold text-slate-700 dark:text-slate-200 text-xs">
                            {docAvatar && docAvatar.startsWith('data:') ? 'Replace Selected Image' : 'Click to Upload Doctor Photo'}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">PNG, JPG, or WEBP up to 8MB</span>
                        </label>
                        {avatarUploadError && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">{avatarUploadError}</p>
                        )}
                        {docAvatar && docAvatar.startsWith('data:') && (
                          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Custom photo uploaded successfully
                          </p>
                        )}
                      </div>
                    )}

                    {avatarMethod === 'preset' && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Select a high-resolution verified medical portrait:</span>
                        <div className="grid grid-cols-6 gap-2">
                          {PRESET_CLINICAL_AVATARS.map((p, idx) => {
                            const isSelected = (docAvatar || customAvatarUrl) === p.url;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setDocAvatar(p.url);
                                  setCustomAvatarUrl(p.url);
                                }}
                                className={`relative rounded-xl overflow-hidden aspect-square border-2 transition cursor-pointer ${
                                  isSelected ? 'border-blue-600 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                                }`}
                                title={p.label}
                              >
                                <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                                {isSelected && (
                                  <div className="absolute inset-0 bg-blue-600/30 flex items-center justify-center">
                                    <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {avatarMethod === 'url' && (
                      <div className="space-y-1.5">
                        <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Paste direct image URL:</label>
                        <input
                          type="url"
                          value={customAvatarUrl}
                          onChange={(e) => {
                            setCustomAvatarUrl(e.target.value);
                            setDocAvatar(e.target.value);
                          }}
                          placeholder="https://example.com/doctor-photo.jpg"
                          className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Doctor Full Name *</label>
                  <input
                    type="text"
                    value={docName}
                    onChange={e => setDocName(e.target.value)}
                    placeholder="e.g. Maya Lin"
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Specialization *</label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={e => setSpecialization(e.target.value)}
                    placeholder="e.g. Cardiology, Neurology"
                    className="w-full px-3.5 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Qualifications</label>
                  <input
                    type="text"
                    value={qualifications}
                    onChange={e => setQualifications(e.target.value)}
                    placeholder="e.g. MD, DM Cardiology"
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    value={experienceYears}
                    onChange={e => setExperienceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Clinic Room / Suite</label>
                  <input
                    type="text"
                    value={roomNumber}
                    onChange={e => setRoomNumber(e.target.value)}
                    placeholder="e.g. Suite 305"
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Shift Start</label>
                  <input
                    type="time"
                    value={workingStart}
                    onChange={e => setWorkingStart(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Shift End</label>
                  <input
                    type="time"
                    value={workingEnd}
                    onChange={e => setWorkingEnd(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Slot Duration</label>
                <select
                  value={slotDuration}
                  onChange={e => setSlotDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value={15}>15 Minutes</option>
                  <option value={20}>20 Minutes</option>
                  <option value={30}>30 Minutes</option>
                  <option value={45}>45 Minutes</option>
                  <option value={60}>60 Minutes</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Physician Bio & Background</label>
                <textarea
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  placeholder="Professional background, areas of clinical expertise, research interests..."
                  rows={2}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewDocModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDoc}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
                >
                  {savingDoc ? 'Saving...' : 'Save Doctor Profile'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
