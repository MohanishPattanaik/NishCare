import React, { useState, useEffect } from 'react';
import { User, Doctor, Appointment, MedicationReminder, UserRole, EmailLog } from './types';
import { api } from './lib/api';
import { Navbar, AppView } from './components/Navbar';
import { LandingPage } from './components/landing/LandingPage';
import { PatientPortal } from './components/patient/PatientPortal';
import { DoctorPortal } from './components/doctor/DoctorPortal';
import { AdminPortal } from './components/admin/AdminPortal';
import { EmailOutboxModal } from './components/common/EmailOutboxModal';
import { GoogleCalendarModal } from './components/common/GoogleCalendarModal';
import { MedicationReminderBanner } from './components/common/MedicationReminderBanner';
import { RegisterModal } from './components/auth/RegisterModal';
import { LoginModal } from './components/auth/LoginModal';
import { useAuth } from './contexts/AuthContext';
import { firestoreService } from './lib/firestoreService';
import { onSnapshot, collection } from 'firebase/firestore';
import { db } from './lib/firebase';
import { deduplicateDoctors, deduplicateUsers } from './lib/utils';
import { Activity, RefreshCw } from 'lucide-react';

const INITIAL_FALLBACK_USERS: User[] = [
  {
    id: 'u1',
    name: 'Mohanish Pattanaik',
    email: 'mohanish@example.com',
    role: 'patient',
    phone: '+1 (555) 234-5678',
    age: 28,
    gender: 'Male',
    bloodGroup: 'O+',
    allergies: ['Penicillin']
  },
  {
    id: 'u2',
    name: 'Dr. Nishant Verma',
    email: 'dr.nishant@nishcare.health',
    role: 'doctor',
    phone: '+1 (555) 345-6789'
  },
  {
    id: 'u3',
    name: 'Dr. Ananya Sharma',
    email: 'dr.ananya@nishcare.health',
    role: 'doctor',
    phone: '+1 (555) 456-7890'
  },
  {
    id: 'u4',
    name: 'Clinic Administrator',
    email: 'admin@nishcare.health',
    role: 'admin',
    phone: '+1 (555) 000-1122'
  }
];

