import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  User,
  Doctor,
  Appointment,
  MedicationReminder,
  EmailLog,
  PrescriptionItem
} from '../types';

export const firestoreService = {
  // --- USERS & CREDENTIALS ---
  async syncAllUsers(users: User[]) {
    try {
      const batchPromises = users.map(user => {
        return setDoc(doc(db, 'users', user.id), user, { merge: true });
      });
      await Promise.all(batchPromises);
    } catch (err) {
      console.warn('Syncing users to Firestore failed:', err);
    }
  },

  async fetchUsers(): Promise<User[]> {
    try {
      const snap = await getDocs(collection(db, 'users'));
      if (snap.empty) return [];
      return snap.docs.map(d => ({ ...d.data(), id: d.id } as User));
    } catch (err) {
      console.warn('fetchUsers Firestore error, falling back:', err);
      return [];
    }
  },

  async saveUser(user: User) {
    try {
      await setDoc(doc(db, 'users', user.id), user, { merge: true });
    } catch (err) {
      console.warn('saveUser Firestore error:', err);
    }
  },

  async deleteUser(userId: string) {
    try {
      await deleteDoc(doc(db, 'users', userId));
    } catch (err) {
      console.warn('deleteUser Firestore error:', err);
    }
  },

  // --- DOCTORS & CLINICIANS ---
  async syncAllDoctors(doctors: Doctor[]) {
    try {
      const batchPromises = doctors.map(docItem => {
        return setDoc(doc(db, 'doctors', docItem.id), docItem, { merge: true });
      });
      await Promise.all(batchPromises);
    } catch (err) {
      console.warn('Syncing doctors to Firestore failed:', err);
    }
  },

  async fetchDoctors(): Promise<Doctor[]> {
    try {
      const snap = await getDocs(collection(db, 'doctors'));
      if (snap.empty) return [];
      return snap.docs.map(d => ({ ...d.data(), id: d.id } as Doctor));
    } catch (err) {
      console.warn('fetchDoctors Firestore error:', err);
      return [];
    }
  },

  async saveDoctor(doctor: Doctor) {
    try {
      await setDoc(doc(db, 'doctors', doctor.id), doctor, { merge: true });
    } catch (err) {
      console.warn('saveDoctor Firestore error:', err);
    }
  },

  async deleteDoctor(doctorId: string) {
    try {
      await deleteDoc(doc(db, 'doctors', doctorId));
    } catch (err) {
      console.warn('deleteDoctor Firestore error:', err);
    }
  },

  // --- APPOINTMENTS & CLINICAL RECORDS ---
  async syncAllAppointments(appointments: Appointment[]) {
    try {
      const batchPromises = appointments.map(app => {
        return setDoc(doc(db, 'appointments', app.id), app, { merge: true });
      });
      await Promise.all(batchPromises);
    } catch (err) {
      console.warn('Syncing appointments to Firestore failed:', err);
    }
  },

  async fetchAppointments(): Promise<Appointment[]> {
    try {
      const snap = await getDocs(collection(db, 'appointments'));
      if (snap.empty) return [];
      return snap.docs.map(d => ({ ...d.data(), id: d.id } as Appointment));
    } catch (err) {
      console.warn('fetchAppointments Firestore error:', err);
      return [];
    }
  },

  async saveAppointment(appointment: Appointment) {
    try {
      await setDoc(doc(db, 'appointments', appointment.id), appointment, { merge: true });
    } catch (err) {
      console.warn('saveAppointment Firestore error:', err);
    }
  },

  // --- EMAIL AUDIT LOGS ---
  async saveEmailLog(log: EmailLog) {
    try {
      await setDoc(doc(db, 'email_logs', log.id), log, { merge: true });
    } catch (err) {
      console.warn('saveEmailLog Firestore error:', err);
    }
  }
};
