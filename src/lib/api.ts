import {
  User,
  Doctor,
  Appointment,
  MedicationReminder,
  EmailLog,
  AIPreVisitSummary,
  AIPostVisitSummary,
  AISymptomAnalysisResult,
  PrescriptionItem,
  DaySchedule,
  RecurringUnavailableTime,
  DoctorLeave,
  PatientMedicalDossier,
  MedicalDocument,
  MedicalConditionRecord,
  PatientVitalsRecord,
  HipaaAuditLog
} from '../types';

/**
 * Robust JSON request helper that safely handles HTML error pages, non-JSON responses,
 * and error messages without crashing JSON parsing.
 */
async function requestJson<T>(url: string, options?: RequestInit, fallbackError = 'Request failed'): Promise<T> {
  try {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';

    if (!res.ok) {
      if (contentType.includes('application/json')) {
        const errorBody = await res.json().catch(() => ({}));
        throw new Error(errorBody.error || errorBody.message || `${fallbackError} (HTTP ${res.status})`);
      } else {
        const text = await res.text().catch(() => '');
        throw new Error(`${fallbackError} (HTTP ${res.status}): ${text.substring(0, 120)}`);
      }
    }

    if (contentType.includes('application/json')) {
      return await res.json();
    }

    // Attempt JSON parse in case content-type header was omitted
    const text = await res.text();
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(`Unexpected non-JSON response from ${url}: ${text.substring(0, 100)}`);
    }
  } catch (err: any) {
    console.warn(`[NishCare API] ${url} error:`, err?.message || err);
    throw err;
  }
}

