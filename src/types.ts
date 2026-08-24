export type UserRole = 'patient' | 'doctor' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  createdAt?: string;
  lastLogin?: string;
  // Patient specific
  age?: number;
  gender?: 'Male' | 'Female' | 'Other';
  bloodGroup?: string;
  allergies?: string[];
  // Doctor specific
  doctorId?: string;
}

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export interface DaySchedule {
  day: DayOfWeek;
  enabled: boolean;
  startTime: string; // '09:00'
  endTime: string;   // '17:00'
}

export type RecurringUnavailableType = 'lunch' | 'meeting' | 'rounds' | 'buffer' | 'admin' | 'other';

export interface RecurringUnavailableTime {
  id: string;
  name: string; // e.g. 'Daily Lunch Break', 'Morning Team Rounds'
  startTime: string; // '13:00'
  endTime: string;   // '14:00'
  days: DayOfWeek[]; // ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  type: RecurringUnavailableType;
}

export type LeaveType = 'vacation' | 'conference' | 'medical' | 'personal' | 'emergency';

export interface DoctorLeave {
  id: string;
  startDate: string; // 'YYYY-MM-DD'
  endDate: string;   // 'YYYY-MM-DD' (same as startDate for single day)
  reason: string;    // e.g. 'Annual Cardiology Symposium', 'Family Vacation'
  type: LeaveType;
  status: 'approved' | 'pending';
  createdAt: string;
}

export interface Doctor {
  id: string;
  userId: string;
  name: string;
  email: string;
  avatar: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  rating: number;
  reviewCount: number;
  consultationFee: number;
  roomNumber: string;
  phone: string;
  bio: string;
  workingDays: string[]; // e.g. ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  workingHours: {
    start: string; // e.g. '09:00'
    end: string; // e.g. '17:00'
  };
  weeklySchedule?: DaySchedule[];
  slotDurationMinutes: number; // e.g. 15, 20, 30, 45, 60
  breakTimes?: { start: string; end: string }[];
  recurringUnavailable?: RecurringUnavailableTime[];
  leaveDates: string[]; // e.g. ['2026-08-28', '2026-08-29']
  leaves?: DoctorLeave[];
}

export type UrgencyLevel = 'Low' | 'Medium' | 'High' | 'Emergency';

export interface AIPreVisitSummary {
  urgencyLevel: UrgencyLevel;
  chiefComplaint: string;
  suggestedQuestions: string[];
  potentialRedFlags: string[];
  clinicalSummary: string;
  recommendedSpecialty?: string;
  homeCareGuidance?: string[];
  generatedAt: string;
}

export interface AISymptomAnalysisResult {
  urgencyLevel: UrgencyLevel;
  chiefComplaint: string;
  summary: string;
  recommendedSpecialty: string;
  potentialConsiderations: string[];
  redFlags: string[];
  homeCareGuidance: string[];
  suggestedDoctorQuestions: string[];
  disclaimer: string;
  generatedAt: string;
}

export interface PrescriptionItem {
  id: string;
  medicineName: string;
  dosage: string; // e.g. '1 tablet (500mg)'
  frequency: string; // e.g. 'Twice daily after food', 'Once at morning'
  frequencyTimesPerDay: number; // 1, 2, 3, 4
  timingSlots: ('Morning' | 'Afternoon' | 'Evening' | 'Night')[];
  durationDays: number;
  instructions: string; // e.g. 'Take with plenty of water'
}

export interface AIPostVisitSummary {
  patientFriendlySummary: string;
  medicationSchedule: {
    medicineName: string;
    timing: string;
    instructions: string;
    purpose: string;
  }[];
  lifestyleAdvice: string[];
  redFlagsToWatch: string[];
  followUpInstructions: string;
  followUpDate?: string;
  generatedAt: string;
}

export type AppointmentStatus =
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'reschedule_required'; // For doctor leave conflict

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  patientAge?: number;
  patientGender?: string;
  
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  doctorEmail: string;
  doctorRoomNumber: string;

  date: string; // 'YYYY-MM-DD'
  timeSlot: string; // '09:30'
  durationMinutes: number; // e.g. 30

  status: AppointmentStatus;
  statusReason?: string;

  // Patient inputs
  symptoms: string;
  symptomDuration?: string;
  severityScale?: number; // 1-10
  existingConditions?: string[];
  allergies?: string[];

  // AI Pre-visit
  aiPreVisitSummary?: AIPreVisitSummary;

  // Doctor consultation & notes
  diagnosis?: string;
  clinicalNotes?: string;
  prescriptions?: PrescriptionItem[];
  followUpDate?: string;

  // AI Post-visit
  aiPostVisitSummary?: AIPostVisitSummary;

  // Integrations & Tracking
  googleCalendarEventId?: string;
  googleCalendarHtmlLink?: string;
  calendarSynced: boolean;
  
  createdAt: string;
  updatedAt: string;
}

