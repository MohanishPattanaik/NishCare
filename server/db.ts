import {
  User,
  Doctor,
  Appointment,
  MedicationReminder,
  EmailLog,
  AppointmentStatus,
  EmailTemplateType,
  PrescriptionItem,
  AIPreVisitSummary,
  AIPostVisitSummary,
  DaySchedule,
  RecurringUnavailableTime,
  DoctorLeave,
  MedicalDocument,
  MedicalConditionRecord,
  PatientVitalsRecord,
  HipaaAuditLog,
  PatientMedicalDossier
} from '../src/types';
import { buildEmailTemplate, generateGoogleCalendarUrl } from './calendar';
import { emailEngine } from './emailService';

// Helper to generate default weekly schedule
const createDefaultWeeklySchedule = (workingDays: string[], start = '09:00', end = '17:00'): DaySchedule[] => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
  return days.map(day => ({
    day,
    enabled: workingDays.includes(day),
    startTime: start,
    endTime: end
  }));
};

// Initial Mock Seed Data
const initialUsers: User[] = [
  {
    id: 'usr-admin-1',
    name: 'Mohanish Pattanaik',
    email: 'admin@nishcare.com',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 900-1122'
  },
  {
    id: 'usr-doc-1',
    name: 'Dr. Priya Sharma',
    email: 'dr.sharma@nishcare.com',
    role: 'doctor',
    doctorId: 'doc-1',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 301-4455'
  },
  {
    id: 'usr-doc-2',
    name: 'Dr. Rajesh Patel',
    email: 'dr.patel@nishcare.com',
    role: 'doctor',
    doctorId: 'doc-2',
    avatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 402-8877'
  },
  {
    id: 'usr-doc-3',
    name: 'Dr. Emily Chen',
    email: 'dr.chen@nishcare.com',
    role: 'doctor',
    doctorId: 'doc-3',
    avatar: 'https://images.unsplash.com/photo-1594824813505-181514781498?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 203-9911'
  },
  {
    id: 'usr-doc-4',
    name: 'Dr. Carlos Rodriguez',
    email: 'dr.rodriguez@nishcare.com',
    role: 'doctor',
    doctorId: 'doc-4',
    avatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 504-2233'
  },
  {
    id: 'usr-doc-5',
    name: 'Dr. Anita Desai',
    email: 'dr.anita@nishcare.com',
    role: 'doctor',
    doctorId: 'doc-5',
    avatar: 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 605-7788'
  },
  {
    id: 'usr-doc-6',
    name: 'Dr. Zackary King',
    email: 'dr.zack@nishcare.com',
    role: 'doctor',
    doctorId: 'doc-6',
    avatar: 'https://images.unsplash.com/photo-1622902046580-2b47f47f5471?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 706-3344'
  },
  {
    id: 'usr-pat-1',
    name: 'Mohanish Pattanaik',
    email: 'mohanishpattanaik123@gmail.com',
    role: 'patient',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 019-2834',
    age: 28,
    gender: 'Male',
    bloodGroup: 'O+',
    allergies: ['Penicillin', 'Sulfa drugs']
  },
  {
    id: 'usr-pat-2',
    name: 'Sarah Jenkins',
    email: 'sarah.jenkins@example.com',
    role: 'patient',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 014-4921',
    age: 34,
    gender: 'Female',
    bloodGroup: 'A+',
    allergies: ['Aspirin']
  },
  {
    id: 'usr-pat-3',
    name: 'David Kim',
    email: 'david.kim@example.com',
    role: 'patient',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    phone: '+1 (555) 018-7744',
    age: 45,
    gender: 'Male',
    bloodGroup: 'B+'
  }
];

const initialDoctors: Doctor[] = [
  {
    id: 'doc-1',
    userId: 'usr-doc-1',
    name: 'Priya Sharma',
    email: 'dr.sharma@nishcare.com',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&auto=format&fit=crop&q=80',
    specialization: 'Cardiology',
    qualifications: 'MD, FACC, Harvard Medical School',
    experienceYears: 12,
    rating: 4.9,
    reviewCount: 148,
    consultationFee: 120,
    roomNumber: '302 (Cardio Wing)',
    phone: '+1 (555) 301-4455',
    bio: 'Specialist in preventative cardiology, hypertension management, echocardiography, and non-invasive cardiovascular therapeutics.',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    workingHours: { start: '09:00', end: '17:00' },
    weeklySchedule: [
      { day: 'Monday', enabled: true, startTime: '09:00', endTime: '17:00' },
      { day: 'Tuesday', enabled: true, startTime: '09:00', endTime: '17:00' },
      { day: 'Wednesday', enabled: true, startTime: '09:00', endTime: '17:00' },
      { day: 'Thursday', enabled: true, startTime: '09:00', endTime: '17:00' },
      { day: 'Friday', enabled: true, startTime: '09:00', endTime: '16:00' },
      { day: 'Saturday', enabled: false, startTime: '10:00', endTime: '14:00' },
      { day: 'Sunday', enabled: false, startTime: '09:00', endTime: '17:00' }
    ],
    slotDurationMinutes: 30,
    breakTimes: [{ start: '13:00', end: '14:00' }],
    recurringUnavailable: [
      {
        id: 'rec-1',
        name: 'Daily Lunch Break',
        startTime: '13:00',
        endTime: '14:00',
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        type: 'lunch'
      },
      {
        id: 'rec-2',
        name: 'Cardiology Department Rounds',
        startTime: '08:30',
        endTime: '09:15',
        days: ['Monday', 'Wednesday'],
        type: 'rounds'
      }
    ],
    leaveDates: ['2026-08-28', '2026-08-29'],
    leaves: [
      {
        id: 'leave-doc1-1',
        startDate: '2026-08-28',
        endDate: '2026-08-29',
        reason: 'American College of Cardiology Annual Scientific Symposium',
        type: 'conference',
        status: 'approved',
        createdAt: '2026-08-20T10:00:00.000Z'
      }
    ]
  },
  {
    id: 'doc-2',
    userId: 'usr-doc-2',
    name: 'Rajesh Patel',
    email: 'dr.patel@nishcare.com',
    avatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&auto=format&fit=crop&q=80',
    specialization: 'Neurology',
    qualifications: 'MD, DM Neurology, Johns Hopkins',
    experienceYears: 15,
    rating: 4.8,
    reviewCount: 210,
    consultationFee: 150,
    roomNumber: '410 (Neuro Tower)',
    phone: '+1 (555) 402-8877',
    bio: 'Expert in chronic headache & migraine management, epilepsy, neuropathies, and stroke prevention protocols.',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '10:00', end: '16:30' },
    weeklySchedule: [
      { day: 'Monday', enabled: true, startTime: '10:00', endTime: '16:30' },
      { day: 'Tuesday', enabled: true, startTime: '10:00', endTime: '16:30' },
      { day: 'Wednesday', enabled: true, startTime: '10:00', endTime: '16:30' },
      { day: 'Thursday', enabled: true, startTime: '10:00', endTime: '16:30' },
      { day: 'Friday', enabled: true, startTime: '10:00', endTime: '16:30' },
      { day: 'Saturday', enabled: true, startTime: '10:00', endTime: '14:00' },
      { day: 'Sunday', enabled: false, startTime: '10:00', endTime: '16:00' }
    ],
    slotDurationMinutes: 45,
    breakTimes: [{ start: '13:00', end: '14:00' }],
    recurringUnavailable: [
      {
        id: 'rec-3',
        name: 'Lunch & Peer Consultation',
        startTime: '13:00',
        endTime: '14:00',
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        type: 'lunch'
      }
    ],
    leaveDates: [],
    leaves: []
  },
  {
    id: 'doc-3',
    userId: 'usr-doc-3',
    name: 'Emily Chen',
    email: 'dr.chen@nishcare.com',
    avatar: 'https://images.unsplash.com/photo-1594824813505-181514781498?w=150&auto=format&fit=crop&q=80',
    specialization: 'Dermatology',
    qualifications: 'MD, FAAD, Stanford University',
    experienceYears: 9,
    rating: 4.9,
    reviewCount: 175,
    consultationFee: 95,
    roomNumber: '205 (Skin & Allergy)',
    phone: '+1 (555) 203-9911',
    bio: 'Focused on complex eczema, psoriasis, autoimmune dermatoses, skin cancer screenings, and advanced cosmetic dermatology.',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    workingHours: { start: '08:30', end: '15:30' },
    weeklySchedule: createDefaultWeeklySchedule(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], '08:30', '15:30'),
    slotDurationMinutes: 20,
    breakTimes: [{ start: '12:30', end: '13:30' }],
    recurringUnavailable: [
      {
        id: 'rec-4',
        name: 'Midday Rest & Sanitization',
        startTime: '12:30',
        endTime: '13:30',
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        type: 'lunch'
      }
    ],
    leaveDates: [],
    leaves: []
  },
  {
    id: 'doc-4',
    userId: 'usr-doc-4',
    name: 'Carlos Rodriguez',
    email: 'dr.rodriguez@nishcare.com',
    avatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&auto=format&fit=crop&q=80',
    specialization: 'Orthopedics',
    qualifications: 'MS Ortho, Mayo Clinic Fellow',
    experienceYears: 14,
    rating: 4.7,
    reviewCount: 132,
    consultationFee: 130,
    roomNumber: '512 (Ortho Pavilion)',
    phone: '+1 (555) 504-2233',
    bio: 'Specializing in sports injuries, knee & hip arthroscopy, tendon repair, spinal alignment, and joint rehabilitation.',
    workingDays: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '09:30', end: '18:00' },
    weeklySchedule: createDefaultWeeklySchedule(['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], '09:30', '18:00'),
    slotDurationMinutes: 30,
    breakTimes: [{ start: '13:30', end: '14:30' }],
    recurringUnavailable: [
      {
        id: 'rec-5',
        name: 'Lunch Break',
        startTime: '13:30',
        endTime: '14:30',
        days: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        type: 'lunch'
      }
    ],
    leaveDates: [],
    leaves: []
  },
  {
    id: 'doc-5',
    userId: 'usr-doc-5',
    name: 'Anita Desai',
    email: 'dr.anita@nishcare.com',
    avatar: 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?w=150&auto=format&fit=crop&q=80',
    specialization: 'General Medicine',
    qualifications: 'MD Internal Medicine, Oxford Graduate',
    experienceYears: 11,
    rating: 5.0,
    reviewCount: 320,
    consultationFee: 80,
    roomNumber: '101 (Primary Care)',
    phone: '+1 (555) 605-7788',
    bio: 'Comprehensive internal medicine, diabetes management, metabolic syndromes, lifestyle medicine, and routine wellness checkups.',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHours: { start: '08:00', end: '16:00' },
    weeklySchedule: createDefaultWeeklySchedule(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], '08:00', '16:00'),
    slotDurationMinutes: 20,
    breakTimes: [{ start: '12:00', end: '13:00' }],
    recurringUnavailable: [
      {
        id: 'rec-6',
        name: 'Lunch Break & Telemedicine Prep',
        startTime: '12:00',
        endTime: '13:00',
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        type: 'lunch'
      }
    ],
    leaveDates: [],
    leaves: []
  },
  {
    id: 'doc-6',
    userId: 'usr-doc-6',
    name: 'Zackary King',
    email: 'dr.zack@nishcare.com',
    avatar: 'https://images.unsplash.com/photo-1622902046580-2b47f47f5471?w=150&auto=format&fit=crop&q=80',
    specialization: 'Pediatrics',
    qualifications: 'MD, FAAP, Boston Children\'s',
    experienceYears: 8,
    rating: 4.9,
    reviewCount: 165,
    consultationFee: 90,
    roomNumber: '108 (Pediatrics Wing)',
    phone: '+1 (555) 706-3344',
    bio: 'Dedicated to newborn care, developmental milestones, pediatric infectious diseases, asthma, and childhood immunizations.',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    workingHours: { start: '09:00', end: '17:00' },
    weeklySchedule: createDefaultWeeklySchedule(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], '09:00', '17:00'),
    slotDurationMinutes: 30,
    breakTimes: [{ start: '12:30', end: '13:30' }],
    recurringUnavailable: [
      {
        id: 'rec-7',
        name: 'Lunch & Vaccination Inventory',
        startTime: '12:30',
        endTime: '13:30',
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        type: 'lunch'
      }
    ],
    leaveDates: [],
    leaves: []
  }
];