export const api = {
  // Users
  async getUsers(): Promise<User[]> {
    return requestJson<User[]>('/api/users', undefined, 'Failed to fetch users');
  },

  async syncRoster(users: Partial<User>[], doctors: Partial<Doctor>[]): Promise<{ success: boolean; syncedUsers: number; syncedDoctors: number }> {
    return requestJson<{ success: boolean; syncedUsers: number; syncedDoctors: number }>('/api/roster/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users, doctors })
    }, 'Failed to sync roster');
  },

  async syncUser(user: Partial<User>, doctorData?: Partial<Doctor>): Promise<{ success: boolean; user: User; doctor?: Doctor }> {
    return requestJson<{ success: boolean; user: User; doctor?: Doctor }>('/api/users/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user, doctorData })
    }, 'Failed to sync user');
  },

  async registerUser(userData: {
    name: string;
    email: string;
    phone?: string;
    age?: number;
    gender?: string;
    bloodGroup?: string;
    allergies?: string[];
    role?: 'patient' | 'doctor' | 'admin';
    doctorId?: string;
    specialization?: string;
    qualifications?: string;
    roomNumber?: string;
    consultationFee?: number;
    experienceYears?: number;
  }): Promise<{ user: User; doctor?: Doctor }> {
    return requestJson<{ user: User; doctor?: Doctor }>('/api/users/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    }, 'Failed to register account');
  },

  async deleteUser(id: string): Promise<{ success: boolean; message: string; doctorDeleted?: boolean; deletedDoctorId?: string }> {
    return requestJson<{ success: boolean; message: string; doctorDeleted?: boolean; deletedDoctorId?: string }>(
      `/api/users/${id}`,
      { method: 'DELETE' },
      'Failed to delete user account'
    );
  },

  // Doctors
  async getDoctors(): Promise<Doctor[]> {
    return requestJson<Doctor[]>('/api/doctors', undefined, 'Failed to fetch doctors');
  },

  async createDoctor(docData: Partial<Doctor>): Promise<Doctor> {
    return requestJson<Doctor>('/api/doctors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(docData)
    }, 'Failed to create doctor');
  },

  async updateDoctor(id: string, updates: Partial<Doctor>): Promise<Doctor> {
    return requestJson<Doctor>(`/api/doctors/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    }, 'Failed to update doctor');
  },

  async updateDoctorAvailability(id: string, updates: {
    weeklySchedule?: DaySchedule[];
    recurringUnavailable?: RecurringUnavailableTime[];
    slotDurationMinutes?: number;
    workingHours?: { start: string; end: string };
    workingDays?: string[];
  }): Promise<Doctor> {
    return requestJson<Doctor>(`/api/doctors/${id}/availability`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    }, 'Failed to update doctor availability');
  },

  async addDoctorLeave(id: string, leaveData: {
    startDate: string;
    endDate?: string;
    reason: string;
    type?: string;
  }): Promise<{ success: boolean; doctor: Doctor; leave: DoctorLeave; affectedAppointmentsCount: number }> {
    return requestJson<{ success: boolean; doctor: Doctor; leave: DoctorLeave; affectedAppointmentsCount: number }>(
      `/api/doctors/${id}/leaves`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leaveData)
      },
      'Failed to add doctor leave'
    );
  },

  async deleteDoctorLeave(id: string, leaveId: string): Promise<{ success: boolean; doctor: Doctor }> {
    return requestJson<{ success: boolean; doctor: Doctor }>(
      `/api/doctors/${id}/leaves/${leaveId}`,
      { method: 'DELETE' },
      'Failed to delete doctor leave'
    );
  },

  async getAllDoctorSchedules(): Promise<any[]> {
    return requestJson<any[]>('/api/doctors/schedules/all', undefined, 'Failed to fetch all doctor schedules');
  },

  async getAvailableSlots(doctorId: string, date: string): Promise<{
    date: string;
    isOnLeave: boolean;
    leaveReason?: string;
    leaveType?: string;
    isOffDay?: boolean;
    message?: string;
    dayName?: string;
    workingHours?: { start: string; end: string };
    slotDurationMinutes?: number;
    slots: { time: string; available: boolean; isBreak: boolean; breakReason?: string; isBooked: boolean }[];
  }> {
    return requestJson(`/api/doctors/${doctorId}/available-slots?date=${encodeURIComponent(date)}`, undefined, 'Failed to fetch available slots');
  },

  // Appointments
  async getAppointments(filters?: { patientId?: string; doctorId?: string; status?: string }): Promise<Appointment[]> {
    const params = new URLSearchParams();
    if (filters?.patientId) params.append('patientId', filters.patientId);
    if (filters?.doctorId) params.append('doctorId', filters.doctorId);
    if (filters?.status) params.append('status', filters.status);

    return requestJson<Appointment[]>(`/api/appointments?${params.toString()}`, undefined, 'Failed to fetch appointments');
  },

  async analyzeSymptoms(data: {
    symptoms: string;
    duration?: string;
    severity?: number;
    patientAge?: number;
    patientGender?: string;
    existingConditions?: string[];
    allergies?: string[];
    currentMedications?: string[];
  }): Promise<AISymptomAnalysisResult> {
    return requestJson<AISymptomAnalysisResult>('/api/ai/analyze-symptoms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'Failed to perform AI symptom analysis');
  },

  async generateAIPreVisit(data: {
    symptoms: string;
    duration?: string;
    severity?: number;
    patientAge?: number;
    patientGender?: string;
    existingConditions?: string[];
    allergies?: string[];
    specialization?: string;
  }): Promise<AIPreVisitSummary> {
    return requestJson<AIPreVisitSummary>('/api/ai/pre-visit-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'Failed to generate AI pre-visit summary');
  },

  async bookAppointment(data: {
    patientId: string;
    doctorId: string;
    doctorEmail?: string;
    doctorName?: string;
    doctorUserId?: string;
    doctorPhone?: string;
    doctorSpecialization?: string;
    doctorRoomNumber?: string;
    date: string;
    timeSlot: string;
    symptoms: string;
    symptomDuration?: string;
    severityScale?: number;
    existingConditions?: string[];
    allergies?: string[];
    aiPreVisitSummary?: AIPreVisitSummary;
  }): Promise<Appointment> {
    return requestJson<Appointment>('/api/appointments/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'Failed to book appointment');
  },

  async rescheduleAppointment(id: string, newDate: string, newTimeSlot: string): Promise<Appointment> {
    return requestJson<Appointment>(`/api/appointments/${id}/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: newDate, timeSlot: newTimeSlot })
    }, 'Failed to reschedule appointment');
  },

  async cancelAppointment(id: string, reason?: string): Promise<Appointment> {
    return requestJson<Appointment>(`/api/appointments/${id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    }, 'Failed to cancel appointment');
  },

  async generateAIPostVisit(data: {
    clinicalNotes: string;
    diagnosis: string;
    prescriptions: PrescriptionItem[];
    followUpDate?: string;
  }): Promise<AIPostVisitSummary> {
    return requestJson<AIPostVisitSummary>('/api/ai/post-visit-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'Failed to generate AI post-visit summary');
  },

  async submitConsultationNotes(id: string, data: {
    diagnosis: string;
    clinicalNotes: string;
    prescriptions: PrescriptionItem[];
    followUpDate?: string;
    aiPostVisitSummary?: AIPostVisitSummary;
  }): Promise<Appointment> {
    return requestJson<Appointment>(`/api/appointments/${id}/submit-notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'Failed to submit clinical notes');
  },

  // Medical History, Documents & HIPAA Dossier
  async getMedicalDossier(
    patientId: string,
    accessedByUser?: { id: string; name: string; role: 'patient' | 'doctor' | 'admin' },
    contextReason?: string
  ): Promise<PatientMedicalDossier> {
    const params = new URLSearchParams();
    if (accessedByUser) {
      params.append('accessedByUserId', accessedByUser.id);
      params.append('accessedByUserName', accessedByUser.name);
      params.append('accessedByUserRole', accessedByUser.role);
    }
    if (contextReason) {
      params.append('contextReason', contextReason);
    }

    const query = params.toString() ? `?${params.toString()}` : '';
    return requestJson<PatientMedicalDossier>(`/api/medical-history/${patientId}${query}`, undefined, 'Failed to fetch patient medical dossier');
  },

  async uploadMedicalDocument(patientId: string, docData: {
    fileName: string;
    fileType: string;
    category: string;
    fileSize?: string;
    mimeType?: string;
    uploadedBy: string;
    uploadedByRole: 'patient' | 'doctor' | 'admin';
    doctorNotes?: string;
    dataUrl?: string;
    recordDate: string;
    facilityName?: string;
  }): Promise<MedicalDocument> {
    return requestJson<MedicalDocument>(`/api/medical-history/${patientId}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(docData)
    }, 'Failed to upload medical document');
  },

  async deleteMedicalDocument(patientId: string, docId: string): Promise<{ success: boolean; message: string }> {
    return requestJson<{ success: boolean; message: string }>(
      `/api/medical-history/${patientId}/documents/${docId}`,
      { method: 'DELETE' },
      'Failed to delete medical document'
    );
  },

  async addPatientCondition(patientId: string, condData: {
    conditionName: string;
    icd10Code?: string;
    diagnosedDate?: string;
    diagnosedByDoctorName: string;
    status?: 'active' | 'chronic' | 'resolved' | 'in_remission';
    notes?: string;
  }): Promise<MedicalConditionRecord> {
    return requestJson<MedicalConditionRecord>(`/api/medical-history/${patientId}/conditions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(condData)
    }, 'Failed to record condition');
  },

  async addPatientVitals(patientId: string, vitalsData: {
    bloodPressure?: string;
    heartRate?: number;
    bloodGlucose?: number;
    spo2?: number;
    temperature?: number;
    weightKg?: number;
    heightCm?: number;
    recordedBy?: string;
  }): Promise<PatientVitalsRecord> {
    return requestJson<PatientVitalsRecord>(`/api/medical-history/${patientId}/vitals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(vitalsData)
    }, 'Failed to record vitals');
  },

  async getHipaaAuditLogs(patientId?: string): Promise<HipaaAuditLog[]> {
    return requestJson<HipaaAuditLog[]>(`/api/hipaa/audit-logs${patientId ? `?patientId=${patientId}` : ''}`, undefined, 'Failed to fetch HIPAA audit logs');
  },

  async logHipaaAccess(data: {
    patientId: string;
    patientName?: string;
    accessedByUserId: string;
    accessedByUserName: string;
    accessedByUserRole: 'patient' | 'doctor' | 'admin';
    action: string;
    resourceDetails: string;
  }): Promise<HipaaAuditLog> {
    return requestJson<HipaaAuditLog>('/api/hipaa/log-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'Failed to log HIPAA access');
  },

  // Medications
  async getMedications(patientId?: string): Promise<MedicationReminder[]> {
    return requestJson<MedicationReminder[]>(`/api/medications${patientId ? `?patientId=${patientId}` : ''}`, undefined, 'Failed to fetch medications');
  },

  async updateMedicationStatus(id: string, status: 'taken' | 'skipped' | 'snoozed'): Promise<MedicationReminder> {
    return requestJson<MedicationReminder>(`/api/medications/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    }, 'Failed to update medication status');
  },

  // Emails
  async getEmails(): Promise<EmailLog[]> {
    return requestJson<EmailLog[]>('/api/emails', undefined, 'Failed to fetch emails');
  },

  async getEmailEngineStatus(): Promise<{
    engine: string;
    configured: boolean;
    apiKeyStatus: string;
    senderIdentity: string;
    engineState: string;
    activeFeatures: string[];
    totalQueued: number;
    totalDelivered: number;
    totalFailed: number;
  }> {
    return requestJson('/api/emails/engine-status', undefined, 'Failed to fetch email engine status');
  },

  async retryEmails(): Promise<{ processed: number; successful: number }> {
    return requestJson<{ processed: number; successful: number }>('/api/emails/retry', { method: 'POST' }, 'Failed to retry emails');
  },

  async sendTestEmail(data: {
    recipientEmail: string;
    recipientName?: string;
    subject?: string;
    message?: string;
  }): Promise<{ success: boolean; email: EmailLog }> {
    return requestJson<{ success: boolean; email: EmailLog }>('/api/emails/send-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'Failed to dispatch test email');
  },

  async sendAppointmentReminder(appointmentId: string): Promise<{ success: boolean; message: string; appointment: Appointment }> {
    return requestJson<{ success: boolean; message: string; appointment: Appointment }>(`/api/appointments/${appointmentId}/reminder`, {
      method: 'POST'
    }, 'Failed to dispatch appointment reminder');
  },

  async resendAppointmentConfirmation(appointmentId: string): Promise<{ success: boolean; message: string }> {
    return requestJson<{ success: boolean; message: string }>(`/api/appointments/${appointmentId}/resend-confirmation`, {
      method: 'POST'
    }, 'Failed to resend confirmation');
  },

  // Stats
  async getStats(): Promise<any> {
    return requestJson<any>('/api/stats', undefined, 'Failed to fetch stats');
  }
};