export interface MedicationReminder {
  id: string;
  appointmentId: string;
  patientId: string;
  patientEmail: string;
  medicineName: string;
  dosage: string;
  timingSlot: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  scheduledTime: string; // e.g. '08:00', '13:00', '19:00', '21:30'
  instructions: string;
  status: 'pending' | 'taken' | 'snoozed' | 'skipped';
  date: string; // 'YYYY-MM-DD'
  takenAt?: string;
}

export type EmailTemplateType =
  | 'booking_confirmed'
  | 'booking_cancelled'
  | 'booking_rescheduled'
  | 'appointment_reminder'
  | 'doctor_leave_alert'
  | 'pre_visit_ready'
  | 'post_visit_summary_ready'
  | 'medication_reminder'
  | 'calendar_sync_update'
  | 'custom_notification';

export interface EmailLog {
  id: string;
  recipientEmail: string;
  recipientName: string;
  recipientRole: UserRole;
  subject: string;
  templateType: EmailTemplateType;
  bodyHtml: string;
  bodyText: string;
  status: 'delivered' | 'pending' | 'failed' | 'retrying';
  retryCount: number;
  maxRetries: number;
  scheduledFor: string;
  sentAt?: string;
  lastError?: string;
  appointmentId?: string;
  previewUrl?: string;
  messageId?: string;
  transportMethod?: 'smtp' | 'ethereal' | 'sendgrid' | 'resend' | 'virtual';
  createdAt: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description: string;
  startDateTime: string;
  endDateTime: string;
  location: string;
  doctorEmail: string;
  patientEmail: string;
  status: 'confirmed' | 'cancelled' | 'tentative';
  htmlLink: string;
  appointmentId: string;
}

// --- Medical History & HIPAA Security Types ---

export type MedicalDocumentType =
  | 'lab_report'
  | 'imaging_scan'
  | 'prescription_slip'
  | 'discharge_summary'
  | 'vaccination_record'
  | 'clinical_notes'
  | 'cardiology_ecg'
  | 'pathology'
  | 'other';

export interface MedicalDocument {
  id: string;
  patientId: string;
  fileName: string;
  fileType: MedicalDocumentType;
  category: string; // e.g. 'Neurology / MRI', 'Cardiology / ECG', 'Hematology / Blood Work', 'Immunization'
  fileSize: string; // e.g. '2.4 MB'
  mimeType: string;
  uploadedAt: string;
  uploadedBy: string;
  uploadedByRole: UserRole;
  doctorNotes?: string;
  dataUrl?: string; // base64 or preview url
  recordDate: string; // 'YYYY-MM-DD'
  verified: boolean;
  facilityName?: string;
}

export interface MedicalConditionRecord {
  id: string;
  patientId: string;
  conditionName: string;
  icd10Code?: string;
  diagnosedDate: string;
  diagnosedByDoctorName: string;
  status: 'active' | 'chronic' | 'resolved' | 'in_remission';
  notes?: string;
}

export interface PatientVitalsRecord {
  id: string;
  patientId: string;
  recordedAt: string;
  bloodPressure?: string; // '120/80 mmHg'
  heartRate?: number;     // 72 bpm
  bloodGlucose?: string;  // '95 mg/dL'
  spo2?: number;          // 98%
  temperature?: string;   // '98.6 °F'
  weightKg?: number;      // 72.0
  heightCm?: number;      // 175
  bmi?: number;           // 23.5
  recordedBy: string;
}

export type HipaaActionType =
  | 'VIEW_MEDICAL_HISTORY'
  | 'VIEW_CONSULTATION_NOTES'
  | 'DOWNLOAD_DOCUMENT'
  | 'VIEW_PRESCRIPTIONS'
  | 'EXPORT_HEALTH_RECORD'
  | 'UPLOAD_DOCUMENT'
  | 'UPDATE_VITALS';

export interface HipaaAuditLog {
  id: string;
  patientId: string;
  patientName: string;
  accessedByUserId: string;
  accessedByUserName: string;
  accessedByUserRole: UserRole;
  action: HipaaActionType;
  resourceDetails: string;
  timestamp: string;
  ipAddress: string;
  complianceStatus: 'HIPAA_COMPLIANT_AUTHORIZED';
}

export interface PatientMedicalDossier {
  patient: User;
  appointments: Appointment[];
  conditions: MedicalConditionRecord[];
  documents: MedicalDocument[];
  vitals: PatientVitalsRecord[];
  activeMedications: PrescriptionItem[];
  allergies: string[];
  auditLogs: HipaaAuditLog[];
}