// Initial Mock Medical Documents (HIPAA-compliant document repository)
const initialDocuments: MedicalDocument[] = [
  {
    id: 'doc-med-1',
    patientId: 'usr-pat-1',
    fileName: 'Brain_MRI_Neurology_Scan_Report.pdf',
    fileType: 'imaging_scan',
    category: 'Neurology / MRI Imaging',
    fileSize: '3.8 MB',
    mimeType: 'application/pdf',
    uploadedAt: '2026-08-20T12:00:00.000Z',
    uploadedBy: 'Dr. Rajesh Patel',
    uploadedByRole: 'doctor',
    doctorNotes: 'Brain 3T MRI with & without IV gadolinium contrast: Normal brain parenchyma, no acute intracranial hemorrhage, mass effect, or demyelinating lesions. Compatible with benign episodic migraine with aura.',
    recordDate: '2026-08-20',
    verified: true,
    facilityName: 'NishCare Neuro-Imaging Diagnostics Center'
  },
  {
    id: 'doc-med-2',
    patientId: 'usr-pat-1',
    fileName: 'Comprehensive_Metabolic_Panel_CMP.pdf',
    fileType: 'lab_report',
    category: 'Hematology & Biochemistry',
    fileSize: '1.2 MB',
    mimeType: 'application/pdf',
    uploadedAt: '2026-08-18T09:30:00.000Z',
    uploadedBy: 'Mohanish Pattanaik',
    uploadedByRole: 'patient',
    doctorNotes: 'Complete blood count (CBC), Serum Electrolytes (Na: 140, K: 4.2), Renal Function (eGFR >90, Creatinine 0.95), Liver enzymes normal. Fasting glucose 92 mg/dL.',
    recordDate: '2026-08-18',
    verified: true,
    facilityName: 'Quest Diagnostics Regional Lab'
  },
  {
    id: 'doc-med-3',
    patientId: 'usr-pat-1',
    fileName: 'Baseline_12_Lead_ECG_Report.pdf',
    fileType: 'cardiology_ecg',
    category: 'Cardiology Diagnostics',
    fileSize: '890 KB',
    mimeType: 'application/pdf',
    uploadedAt: '2026-08-15T14:15:00.000Z',
    uploadedBy: 'Mohanish Pattanaik',
    uploadedByRole: 'patient',
    doctorNotes: 'Standard 12-lead ECG tracing: Normal sinus rhythm at 72 bpm, normal axis, normal PR and QTc intervals. No ST-T wave abnormalities.',
    recordDate: '2026-08-15',
    verified: true,
    facilityName: 'NishCare Cardiology Annex'
  },
  {
    id: 'doc-med-4',
    patientId: 'usr-pat-1',
    fileName: 'Official_Immunization_and_Vaccine_Record.pdf',
    fileType: 'vaccination_record',
    category: 'Preventative Immunization',
    fileSize: '640 KB',
    mimeType: 'application/pdf',
    uploadedAt: '2026-08-01T10:00:00.000Z',
    uploadedBy: 'Mohanish Pattanaik',
    uploadedByRole: 'patient',
    doctorNotes: 'Up-to-date Tetanus-Diphtheria-Pertussis (Tdap booster 2024), Hepatitis B (3-dose complete), COVID-19 mRNA Updated Booster.',
    recordDate: '2026-08-01',
    verified: true,
    facilityName: 'State Department of Public Health Registry'
  }
];

// Initial Diagnoses & Chronic Condition Registry
const initialConditions: MedicalConditionRecord[] = [
  {
    id: 'cond-1',
    patientId: 'usr-pat-1',
    conditionName: 'Acute Episodic Migraine with Aura',
    icd10Code: 'G43.1',
    diagnosedDate: '2026-08-20',
    diagnosedByDoctorName: 'Dr. Rajesh Patel',
    status: 'active',
    notes: 'Triggered by screen glare & sleep disruption. Responds favorably to triptans and magnesium prophylaxis.'
  },
  {
    id: 'cond-2',
    patientId: 'usr-pat-1',
    conditionName: 'Penicillin-Induced Severe Urticaria (Drug Allergy)',
    icd10Code: 'Z88.0',
    diagnosedDate: '2022-04-12',
    diagnosedByDoctorName: 'Dr. Emily Chen',
    status: 'chronic',
    notes: 'Severe rash and angioedema with beta-lactam antibiotics. Strict avoidance recommended.'
  },
  {
    id: 'cond-3',
    patientId: 'usr-pat-2',
    conditionName: 'Stage 1 Essential Hypertension',
    icd10Code: 'I10',
    diagnosedDate: '2025-11-05',
    diagnosedByDoctorName: 'Dr. Priya Sharma',
    status: 'active',
    notes: 'Managing with lifestyle dietary reduction and routine ambulatory monitoring.'
  }
];

// Initial Vitals Records
const initialVitals: PatientVitalsRecord[] = [
  {
    id: 'vit-1',
    patientId: 'usr-pat-1',
    recordedAt: '2026-08-23T08:30:00.000Z',
    bloodPressure: '118/76 mmHg',
    heartRate: 70,
    bloodGlucose: '94 mg/dL (Fasting)',
    spo2: 99,
    temperature: '98.4 °F',
    weightKg: 73.5,
    heightCm: 178,
    bmi: 23.2,
    recordedBy: 'Mohanish Pattanaik (Home Vitals Sync)'
  },
  {
    id: 'vit-2',
    patientId: 'usr-pat-1',
    recordedAt: '2026-08-20T10:45:00.000Z',
    bloodPressure: '122/80 mmHg',
    heartRate: 74,
    bloodGlucose: '98 mg/dL',
    spo2: 98,
    temperature: '98.6 °F',
    weightKg: 73.8,
    heightCm: 178,
    bmi: 23.3,
    recordedBy: 'Clinical Triage Nurse (In-Clinic)'
  },
  {
    id: 'vit-3',
    patientId: 'usr-pat-1',
    recordedAt: '2026-08-15T14:15:00.000Z',
    bloodPressure: '120/78 mmHg',
    heartRate: 68,
    spo2: 99,
    temperature: '98.6 °F',
    weightKg: 74.0,
    heightCm: 178,
    bmi: 23.4,
    recordedBy: 'Cardiology Intake Assessment'
  }
];

// Initial HIPAA Compliance & Security Audit Logs
const initialAuditLogs: HipaaAuditLog[] = [
  {
    id: 'audit-log-1',
    patientId: 'usr-pat-1',
    patientName: 'Mohanish Pattanaik',
    accessedByUserId: 'usr-doc-2',
    accessedByUserName: 'Dr. Rajesh Patel',
    accessedByUserRole: 'doctor',
    action: 'VIEW_MEDICAL_HISTORY',
    resourceDetails: 'Reviewed complete neurological medical record, prior lab tests, and drug allergy history during consultation',
    timestamp: '2026-08-20T10:46:12.000Z',
    ipAddress: '192.168.10.45 (NishCare Clinical Workstation #410)',
    complianceStatus: 'HIPAA_COMPLIANT_AUTHORIZED'
  },
  {
    id: 'audit-log-2',
    patientId: 'usr-pat-1',
    patientName: 'Mohanish Pattanaik',
    accessedByUserId: 'usr-doc-2',
    accessedByUserName: 'Dr. Rajesh Patel',
    accessedByUserRole: 'doctor',
    action: 'DOWNLOAD_DOCUMENT',
    resourceDetails: 'Downloaded Brain_MRI_Neurology_Scan_Report.pdf for clinical assessment',
    timestamp: '2026-08-20T11:02:45.000Z',
    ipAddress: '192.168.10.45 (NishCare Clinical Workstation #410)',
    complianceStatus: 'HIPAA_COMPLIANT_AUTHORIZED'
  },
  {
    id: 'audit-log-3',
    patientId: 'usr-pat-1',
    patientName: 'Mohanish Pattanaik',
    accessedByUserId: 'usr-pat-1',
    accessedByUserName: 'Mohanish Pattanaik',
    accessedByUserRole: 'patient',
    action: 'VIEW_PRESCRIPTIONS',
    resourceDetails: 'Patient accessed medication dosage instructions and AI Post-visit care guide',
    timestamp: '2026-08-20T14:10:00.000Z',
    ipAddress: '73.189.44.12 (Patient Authenticated Mobile Session)',
    complianceStatus: 'HIPAA_COMPLIANT_AUTHORIZED'
  }
];

