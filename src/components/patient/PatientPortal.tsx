import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Doctor, Appointment, User, AIPreVisitSummary, AIPostVisitSummary, MedicationReminder } from '../../types';
import { api } from '../../lib/api';
import { PatientMedicalHistory } from './PatientMedicalHistory';
import { AISymptomChecker } from './AISymptomChecker';
import {
  Search,
  Calendar,
  Clock,
  MapPin,
  Star,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Download,
  Pill,
  FileText,
  User as UserIcon,
  ChevronRight,
  Stethoscope,
  Info,
  RotateCcw,
  X,
  Plus,
  ShieldCheck,
  History
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface Props {
  currentUser: User;
  doctors: Doctor[];
  appointments: Appointment[];
  medications: MedicationReminder[];
  initialDoctorId?: string;
  onRefresh: () => void;
  onOpenCalendar: () => void;
  onOpenEmails: () => void;
}

export const PatientPortal: React.FC<Props> = ({
  currentUser,
  doctors,
  appointments,
  medications,
  initialDoctorId,
  onRefresh,
  onOpenCalendar,
  onOpenEmails
}) => {
  const [activeTab, setActiveTab] = useState<'symptoms' | 'find' | 'appointments' | 'medications' | 'history'>('find');
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('All');
  
  // Booking Modal State
  const [bookingDoctor, setBookingDoctor] = useState<Doctor | null>(null);

  // Direct bridge from AI Symptom Analyzer to Doctor Booking
  const handleBookWithSpecialty = (specialty: string, initialSymptoms?: string, aiResult?: any) => {
    if (initialSymptoms) {
      setSymptoms(initialSymptoms);
    }
    if (aiResult) {
      setAiPreSummary({
        urgencyLevel: aiResult.urgencyLevel,
        chiefComplaint: aiResult.chiefComplaint,
        suggestedQuestions: aiResult.suggestedDoctorQuestions || [],
        potentialRedFlags: aiResult.redFlags || [],
        clinicalSummary: aiResult.summary || '',
        recommendedSpecialty: aiResult.recommendedSpecialty,
        homeCareGuidance: aiResult.homeCareGuidance,
        generatedAt: aiResult.generatedAt || new Date().toISOString()
      });
    }

    // Try finding matching doctor
    const matched = doctors.find(d => 
      d && (
        (d.specialization && specialty && d.specialization.toLowerCase().includes(specialty.toLowerCase())) ||
        (specialty && specialty.toLowerCase().includes(d.specialization?.toLowerCase() || ''))
      )
    );

    if (matched) {
      setBookingDoctor(matched);
      setActiveTab('find');
    } else {
      setSelectedSpecialty('All');
      setSearchQuery(specialty);
      setActiveTab('find');
    }
  };

  // Auto-open booking modal if initialDoctorId is provided
  useEffect(() => {
    if (initialDoctorId && doctors.length > 0) {
      const targetDoc = doctors.find(d => d.id === initialDoctorId);
      if (targetDoc) {
        setBookingDoctor(targetDoc);
        setActiveTab('find');
      }
    }
  }, [initialDoctorId, doctors]);

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [availableSlotsData, setAvailableSlotsData] = useState<{
    date: string;
    isOnLeave: boolean;
    leaveReason?: string;
    isOffDay?: boolean;
    message?: string;
    slots: { time: string; available: boolean; isBreak: boolean; isBooked: boolean }[];
  } | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Symptoms & AI Pre-visit State
  const [symptoms, setSymptoms] = useState('');
  const [symptomDuration, setSymptomDuration] = useState('3 days');
  const [severityScale, setSeverityScale] = useState(5);
  const [existingConditions, setExistingConditions] = useState('');
  const [allergiesInput, setAllergiesInput] = useState(currentUser.allergies?.join(', ') || 'Penicillin');
  const [aiPreSummary, setAiPreSummary] = useState<AIPreVisitSummary | null>(null);
  const [generatingAIPre, setGeneratingAIPre] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccessApt, setBookingSuccessApt] = useState<Appointment | null>(null);

  // Reschedule Modal State
  const [rescheduleApt, setRescheduleApt] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>('');
  const [rescheduleSlot, setRescheduleSlot] = useState<string>('');
  const [rescheduleSlotsData, setRescheduleSlotsData] = useState<any>(null);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  // View AI Post-visit Summary Modal
  const [viewingPostSummaryApt, setViewingPostSummaryApt] = useState<Appointment | null>(null);

  // Dynamic Specialties list from all registered physicians
  const specialties = useMemo(() => {
    const list = ['All', 'Cardiology', 'Neurology', 'Dermatology', 'Orthopedics', 'Pediatrics', 'General Medicine'];
    doctors.forEach(d => {
      if (d?.specialization && !list.includes(d.specialization)) {
        list.push(d.specialization);
      }
    });
    return list;
  }, [doctors]);

  // Load available slots when booking doctor or date changes
  useEffect(() => {
    if (bookingDoctor && selectedDate) {
      loadSlots(bookingDoctor.id, selectedDate);
    }
  }, [bookingDoctor, selectedDate]);

  const loadSlots = async (doctorId: string, date: string) => {
    try {
      setLoadingSlots(true);
      setSelectedSlot('');
      const data = await api.getAvailableSlots(doctorId, date);
      setAvailableSlotsData(data);
    } catch (err) {
      console.warn('Backend slot lookup fallback:', err);
      if (bookingDoctor) {
        const dateObj = new Date(date + 'T12:00:00Z');
        const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) as any;
        const isOffDay = bookingDoctor.workingDays ? !bookingDoctor.workingDays.includes(dayName) : false;
        
        if (isOffDay) {
          setAvailableSlotsData({
            date,
            isOnLeave: false,
            isOffDay: true,
            dayName,
            slots: []
          });
        } else {
          const start = bookingDoctor.workingHours?.start || '09:00';
          const end = bookingDoctor.workingHours?.end || '17:00';
          const duration = bookingDoctor.slotDurationMinutes || 30;
          const [sH, sM] = start.split(':').map(Number);
          const [eH, eM] = end.split(':').map(Number);
          const startMin = (isNaN(sH) ? 9 : sH) * 60 + (isNaN(sM) ? 0 : sM);
          const endMin = (isNaN(eH) ? 17 : eH) * 60 + (isNaN(eM) ? 0 : eM);

          const doctorAppointmentsForDay = appointments.filter(a => 
            (a.doctorId === doctorId || a.doctorId === bookingDoctor.id || a.doctorId === bookingDoctor.userId) &&
            a.date === date && 
            (a.status === 'confirmed' || a.status === 'completed')
          );
          const bookedTimes = new Set(doctorAppointmentsForDay.map(a => a.timeSlot));

          const slots = [];
          for (let m = startMin; m + duration <= endMin; m += duration) {
            const h = Math.floor(m / 60);
            const min = m % 60;
            const time = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
            const isLunch = m >= 13 * 60 && m < 14 * 60;
            const isBooked = bookedTimes.has(time);
            slots.push({
              time,
              available: !isLunch && !isBooked,
              isBreak: isLunch,
              breakReason: isLunch ? 'Lunch Break' : undefined,
              isBooked
            });
          }
          setAvailableSlotsData({
            date,
            isOnLeave: false,
            dayName,
            workingHours: { start, end },
            slotDurationMinutes: duration,
            slots
          });
        }
      }
    } finally {
      setLoadingSlots(false);
    }
  };

  // Trigger Gemini AI Pre-visit symptom analysis
  const handleAnalyzeSymptoms = async () => {
    if (!symptoms.trim()) return;
    try {
      setGeneratingAIPre(true);
      const summary = await api.generateAIPreVisit({
        symptoms,
        duration: symptomDuration,
        severity: severityScale,
        patientAge: currentUser.age,
        patientGender: currentUser.gender,
        existingConditions: existingConditions.split(',').map(s => s.trim()).filter(Boolean),
        allergies: allergiesInput.split(',').map(s => s.trim()).filter(Boolean),
        specialization: bookingDoctor?.specialization
      });
      setAiPreSummary(summary);
    } catch (err: any) {
      console.error('AI Pre-visit error:', err);
    } finally {
      setGeneratingAIPre(false);
    }
  };

  // Submit appointment booking
  const handleConfirmBooking = async () => {
    if (!bookingDoctor || !selectedDate || !selectedSlot || !symptoms.trim()) {
      setBookingError('Please complete all required fields and select an available time slot.');
      return;
    }

    try {
      setBookingLoading(true);
      setBookingError('');

      const apt = await api.bookAppointment({
        patientId: currentUser.id,
        doctorId: bookingDoctor.id,
        doctorEmail: bookingDoctor.email,
        doctorName: bookingDoctor.name,
        doctorUserId: bookingDoctor.userId,
        doctorPhone: bookingDoctor.phone,
        doctorSpecialization: bookingDoctor.specialization,
        doctorRoomNumber: bookingDoctor.roomNumber,
        date: selectedDate,
        timeSlot: selectedSlot,
        symptoms,
        symptomDuration,
        severityScale,
        existingConditions: existingConditions.split(',').map(s => s.trim()).filter(Boolean),
        allergies: allergiesInput.split(',').map(s => s.trim()).filter(Boolean),
        aiPreVisitSummary: aiPreSummary || undefined
      });

      setBookingSuccessApt(apt);
      onRefresh();

      // Confetti celebratory burst
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {}
    } catch (err: any) {
      setBookingError(err.message || 'Slot conflict: This slot was just reserved. Please pick another.');
      // Refresh slots
      if (bookingDoctor) loadSlots(bookingDoctor.id, selectedDate);
    } finally {
      setBookingLoading(false);
    }
  };

  // Handle Reschedule flow
  const openRescheduleModal = async (apt: Appointment) => {
    setRescheduleApt(apt);
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + 2);
    const dateStr = nextDate.toISOString().split('T')[0];
    setRescheduleDate(dateStr);
    setRescheduleSlot('');
    try {
      const data = await api.getAvailableSlots(apt.doctorId, dateStr);
      setRescheduleSlotsData(data);
    } catch (err) {}
  };

  const handleRescheduleDateChange = async (date: string) => {
    setRescheduleDate(date);
    setRescheduleSlot('');
    if (rescheduleApt) {
      try {
        const data = await api.getAvailableSlots(rescheduleApt.doctorId, date);
        setRescheduleSlotsData(data);
      } catch (err) {}
    }
  };

  const submitReschedule = async () => {
    if (!rescheduleApt || !rescheduleDate || !rescheduleSlot) return;
    try {
      setRescheduleLoading(true);
      await api.rescheduleAppointment(rescheduleApt.id, rescheduleDate, rescheduleSlot);
      setRescheduleApt(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to reschedule');
    } finally {
      setRescheduleLoading(false);
    }
  };

  // Filtered Doctors
  const filteredDoctors = doctors.filter(doc => {
    if (!doc) return false;
    const matchesSearch = (doc.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.specialization || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.qualifications || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSpecialty = selectedSpecialty === 'All' || (doc.specialization || '').toLowerCase() === selectedSpecialty.toLowerCase();
    return matchesSearch && matchesSpecialty;
  });

  // Patient's appointments
  const myAppointments = appointments.filter(a => a && a.patientId === currentUser?.id);
  const actionRequiredAppointments = myAppointments.filter(a => a && a.status === 'reschedule_required');
  const upcomingAppointments = myAppointments.filter(a => a && a.status === 'confirmed');
  const pastAppointments = myAppointments.filter(a => a && (a.status === 'completed' || a.status === 'cancelled'));

  // Adherence calculation
  const myMedications = medications.filter(m => m && m.patientId === currentUser?.id);
  const takenCount = myMedications.filter(m => m && m.status === 'taken').length;
  const adherencePercent = myMedications.length > 0 ? Math.round((takenCount / myMedications.length) * 100) : 100;

  return (
    <div className="space-y-6 pb-12">
      {/* Sub-Navigation Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 gap-3">
        <div className="flex flex-wrap items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-full text-xs font-medium border border-slate-200/70 dark:border-slate-700/60">
          <button
            onClick={() => setActiveTab('symptoms')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'symptoms'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> AI Symptom Checker
          </button>

          <button
            onClick={() => setActiveTab('find')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'find'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Book Consultation
          </button>

          <button
            onClick={() => setActiveTab('appointments')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-2 relative cursor-pointer ${
              activeTab === 'appointments'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> My Appointments ({myAppointments.length})
            {actionRequiredAppointments.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('medications')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'medications'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Pill className="w-3.5 h-3.5" /> Prescriptions ({myMedications.length})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" /> Medical History & Records
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
          <span>Patient: <strong className="text-slate-800 dark:text-slate-200">{currentUser.name}</strong></span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span>Blood: <strong className="text-slate-800 dark:text-slate-200">{currentUser.bloodGroup || 'O+'}</strong></span>
        </div>
      </div>

      {/* Action Required Banner for Doctor Leave */}
      {actionRequiredAppointments.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-900/60 rounded-2xl flex items-start justify-between gap-4 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-200/80 dark:bg-amber-900/80 text-amber-800 dark:text-amber-200 flex items-center justify-center shrink-0 font-bold">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Action Required: Physician Approved Leave on Your Appointment Date
              </h4>
              <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                Your appointment with <strong>Dr. {actionRequiredAppointments[0].doctorName}</strong> on{' '}
                <strong>{actionRequiredAppointments[0].date} at {actionRequiredAppointments[0].timeSlot}</strong> requires
                rescheduling due to approved doctor leave. Please pick a priority replacement slot.
              </p>
            </div>
          </div>

          <button
            onClick={() => openRescheduleModal(actionRequiredAppointments[0])}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition shrink-0 shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reschedule Now
          </button>
        </motion.div>
      )}

      {/* --- TAB 0: AI SYMPTOM CHECKER & TRIAGE --- */}
      {activeTab === 'symptoms' && (
        <AISymptomChecker
          currentUser={currentUser}
          doctors={doctors}
          onBookWithSpecialty={handleBookWithSpecialty}
        />
      )}

      {/* --- TAB 1: FIND & BOOK DOCTORS --- */}
      {activeTab === 'find' && (
        <div className="space-y-6">
          {/* Search & Specialty Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search specialist, condition, clinic..."
                  className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-hidden transition"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                {specialties.map(spec => (
                  <button
                    key={spec}
                    onClick={() => setSelectedSpecialty(spec)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      selectedSpecialty === spec
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/60 dark:border-slate-800'
                    }`}
                  >
                    {spec}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Doctors Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDoctors.map((doctor, idx) => (
              <div
                key={`${doctor.id}-${idx}`}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all p-6 flex flex-col justify-between"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3.5">
                    <img
                      src={doctor.avatar}
                      alt={doctor.name}
                      className="w-14 h-14 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                    />
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {doctor.name?.startsWith('Dr.') ? doctor.name : `Dr. ${doctor.name || 'Physician'}`}
                        </h3>
                        <span className="flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md border border-amber-200/60 dark:border-amber-900/50 shrink-0">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> {doctor.rating || 5.0}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{doctor.specialization || 'General Medicine'}</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">{doctor.qualifications || 'MD, Medical Board Certified'}</p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {doctor.bio || 'Dedicated medical practitioner serving NishCare patients.'}
                  </p>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <div>
                      <span>Experience: </span>
                      <strong className="text-slate-800 dark:text-slate-200">{doctor.experienceYears || 5} yrs</strong>
                    </div>
                    <div>
                      <span>Slot Length: </span>
                      <strong className="text-slate-800 dark:text-slate-200">{doctor.slotDurationMinutes || 30} mins</strong>
                    </div>
                    <div>
                      <span>Clinic Suite: </span>
                      <strong className="text-slate-800 dark:text-slate-200">{doctor.roomNumber || 'Room 304'}</strong>
                    </div>
                    <div>
                      <span>Hours: </span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {doctor.workingHours?.start || '09:00'} - {doctor.workingHours?.end || '17:00'}
                      </strong>
                    </div>
                  </div>

                  {doctor.leaveDates && doctor.leaveDates.length > 0 && (
                    <div className="text-[10px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 rounded-xl border border-amber-200 dark:border-amber-900/60">
                      Physician Leave on: {doctor.leaveDates.join(', ')}
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Suite {doctor.roomNumber}
                  </div>

                  <button
                    onClick={() => {
                      setBookingDoctor(doctor);
                      setSymptoms('');
                      setAiPreSummary(null);
                      setBookingSuccessApt(null);
                      setBookingError('');
                    }}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" /> Book Consultation
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- TAB 2: MY APPOINTMENTS --- */}
      {activeTab === 'appointments' && (
        <div className="space-y-6">
          {/* Upcoming Appointments */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Confirmed Upcoming Consultations ({upcomingAppointments.length})
              </h3>
            </div>

            {upcomingAppointments.length === 0 ? (
              <div className="p-10 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs text-slate-400 dark:text-slate-500 transition-colors">
                <Calendar className="w-10 h-10 mx-auto mb-2.5 text-slate-300 dark:text-slate-700" />
                <p className="text-xs font-medium">You have no upcoming consultations scheduled.</p>
                <button
                  onClick={() => setActiveTab('find')}
                  className="mt-3.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                >
                  Book a Specialist
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map(apt => {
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
                      className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors"
                    >
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/30 dark:bg-blue-950/20">
                        <div className="flex items-start gap-4">
                          {/* Professional Date Badge */}
                          <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center shrink-0 shadow-xs">
                            <span className="text-[10px] font-bold text-red-500 uppercase">{monthName}</span>
                            <span className="text-2xl font-bold text-slate-800 dark:text-white leading-tight">{dayNum}</span>
                          </div>

                          <div className="space-y-1">
                            <h3 className="font-bold text-base text-slate-800 dark:text-white">Dr. {apt.doctorName}, {apt.doctorSpecialization}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {apt.doctorRoomNumber} • {apt.timeSlot} ({apt.durationMinutes} mins)
                            </p>
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              <span className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-full text-[10px] font-bold flex items-center gap-1.5 shadow-xs">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Confirmed
                              </span>
                              {apt.googleCalendarHtmlLink && (
                                <a
                                  href={apt.googleCalendarHtmlLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-[10px] font-bold flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 shadow-xs transition"
                                >
                                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Synced to GCal
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col gap-2 w-full md:w-auto">
                          <button
                            onClick={() => openRescheduleModal(apt)}
                            className="flex-1 sm:flex-none px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer shadow-xs"
                          >
                            Reschedule
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm('Are you sure you want to cancel this appointment?')) {
                                await api.cancelAppointment(apt.id, 'Cancelled by patient');
                                onRefresh();
                              }
                            }}
                            className="flex-1 sm:flex-none px-4 py-2 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 rounded-xl text-xs font-bold hover:bg-red-100 dark:hover:bg-red-900/50 transition cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>

                      {/* AI Pre-Visit Insight Card */}
                      {apt.aiPreVisitSummary ? (
                        <div className="p-4 bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl flex gap-3.5 items-start">
                          <div className="p-2 bg-indigo-600 rounded-xl text-white text-xs font-bold shrink-0">
                            AI
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200 uppercase tracking-tight">
                                Pre-visit Summary for Doctor
                              </h4>
                              <span className="px-2 py-0.5 bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 rounded text-[9px] font-black uppercase border border-orange-200 dark:border-orange-900/60">
                                {apt.aiPreVisitSummary.urgencyLevel} Urgency
                              </span>
                            </div>
                            <p className="text-xs text-indigo-900 dark:text-indigo-300 leading-relaxed italic">
                              "{apt.aiPreVisitSummary.chiefComplaint}"
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                          <strong className="text-slate-700 dark:text-slate-300">Reported Symptoms:</strong> {apt.symptoms}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Past Consultations & AI Post-Visit Summaries */}
          <div className="pt-4">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-600 dark:text-slate-400" /> Past Consultations & Clinical Summaries ({pastAppointments.length})
            </h3>

            <div className="space-y-3">
              {pastAppointments.map(apt => (
                <div
                  key={apt.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-800 dark:text-slate-200">Dr. {apt.doctorName} ({apt.doctorSpecialization})</span>
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${
                        apt.status === 'completed' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}>
                        {apt.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Date: <strong className="text-slate-700 dark:text-slate-300">{apt.date}</strong> at {apt.timeSlot} • Diagnosis: <strong className="text-slate-700 dark:text-slate-300">{apt.diagnosis || 'Clinical Consultation'}</strong>
                    </p>
                  </div>

                  {apt.aiPostVisitSummary ? (
                    <button
                      onClick={() => setViewingPostSummaryApt(apt)}
                      className="px-4 py-2 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-xs font-bold rounded-xl border border-blue-200 dark:border-blue-800 flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> View AI Care Plan
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 dark:text-slate-500">Notes archived</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 3: MEDICATIONS & ADHERENCE --- */}
      {activeTab === 'medications' && (
        <div className="space-y-6">
          {/* Adherence Header Card */}
          <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 rounded-3xl p-6 text-white shadow-md shadow-blue-500/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2">
                <Pill className="w-5 h-5" />
                <h3 className="text-lg font-bold">Personal Medication Roadmap & Schedule</h3>
              </div>
              <p className="text-xs text-blue-100 leading-relaxed">
                Smart reminders generated directly from your physician’s prescriptions with background alert dispatch and adherence logging.
              </p>
            </div>

            <div className="bg-white/15 backdrop-blur-xs px-5 py-3 rounded-2xl border border-white/20 text-center shrink-0">
              <span className="text-xs uppercase tracking-wider font-semibold text-blue-100 block">Adherence Rate</span>
              <span className="text-3xl font-extrabold">{adherencePercent}%</span>
              <span className="text-[10px] text-blue-100 block mt-0.5">{takenCount} of {myMedications.length} doses logged</span>
            </div>
          </div>

          {/* Daily Schedule Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(['Morning', 'Afternoon', 'Evening', 'Night'] as const).map(slotName => {
              const slotReminders = myMedications.filter(m => m.timingSlot === slotName);
              return (
                <div key={slotName} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3 transition-colors">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">{slotName}</span>
                    <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full font-medium">
                      {slotReminders.length} doses
                    </span>
                  </div>

                  {slotReminders.length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500 py-6 text-center">No medications for {slotName.toLowerCase()}</p>
                  ) : (
                    <div className="space-y-2.5">
                      {slotReminders.map(rem => (
                        <div
                          key={rem.id}
                          className={`p-3.5 rounded-2xl border transition ${
                            rem.status === 'taken'
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60'
                              : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">{rem.medicineName}</h5>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">{rem.instructions}</p>
                            </div>
                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 shrink-0">{rem.scheduledTime}</span>
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              rem.status === 'taken' ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300'
                            }`}>
                              {rem.status === 'taken' ? '✓ Taken' : 'Pending'}
                            </span>

                            {rem.status !== 'taken' && (
                              <button
                                onClick={async () => {
                                  await api.updateMedicationStatus(rem.id, 'taken');
                                  onRefresh();
                                }}
                                className="px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border border-emerald-300 dark:border-emerald-800 rounded-lg shadow-2xs transition cursor-pointer"
                              >
                                Mark Taken
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* --- TAB 4: MEDICAL HISTORY & HIPAA RECORDS --- */}
      {activeTab === 'history' && (
        <PatientMedicalHistory currentUser={currentUser} appointments={appointments} />
      )}

      {/* --- MODAL 1: BOOKING & SYMPTOM FORM WITH GEMINI PRE-VISIT AI --- */}
      {bookingDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] transition-colors"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={bookingDoctor.avatar}
                  alt={bookingDoctor.name}
                  className="w-10 h-10 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Book Consultation with Dr. {bookingDoctor.name}
                  </h3>
                  <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                    {bookingDoctor.specialization} • Suite {bookingDoctor.roomNumber}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setBookingDoctor(null)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Booking Body */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {bookingSuccessApt ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Appointment Confirmed!</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      Your consultation with <strong>Dr. {bookingDoctor.name}</strong> has been secured for{' '}
                      <strong>{bookingSuccessApt.date} at {bookingSuccessApt.timeSlot}</strong>.
                    </p>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 max-w-md mx-auto text-left text-xs text-slate-600 dark:text-slate-300 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400 dark:text-slate-500">Patient:</span>
                      <strong className="text-slate-800 dark:text-slate-200">{currentUser.name}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 dark:text-slate-500">Clinic Room:</span>
                      <strong className="text-slate-800 dark:text-slate-200">{bookingDoctor.roomNumber}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 dark:text-slate-500">AI Urgency Level:</span>
                      <strong className="text-emerald-700 dark:text-emerald-400">{bookingSuccessApt.aiPreVisitSummary?.urgencyLevel || 'Standard'}</strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-3">
                    {bookingSuccessApt.googleCalendarHtmlLink && (
                      <a
                        href={bookingSuccessApt.googleCalendarHtmlLink}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-500/20"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Add to Google Calendar
                      </a>
                    )}
                    <button
                      onClick={() => {
                        setBookingDoctor(null);
                        setActiveTab('appointments');
                      }}
                      className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                    >
                      View My Appointments
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {bookingError && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{bookingError}</span>
                    </div>
                  )}

                  {/* Step 1: Date & Time Slot Selector */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      1. Select Consultation Date & Slot
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <input
                          type="date"
                          value={selectedDate}
                          min={new Date().toISOString().split('T')[0]}
                          onChange={e => setSelectedDate(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block">
                          Slot duration: {bookingDoctor.slotDurationMinutes} mins
                        </span>
                      </div>

                      <div className="sm:col-span-2">
                        {loadingSlots ? (
                          <div className="p-4 text-center text-xs text-slate-400 dark:text-slate-500">Loading available time slots...</div>
                        ) : availableSlotsData?.isOnLeave ? (
                          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-semibold">
                            ⚠️ Doctor is on leave on this date. Please select another date.
                          </div>
                        ) : availableSlotsData?.isOffDay ? (
                          <div className="p-3 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400">
                            Dr. {bookingDoctor.name} does not consult on scheduled off days.
                          </div>
                        ) : (
                          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800">
                            {availableSlotsData?.slots.map(slot => (
                              <button
                                key={slot.time}
                                type="button"
                                disabled={!slot.available}
                                onClick={() => setSelectedSlot(slot.time)}
                                className={`py-1.5 text-xs font-bold rounded-lg transition text-center cursor-pointer ${
                                  selectedSlot === slot.time
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : slot.available
                                    ? 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/60 border border-slate-200 dark:border-slate-700'
                                    : 'bg-slate-200/60 dark:bg-slate-800/40 text-slate-400 dark:text-slate-600 cursor-not-allowed line-through'
                                }`}
                              >
                                {slot.time}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Patient Symptoms & Health Context */}
                  <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                        2. Describe Your Symptoms & Concerns *
                      </label>
                      <button
                        type="button"
                        onClick={handleAnalyzeSymptoms}
                        disabled={generatingAIPre || !symptoms.trim()}
                        className="px-3 py-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5 shadow-2xs disabled:opacity-50 cursor-pointer"
                      >
                        <Sparkles className={`w-3.5 h-3.5 ${generatingAIPre ? 'animate-spin' : ''}`} />
                        {generatingAIPre ? 'Analyzing symptoms...' : 'Generate Doctor Summary'}
                      </button>
                    </div>

                    <textarea
                      value={symptoms}
                      onChange={e => setSymptoms(e.target.value)}
                      placeholder="e.g. Throbbing pain behind right eye for 3 days, nausea with bright lights, worsened by screen work..."
                      rows={3}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      required
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Duration</label>
                        <input
                          type="text"
                          value={symptomDuration}
                          onChange={e => setSymptomDuration(e.target.value)}
                          placeholder="e.g. 3 days, 2 weeks"
                          className="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Severity Rating: <strong>{severityScale}/10</strong>
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={severityScale}
                          onChange={e => setSeverityScale(Number(e.target.value))}
                          className="w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Known Allergies</label>
                        <input
                          type="text"
                          value={allergiesInput}
                          onChange={e => setAllergiesInput(e.target.value)}
                          placeholder="e.g. Penicillin"
                          className="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pre-Visit Health Summary */}
                  {aiPreSummary && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 bg-gradient-to-br from-blue-50/70 via-indigo-50/50 to-blue-50 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-2xl space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                            Pre-Visit Health Summary (For Doctor)
                          </h4>
                        </div>
                        <span className={`px-2.5 py-0.5 text-xs font-extrabold rounded-full ${
                          aiPreSummary.urgencyLevel === 'High' || aiPreSummary.urgencyLevel === 'Emergency'
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
                            : aiPreSummary.urgencyLevel === 'Medium'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900'
                            : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                        }`}>
                          Urgency Level: {aiPreSummary.urgencyLevel}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        <strong>Chief Complaint:</strong> {aiPreSummary.chiefComplaint}
                      </p>

                      <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                        <strong className="text-slate-800 dark:text-slate-200 block">Suggested Diagnostic Inquiries for Doctor:</strong>
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-400">
                          {aiPreSummary.suggestedQuestions.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            {!bookingSuccessApt && (
              <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedSlot ? (
                    <span>Selected Slot: <strong className="text-slate-800 dark:text-slate-200">{selectedDate} at {selectedSlot}</strong></span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400">Please choose a time slot</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingDoctor(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={bookingLoading || !selectedSlot || !symptoms.trim()}
                    onClick={handleConfirmBooking}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-500/20"
                  >
                    {bookingLoading ? 'Securing Slot...' : 'Confirm & Book Appointment'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* --- MODAL 2: RESCHEDULE MODAL --- */}
      {rescheduleApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col transition-colors"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Reschedule Consultation</h3>
              <button onClick={() => setRescheduleApt(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300">
                Rescheduling with <strong>Dr. {rescheduleApt.doctorName}</strong> ({rescheduleApt.doctorSpecialization})
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Pick New Date</label>
                <input
                  type="date"
                  value={rescheduleDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={e => handleRescheduleDateChange(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Available Slots</label>
                {rescheduleSlotsData?.isOnLeave ? (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">Doctor is on leave on this date.</p>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800">
                    {rescheduleSlotsData?.slots.map((s: any) => (
                      <button
                        key={s.time}
                        disabled={!s.available}
                        onClick={() => setRescheduleSlot(s.time)}
                        className={`py-1.5 text-xs font-bold rounded-lg transition text-center cursor-pointer ${
                          rescheduleSlot === s.time
                            ? 'bg-blue-600 text-white'
                            : s.available
                            ? 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/60'
                            : 'bg-slate-200/60 dark:bg-slate-800/40 text-slate-400 dark:text-slate-600 line-through'
                        }`}
                      >
                        {s.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-end gap-2">
              <button
                onClick={() => setRescheduleApt(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={rescheduleLoading || !rescheduleSlot}
                onClick={submitReschedule}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20 cursor-pointer"
              >
                {rescheduleLoading ? 'Updating...' : 'Confirm Reschedule'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* --- MODAL 3: VIEW AI POST-VISIT SUMMARY & CARE PLAN --- */}
      {viewingPostSummaryApt && viewingPostSummaryApt.aiPostVisitSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh] transition-colors"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-850 dark:to-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Patient Care Summary & Recovery Plan
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Dr. {viewingPostSummaryApt.doctorName} • Visit Date: {viewingPostSummaryApt.date}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setViewingPostSummaryApt(null)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
              {/* Diagnosis */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Clinical Diagnosis</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{viewingPostSummaryApt.diagnosis}</p>
              </div>

              {/* Patient Friendly Plain English Summary */}
              <div className="space-y-1.5">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">Plain-Language Overview</h4>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed bg-blue-50/50 dark:bg-blue-950/30 p-3.5 rounded-2xl border border-blue-100 dark:border-blue-900/50">
                  {viewingPostSummaryApt.aiPostVisitSummary.patientFriendlySummary}
                </p>
              </div>

              {/* Medication Schedule */}
              {viewingPostSummaryApt.aiPostVisitSummary.medicationSchedule.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">Medication Roadmap</h4>
                  <div className="space-y-2">
                    {viewingPostSummaryApt.aiPostVisitSummary.medicationSchedule.map((med, i) => (
                      <div key={i} className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-900/60 space-y-1">
                        <div className="flex items-center justify-between">
                          <strong className="text-emerald-950 dark:text-emerald-200 font-bold">{med.medicineName}</strong>
                          <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                            {med.timing}
                          </span>
                        </div>
                        <p className="text-emerald-800 dark:text-emerald-300">{med.instructions}</p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 italic">Purpose: {med.purpose}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lifestyle Advice */}
              {viewingPostSummaryApt.aiPostVisitSummary.lifestyleAdvice.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">Daily Recovery Tips</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {viewingPostSummaryApt.aiPostVisitSummary.lifestyleAdvice.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Red Flags */}
              {viewingPostSummaryApt.aiPostVisitSummary.redFlagsToWatch.length > 0 && (
                <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 rounded-2xl border border-rose-200 dark:border-rose-900/60 space-y-1">
                  <span className="font-bold text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" /> When to Seek Immediate Attention
                  </span>
                  <ul className="list-disc pl-4 space-y-0.5 text-rose-800 dark:text-rose-300">
                    {viewingPostSummaryApt.aiPostVisitSummary.redFlagsToWatch.map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Follow-up */}
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                <strong>Follow-up Recommendation:</strong> {viewingPostSummaryApt.aiPostVisitSummary.followUpInstructions}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-end">
              <button
                onClick={() => setViewingPostSummaryApt(null)}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 rounded-xl transition cursor-pointer"
              >
                Close Summary
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