export default function App() {
  const { appUser } = useAuth();
  const [users, setUsers] = useState<User[]>(INITIAL_FALLBACK_USERS);
  const [currentUser, setCurrentUser] = useState<User | null>(INITIAL_FALLBACK_USERS[0]);
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [preselectedDoctorId, setPreselectedDoctorId] = useState<string | undefined>(undefined);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [medications, setMedications] = useState<MedicationReminder[]>([]);
  const [emails, setEmails] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Modals
  const [isEmailsOpen, setIsEmailsOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('patient');

  // Load all foundational platform data with dual-source Firestore + Backend synchronization
  const loadData = async () => {
    try {
      setFetchError(null);
      const [uApi, uFirestore, dApi, dFirestore, a, m, e] = await Promise.all([
        api.getUsers().catch(() => []),
        firestoreService.fetchUsers().catch(() => []),
        api.getDoctors().catch(() => []),
        firestoreService.fetchDoctors().catch(() => []),
        api.getAppointments().catch(() => []),
        api.getMedications().catch(() => []),
        api.getEmails().catch(() => [])
      ]);

      // Merge Users from both Backend & Firestore (de-duplicated by ID / Email)
      const mergedUsers = deduplicateUsers([...(uFirestore || []), ...(uApi || []), ...INITIAL_FALLBACK_USERS]);
      if (mergedUsers.length > 0) {
        setUsers(mergedUsers);
        // Retain or select active user
        setCurrentUser(prev => {
          if (prev && prev.id) {
            const matched = mergedUsers.find(user => user.id === prev.id || user.email?.toLowerCase() === prev.email?.toLowerCase());
            return matched || prev;
          }
          return mergedUsers.find(user => user.email === 'mohanish@example.com') || mergedUsers[0];
        });
      }

      // Synthesize doctor profiles for any registered users with role 'doctor'
      const synthesizedDocs: Doctor[] = [];
      mergedUsers.forEach(u => {
        if (u && u.role === 'doctor') {
          const cleanName = u.name ? u.name.replace(/^Dr\.\s*/i, '') : 'Physician';
          synthesizedDocs.push({
            id: u.doctorId || `doc-${u.id}`,
            userId: u.id,
            name: cleanName,
            email: u.email,
            avatar: u.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80',
            specialization: (u as any).specialization || 'General Medicine',
            qualifications: (u as any).qualifications || 'MD, Medical Board Certified',
            experienceYears: (u as any).experienceYears || 6,
            rating: 5.0,
            reviewCount: 0,
            consultationFee: (u as any).consultationFee || 100,
            roomNumber: (u as any).roomNumber || 'Room 304',
            phone: u.phone || '+1 (555) 019-2834',
            bio: `Specialist in ${(u as any).specialization || 'General Medicine'} dedicated to patient-centered clinical care.`,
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
                id: `rec-lunch-${u.id}`,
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
      });

      const mergedDoctors = deduplicateDoctors([...(dFirestore || []), ...(dApi || []), ...synthesizedDocs]);
      if (mergedDoctors.length > 0) setDoctors(mergedDoctors);

      // Sync roster to backend in background so doctor emails are always registered
      if (mergedUsers.length > 0 || mergedDoctors.length > 0) {
        api.syncRoster(mergedUsers, mergedDoctors).catch(e => console.warn('Roster sync notice:', e));
      }

      if (a.length > 0) setAppointments(a);
      if (m.length > 0) setMedications(m);
      if (e.length > 0) setEmails(e);
    } catch (err: any) {
      console.error('Failed to load NishCare data:', err);
      setFetchError(err?.message || 'Failed to connect to backend service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Real-time Firestore Listener for Instant Live Registration Syncing
  useEffect(() => {
    let unsubscribeUsers: (() => void) | undefined;
    let unsubscribeDoctors: (() => void) | undefined;

    try {
      unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
        if (!snapshot.empty) {
          const firestoreUsers = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as User));
          setUsers(prev => deduplicateUsers([...firestoreUsers, ...prev]));

          // Also propagate any new doctor users to doctors state immediately
          setDoctors(prev => {
            const synthesized: Doctor[] = [];
            firestoreUsers.filter(u => u && u.role === 'doctor').forEach(u => {
              const cleanName = u.name ? u.name.replace(/^Dr\.\s*/i, '') : 'Physician';
              synthesized.push({
                id: u.doctorId || `doc-${u.id}`,
                userId: u.id,
                name: cleanName,
                email: u.email,
                avatar: u.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80',
                specialization: (u as any).specialization || 'General Medicine',
                qualifications: (u as any).qualifications || 'MD, Medical Board Certified',
                experienceYears: (u as any).experienceYears || 6,
                rating: 5.0,
                reviewCount: 0,
                consultationFee: (u as any).consultationFee || 100,
                roomNumber: (u as any).roomNumber || 'Room 304',
                phone: u.phone || '+1 (555) 019-2834',
                bio: `Specialist in ${(u as any).specialization || 'General Medicine'}.`,
                workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                workingHours: { start: '09:00', end: '17:00' },
                weeklySchedule: [
                  { day: 'Monday', enabled: true, startTime: '09:00', endTime: '17:00' },
                  { day: 'Tuesday', enabled: true, startTime: '09:00', endTime: '17:00' },
                  { day: 'Wednesday', enabled: true, startTime: '09:00', endTime: '17:00' },
                  { day: 'Thursday', enabled: true, startTime: '09:00', endTime: '17:00' },
                  { day: 'Friday', enabled: true, startTime: '09:00', endTime: '17:00' }
                ],
                slotDurationMinutes: 30,
                breakTimes: [{ start: '13:00', end: '14:00' }],
                recurringUnavailable: [],
                leaveDates: [],
                leaves: []
              });
            });
            return deduplicateDoctors([...prev, ...synthesized]);
          });
        }
      }, (err) => {
        console.warn('Users onSnapshot notice:', err);
      });

      unsubscribeDoctors = onSnapshot(collection(db, 'doctors'), (snapshot) => {
        if (!snapshot.empty) {
          const firestoreDoctors = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Doctor));
          setDoctors(prev => deduplicateDoctors([...firestoreDoctors, ...prev]));
        }
      }, (err) => {
        console.warn('Doctors onSnapshot notice:', err);
      });
    } catch (listenerErr) {
      console.warn('Firestore real-time listener init notice:', listenerErr);
    }

    return () => {
      if (unsubscribeUsers) unsubscribeUsers();
      if (unsubscribeDoctors) unsubscribeDoctors();
    };
  }, []);

  // When Firebase user state changes, sync to platform state
  useEffect(() => {
    if (appUser && appUser.id) {
      setCurrentUser(appUser);
      setUsers(prev => {
        const idx = prev.findIndex(u => u && (u.id === appUser.id || u.email?.toLowerCase() === appUser.email?.toLowerCase()));
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], ...appUser };
          return updated;
        }
        return [appUser, ...prev];
      });
      firestoreService.saveUser(appUser);
    }
  }, [appUser]);

  const handleSelectUser = (user: User) => {
    if (!user || !user.id) return;
    setCurrentUser(user);
    setActiveView(user.role);
  };

  const handleSelectView = (view: AppView) => {
    setActiveView(view);
    if (view !== 'landing') {
      if (currentUser?.role !== view) {
        const matchingUser = users.find(u => u && u.role === view);
        if (matchingUser) {
          setCurrentUser(matchingUser);
        }
      }
    }
  };

  const handleNavigatePortal = (portal: 'patient' | 'doctor' | 'admin', selectedDoctorId?: string) => {
    setPreselectedDoctorId(selectedDoctorId);
    setActiveView(portal);
    if (currentUser?.role !== portal) {
      const matchingUser = users.find(u => u && u.role === portal);
      if (matchingUser) {
        setCurrentUser(matchingUser);
      }
    }
  };

  const handleOpenLogin = (role?: UserRole) => {
    setAuthRole(role || (activeView === 'doctor' ? 'doctor' : activeView === 'admin' ? 'admin' : 'patient'));
    setIsLoginOpen(true);
  };

  const handleOpenRegister = (role?: UserRole) => {
    setAuthRole(role || (activeView === 'doctor' ? 'doctor' : 'patient'));
    setIsRegisterOpen(true);
  };

  if (loading || !currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center transition-colors duration-150 p-4">
        <div className="text-center space-y-4 max-w-md bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30">
            <Activity className="w-7 h-7 animate-pulse" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Connecting to NishCare Platform</h2>
            <p className="text-xs text-slate-400 dark:text-slate-500">Loading doctor rosters, patient records, and SendGrid mail services</p>
          </div>
          {fetchError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300">
              {fetchError}
            </div>
          )}
          <button
            onClick={() => loadData()}
            className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition flex items-center justify-center gap-2 mx-auto cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] transition-colors duration-150">
      {/* Top Navbar with live view switcher and home entry */}
      <Navbar
        currentUser={currentUser}
        users={users}
        onSelectUser={handleSelectUser}
        activeView={activeView}
        onSelectView={handleSelectView}
        onOpenEmails={() => setIsEmailsOpen(true)}
        onOpenCalendar={() => setIsCalendarOpen(true)}
        onOpenRegister={handleOpenRegister}
        onOpenLogin={handleOpenLogin}
        unreadEmailsCount={emails.filter(e => e.status === 'delivered').length}
      />

      {/* Medication Reminder Banner (Interactive, for logged-in patient on patient view) */}
      {activeView === 'patient' && currentUser?.role === 'patient' && currentUser?.id && (
        <MedicationReminderBanner
          patientId={currentUser.id}
          onRefresh={loadData}
        />
      )}

      {/* Main Dynamic View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeView === 'landing' && (
          <LandingPage
            doctors={doctors}
            currentUser={currentUser}
            onNavigatePortal={handleNavigatePortal}
            onOpenCalendar={() => setIsCalendarOpen(true)}
            onOpenEmails={() => setIsEmailsOpen(true)}
            onOpenRegister={handleOpenRegister}
            onOpenLogin={handleOpenLogin}
          />
        )}

        {activeView === 'patient' && (
          <PatientPortal
            currentUser={currentUser}
            doctors={doctors}
            appointments={appointments}
            medications={medications}
            initialDoctorId={preselectedDoctorId}
            onRefresh={loadData}
            onOpenCalendar={() => setIsCalendarOpen(true)}
            onOpenEmails={() => setIsEmailsOpen(true)}
          />
        )}

        {activeView === 'doctor' && (
          <DoctorPortal
            currentUser={currentUser}
            doctors={doctors}
            appointments={appointments}
            onRefresh={loadData}
            onOpenCalendar={() => setIsCalendarOpen(true)}
            onOpenEmails={() => setIsEmailsOpen(true)}
          />
        )}

        {activeView === 'admin' && (
          <AdminPortal
            doctors={doctors}
            appointments={appointments}
            users={users}
            onRefresh={loadData}
            onOpenEmails={() => setIsEmailsOpen(true)}
            onOpenCalendar={() => setIsCalendarOpen(true)}
            onOpenRegister={() => handleOpenRegister('doctor')}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xs py-4 text-center text-xs text-slate-500 dark:text-slate-400 transition-colors duration-150">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>NishCare Health Clinic • Professional Healthcare & Doctor Appointments</span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">Conflict-Free Doctor Scheduling • Firebase Auth & Cloud Firestore Persisted</span>
        </div>
      </footer>

      {/* Direct Firebase Login Modal */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        initialRole={authRole}
        onLoginSuccess={(loggedInUser) => {
          loadData();
          setCurrentUser(loggedInUser);
          setActiveView(loggedInUser.role);
        }}
        onSwitchToRegister={(targetRole) => {
          setIsLoginOpen(false);
          setAuthRole(targetRole || 'patient');
          setIsRegisterOpen(true);
        }}
      />

      {/* Direct Firebase Registration Modal */}
      <RegisterModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        defaultRole={authRole}
        onRegistered={(newUser) => {
          loadData();
          setCurrentUser(newUser);
          setActiveView(newUser.role);
        }}
        onSwitchToLogin={(targetRole) => {
          setIsRegisterOpen(false);
          setAuthRole(targetRole || 'patient');
          setIsLoginOpen(true);
        }}
      />

      {/* Auxiliary Modals */}
      <EmailOutboxModal
        isOpen={isEmailsOpen}
        onClose={() => setIsEmailsOpen(false)}
        currentUserEmail={currentUser?.email || ''}
      />

      <GoogleCalendarModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        appointments={appointments}
        userRole={currentUser?.role || 'patient'}
      />
    </div>
  );
}