// Pre-seeded initial appointments
const initialAppointments: Appointment[] = [
  {
    id: 'apt-seed-1',
    patientId: 'usr-pat-1',
    patientName: 'Mohanish Pattanaik',
    patientEmail: 'mohanishpattanaik123@gmail.com',
    patientPhone: '+1 (555) 019-2834',
    patientAge: 28,
    patientGender: 'Male',
    doctorId: 'doc-2',
    doctorName: 'Rajesh Patel',
    doctorSpecialization: 'Neurology',
    doctorEmail: 'dr.patel@nishcare.com',
    doctorRoomNumber: '410 (Neuro Tower)',
    date: '2026-08-20',
    timeSlot: '10:45',
    durationMinutes: 45,
    status: 'completed',
    symptoms: 'Throbbing hemicranial headache on right side for 4 days with photophobia, visual zig-zags, and mild nausea upon looking at screens.',
    symptomDuration: '4 days',
    severityScale: 7,
    existingConditions: ['Mild myopia'],
    allergies: ['Penicillin'],
    aiPreVisitSummary: {
      urgencyLevel: 'Medium',
      chiefComplaint: 'Subacute right-sided throbbing headache with photophobia and aura',
      suggestedQuestions: [
        'Do the visual zig-zags precede the onset of pain by 20-30 minutes?',
        'Does the headache worsen with routine physical activity like climbing stairs?',
        'Have you taken triptans or NSAIDs and did they provide partial relief?'
      ],
      potentialRedFlags: ['Sudden thunderclap pain intensification', 'New motor weakness or speech difficulty'],
      clinicalSummary: '28M presenting with hallmark migraine with aura symptoms. Hemodynamic stability expected, targeted abortive & prophylactic strategy recommended.',
      generatedAt: '2026-08-20T09:15:00.000Z'
    },
    diagnosis: 'Acute Episodic Migraine with Typical Visual Aura (ICD-10 G43.1)',
    clinicalNotes: 'Patient alert and oriented x3. Fundoscopic examination normal. Cranial nerves II-XII grossly intact. No nuchal rigidity. Diagnosed with episodic migraine triggered by prolonged screen exposure and irregular sleep. Initiated abortive Sumatriptan with oral Naproxen adjunct, and started prophylactic Magnesium supplementation.',
    prescriptions: [
      {
        id: 'rx-1',
        medicineName: 'Sumatriptan Succinate',
        dosage: '50mg tablet',
        frequency: 'As needed at earliest onset of headache',
        frequencyTimesPerDay: 1,
        timingSlots: ['Morning', 'Afternoon', 'Evening', 'Night'],
        durationDays: 10,
        instructions: 'Take 1 tablet at earliest onset of migraine aura. May repeat in 2 hours if headache recurs (max 200mg/24h).'
      },
      {
        id: 'rx-2',
        medicineName: 'Naproxen Sodium',
        dosage: '500mg tablet',
        frequency: 'Twice daily after meals for 3 days',
        frequencyTimesPerDay: 2,
        timingSlots: ['Morning', 'Night'],
        durationDays: 3,
        instructions: 'Take with food or a glass of milk to protect stomach.'
      },
      {
        id: 'rx-3',
        medicineName: 'Magnesium Glycinate',
        dosage: '400mg capsule',
        frequency: 'Once daily at bedtime',
        frequencyTimesPerDay: 1,
        timingSlots: ['Night'],
        durationDays: 30,
        instructions: 'Take nightly with water to support neurological relaxation and prevent future episodes.'
      }
    ],
    followUpDate: '2026-09-03',
    aiPostVisitSummary: {
      patientFriendlySummary: 'You were diagnosed with an acute episodic migraine with visual aura. This is a common and highly manageable neurological condition where blood vessels and nerve pathways in the brain become hypersensitive, often exacerbated by screen strain or fatigue. We have created a two-tier plan: fast-acting relief when a headache starts, and daily mineral support to prevent them from coming back.',
      medicationSchedule: [
        {
          medicineName: 'Sumatriptan (50mg)',
          timing: 'At first sign of aura or throbbing pain',
          instructions: 'Take 1 tablet with a full glass of water. Rest in a dark, quiet room for 30 minutes.',
          purpose: 'Rapidly relieves migraine blood vessel swelling and calms brain pain pathways.'
        },
        {
          medicineName: 'Naproxen (500mg)',
          timing: 'Twice daily (Morning & Night) with meals',
          instructions: 'Always take after eating food. Continue for up to 3 days if soreness lingers.',
          purpose: 'Reduces inflammation and eliminates dull secondary headache ache.'
        },
        {
          medicineName: 'Magnesium Glycinate (400mg)',
          timing: 'Every night before bed',
          instructions: 'Take consistently with water before sleeping.',
          purpose: 'Helps relax brain blood vessels and reduces the frequency of future migraines.'
        }
      ],
      lifestyleAdvice: [
        'Take regular 5-minute screen breaks every hour using the 20-20-20 rule',
        'Maintain a consistent sleep routine (7-8 hours nightly)',
        'Drink at least 2.5 liters of water daily to prevent dehydration triggers'
      ],
      redFlagsToWatch: [
        'Sudden, explosive "thunderclap" headache reaching maximum intensity in seconds',
        'Stiff neck accompanied by high fever or confusion',
        'Numbness, slurred speech, or weakness in arms or legs'
      ],
      followUpInstructions: 'Please maintain a simple headache log and book a follow-up consultation in 2 weeks (around Sept 3, 2026) to assess your progress.',
      followUpDate: '2026-09-03',
      generatedAt: '2026-08-20T11:40:00.000Z'
    },
    calendarSynced: true,
    createdAt: '2026-08-19T14:20:00.000Z',
    updatedAt: '2026-08-20T11:45:00.000Z'
  },
  {
    id: 'apt-seed-2',
    patientId: 'usr-pat-1',
    patientName: 'Mohanish Pattanaik',
    patientEmail: 'mohanishpattanaik123@gmail.com',
    patientPhone: '+1 (555) 019-2834',
    patientAge: 28,
    patientGender: 'Male',
    doctorId: 'doc-1',
    doctorName: 'Priya Sharma',
    doctorSpecialization: 'Cardiology',
    doctorEmail: 'dr.sharma@nishcare.com',
    doctorRoomNumber: '302 (Cardio Wing)',
    date: '2026-08-25',
    timeSlot: '11:00',
    durationMinutes: 30,
    status: 'confirmed',
    symptoms: 'Mild occasional resting palpitations after evening coffee, wanting preventative cardiovascular screening and blood pressure baseline check.',
    symptomDuration: '2 weeks',
    severityScale: 3,
    existingConditions: [],
    allergies: ['Penicillin'],
    aiPreVisitSummary: {
      urgencyLevel: 'Low',
      chiefComplaint: 'Elective preventative cardiovascular checkup & mild post-caffeine palpitations',
      suggestedQuestions: [
        'How many caffeinated beverages or energy drinks do you consume daily?',
        'Do the palpitations feel like skipped beats, racing flutter, or heavy thumps?',
        'Is there any family history of premature coronary disease or arrhythmias?'
      ],
      potentialRedFlags: ['Palpitations associated with syncope/fainting', 'Exertional chest pressure'],
      clinicalSummary: '28M seeking baseline cardiac screening and evaluation of caffeine-associated palpitations without exertional distress. Routine ECG and lifestyle counseling indicated.',
      generatedAt: '2026-08-23T10:00:00.000Z'
    },
    calendarSynced: true,
    createdAt: '2026-08-23T09:30:00.000Z',
    updatedAt: '2026-08-23T10:00:00.000Z'
  },
  {
    id: 'apt-seed-3',
    patientId: 'usr-pat-2',
    patientName: 'Sarah Jenkins',
    patientEmail: 'sarah.jenkins@example.com',
    patientPhone: '+1 (555) 014-4921',
    patientAge: 34,
    patientGender: 'Female',
    doctorId: 'doc-1',
    doctorName: 'Priya Sharma',
    doctorSpecialization: 'Cardiology',
    doctorEmail: 'dr.sharma@nishcare.com',
    doctorRoomNumber: '302 (Cardio Wing)',
    date: '2026-08-28', // Doctor is on leave on this date! Demonstrates conflict resolution
    timeSlot: '14:00',
    durationMinutes: 30,
    status: 'reschedule_required',
    statusReason: 'Doctor marked on leave: Professional Conference (2026-08-28)',
    symptoms: 'Follow-up for hypertension medication titration and review of 24hr ambulatory BP log.',
    symptomDuration: '1 month',
    severityScale: 4,
    existingConditions: ['Stage 1 Essential Hypertension'],
    allergies: ['Aspirin'],
    aiPreVisitSummary: {
      urgencyLevel: 'Low',
      chiefComplaint: 'Hypertension follow-up & ambulatory BP log titration',
      suggestedQuestions: [
        'What was your average home morning and evening systolic/diastolic reading?',
        'Have you noticed any peripheral ankle swelling or orthostatic dizziness?',
        'Are you strictly adhering to low-sodium dietary measures?'
      ],
      potentialRedFlags: ['Systolic BP exceeding 180 mmHg', 'Persistent blurred vision'],
      clinicalSummary: '34F scheduled for routine BP review. Doctor on approved leave on 2026-08-28. System triggered automated patient notification and priority reschedule.',
      generatedAt: '2026-08-23T08:00:00.000Z'
    },
    calendarSynced: false,
    createdAt: '2026-08-22T11:00:00.000Z',
    updatedAt: '2026-08-23T08:00:00.000Z'
  },
  {
    id: 'apt-seed-4',
    patientId: 'usr-pat-3',
    patientName: 'David Kim',
    patientEmail: 'david.kim@example.com',
    patientPhone: '+1 (555) 018-7744',
    patientAge: 45,
    patientGender: 'Male',
    doctorId: 'doc-3',
    doctorName: 'Emily Chen',
    doctorSpecialization: 'Dermatology',
    doctorEmail: 'dr.chen@nishcare.com',
    doctorRoomNumber: '205 (Skin & Allergy)',
    date: '2026-08-24',
    timeSlot: '09:10',
    durationMinutes: 20,
    status: 'confirmed',
    symptoms: 'Expanding erythematous annular rash on left forearm for 6 days, mild pruritus, no tick bite recollected.',
    symptomDuration: '6 days',
    severityScale: 5,
    existingConditions: [],
    allergies: [],
    aiPreVisitSummary: {
      urgencyLevel: 'Medium',
      chiefComplaint: 'Expanding circular rash on forearm with pruritus',
      suggestedQuestions: [
        'Have you been hiking in wooded/tall grass areas or in contact with pets recently?',
        'Is the central area clearing or developing a target/bullseye appearance?',
        'Have you experienced any concurrent low-grade fever, chills, or joint aches?'
      ],
      potentialRedFlags: ['Rapidly spreading cellulitis', 'Signs of systemic Lyme disease'],
      clinicalSummary: '45M presenting with expanding annular rash. Differential diagnosis includes Tinea Corporis vs Erythema Migrans vs Numular Eczema. Wood\'s lamp / dermoscopy recommended.',
      generatedAt: '2026-08-23T08:30:00.000Z'
    },
    calendarSynced: true,
    createdAt: '2026-08-23T08:00:00.000Z',
    updatedAt: '2026-08-23T08:30:00.000Z'
  }
];

// Initial Medication Reminders (for active patient Mohanish)
const initialReminders: MedicationReminder[] = [
  {
    id: 'rem-1',
    appointmentId: 'apt-seed-1',
    patientId: 'usr-pat-1',
    patientEmail: 'mohanishpattanaik123@gmail.com',
    medicineName: 'Naproxen Sodium (500mg)',
    dosage: '1 tablet with food',
    timingSlot: 'Morning',
    scheduledTime: '08:30',
    instructions: 'Take with breakfast and a large glass of water',
    status: 'taken',
    date: '2026-08-23',
    takenAt: '2026-08-23T08:42:10.000Z'
  },
  {
    id: 'rem-2',
    appointmentId: 'apt-seed-1',
    patientId: 'usr-pat-1',
    patientEmail: 'mohanishpattanaik123@gmail.com',
    medicineName: 'Naproxen Sodium (500mg)',
    dosage: '1 tablet with food',
    timingSlot: 'Night',
    scheduledTime: '20:00',
    instructions: 'Take after dinner to prevent nighttime inflammation',
    status: 'pending',
    date: '2026-08-23'
  },
  {
    id: 'rem-3',
    appointmentId: 'apt-seed-1',
    patientId: 'usr-pat-1',
    patientEmail: 'mohanishpattanaik123@gmail.com',
    medicineName: 'Magnesium Glycinate (400mg)',
    dosage: '1 capsule',
    timingSlot: 'Night',
    scheduledTime: '21:30',
    instructions: 'Take right before sleep for neurological relaxation',
    status: 'pending',
    date: '2026-08-23'
  }
];

// Initial Email Outbox Logs
const initialEmails: EmailLog[] = [
  {
    id: 'email-log-1',
    recipientEmail: 'mohanishpattanaik123@gmail.com',
    recipientName: 'Mohanish Pattanaik',
    recipientRole: 'patient',
    subject: '✓ Appointment Confirmed: Dr. Priya Sharma on 2026-08-25 at 11:00',
    templateType: 'booking_confirmed',
    bodyHtml: '<p>Your appointment has been confirmed with Dr. Priya Sharma.</p>',
    bodyText: 'Your appointment has been confirmed with Dr. Priya Sharma on 2026-08-25 at 11:00.',
    status: 'delivered',
    retryCount: 0,
    maxRetries: 3,
    scheduledFor: '2026-08-23T09:30:00.000Z',
    sentAt: '2026-08-23T09:30:02.000Z',
    appointmentId: 'apt-seed-2',
    createdAt: '2026-08-23T09:30:00.000Z'
  },
  {
    id: 'email-log-2',
    recipientEmail: 'dr.sharma@nishcare.com',
    recipientName: 'Dr. Priya Sharma',
    recipientRole: 'doctor',
    subject: 'New Consultation Booked: Mohanish Pattanaik (2026-08-25 at 11:00)',
    templateType: 'booking_confirmed',
    bodyHtml: '<p>New patient appointment scheduled with AI Pre-visit summary attached.</p>',
    bodyText: 'New patient appointment scheduled with AI Pre-visit summary attached for Mohanish Pattanaik.',
    status: 'delivered',
    retryCount: 0,
    maxRetries: 3,
    scheduledFor: '2026-08-23T09:30:00.000Z',
    sentAt: '2026-08-23T09:30:03.000Z',
    appointmentId: 'apt-seed-2',
    createdAt: '2026-08-23T09:30:00.000Z'
  },
  {
    id: 'email-log-3',
    recipientEmail: 'sarah.jenkins@example.com',
    recipientName: 'Sarah Jenkins',
    recipientRole: 'patient',
    subject: '⚠️ IMPORTANT: Doctor on Leave - Action Required for Appointment on 2026-08-28',
    templateType: 'doctor_leave_alert',
    bodyHtml: '<p>Dr. Priya Sharma has been marked on leave on 2026-08-28. Please reschedule your visit.</p>',
    bodyText: 'Dr. Priya Sharma is on leave on 2026-08-28. Please reschedule.',
    status: 'delivered',
    retryCount: 0,
    maxRetries: 3,
    scheduledFor: '2026-08-23T08:00:00.000Z',
    sentAt: '2026-08-23T08:00:04.000Z',
    appointmentId: 'apt-seed-3',
    createdAt: '2026-08-23T08:00:00.000Z'
  },
  {
    id: 'email-log-4',
    recipientEmail: 'mohanishpattanaik123@gmail.com',
    recipientName: 'Mohanish Pattanaik',
    recipientRole: 'patient',
    subject: '⏰ Medication Reminder: Naproxen Sodium (500mg) scheduled for 08:30',
    templateType: 'medication_reminder',
    bodyHtml: '<p>Time to take your morning dose of Naproxen Sodium (500mg).</p>',
    bodyText: 'Time to take your morning dose of Naproxen Sodium (500mg).',
    status: 'delivered',
    retryCount: 0,
    maxRetries: 3,
    scheduledFor: '2026-08-23T08:30:00.000Z',
    sentAt: '2026-08-23T08:30:01.000Z',
    createdAt: '2026-08-23T08:30:00.000Z'
  },
  {
    id: 'email-log-5',
    recipientEmail: 'david.kim@example.com',
    recipientName: 'David Kim',
    recipientRole: 'patient',
    subject: '✓ Appointment Confirmed: Dr. Emily Chen on 2026-08-24 at 09:10',
    templateType: 'booking_confirmed',
    bodyHtml: '<p>Your appointment has been confirmed with Dr. Emily Chen.</p>',
    bodyText: 'Your appointment has been confirmed with Dr. Emily Chen.',
    status: 'delivered',
    retryCount: 0,
    maxRetries: 3,
    scheduledFor: '2026-08-23T08:00:00.000Z',
    sentAt: '2026-08-23T08:00:02.000Z',
    appointmentId: 'apt-seed-4',
    createdAt: '2026-08-23T08:00:00.000Z'
  }
];

