import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Doctor, Appointment, User, PrescriptionItem, AIPostVisitSummary } from '../../types';
import { api } from '../../lib/api';
import { DoctorAvailabilityManager } from './DoctorAvailabilityManager';
import { DoctorPatientDossierModal } from './DoctorPatientDossierModal';
import {
  Calendar,
  Clock,
  User as UserIcon,
  Stethoscope,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Pill,
  Plus,
  Trash2,
  Settings,
  Send,
  X,
  ExternalLink,
  ShieldCheck,
  History
} from 'lucide-react';

interface Props {
  currentUser: User;
  doctors: Doctor[];
  appointments: Appointment[];
  onRefresh: () => void;
  onOpenCalendar: () => void;
  onOpenEmails: () => void;
}

export const DoctorPortal: React.FC<Props> = ({
  currentUser,
  doctors,
  appointments,
  onRefresh,
  onOpenCalendar,
  onOpenEmails
}) => {
  // Find current doctor profile
  const currentDoctor = doctors.find(d => 
    d && (
      (currentUser?.id && d.userId === currentUser.id) ||
      (currentUser?.doctorId && d.id === currentUser.doctorId) ||
      (currentUser?.email && d.email && d.email.toLowerCase() === currentUser.email.toLowerCase())
    )
  ) || (currentUser?.role === 'doctor' ? {
    id: currentUser.doctorId || `doc-${currentUser.id}`,
    userId: currentUser.id,
    name: currentUser.name?.replace(/^Dr\.\s*/i, '') || 'Physician',
    email: currentUser.email,
    avatar: currentUser.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80',
    specialization: (currentUser as any).specialization || 'General Medicine',
    qualifications: (currentUser as any).qualifications || 'MD, Medical Board Certified',
    experienceYears: (currentUser as any).experienceYears || 6,
    rating: 5.0,
    reviewCount: 0,
    consultationFee: (currentUser as any).consultationFee || 100,
    roomNumber: (currentUser as any).roomNumber || 'Room 304',
    phone: currentUser.phone || '+1 (555) 019-2834',
    bio: 'Dedicated medical practitioner at NishCare.',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    workingHours: { start: '09:00', end: '17:00' },
    weeklySchedule: [
      { day: 'Monday', enabled: true, startTime: '09:00', endTime: '17:00' },
      { day: 'Tuesday', enabled: true, startTime: '09:00', endTime: '17:00' },
      { day: 'Wednesday', enabled: true, startTime: '09:00', endTime: '17:00' },
      { day: 'Thursday', enabled: true, startTime: '09:00', endTime: '17:00' },
      { day: 'Friday', enabled: true, startTime: '09:00', endTime: '17:00' }
    ],
    leaveDates: [],
    leaves: [],
    slotDurationMinutes: 30
  } : doctors[0]);
  
  const [activeTab, setActiveTab] = useState<'schedule' | 'availability'>('schedule');

  // Consultation Modal State
  const [consultingApt, setConsultingApt] = useState<Appointment | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([
    {
      id: 'rx-new-1',
      medicineName: '',
      dosage: '1 tablet (500mg)',
      frequency: 'Twice daily after meals',
      frequencyTimesPerDay: 2,
      timingSlots: ['Morning', 'Night'],
      durationDays: 5,
      instructions: 'Take with plenty of water after food'
    }
  ]);
  const [aiPostSummary, setAiPostSummary] = useState<AIPostVisitSummary | null>(null);
  const [generatingPostAI, setGeneratingPostAI] = useState(false);
  const [submittingNotes, setSubmittingNotes] = useState(false);

  // Pre-visit dossier viewer
  const [viewingPreDossierApt, setViewingPreDossierApt] = useState<Appointment | null>(null);

  // Medical History Dossier Viewer (HIPAA compliant read-only modal)
  const [viewingDossierPatient, setViewingDossierPatient] = useState<{ id: string; name: string } | null>(null);

  // Doctor appointments
  const doctorAppointments = appointments.filter(a => 
    a && (
      a.doctorId === currentDoctor?.id || 
      (currentDoctor?.userId && a.doctorId === currentDoctor.userId) ||
      (currentDoctor?.name && a.doctorName && a.doctorName.toLowerCase().includes(currentDoctor.name.toLowerCase()))
    )
  );
  const upcomingAppointments = doctorAppointments.filter(a => a && a.status === 'confirmed');
  const pastAppointments = doctorAppointments.filter(a => a && a.status === 'completed');
  const conflictAppointments = doctorAppointments.filter(a => a && a.status === 'reschedule_required');

  // Open consultation workflow
  const startConsultation = (apt: Appointment) => {
    setConsultingApt(apt);
    setDiagnosis(apt.diagnosis || '');
    setClinicalNotes(apt.clinicalNotes || '');
    setFollowUpDate(apt.followUpDate || '');
    setPrescriptions(apt.prescriptions && apt.prescriptions.length > 0 ? apt.prescriptions : [
      {
        id: `rx-${Date.now()}`,
        medicineName: '',
        dosage: '1 tablet',
        frequency: 'Twice daily after meals',
        frequencyTimesPerDay: 2,
        timingSlots: ['Morning', 'Night'],
        durationDays: 5,
        instructions: 'Take with water after meals'
      }
    ]);
    setAiPostSummary(apt.aiPostVisitSummary || null);
  };

  // Prescription list operations
  const addPrescriptionRow = () => {
    setPrescriptions(prev => [
      ...prev,
      {
        id: `rx-${Date.now()}`,
        medicineName: '',
        dosage: '1 tablet',
        frequency: 'Once daily in morning',
        frequencyTimesPerDay: 1,
        timingSlots: ['Morning'],
        durationDays: 7,
        instructions: 'Take with water'
      }
    ]);
  };

  const removePrescriptionRow = (id: string) => {
    setPrescriptions(prev => prev.filter(p => p.id !== id));
  };

  const updatePrescriptionRow = (id: string, field: keyof PrescriptionItem, val: any) => {
    setPrescriptions(prev => prev.map(p => {
      if (p.id !== id) return p;
      return { ...p, [field]: val };
    }));
  };

  // Generate AI Post-Visit Summary with Gemini 3.7 Flash
  const handleGeneratePostVisitAI = async () => {
    if (!diagnosis.trim()) {
      alert('Please enter a provisional diagnosis before generating patient-friendly care summary.');
      return;
    }

    try {
      setGeneratingPostAI(true);
      const validPrescriptions = prescriptions.filter(p => p.medicineName.trim());
      const summary = await api.generateAIPostVisit({
        clinicalNotes: clinicalNotes || 'Standard clinical evaluation performed.',
        diagnosis,
        prescriptions: validPrescriptions,
        followUpDate
      });
      setAiPostSummary(summary);
    } catch (err: any) {
      console.error('Error generating AI post-visit:', err);
    } finally {
      setGeneratingPostAI(false);
    }
  };

  // Finalize consultation & submit
  const handleCompleteConsultation = async () => {
    if (!consultingApt || !diagnosis.trim()) {
      alert('Please provide a diagnosis.');
      return;
    }

    try {
      setSubmittingNotes(true);
      const validPrescriptions = prescriptions.filter(p => p.medicineName.trim());
      await api.submitConsultationNotes(consultingApt.id, {
        diagnosis,
        clinicalNotes,
        prescriptions: validPrescriptions,
        followUpDate,
        aiPostVisitSummary: aiPostSummary || undefined
      });
      setConsultingApt(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to submit consultation notes');
    } finally {
      setSubmittingNotes(false);
    }
  };

  if (!currentDoctor) {
    return <div className="p-8 text-center text-slate-500 dark:text-slate-400">No doctor profile found.</div>;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Doctor Profile Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 transition-colors">
        <div className="flex items-center gap-4">
          <img
            src={currentDoctor.avatar}
            alt={currentDoctor.name}
            className="w-16 h-16 rounded-2xl object-cover ring-1 border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Dr. {currentDoctor.name}</h2>
              <span className="text-xs px-3 py-0.5 rounded-full font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                {currentDoctor.specialization}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              {currentDoctor.qualifications} • Suite {currentDoctor.roomNumber}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              Consultation Hours: <strong className="text-slate-700 dark:text-slate-300">{currentDoctor.workingHours.start} - {currentDoctor.workingHours.end}</strong> ({currentDoctor.slotDurationMinutes} min slots)
            </p>
          </div>
        </div>

        {/* Doctor Quick Tabs */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-full text-xs font-medium border border-slate-200/70 dark:border-slate-700/60">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'schedule'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Patient Schedule ({upcomingAppointments.length})
          </button>

          <button
            onClick={() => setActiveTab('availability')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'availability'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5" /> Availability & Leaves
          </button>
        </div>
      </div>

      {/* --- TAB 1: SCHEDULE & PATIENTS --- */}
      {activeTab === 'schedule' && (
        <div className="space-y-6">
          {/* Leave Conflicts Notice if any */}
          {conflictAppointments.length > 0 && (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-900/60 rounded-2xl flex items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0" />
                <p className="text-xs text-amber-900 dark:text-amber-200">
                  <strong>{conflictAppointments.length} appointment(s)</strong> flagged for rescheduling due to physician leave dates. Automated patient notifications dispatched.
                </p>
              </div>
            </div>
          )}

          {/* Upcoming Consultations */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Upcoming Patient Consultations ({upcomingAppointments.length})
              </h3>
              <span className="text-xs text-slate-400 dark:text-slate-500">Chronological clinical queue</span>
            </div>

            {upcomingAppointments.length === 0 ? (
              <div className="p-10 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs text-slate-400 dark:text-slate-500 transition-colors">
                <Calendar className="w-10 h-10 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-medium">No pending appointments on schedule.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {upcomingAppointments.map(apt => {
                  const urgency = apt.aiPreVisitSummary?.urgencyLevel || 'Medium';
                  const urgencyStyles = {
                    Emergency: 'bg-rose-600 text-white animate-pulse',
                    High: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900',
                    Medium: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900',
                    Low: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                  }[urgency];

                  const dateObj = new Date(apt.date + 'T00:00:00');
                  const monthName = isNaN(dateObj.getTime())
                    ? 'DATE'
                    : dateObj.toLocaleString('en-US', { month: 'short' });
                  const dayNum = isNaN(dateObj.getTime())
                    ? apt.date
                    : dateObj.getDate();

                  return (
                    <div
                      key={apt.id}
                      className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md transition flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded-2xl border border-blue-100 dark:border-blue-900/50 flex flex-col items-center justify-center shrink-0">
                              <span className="text-[9px] font-bold text-red-500 uppercase">{monthName}</span>
                              <span className="text-base font-bold text-slate-800 dark:text-white leading-none">{dayNum}</span>
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-base font-bold text-slate-900 dark:text-white">{apt.patientName}</h4>
                                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">({apt.patientAge}y, {apt.patientGender})</span>
                              </div>
                              <span className="text-xs text-slate-400 dark:text-slate-500">Phone: {apt.patientPhone}</span>
                            </div>
                          </div>

                          <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full border ${urgencyStyles}`}>
                            Urgency: {urgency}
                          </span>
                        </div>

                        <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs space-y-1.5">
                          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                            <span>⏰ Slot: <strong className="text-slate-800 dark:text-slate-200">{apt.timeSlot}</strong> ({apt.durationMinutes}m)</span>
                            <span>Suite: <strong className="text-slate-800 dark:text-slate-200">{currentDoctor.roomNumber}</strong></span>
                          </div>
                          <div>
                            <strong className="text-slate-700 dark:text-slate-300">Patient Symptoms:</strong>
                            <p className="text-slate-600 dark:text-slate-400 italic mt-0.5">"{apt.symptoms}"</p>
                          </div>
                          {apt.allergies && apt.allergies.length > 0 && (
                            <div className="text-rose-700 dark:text-rose-400 font-semibold pt-1 border-t border-slate-200/50 dark:border-slate-700/50">
                              ⚠️ Allergies: {apt.allergies.join(', ')}
                            </div>
                          )}
                        </div>

                        {/* AI Pre-Visit Diagnostic Insights Pill */}
                        {apt.aiPreVisitSummary && (
                          <div className="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl text-xs space-y-1.5">
                            <div className="flex items-center justify-between font-bold text-indigo-950 dark:text-indigo-200">
                              <span className="flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> AI Diagnostic Triage
                              </span>
                              <button
                                onClick={() => setViewingPreDossierApt(apt)}
                                className="text-[11px] text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-bold hover:underline cursor-pointer"
                              >
                                View Pre-Visit AI →
                              </button>
                            </div>
                            <p className="text-indigo-900 dark:text-indigo-300 line-clamp-1 italic">"{apt.aiPreVisitSummary.chiefComplaint}"</p>
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                        <button
                          onClick={() => setViewingDossierPatient({ id: apt.patientId, name: apt.patientName })}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition cursor-pointer shadow-xs flex items-center gap-1.5"
                        >
                          <History className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Medical History</span>
                        </button>

                        <button
                          onClick={() => startConsultation(apt)}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Stethoscope className="w-3.5 h-3.5" /> Start Consultation & Rx
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Past Consultations */}
          <div className="pt-6">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-600 dark:text-slate-400" /> Completed Consultations ({pastAppointments.length})
            </h3>

            <div className="space-y-3">
              {pastAppointments.map(apt => (
                <div
                  key={apt.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">{apt.patientName}</span>
                      <span className="text-xs bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold border border-emerald-200 dark:border-emerald-900">
                        Completed
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Date: <strong className="text-slate-700 dark:text-slate-300">{apt.date}</strong> at {apt.timeSlot} • Diagnosis: <strong className="text-slate-700 dark:text-slate-300">{apt.diagnosis}</strong>
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setViewingDossierPatient({ id: apt.patientId, name: apt.patientName })}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition cursor-pointer shadow-xs flex items-center gap-1"
                    >
                      <History className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Chart</span>
                    </button>
                    <button
                      onClick={() => startConsultation(apt)}
                      className="px-4 py-2 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-xl border border-blue-200 dark:border-blue-800 transition cursor-pointer shadow-xs"
                    >
                      View / Edit Notes
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 2: AVAILABILITY & LEAVE DAYS --- */}
      {activeTab === 'availability' && (
        <DoctorAvailabilityManager doctor={currentDoctor} onUpdate={onRefresh} />
      )}

      {/* --- MODAL 1: PRE-VISIT DOSSIER VIEWER --- */}
      {viewingPreDossierApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] transition-colors"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pre-Visit AI Triage: {viewingPreDossierApt.patientName}
                </h3>
              </div>
              <button onClick={() => setViewingPreDossierApt(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-400 dark:text-slate-500">Age/Gender:</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200">{viewingPreDossierApt.patientAge}y, {viewingPreDossierApt.patientGender}</p>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500">Duration & Severity:</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200">{viewingPreDossierApt.symptomDuration} ({viewingPreDossierApt.severityScale}/10)</p>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500">Allergies:</span>
                  <p className="font-bold text-rose-700 dark:text-rose-400">{viewingPreDossierApt.allergies?.join(', ') || 'None reported'}</p>
                </div>
              </div>

              <div>
                <strong className="text-slate-700 dark:text-slate-300 block mb-1">Patient Described Symptoms:</strong>
                <p className="p-3.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-800 dark:text-slate-200 italic leading-relaxed">
                  "{viewingPreDossierApt.symptoms}"
                </p>
              </div>

              {viewingPreDossierApt.aiPreVisitSummary && (
                <div className="p-4 bg-blue-50/70 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-900/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-950 dark:text-blue-200">Synthesized Chief Complaint:</span>
                    <span className="px-2.5 py-0.5 rounded-full font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-[10px] border border-blue-200 dark:border-blue-800">
                      {viewingPreDossierApt.aiPreVisitSummary.urgencyLevel} Urgency
                    </span>
                  </div>
                  <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">{viewingPreDossierApt.aiPreVisitSummary.chiefComplaint}</p>

                  <div className="space-y-1.5 pt-2 border-t border-blue-200/60 dark:border-blue-900/50">
                    <strong className="text-blue-900 dark:text-blue-300 block font-bold">Suggested Clinical Inquiries for Doctor:</strong>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                      {viewingPreDossierApt.aiPreVisitSummary.suggestedQuestions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>

                  {viewingPreDossierApt.aiPreVisitSummary.potentialRedFlags?.length > 0 && (
                    <div className="pt-2 border-t border-blue-200/60 dark:border-blue-900/50 text-rose-800 dark:text-rose-300">
                      <strong>Red Flags to Monitor: </strong>
                      {viewingPreDossierApt.aiPreVisitSummary.potentialRedFlags.join(' • ')}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <button
                onClick={() => {
                  const apt = viewingPreDossierApt;
                  setViewingPreDossierApt(null);
                  setViewingDossierPatient({ id: apt.patientId, name: apt.patientName });
                }}
                className="px-4 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-xl border border-blue-200 dark:border-blue-800 transition"
              >
                View Full Patient Medical Chart
              </button>
              <button
                onClick={() => setViewingPreDossierApt(null)}
                className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* --- MODAL 2: CONDUCT CONSULTATION & PRESCRIPTION BUILDER --- */}
      {consultingApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh] transition-colors"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Clinical Consultation: {consultingApt.patientName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Date: {consultingApt.date} at {consultingApt.timeSlot} • Room: {currentDoctor.roomNumber}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setViewingDossierPatient({ id: consultingApt.patientId, name: consultingApt.patientName })}
                  className="px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-semibold flex items-center space-x-1"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>View Patient History</span>
                </button>
                <button onClick={() => setConsultingApt(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
              {/* Diagnosis */}
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                  Clinical Diagnosis *
                </label>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={e => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Episodic Migraine with Aura (ICD-10 G43.1)"
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                />
              </div>

              {/* Examination & Clinical Notes */}
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                  Examination Findings & Clinical Notes
                </label>
                <textarea
                  value={clinicalNotes}
                  onChange={e => setClinicalNotes(e.target.value)}
                  placeholder="e.g. Patient oriented x3. Fundoscopy clear, cranial nerves II-XII intact. No motor deficits. Advised hydration, abortive Sumatriptan, and daily magnesium prophylaxis..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Prescription Builder */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                    Prescription & Medication Roadmap
                  </label>
                  <button
                    type="button"
                    onClick={addPrescriptionRow}
                    className="px-3 py-1 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 font-bold text-xs rounded-lg border border-blue-200 dark:border-blue-800 flex items-center gap-1 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Medicine
                  </button>
                </div>

                <div className="space-y-2.5">
                  {prescriptions.map((rx, idx) => (
                    <div
                      key={rx.id}
                      className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Medicine & Strength</label>
                        <input
                          type="text"
                          value={rx.medicineName}
                          onChange={e => updatePrescriptionRow(rx.id, 'medicineName', e.target.value)}
                          placeholder="e.g. Sumatriptan (50mg)"
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Frequency</label>
                        <input
                          type="text"
                          value={rx.frequency}
                          onChange={e => updatePrescriptionRow(rx.id, 'frequency', e.target.value)}
                          placeholder="e.g. Twice daily after food"
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Duration</label>
                        <input
                          type="number"
                          value={rx.durationDays}
                          onChange={e => updatePrescriptionRow(rx.id, 'durationDays', Number(e.target.value))}
                          placeholder="Days"
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Timings</label>
                        <span className="text-[10px] text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-1 rounded-md block truncate font-medium border border-blue-100 dark:border-blue-900/50">
                          {rx.timingSlots?.join(', ') || 'Morning'}
                        </span>
                      </div>

                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removePrescriptionRow(rx.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Follow Up Date */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Recommended Follow-up Date</label>
                  <input
                    type="date"
                    value={followUpDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setFollowUpDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleGeneratePostVisitAI}
                    disabled={generatingPostAI || !diagnosis.trim()}
                    className="w-full py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${generatingPostAI ? 'animate-spin' : ''}`} />
                    {generatingPostAI ? 'Generating summary...' : 'Generate Patient Care Instructions'}
                  </button>
                </div>
              </div>

              {/* Patient Care Instructions Preview */}
              {aiPostSummary && (
                <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Patient Care Instructions (Preview)
                    </span>
                    <span className="text-[10px] text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full font-bold">
                      Ready to Dispatch
                    </span>
                  </div>
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{aiPostSummary.patientFriendlySummary}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setConsultingApt(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={submittingNotes || !diagnosis.trim()}
                onClick={handleCompleteConsultation}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingNotes ? 'Dispatching...' : 'Finalize & Send Care Plan to Patient'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* --- MODAL 3: HIPAA COMPLIANT PATIENT MEDICAL DOSSIER --- */}
      {viewingDossierPatient && (
        <DoctorPatientDossierModal
          patientId={viewingDossierPatient.id}
          patientName={viewingDossierPatient.name}
          currentUser={currentUser}
          onClose={() => setViewingDossierPatient(null)}
        />
      )}
    </div>
  );
};