// In-Memory Database Store with Atomic Concurrency Locking
class HealthcareDatabase {
  private users: User[] = [...initialUsers];
  private doctors: Doctor[] = [...initialDoctors];
  private appointments: Appointment[] = [...initialAppointments];
  private reminders: MedicationReminder[] = [...initialReminders];
  private emails: EmailLog[] = [...initialEmails];
  private documents: MedicalDocument[] = [...initialDocuments];
  private conditions: MedicalConditionRecord[] = [...initialConditions];
  private vitals: PatientVitalsRecord[] = [...initialVitals];
  private auditLogs: HipaaAuditLog[] = [...initialAuditLogs];

  // Atomic Slot Locking map to prevent double-booking
  // Key: `${doctorId}:${date}:${timeSlot}`, Value: timestamp lock acquired
  private slotLocks: Map<string, number> = new Map();

  constructor() {
    // Generate initial Google Calendar links for confirmed appointments
    this.appointments.forEach(apt => {
      const doc = this.doctors.find(d => d.id === apt.doctorId);
      if (doc && apt.status === 'confirmed') {
        apt.googleCalendarHtmlLink = generateGoogleCalendarUrl(apt, doc);
      }
    });
  }

  // --- User Methods ---
  getUsers(): User[] {
    return this.users;
  }

  getUserById(id: string): User | undefined {
    return this.users.find(u => u.id === id);
  }

  getUserByEmail(email: string): User | undefined {
    return this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  upsertUser(userData: Partial<User>): User {
    const existingIndex = this.users.findIndex(
      u => (userData.id && u.id === userData.id) || (userData.email && u.email.toLowerCase() === userData.email.toLowerCase())
    );

    if (existingIndex >= 0) {
      this.users[existingIndex] = {
        ...this.users[existingIndex],
        ...userData,
        lastLogin: 'Just now'
      };
      return this.users[existingIndex];
    }

    const newUser: User = {
      id: userData.id || `usr-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: userData.name || 'New Patient',
      email: userData.email || `user${Date.now()}@example.com`,
      role: userData.role || 'patient',
      avatar: userData.avatar || (userData.role === 'doctor'
        ? 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80'
        : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
      phone: userData.phone || '+1 (555) 000-0000',
      age: userData.age || (userData.role === 'doctor' ? 38 : 30),
      gender: userData.gender || 'Other',
      bloodGroup: userData.bloodGroup || 'O+',
      allergies: userData.allergies || [],
      doctorId: userData.doctorId,
      createdAt: userData.createdAt || new Date().toISOString().split('T')[0],
      lastLogin: 'Just now',
      ...userData
    };
    this.users.unshift(newUser);
    return newUser;
  }

  upsertDoctor(docData: Partial<Doctor>): Doctor {
    const rawId = (docData.id || '').trim();
    const rawUserId = (docData.userId || '').trim();
    const rawEmail = (docData.email || '').trim().toLowerCase();

    const existingIndex = this.doctors.findIndex(
      d => (rawId && d.id === rawId) || 
           (rawUserId && d.userId === rawUserId) || 
           (rawId && (d.id === `doc-${rawId}` || d.userId === rawId || d.id === rawId.replace(/^doc-/, '') || d.userId === rawId.replace(/^doc-/, ''))) ||
           (rawUserId && (d.id === `doc-${rawUserId}` || d.userId === rawUserId)) ||
           (rawEmail && d.email && d.email.toLowerCase() === rawEmail && rawEmail.includes('@'))
    );

    const workingDays = docData.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const start = docData.workingHours?.start || '09:00';
    const end = docData.workingHours?.end || '17:00';

    if (existingIndex >= 0) {
      const existing = this.doctors[existingIndex];
      const validEmail = (docData.email && !docData.email.endsWith('@nishcare.com')) 
        ? docData.email 
        : (existing.email && !existing.email.endsWith('@nishcare.com') ? existing.email : docData.email || existing.email);
      
      const validName = docData.name ? docData.name.replace(/^Dr\.\s*/i, '') : existing.name;

      this.doctors[existingIndex] = {
        ...existing,
        ...docData,
        email: validEmail,
        name: validName,
        userId: docData.userId || existing.userId
      };
      return this.doctors[existingIndex];
    }

    const newDocId = rawId || `doc-${Date.now()}`;
    const newDoc: Doctor = {
      id: newDocId,
      userId: docData.userId || `usr-doc-${Date.now()}`,
      name: docData.name?.replace(/^Dr\.\s*/i, '') || 'Physician',
      email: docData.email || `doctor${Date.now()}@nishcare.com`,
      avatar: docData.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80',
      specialization: docData.specialization || 'General Medicine',
      qualifications: docData.qualifications || 'MD, Medical Board Certified',
      experienceYears: docData.experienceYears || 5,
      rating: docData.rating || 5.0,
      reviewCount: docData.reviewCount || 0,
      consultationFee: docData.consultationFee || 100,
      roomNumber: docData.roomNumber || `Room ${100 + this.doctors.length}`,
      phone: docData.phone || '+1 (555) 888-9900',
      bio: docData.bio || 'Dedicated medical practitioner serving NishCare patients.',
      workingDays,
      workingHours: { start, end },
      weeklySchedule: docData.weeklySchedule || createDefaultWeeklySchedule(workingDays, start, end),
      slotDurationMinutes: docData.slotDurationMinutes || 30,
      breakTimes: docData.breakTimes || [{ start: '13:00', end: '14:00' }],
      recurringUnavailable: docData.recurringUnavailable || [
        {
          id: `rec-${Date.now()}`,
          name: 'Daily Lunch Break',
          startTime: '13:00',
          endTime: '14:00',
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          type: 'lunch'
        }
      ],
      leaveDates: docData.leaveDates || [],
      leaves: docData.leaves || []
    };

    this.doctors.unshift(newDoc);
    return newDoc;
  }

  /**
   * Bulk Sync Users & Doctors from client/Firestore to backend
   */
  syncRoster(usersList: Partial<User>[], doctorsList: Partial<Doctor>[]): { syncedUsers: number; syncedDoctors: number } {
    let syncedUsers = 0;
    let syncedDoctors = 0;

    if (Array.isArray(usersList)) {
      for (const u of usersList) {
        if (u && (u.id || u.email)) {
          this.upsertUser(u);
          syncedUsers++;
        }
      }
    }

    if (Array.isArray(doctorsList)) {
      for (const d of doctorsList) {
        if (d && (d.id || d.userId || d.email)) {
          this.upsertDoctor(d);
          syncedDoctors++;
        }
      }
    }

    return { syncedUsers, syncedDoctors };
  }

  createUser(userData: Partial<User>): User {
    const newUser: User = {
      id: `usr-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: userData.name || 'New Patient',
      email: userData.email || `user${Date.now()}@example.com`,
      role: userData.role || 'patient',
      avatar: userData.avatar || `https://images.unsplash.com/photo-${1534528741775 + (this.users.length * 100)}?w=150&auto=format&fit=crop&q=80`,
      phone: userData.phone || '+1 (555) 000-0000',
      age: userData.age || 30,
      gender: userData.gender || 'Other',
      bloodGroup: userData.bloodGroup || 'O+',
      allergies: userData.allergies || [],
      createdAt: new Date().toISOString().split('T')[0],
      lastLogin: 'Just now'
    };
    this.users.push(newUser);
    return newUser;
  }

  deleteUser(id: string): { success: boolean; user?: User; doctorDeleted?: boolean; deletedDoctorId?: string } {
    const index = this.users.findIndex(u => u.id === id);
    if (index === -1) return { success: false };

    const user = this.users[index];
    this.users.splice(index, 1);

    let doctorDeleted = false;
    let deletedDoctorId: string | undefined = undefined;

    if (user.role === 'doctor' || user.doctorId) {
      const docIndex = this.doctors.findIndex(d => 
        (user.doctorId && d.id === user.doctorId) || 
        d.userId === user.id || 
        d.email.toLowerCase() === user.email.toLowerCase()
      );
      if (docIndex !== -1) {
        deletedDoctorId = this.doctors[docIndex].id;
        this.doctors.splice(docIndex, 1);
        doctorDeleted = true;
      }
    }

    return { success: true, user, doctorDeleted, deletedDoctorId };
  }

  // --- Doctor Methods & Schedule Calendar ---
  /**
   * Resolve the doctor's registered user record from the users collection
   */
  getDoctorRegisteredUser(doctorId: string, doctor?: Partial<Doctor>): User | undefined {
    const cleanId = (doctorId || '').trim();
    const strippedId = cleanId.replace(/^doc-/, '');
    const cleanLower = cleanId.toLowerCase();

    // 1. Direct ID / Doctor ID match in users collection
    let user = this.users.find(u => 
      (u.doctorId && (u.doctorId === cleanId || u.doctorId === strippedId || u.doctorId === doctor?.id)) ||
      (doctor?.userId && (u.id === doctor.userId || `usr-${u.id}` === doctor.userId)) ||
      u.id === cleanId ||
      u.id === strippedId ||
      `doc-${u.id}` === cleanId
    );

    // 2. Direct Email match against registered users
    if (!user && doctor?.email) {
      user = this.users.find(u => u.email.toLowerCase() === doctor.email!.toLowerCase());
    }

    // 3. Match by name among registered doctor users
    if (!user && doctor?.name) {
      const docNameClean = doctor.name.toLowerCase().replace(/^dr\.\s*/i, '').trim();
      user = this.users.find(u => 
        u.role === 'doctor' && 
        u.name && 
        (
          u.name.toLowerCase().replace(/^dr\.\s*/i, '').trim() === docNameClean ||
          u.name.toLowerCase().includes(docNameClean) ||
          docNameClean.includes(u.name.toLowerCase().replace(/^dr\.\s*/i, '').trim())
        )
      );
    }

    // 4. Fallback search across all users
    if (!user) {
      user = this.users.find(u => u.id === cleanId || u.id === strippedId);
    }

    return user;
  }

  getDoctors(): Doctor[] {
    // Ensure all doctors in memory have their registered email synchronized from users collection
    for (const doc of this.doctors) {
      const registeredUser = this.getDoctorRegisteredUser(doc.id, doc);
      if (registeredUser && registeredUser.email && registeredUser.email.includes('@')) {
        doc.email = registeredUser.email;
        doc.userId = registeredUser.id;
        if (registeredUser.name) doc.name = registeredUser.name.replace(/^Dr\.\s*/i, '');
      }
    }
    return this.doctors;
  }

  getDoctorById(
    id: string, 
    fallbackData?: { 
      email?: string; 
      name?: string; 
      phone?: string; 
      specialization?: string; 
      userId?: string; 
      roomNumber?: string;
    }
  ): Doctor | undefined {
    if (!id || id === 'undefined' || id === 'null') {
      return this.doctors[0];
    }
    const cleanId = decodeURIComponent(String(id)).trim();
    const cleanLower = cleanId.toLowerCase();
    const strippedId = cleanId.replace(/^doc-/, '');

    // 1. Direct match on doctors array
    let doc = this.doctors.find(d => 
      d.id === cleanId || 
      d.userId === cleanId || 
      d.id === strippedId || 
      d.userId === strippedId || 
      `doc-${d.userId}` === cleanId || 
      (d.email && d.email.toLowerCase() === cleanLower) ||
      (d.name && d.name.toLowerCase() === cleanLower) ||
      (d.name && `dr. ${d.name.toLowerCase()}` === cleanLower) ||
      (d.name && cleanLower.includes(d.name.toLowerCase()))
    );

    // 2. Match and synchronize against registered users collection
    const registeredUser = this.getDoctorRegisteredUser(cleanId, doc || fallbackData);
    if (registeredUser) {
      if (doc) {
        if (registeredUser.email && registeredUser.email.includes('@')) {
          doc.email = registeredUser.email;
        }
        doc.userId = registeredUser.id;
        if (registeredUser.name) doc.name = registeredUser.name.replace(/^Dr\.\s*/i, '');
        if (registeredUser.phone) doc.phone = registeredUser.phone;
        if (registeredUser.avatar) doc.avatar = registeredUser.avatar;
      } else {
        doc = this.upsertDoctor({
          id: registeredUser.doctorId || cleanId,
          userId: registeredUser.id,
          name: registeredUser.name?.replace(/^Dr\.\s*/i, '') || 'Physician',
          email: registeredUser.email,
          phone: registeredUser.phone,
          avatar: registeredUser.avatar,
          specialization: (registeredUser as any).specialization || fallbackData?.specialization || 'General Medicine'
        });
      }
    }

    // 3. Match against fallbackData if provided (e.g. from booking request with real doctor email)
    if (fallbackData) {
      const isPlaceholder = (em?: string) => !em || !em.includes('@') || em.startsWith('doc-') || em.startsWith('usr-') || em.startsWith('doctor17') || em.startsWith('doctor-');
      const realEmail = fallbackData.email && !isPlaceholder(fallbackData.email) ? fallbackData.email : undefined;
      const realName = fallbackData.name ? fallbackData.name.replace(/^Dr\.\s*/i, '') : undefined;

      if (doc) {
        if (realEmail && (!doc.email || isPlaceholder(doc.email))) {
          doc.email = realEmail;
        }
        if (realName && (doc.name === 'Physician' || !doc.name)) {
          doc.name = realName;
        }
        if (fallbackData.specialization) doc.specialization = fallbackData.specialization;
        if (fallbackData.phone) doc.phone = fallbackData.phone;
        if (fallbackData.roomNumber) doc.roomNumber = fallbackData.roomNumber;
        if (fallbackData.userId) doc.userId = fallbackData.userId;
      } else {
        const finalEmail = realEmail || registeredUser?.email || `${cleanId.toLowerCase()}@nishcare.health`;
        doc = this.upsertDoctor({
          id: cleanId,
          userId: fallbackData.userId || strippedId,
          name: realName || 'Physician',
          email: finalEmail,
          specialization: fallbackData.specialization || 'General Medicine',
          phone: fallbackData.phone || '+1 (555) 019-2834',
          roomNumber: fallbackData.roomNumber || 'Room 304'
        });
      }
    }

    // 4. Auto-provision doctor with fallback defaults so appointments & slot loading never fail
    if (!doc) {
      const matchedDoctorUser = this.users.find(u => 
        u.role === 'doctor' && (
          u.id === strippedId || 
          (u.name && cleanLower.includes(u.name.toLowerCase().replace(/^dr\.\s*/i, '')))
        )
      ) || this.users.find(u => u.role === 'doctor');

      const namePart = cleanId.replace(/^doc-/, '').replace(/[-_]/g, ' ');
      const formattedName = namePart.length > 2 
        ? namePart.charAt(0).toUpperCase() + namePart.slice(1) 
        : (matchedDoctorUser?.name?.replace(/^Dr\.\s*/i, '') || 'Physician');

      const resolvedEmail = matchedDoctorUser?.email || `${cleanId.toLowerCase()}@nishcare.health`;

      doc = this.upsertDoctor({
        id: cleanId,
        userId: matchedDoctorUser?.id || strippedId,
        name: formattedName,
        email: resolvedEmail,
        specialization: (matchedDoctorUser as any)?.specialization || 'General Medicine',
        qualifications: (matchedDoctorUser as any)?.qualifications || 'MD, Medical Board Certified',
        experienceYears: 6,
        rating: 5.0,
        reviewCount: 0,
        consultationFee: 100,
        roomNumber: `Room ${100 + this.doctors.length + 1}`,
        phone: matchedDoctorUser?.phone || '+1 (555) 019-2834',
        bio: 'Specialist practitioner dedicated to patient-centered clinical care at NishCare.',
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        workingHours: { start: '09:00', end: '17:00' },
        weeklySchedule: [
          { day: 'Monday', enabled: true, startTime: '09:00', endTime: '17:00' },
          { day: 'Tuesday', enabled: true, startTime: '09:00', endTime: '17:00' },
          { day: 'Wednesday', enabled: true, startTime: '09:00', endTime: '17:00' },
          { day: 'Thursday', enabled: true, startTime: '09:00', endTime: '17:00' },
          { day: 'Friday', enabled: true, startTime: '09:00', endTime: '17:00' },
          { day: 'Saturday', enabled: false, startTime: '10:00', endTime: '14:00' },
          { day: 'Sunday', enabled: false, startTime: '10:00', endTime: '14:00' }
        ],
        slotDurationMinutes: 30,
        breakTimes: [{ start: '13:00', end: '14:00' }],
        recurringUnavailable: [
          {
            id: `rec-lunch-${cleanId}`,
            name: 'Daily Lunch Break',
            startTime: '13:00',
            endTime: '14:00',
            days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            type: 'lunch'
          }
        ],
        leaveDates: [],
        leaves: []
      });
    }

    return doc;
  }

  createDoctor(docData: Partial<Doctor>): Doctor {
    const newDocId = `doc-${Date.now()}`;
    const userAvatar = docData.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80';
    const user = this.createUser({
      name: `Dr. ${docData.name}`,
      email: docData.email || `dr.${docData.name?.toLowerCase().replace(/\s+/g, '') || 'new'}@nishcare.com`,
      role: 'doctor'
    });
    user.doctorId = newDocId;
    user.avatar = userAvatar;

    const workingDays = docData.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const start = docData.workingHours?.start || '09:00';
    const end = docData.workingHours?.end || '17:00';

    const newDoc: Doctor = {
      id: newDocId,
      userId: user.id,
      name: docData.name || 'New Physician',
      email: user.email,
      avatar: userAvatar,
      specialization: docData.specialization || 'General Medicine',
      qualifications: docData.qualifications || 'MD, Medical Board Certified',
      experienceYears: docData.experienceYears || 5,
      rating: 5.0,
      reviewCount: 0,
      consultationFee: docData.consultationFee || 100,
      roomNumber: docData.roomNumber || `Room ${100 + this.doctors.length}`,
      phone: docData.phone || '+1 (555) 888-9900',
      bio: docData.bio || 'Dedicated medical practitioner serving NishCare patients.',
      workingDays,
      workingHours: { start, end },
      weeklySchedule: docData.weeklySchedule || createDefaultWeeklySchedule(workingDays, start, end),
      slotDurationMinutes: docData.slotDurationMinutes || 30,
      breakTimes: docData.breakTimes || [{ start: '13:00', end: '14:00' }],
      recurringUnavailable: docData.recurringUnavailable || [
        {
          id: `rec-${Date.now()}`,
          name: 'Daily Lunch Break',
          startTime: '13:00',
          endTime: '14:00',
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          type: 'lunch'
        }
      ],
      leaveDates: docData.leaveDates || [],
      leaves: docData.leaves || []
    };

    this.doctors.push(newDoc);
    return newDoc;
  }

  updateDoctor(id: string, updates: Partial<Doctor>): Doctor | null {
    const idx = this.doctors.findIndex(d => d.id === id);
    if (idx === -1) return null;

    const prevLeaves = new Set(this.doctors[idx].leaveDates);
    this.doctors[idx] = { ...this.doctors[idx], ...updates };
    const updated = this.doctors[idx];

    // Sync avatar & name to linked user account if present
    const linkedUser = this.users.find(u => u.id === updated.userId || u.doctorId === updated.id);
    if (linkedUser) {
      if (updates.avatar) linkedUser.avatar = updates.avatar;
      if (updates.name) linkedUser.name = `Dr. ${updates.name}`;
    }

    // If new leave dates were added, check for appointment conflicts & notify patients!
    if (updates.leaveDates) {
      const newlyAddedLeaves = updates.leaveDates.filter(d => !prevLeaves.has(d));
      for (const leaveDate of newlyAddedLeaves) {
        this.handleDoctorLeaveConflicts(updated.id, leaveDate, leaveDate, 'Doctor Scheduled Leave');
      }
    }

    return updated;
  }

  /**
   * Update full Doctor availability (weekly hours, recurring breaks, slot duration)
   */
  updateDoctorAvailability(doctorId: string, updates: {
    weeklySchedule?: DaySchedule[];
    recurringUnavailable?: RecurringUnavailableTime[];
    slotDurationMinutes?: number;
    workingHours?: { start: string; end: string };
    workingDays?: string[];
  }): Doctor | null {
    const doctor = this.getDoctorById(doctorId);
    if (!doctor) return null;

    if (updates.weeklySchedule) {
      doctor.weeklySchedule = updates.weeklySchedule;
      // Also update workingDays and workingHours for backwards compatibility
      doctor.workingDays = updates.weeklySchedule.filter(s => s.enabled).map(s => s.day);
      const enabledDays = updates.weeklySchedule.filter(s => s.enabled);
      if (enabledDays.length > 0) {
        doctor.workingHours = {
          start: enabledDays[0].startTime,
          end: enabledDays[0].endTime
        };
      }
    }

    if (updates.recurringUnavailable) {
      doctor.recurringUnavailable = updates.recurringUnavailable;
      // Sync breakTimes for legacy consumers
      doctor.breakTimes = updates.recurringUnavailable.map(r => ({ start: r.startTime, end: r.endTime }));
    }

    if (updates.slotDurationMinutes) {
      doctor.slotDurationMinutes = updates.slotDurationMinutes;
    }

    return doctor;
  }

  /**
   * Add a Doctor Leave (single date or date range) and resolve booking conflicts
   */
  addDoctorLeave(doctorId: string, leaveData: {
    startDate: string;
    endDate?: string;
    reason: string;
    type?: 'vacation' | 'conference' | 'medical' | 'personal' | 'emergency';
  }): { success: boolean; doctor?: Doctor; leave?: DoctorLeave; affectedAppointmentsCount: number; error?: string } {
    const doctor = this.getDoctorById(doctorId);
    if (!doctor) return { success: false, affectedAppointmentsCount: 0, error: 'Doctor not found' };

    const startDate = leaveData.startDate;
    const endDate = leaveData.endDate || leaveData.startDate;

    const newLeave: DoctorLeave = {
      id: `leave-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      startDate,
      endDate,
      reason: leaveData.reason || 'Medical Professional Leave',
      type: leaveData.type || 'vacation',
      status: 'approved',
      createdAt: new Date().toISOString()
    };

    if (!doctor.leaves) doctor.leaves = [];
    doctor.leaves.push(newLeave);

    // Expand into leaveDates string list for fast exact lookups
    const current = new Date(startDate);
    const end = new Date(endDate);
    const newDates: string[] = [];

    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      if (!doctor.leaveDates.includes(dateStr)) {
        doctor.leaveDates.push(dateStr);
      }
      newDates.push(dateStr);
      current.setDate(current.getDate() + 1);
    }

    // Resolve conflicts across the entire date range!
    const affectedCount = this.handleDoctorLeaveConflicts(doctor.id, startDate, endDate, leaveData.reason);

    return { success: true, doctor, leave: newLeave, affectedAppointmentsCount: affectedCount };
  }

  /**
   * Delete / Cancel a Doctor Leave
   */
  deleteDoctorLeave(doctorId: string, leaveId: string): { success: boolean; doctor?: Doctor; error?: string } {
    const doctor = this.getDoctorById(doctorId);
    if (!doctor) return { success: false, error: 'Doctor not found' };

    const leave = doctor.leaves?.find(l => l.id === leaveId);
    if (!leave) return { success: false, error: 'Leave not found' };

    doctor.leaves = doctor.leaves?.filter(l => l.id !== leaveId) || [];

    // Rebuild leaveDates
    const activeDates = new Set<string>();
    doctor.leaves?.forEach(l => {
      const cur = new Date(l.startDate);
      const endD = new Date(l.endDate);
      while (cur <= endD) {
        activeDates.add(cur.toISOString().split('T')[0]);
        cur.setDate(cur.getDate() + 1);
      }
    });
    doctor.leaveDates = Array.from(activeDates);

    return { success: true, doctor };
  }

  /**
   * Check if a doctor is on leave on a given date (supports both range and exact)
   */
  isDoctorOnLeave(doctor: Doctor, dateStr: string): { onLeave: boolean; reason?: string; type?: string } {
    if (doctor.leaveDates && doctor.leaveDates.includes(dateStr)) {
      const match = doctor.leaves?.find(l => dateStr >= l.startDate && dateStr <= l.endDate);
      return { onLeave: true, reason: match?.reason || 'Doctor on Leave', type: match?.type || 'vacation' };
    }

    if (doctor.leaves) {
      const match = doctor.leaves.find(l => dateStr >= l.startDate && dateStr <= l.endDate);
      if (match) {
        return { onLeave: true, reason: match.reason, type: match.type };
      }
    }

    return { onLeave: false };
  }

  /**
   * Get all doctors' schedules, weekly hours, leaves, and capacity for Admin Master View
   */
  getAllDoctorSchedules() {
    return this.doctors.map(doc => {
      const docAppointments = this.appointments.filter(a => a.doctorId === doc.id && (a.status === 'confirmed' || a.status === 'completed'));
      const leaves = doc.leaves || [];
      const upcomingLeaves = leaves.filter(l => l.endDate >= new Date().toISOString().split('T')[0]);
      const workingDays = doc.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
      const workingHours = doc.workingHours || { start: '09:00', end: '17:00' };

      return {
        doctorId: doc.id,
        doctorName: doc.name,
        specialization: doc.specialization,
        avatar: doc.avatar,
        email: doc.email,
        roomNumber: doc.roomNumber || '101',
        slotDurationMinutes: doc.slotDurationMinutes || 30,
        workingDays,
        workingHours,
        doctor: {
          id: doc.id,
          name: doc.name,
          specialization: doc.specialization,
          avatar: doc.avatar,
          email: doc.email,
          roomNumber: doc.roomNumber,
          slotDurationMinutes: doc.slotDurationMinutes || 30,
          workingDays,
          workingHours
        },
        weeklySchedule: doc.weeklySchedule || createDefaultWeeklySchedule(workingDays, workingHours.start, workingHours.end),
        recurringUnavailable: doc.recurringUnavailable || [],
        leaves,
        upcomingLeaves,
        totalBookings: docAppointments.length,
        pendingConflictsCount: this.appointments.filter(a => a.doctorId === doc.id && a.status === 'reschedule_required').length
      };
    });
  }

  /**
   * Automatically resolve conflicts when doctor is marked on leave (supports date range)
   */
  handleDoctorLeaveConflicts(doctorId: string, startDate: string, endDate: string = startDate, reason: string = 'Doctor Leave'): number {
    const doctor = this.getDoctorById(doctorId);
    if (!doctor) return 0;

    const affectedAppointments = this.appointments.filter(
      apt => apt.doctorId === doctorId &&
        apt.date >= startDate &&
        apt.date <= endDate &&
        (apt.status === 'confirmed' || apt.status === 'reschedule_required')
    );

    for (const apt of affectedAppointments) {
      apt.status = 'reschedule_required';
      apt.statusReason = `Dr. ${doctor.name} is on leave (${reason}) from ${startDate} to ${endDate}`;
      apt.calendarSynced = false;
      apt.updatedAt = new Date().toISOString();

      // Dispatch urgent notification emails to patient
      const patientEmail = buildEmailTemplate({
        templateType: 'doctor_leave_alert',
        recipientName: apt.patientName,
        recipientEmail: apt.patientEmail,
        appointment: apt,
        doctor
      });

      this.queueEmail({
        recipientEmail: apt.patientEmail,
        recipientName: apt.patientName,
        recipientRole: 'patient',
        subject: `⚠️ ACTION REQUIRED: Dr. ${doctor.name} on Leave - Please Reschedule Your Appointment`,
        templateType: 'doctor_leave_alert',
        bodyHtml: patientEmail.html,
        bodyText: patientEmail.text,
        appointmentId: apt.id
      });
    }

    return affectedAppointments.length;
  }

  // --- Appointment & Concurrency Booking Methods ---
  getAppointments(filter?: { patientId?: string; doctorId?: string; status?: string }): Appointment[] {
    return this.appointments.filter(apt => {
      if (filter?.patientId && apt.patientId !== filter.patientId) return false;
      if (filter?.doctorId && apt.doctorId !== filter.doctorId) return false;
      if (filter?.status && apt.status !== filter.status) return false;
      return true;
    }).sort((a, b) => new Date(`${b.date}T${b.timeSlot}`).getTime() - new Date(`${a.date}T${a.timeSlot}`).getTime());
  }

  getAppointmentById(id: string): Appointment | undefined {
    return this.appointments.find(a => a.id === id);
  }

  /**
   * Check if a slot is available
   */
  isSlotAvailable(doctorId: string, date: string, timeSlot: string, excludeAppointmentId?: string): boolean {
    const doctor = this.getDoctorById(doctorId);
    if (!doctor) return false;

    // Check if doctor is on leave (supports single dates & ranges)
    const leaveStatus = this.isDoctorOnLeave(doctor, date);
    if (leaveStatus.onLeave) return false;

    // Check if already booked
    const conflict = this.appointments.find(
      apt => apt.doctorId === doctorId &&
        apt.date === date &&
        apt.timeSlot === timeSlot &&
        (apt.status === 'confirmed' || apt.status === 'completed') &&
        apt.id !== excludeAppointmentId
    );

    return !conflict;
  }

  /**
   * Atomic Booking Method with lock protection
   */
  bookAppointment(params: {
    patient: User;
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
  }): { success: boolean; appointment?: Appointment; error?: string } {
    const { patient, doctorId, doctorEmail, doctorName, doctorUserId, doctorPhone, doctorSpecialization, doctorRoomNumber, date, timeSlot, symptoms, symptomDuration, severityScale, existingConditions, allergies, aiPreVisitSummary } = params;
    const doctor = this.getDoctorById(doctorId, {
      email: doctorEmail,
      name: doctorName,
      userId: doctorUserId,
      phone: doctorPhone,
      specialization: doctorSpecialization,
      roomNumber: doctorRoomNumber
    });
    if (!doctor) {
      return { success: false, error: 'Doctor not found.' };
    }

    // Resolve doctor's true registered email from users collection
    const registeredDoctorUser = this.getDoctorRegisteredUser(doctorId, doctor) || (doctorUserId ? this.getUserById(doctorUserId) : undefined);
    
    const isPlaceholder = (em?: string) => !em || !em.includes('@') || em.startsWith('doc-') || em.startsWith('usr-') || em.startsWith('doctor17') || em.startsWith('doctor-');

    let resolvedDoctorEmail = doctor.email;
    if (registeredDoctorUser && registeredDoctorUser.email && !isPlaceholder(registeredDoctorUser.email)) {
      resolvedDoctorEmail = registeredDoctorUser.email;
    } else if (doctorEmail && !isPlaceholder(doctorEmail)) {
      resolvedDoctorEmail = doctorEmail;
    } else if (doctor.email && !isPlaceholder(doctor.email)) {
      resolvedDoctorEmail = doctor.email;
    } else if (registeredDoctorUser && registeredDoctorUser.email) {
      resolvedDoctorEmail = registeredDoctorUser.email;
    }

    doctor.email = resolvedDoctorEmail;
    if (registeredDoctorUser) {
      doctor.userId = registeredDoctorUser.id;
      if (registeredDoctorUser.name) doctor.name = registeredDoctorUser.name.replace(/^Dr\.\s*/i, '');
      if (registeredDoctorUser.phone) doctor.phone = registeredDoctorUser.phone;
    }

    const lockKey = `${doctorId}:${date}:${timeSlot}`;
    const now = Date.now();

    // Check temporary lock (within 5 seconds)
    const existingLock = this.slotLocks.get(lockKey);
    if (existingLock && now - existingLock < 5000) {
      return { success: false, error: 'This time slot is currently being processed by another patient. Please try another slot.' };
    }

    // Acquire lock
    this.slotLocks.set(lockKey, now);

    try {
      // Double check availability
      if (!this.isSlotAvailable(doctorId, date, timeSlot)) {
        return { success: false, error: 'This slot is no longer available. Please select another time.' };
      }

      const newApt: Appointment = {
        id: `apt-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        patientId: patient.id,
        patientName: patient.name,
        patientEmail: patient.email,
        patientPhone: patient.phone || '+1 (555) 000-0000',
        patientAge: patient.age || 30,
        patientGender: patient.gender || 'Other',
        doctorId: doctor.id,
        doctorName: doctor.name,
        doctorSpecialization: doctor.specialization,
        doctorEmail: resolvedDoctorEmail,
        doctorRoomNumber: doctor.roomNumber,
        date,
        timeSlot,
        durationMinutes: doctor.slotDurationMinutes || 30,
        status: 'confirmed',
        symptoms,
        symptomDuration: symptomDuration || 'Recent',
        severityScale: severityScale || 5,
        existingConditions: existingConditions || [],
        allergies: allergies || patient.allergies || [],
        aiPreVisitSummary,
        calendarSynced: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      newApt.googleCalendarHtmlLink = generateGoogleCalendarUrl(newApt, doctor);

      this.appointments.unshift(newApt);

      // Queue confirmation emails to both patient and doctor
      const patientEmailTpl = buildEmailTemplate({
        templateType: 'booking_confirmed',
        recipientName: patient.name,
        recipientEmail: patient.email,
        recipientRole: 'patient',
        appointment: newApt,
        doctor
      });

      this.queueEmail({
        recipientEmail: patient.email,
        recipientName: patient.name,
        recipientRole: 'patient',
        subject: patientEmailTpl.subject,
        templateType: 'booking_confirmed',
        bodyHtml: patientEmailTpl.html,
        bodyText: patientEmailTpl.text,
        appointmentId: newApt.id,
        appointment: newApt,
        doctor
      });

      const doctorEmailTpl = buildEmailTemplate({
        templateType: 'booking_confirmed',
        recipientName: `Dr. ${doctor.name}`,
        recipientEmail: resolvedDoctorEmail,
        recipientRole: 'doctor',
        appointment: newApt,
        doctor
      });

      this.queueEmail({
        recipientEmail: resolvedDoctorEmail,
        recipientName: `Dr. ${doctor.name}`,
        recipientRole: 'doctor',
        subject: doctorEmailTpl.subject,
        templateType: 'booking_confirmed',
        bodyHtml: doctorEmailTpl.html,
        bodyText: doctorEmailTpl.text,
        appointmentId: newApt.id,
        appointment: newApt,
        doctor
      });

      return { success: true, appointment: newApt };
    } finally {
      // Release lock
      this.slotLocks.delete(lockKey);
    }
  }

  rescheduleAppointment(appointmentId: string, newDate: string, newTimeSlot: string): { success: boolean; appointment?: Appointment; error?: string } {
    const apt = this.getAppointmentById(appointmentId);
    if (!apt) return { success: false, error: 'Appointment not found' };

    const doctor = this.getDoctorById(apt.doctorId);
    if (!doctor) return { success: false, error: 'Doctor not found' };

    const registeredDoctorUser = this.getDoctorRegisteredUser(doctor.id, doctor);
    const resolvedDoctorEmail = registeredDoctorUser?.email || apt.doctorEmail || doctor.email;
    doctor.email = resolvedDoctorEmail;
    apt.doctorEmail = resolvedDoctorEmail;

    if (!this.isSlotAvailable(doctor.id, newDate, newTimeSlot, appointmentId)) {
      return { success: false, error: 'Selected new slot is not available' };
    }

    apt.date = newDate;
    apt.timeSlot = newTimeSlot;
    apt.status = 'confirmed';
    apt.statusReason = undefined;
    apt.calendarSynced = true;
    apt.updatedAt = new Date().toISOString();
    apt.googleCalendarHtmlLink = generateGoogleCalendarUrl(apt, doctor);

    // Queue reschedule emails to BOTH patient and doctor
    const patientEmailTpl = buildEmailTemplate({
      templateType: 'booking_rescheduled',
      recipientName: apt.patientName,
      recipientEmail: apt.patientEmail,
      recipientRole: 'patient',
      appointment: apt,
      doctor
    });

    this.queueEmail({
      recipientEmail: apt.patientEmail,
      recipientName: apt.patientName,
      recipientRole: 'patient',
      subject: patientEmailTpl.subject,
      templateType: 'booking_rescheduled',
      bodyHtml: patientEmailTpl.html,
      bodyText: patientEmailTpl.text,
      appointmentId: apt.id,
      appointment: apt,
      doctor
    });

    const doctorEmailTpl = buildEmailTemplate({
      templateType: 'booking_rescheduled',
      recipientName: `Dr. ${doctor.name}`,
      recipientEmail: resolvedDoctorEmail,
      recipientRole: 'doctor',
      appointment: apt,
      doctor
    });

    this.queueEmail({
      recipientEmail: resolvedDoctorEmail,
      recipientName: `Dr. ${doctor.name}`,
      recipientRole: 'doctor',
      subject: doctorEmailTpl.subject,
      templateType: 'booking_rescheduled',
      bodyHtml: doctorEmailTpl.html,
      bodyText: doctorEmailTpl.text,
      appointmentId: apt.id,
      appointment: apt,
      doctor
    });

    return { success: true, appointment: apt };
  }

  cancelAppointment(appointmentId: string, reason?: string): { success: boolean; appointment?: Appointment; error?: string } {
    const apt = this.getAppointmentById(appointmentId);
    if (!apt) return { success: false, error: 'Appointment not found' };

    const doctor = this.getDoctorById(apt.doctorId);
    apt.status = 'cancelled';
    apt.statusReason = reason || 'Cancelled by user';
    apt.calendarSynced = false;
    apt.updatedAt = new Date().toISOString();

    // 1. Send Cancellation Email to Patient
    const patientEmailTpl = buildEmailTemplate({
      templateType: 'booking_cancelled',
      recipientName: apt.patientName,
      recipientEmail: apt.patientEmail,
      recipientRole: 'patient',
      appointment: apt,
      doctor: doctor || undefined
    });

    this.queueEmail({
      recipientEmail: apt.patientEmail,
      recipientName: apt.patientName,
      recipientRole: 'patient',
      subject: patientEmailTpl.subject,
      templateType: 'booking_cancelled',
      bodyHtml: patientEmailTpl.html,
      bodyText: patientEmailTpl.text,
      appointmentId: apt.id,
      appointment: apt,
      doctor: doctor || undefined
    });

    // 2. Send Cancellation Email to Doctor
    if (doctor) {
      const registeredDoctorUser = this.getDoctorRegisteredUser(doctor.id, doctor);
      const resolvedDoctorEmail = registeredDoctorUser?.email || apt.doctorEmail || doctor.email;
      doctor.email = resolvedDoctorEmail;
      apt.doctorEmail = resolvedDoctorEmail;

      const doctorEmailTpl = buildEmailTemplate({
        templateType: 'booking_cancelled',
        recipientName: `Dr. ${doctor.name}`,
        recipientEmail: resolvedDoctorEmail,
        recipientRole: 'doctor',
        appointment: apt,
        doctor
      });

      this.queueEmail({
        recipientEmail: resolvedDoctorEmail,
        recipientName: `Dr. ${doctor.name}`,
        recipientRole: 'doctor',
        subject: doctorEmailTpl.subject,
        templateType: 'booking_cancelled',
        bodyHtml: doctorEmailTpl.html,
        bodyText: doctorEmailTpl.text,
        appointmentId: apt.id,
        appointment: apt,
        doctor
      });
    }

    return { success: true, appointment: apt };
  }

  /**
   * Send appointment reminders on demand or via schedule to BOTH patient and doctor
   */
  sendAppointmentReminder(appointmentId: string): { success: boolean; count?: number; error?: string; appointment?: Appointment } {
    const apt = this.getAppointmentById(appointmentId);
    if (!apt) return { success: false, error: 'Appointment not found' };
    if (apt.status === 'cancelled') return { success: false, error: 'Cannot send reminder for cancelled appointment' };

    const doctor = this.getDoctorById(apt.doctorId);

    // 1. Reminder to Patient
    const patientTpl = buildEmailTemplate({
      templateType: 'appointment_reminder',
      recipientName: apt.patientName,
      recipientEmail: apt.patientEmail,
      recipientRole: 'patient',
      appointment: apt,
      doctor: doctor || undefined
    });

    this.queueEmail({
      recipientEmail: apt.patientEmail,
      recipientName: apt.patientName,
      recipientRole: 'patient',
      subject: patientTpl.subject,
      templateType: 'appointment_reminder',
      bodyHtml: patientTpl.html,
      bodyText: patientTpl.text,
      appointmentId: apt.id,
      appointment: apt,
      doctor: doctor || undefined
    });

    // 2. Reminder to Doctor
    if (doctor) {
      const registeredDoctorUser = this.getDoctorRegisteredUser(doctor.id, doctor);
      const resolvedDoctorEmail = registeredDoctorUser?.email || apt.doctorEmail || doctor.email;
      doctor.email = resolvedDoctorEmail;
      apt.doctorEmail = resolvedDoctorEmail;

      const doctorTpl = buildEmailTemplate({
        templateType: 'appointment_reminder',
        recipientName: `Dr. ${doctor.name}`,
        recipientEmail: resolvedDoctorEmail,
        recipientRole: 'doctor',
        appointment: apt,
        doctor
      });

      this.queueEmail({
        recipientEmail: resolvedDoctorEmail,
        recipientName: `Dr. ${doctor.name}`,
        recipientRole: 'doctor',
        subject: doctorTpl.subject,
        templateType: 'appointment_reminder',
        bodyHtml: doctorTpl.html,
        bodyText: doctorTpl.text,
        appointmentId: apt.id,
        appointment: apt,
        doctor
      });
    }

    return { success: true, count: doctor ? 2 : 1, appointment: apt };
  }

  /**
   * Check for upcoming appointments (e.g. today or tomorrow) and trigger reminders
   */
  checkAndSendUpcomingReminders(): { dispatched: number } {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const tomorrow = new Date(today.getTime() + 86400000);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const upcomingApts = this.appointments.filter(
      a => (a.date === todayStr || a.date === tomorrowStr) && a.status === 'confirmed'
    );

    let dispatched = 0;
    for (const apt of upcomingApts) {
      // Check if a reminder was already sent today for this appointment
      const alreadySent = this.emails.some(
        e => e.appointmentId === apt.id &&
             e.templateType === 'appointment_reminder' &&
             e.createdAt.startsWith(todayStr)
      );

      if (!alreadySent) {
        this.sendAppointmentReminder(apt.id);
        dispatched++;
      }
    }

    return { dispatched };
  }

  /**
   * Submit Doctor Consultation Notes & generate Medication Reminders
   */
  submitClinicalNotes(params: {
    appointmentId: string;
    diagnosis: string;
    clinicalNotes: string;
    prescriptions: PrescriptionItem[];
    followUpDate?: string;
    aiPostVisitSummary?: AIPostVisitSummary;
  }): { success: boolean; appointment?: Appointment; error?: string } {
    const { appointmentId, diagnosis, clinicalNotes, prescriptions, followUpDate, aiPostVisitSummary } = params;
    const apt = this.getAppointmentById(appointmentId);
    if (!apt) return { success: false, error: 'Appointment not found' };

    const doctor = this.getDoctorById(apt.doctorId);

    apt.status = 'completed';
    apt.diagnosis = diagnosis;
    apt.clinicalNotes = clinicalNotes;
    apt.prescriptions = prescriptions;
    apt.followUpDate = followUpDate;
    apt.aiPostVisitSummary = aiPostVisitSummary;
    apt.updatedAt = new Date().toISOString();

    // Generate active medication reminders from prescriptions
    if (prescriptions && prescriptions.length > 0) {
      const today = new Date().toISOString().split('T')[0];
      for (const rx of prescriptions) {
        const slots = rx.timingSlots || ['Morning'];
        for (const slot of slots) {
          const timeMap = {
            Morning: '08:30',
            Afternoon: '13:00',
            Evening: '18:30',
            Night: '21:30'
          };
          this.reminders.push({
            id: `rem-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            appointmentId: apt.id,
            patientId: apt.patientId,
            patientEmail: apt.patientEmail,
            medicineName: `${rx.medicineName} (${rx.dosage})`,
            dosage: rx.dosage,
            timingSlot: slot,
            scheduledTime: timeMap[slot] || '09:00',
            instructions: rx.instructions || 'Take with water after meal',
            status: 'pending',
            date: today
          });
        }
      }
    }

    // Queue post-visit summary email to patient
    if (doctor) {
      const emailTpl = buildEmailTemplate({
        templateType: 'post_visit_summary_ready',
        recipientName: apt.patientName,
        recipientEmail: apt.patientEmail,
        recipientRole: 'patient',
        appointment: apt,
        doctor
      });

      this.queueEmail({
        recipientEmail: apt.patientEmail,
        recipientName: apt.patientName,
        recipientRole: 'patient',
        subject: emailTpl.subject,
        templateType: 'post_visit_summary_ready',
        bodyHtml: emailTpl.html,
        bodyText: emailTpl.text,
        appointmentId: apt.id,
        appointment: apt,
        doctor
      });
    }

    return { success: true, appointment: apt };
  }

  // --- Medication Reminders Methods ---
  getReminders(patientId?: string): MedicationReminder[] {
    if (patientId) {
      return this.reminders.filter(r => r.patientId === patientId);
    }
    return this.reminders;
  }

  updateReminderStatus(id: string, status: 'taken' | 'skipped' | 'snoozed'): MedicationReminder | null {
    const rem = this.reminders.find(r => r.id === id);
    if (!rem) return null;
    rem.status = status;
    if (status === 'taken') {
      rem.takenAt = new Date().toISOString();
    }
    return rem;
  }

  // --- Email Outbox & Background Retry Engine ---
  getEmails(): EmailLog[] {
    return this.emails.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  queueEmail(emailData: {
    recipientEmail: string;
    recipientName: string;
    recipientRole: 'patient' | 'doctor' | 'admin';
    subject: string;
    templateType: EmailTemplateType;
    bodyHtml: string;
    bodyText: string;
    appointmentId?: string;
    appointment?: Appointment;
    doctor?: Doctor;
  }): EmailLog {
    const newEmail: EmailLog = {
      id: `email-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      recipientEmail: emailData.recipientEmail,
      recipientName: emailData.recipientName,
      recipientRole: emailData.recipientRole,
      subject: emailData.subject,
      templateType: emailData.templateType,
      bodyHtml: emailData.bodyHtml,
      bodyText: emailData.bodyText,
      status: 'pending',
      retryCount: 0,
      maxRetries: 3,
      scheduledFor: new Date().toISOString(),
      appointmentId: emailData.appointmentId,
      createdAt: new Date().toISOString()
    };

    this.emails.unshift(newEmail);

    // Asynchronously dispatch through NishCare Email Engine
    emailEngine.sendEmail({
      recipientEmail: emailData.recipientEmail,
      recipientName: emailData.recipientName,
      recipientRole: emailData.recipientRole,
      subject: emailData.subject,
      templateType: emailData.templateType,
      bodyHtml: emailData.bodyHtml,
      bodyText: emailData.bodyText,
      appointmentId: emailData.appointmentId,
      appointment: emailData.appointment,
      doctor: emailData.doctor
    }).then(result => {
      newEmail.status = result.status === 'delivered' ? 'delivered' : 'failed';
      newEmail.sentAt = result.status === 'delivered' ? new Date().toISOString() : undefined;
      newEmail.previewUrl = result.previewUrl;
      newEmail.messageId = result.messageId;
      newEmail.transportMethod = result.transportMethod;
      if (result.error) {
        newEmail.lastError = result.error;
      }
    }).catch(err => {
      newEmail.status = 'failed';
      newEmail.lastError = err?.message || 'Network/SMTP error';
    });

    return newEmail;
  }

  async retryFailedEmails(): Promise<{ processed: number; successful: number }> {
    let processed = 0;
    let successful = 0;

    for (const email of this.emails) {
      if (email.status === 'failed' || email.status === 'retrying') {
        processed++;
        email.retryCount++;
        email.status = 'retrying';

        try {
          const apt = email.appointmentId ? this.getAppointmentById(email.appointmentId) : undefined;
          const doctor = apt ? this.getDoctorById(apt.doctorId) : undefined;

          const res = await emailEngine.sendEmail({
            recipientEmail: email.recipientEmail,
            recipientName: email.recipientName,
            recipientRole: email.recipientRole,
            subject: email.subject,
            templateType: email.templateType,
            bodyHtml: email.bodyHtml,
            bodyText: email.bodyText,
            appointmentId: email.appointmentId,
            appointment: apt,
            doctor
          });

          if (res.success) {
            email.status = 'delivered';
            email.sentAt = new Date().toISOString();
            email.previewUrl = res.previewUrl;
            email.messageId = res.messageId;
            email.transportMethod = res.transportMethod;
            email.lastError = undefined;
            successful++;
          } else {
            if (email.retryCount >= email.maxRetries) {
              email.status = 'failed';
              email.lastError = `Max retries (${email.maxRetries}) exceeded: ${res.error}`;
            } else {
              email.status = 'retrying';
              email.lastError = res.error;
            }
          }
        } catch (err: any) {
          if (email.retryCount >= email.maxRetries) {
            email.status = 'failed';
            email.lastError = `Max retries exceeded: ${err.message}`;
          }
        }
      }
    }

    return { processed, successful };
  }


  // --- Medical History & Document Repository Methods ---
  getMedicalDocuments(patientId: string): MedicalDocument[] {
    return this.documents
      .filter(d => d.patientId === patientId)
      .sort((a, b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime());
  }

  addMedicalDocument(docData: {
    patientId: string;
    fileName: string;
    fileType: any;
    category: string;
    fileSize?: string;
    mimeType?: string;
    uploadedBy: string;
    uploadedByRole: 'patient' | 'doctor' | 'admin';
    doctorNotes?: string;
    dataUrl?: string;
    recordDate: string;
    facilityName?: string;
  }): MedicalDocument {
    const newDoc: MedicalDocument = {
      id: `doc-med-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      patientId: docData.patientId,
      fileName: docData.fileName || 'Medical_Record.pdf',
      fileType: docData.fileType || 'lab_report',
      category: docData.category || 'General Medical Report',
      fileSize: docData.fileSize || '1.5 MB',
      mimeType: docData.mimeType || 'application/pdf',
      uploadedAt: new Date().toISOString(),
      uploadedBy: docData.uploadedBy,
      uploadedByRole: docData.uploadedByRole,
      doctorNotes: docData.doctorNotes,
      dataUrl: docData.dataUrl,
      recordDate: docData.recordDate || new Date().toISOString().split('T')[0],
      verified: docData.uploadedByRole === 'doctor' || docData.uploadedByRole === 'admin',
      facilityName: docData.facilityName || 'NishCare Health Network'
    };

    this.documents.unshift(newDoc);

    // Auto log HIPAA document upload
    const patient = this.getUserById(docData.patientId);
    this.logHipaaAccess({
      patientId: docData.patientId,
      patientName: patient?.name || 'Patient',
      accessedByUserId: docData.uploadedBy,
      accessedByUserName: docData.uploadedBy,
      accessedByUserRole: docData.uploadedByRole,
      action: 'UPLOAD_DOCUMENT',
      resourceDetails: `Uploaded medical record '${newDoc.fileName}' (${newDoc.category})`
    });

    return newDoc;
  }

  deleteMedicalDocument(docId: string, patientId: string): boolean {
    const idx = this.documents.findIndex(d => d.id === docId && d.patientId === patientId);
    if (idx === -1) return false;
    this.documents.splice(idx, 1);
    return true;
  }

  getPatientConditions(patientId: string): MedicalConditionRecord[] {
    return this.conditions
      .filter(c => c.patientId === patientId)
      .sort((a, b) => new Date(b.diagnosedDate).getTime() - new Date(a.diagnosedDate).getTime());
  }

  addPatientCondition(condData: {
    patientId: string;
    conditionName: string;
    icd10Code?: string;
    diagnosedDate?: string;
    diagnosedByDoctorName: string;
    status?: 'active' | 'chronic' | 'resolved' | 'in_remission';
    notes?: string;
  }): MedicalConditionRecord {
    const newCond: MedicalConditionRecord = {
      id: `cond-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      patientId: condData.patientId,
      conditionName: condData.conditionName,
      icd10Code: condData.icd10Code,
      diagnosedDate: condData.diagnosedDate || new Date().toISOString().split('T')[0],
      diagnosedByDoctorName: condData.diagnosedByDoctorName,
      status: condData.status || 'active',
      notes: condData.notes
    };

    this.conditions.unshift(newCond);
    return newCond;
  }

  getPatientVitals(patientId: string): PatientVitalsRecord[] {
    return this.vitals
      .filter(v => v.patientId === patientId)
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  }

  addPatientVitals(vitalsData: Partial<PatientVitalsRecord> & { patientId: string }): PatientVitalsRecord {
    // Calculate BMI if height and weight provided
    let calculatedBmi = vitalsData.bmi;
    if (vitalsData.weightKg && vitalsData.heightCm && !calculatedBmi) {
      const heightInMeters = vitalsData.heightCm / 100;
      calculatedBmi = parseFloat((vitalsData.weightKg / (heightInMeters * heightInMeters)).toFixed(1));
    }

    const newVital: PatientVitalsRecord = {
      id: `vit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      patientId: vitalsData.patientId,
      recordedAt: vitalsData.recordedAt || new Date().toISOString(),
      bloodPressure: vitalsData.bloodPressure,
      heartRate: vitalsData.heartRate,
      bloodGlucose: vitalsData.bloodGlucose,
      spo2: vitalsData.spo2,
      temperature: vitalsData.temperature,
      weightKg: vitalsData.weightKg,
      heightCm: vitalsData.heightCm,
      bmi: calculatedBmi,
      recordedBy: vitalsData.recordedBy || 'Clinical Measurement'
    };

    this.vitals.unshift(newVital);
    return newVital;
  }

  // --- HIPAA Security & Audit Trail ---
  logHipaaAccess(data: {
    patientId: string;
    patientName?: string;
    accessedByUserId: string;
    accessedByUserName: string;
    accessedByUserRole: 'patient' | 'doctor' | 'admin';
    action: any;
    resourceDetails: string;
    ipAddress?: string;
  }): HipaaAuditLog {
    const patient = this.getUserById(data.patientId);
    const log: HipaaAuditLog = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      patientId: data.patientId,
      patientName: data.patientName || patient?.name || 'Patient',
      accessedByUserId: data.accessedByUserId,
      accessedByUserName: data.accessedByUserName,
      accessedByUserRole: data.accessedByUserRole,
      action: data.action,
      resourceDetails: data.resourceDetails,
      timestamp: new Date().toISOString(),
      ipAddress: data.ipAddress || '192.168.1.10 (HIPAA Secure Enclave)',
      complianceStatus: 'HIPAA_COMPLIANT_AUTHORIZED'
    };

    this.auditLogs.unshift(log);
    return log;
  }

  getHipaaAuditLogs(patientId?: string): HipaaAuditLog[] {
    if (patientId) {
      return this.auditLogs
        .filter(l => l.patientId === patientId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }
    return this.auditLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  /**
   * Complete Patient Medical Dossier with automatic HIPAA Access Logging
   */
  getMedicalDossier(
    patientId: string,
    accessedByUser?: { id: string; name: string; role: 'patient' | 'doctor' | 'admin' },
    contextReason?: string
  ): PatientMedicalDossier | null {
    const patient = this.getUserById(patientId);
    if (!patient) return null;

    const patientAppointments = this.appointments.filter(a => a.patientId === patientId);
    const documents = this.getMedicalDocuments(patientId);
    const conditions = this.getPatientConditions(patientId);
    const vitals = this.getPatientVitals(patientId);
    const auditLogs = this.getHipaaAuditLogs(patientId);

    // Extract all prescriptions from completed appointments
    const allPrescriptions: PrescriptionItem[] = [];
    patientAppointments
      .filter(a => a.status === 'completed' && a.prescriptions)
      .forEach(a => {
        if (a.prescriptions) {
          allPrescriptions.push(...a.prescriptions);
        }
      });

    // Auto-record HIPAA access when viewed by physician or admin
    if (accessedByUser && accessedByUser.id !== patientId) {
      this.logHipaaAccess({
        patientId: patient.id,
        patientName: patient.name,
        accessedByUserId: accessedByUser.id,
        accessedByUserName: accessedByUser.name,
        accessedByUserRole: accessedByUser.role,
        action: 'VIEW_MEDICAL_HISTORY',
        resourceDetails: contextReason || `Physician read-only access to medical history and diagnostic records during clinical review`
      });
    }

    return {
      patient,
      appointments: patientAppointments,
      conditions,
      documents,
      vitals,
      activeMedications: allPrescriptions,
      allergies: patient.allergies || ['Penicillin (Moderate rash)'],
      auditLogs
    };
  }

  // --- System Stats ---
  getStats() {
    const totalAppointments = this.appointments.length;
    const completedAppointments = this.appointments.filter(a => a.status === 'completed').length;
    const confirmedAppointments = this.appointments.filter(a => a.status === 'confirmed').length;
    const rescheduleRequired = this.appointments.filter(a => a.status === 'reschedule_required').length;
    const totalDoctors = this.doctors.length;
    const totalPatients = this.users.filter(u => u.role === 'patient').length;
    const totalEmailsDispatched = this.emails.length;
    const activeMedReminders = this.reminders.length;
    const takenReminders = this.reminders.filter(r => r.status === 'taken').length;
    const adherenceRate = activeMedReminders > 0 ? Math.round((takenReminders / activeMedReminders) * 100) : 100;

    return {
      totalAppointments,
      completedAppointments,
      confirmedAppointments,
      rescheduleRequired,
      totalDoctors,
      totalPatients,
      totalEmailsDispatched,
      activeMedReminders,
      adherenceRate
    };
  }
}

export const db = new HealthcareDatabase();
