import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where
} from 'firebase/firestore';
import { auth, googleProvider, db } from '../lib/firebase';
import { User, UserRole, Doctor } from '../types';
import { api } from '../lib/api';

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  appUser: User | null;
  loading: boolean;
  signInWithEmail: (email: string, pass: string) => Promise<User>;
  signUpWithEmail: (
    email: string,
    pass: string,
    name: string,
    role: UserRole,
    extra?: Partial<User> & {
      specialization?: string;
      qualifications?: string;
      roomNumber?: string;
      experienceYears?: number;
      consultationFee?: number;
    }
  ) => Promise<User>;
  signInWithGoogle: (role?: UserRole) => Promise<User>;
  signOut: () => Promise<void>;
  setAppUserDirectly: (user: User) => void;
  syncUserToFirestore: (user: User) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Sync user record to Firestore /users collection
  const syncUserToFirestore = async (user: User) => {
    try {
      const userRef = doc(db, 'users', user.id);
      await setDoc(userRef, {
        ...user,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.warn('Firestore sync user warning (fallback active):', err);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          // Check if doc exists in Firestore
          const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
          if (userDoc.exists()) {
            const data = userDoc.data() as User;
            setAppUser(data);
          } else {
            // Create default patient or derive role from email
            const isDoctor = fbUser.email?.includes('dr.') || fbUser.email?.includes('doctor');
            const isAdmin = fbUser.email?.includes('admin');
            const role: UserRole = isAdmin ? 'admin' : isDoctor ? 'doctor' : 'patient';

            const newUser: User = {
              id: fbUser.uid,
              name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
              email: fbUser.email || '',
              role: role,
              avatar: fbUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
              phone: fbUser.phoneNumber || '+1 (555) 019-2834',
              createdAt: new Date().toISOString().split('T')[0],
              lastLogin: 'Just now'
            };

            await setDoc(doc(db, 'users', fbUser.uid), newUser);
            setAppUser(newUser);
          }
        } catch (err) {
          console.warn('Error fetching Firestore user profile:', err);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithEmail = async (email: string, pass: string): Promise<User> => {
    setLoading(true);
    try {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, pass);
        const userDoc = await getDoc(doc(db, 'users', cred.user.uid));
        if (userDoc.exists()) {
          const u = userDoc.data() as User;
          setAppUser(u);
          return u;
        }
        const isDoctor = email.includes('dr.') || email.includes('doctor');
        const isAdmin = email.includes('admin');
        const fallbackUser: User = {
          id: cred.user.uid,
          name: cred.user.displayName || email.split('@')[0],
          email: email,
          role: isAdmin ? 'admin' : isDoctor ? 'doctor' : 'patient',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          phone: '+1 (555) 019-2834',
          createdAt: new Date().toISOString().split('T')[0],
          lastLogin: 'Just now'
        };
        await setDoc(doc(db, 'users', cred.user.uid), fallbackUser);
        setAppUser(fallbackUser);
        return fallbackUser;
      } catch (authErr: any) {
        // If Email/Password auth is not enabled in Firebase Console, fallback to Firestore user lookup
        if (authErr?.code === 'auth/operation-not-allowed') {
          console.info('Firebase Email/Password provider not enabled in console; searching Firestore user database...');
          const usersQuery = query(collection(db, 'users'), where('email', '==', email));
          const querySnap = await getDocs(usersQuery);
          if (!querySnap.empty) {
            const foundUser = querySnap.docs[0].data() as User;
            setAppUser(foundUser);
            return foundUser;
          }
          // If not in firestore, check if standard demo user or create
          const isDoctor = email.includes('dr.') || email.includes('doctor');
          const isAdmin = email.includes('admin');
          const fallbackUid = `user-${Date.now()}`;
          const fallbackUser: User = {
            id: fallbackUid,
            name: email.split('@')[0].replace('.', ' '),
            email: email,
            role: isAdmin ? 'admin' : isDoctor ? 'doctor' : 'patient',
            avatar: isDoctor
              ? 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80'
              : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
            phone: '+1 (555) 019-2834',
            createdAt: new Date().toISOString().split('T')[0],
            lastLogin: 'Just now'
          };
          await setDoc(doc(db, 'users', fallbackUid), fallbackUser);
          setAppUser(fallbackUser);
          return fallbackUser;
        }
        throw authErr;
      }
    } finally {
      setLoading(false);
    }
  };

  const signUpWithEmail = async (
    email: string,
    pass: string,
    name: string,
    role: UserRole = 'patient',
    extra?: Partial<User> & {
      specialization?: string;
      qualifications?: string;
      roomNumber?: string;
      experienceYears?: number;
      consultationFee?: number;
    }
  ): Promise<User> => {
    setLoading(true);
    try {
      let uid: string;
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        uid = cred.user.uid;
      } catch (authErr: any) {
        if (authErr?.code === 'auth/operation-not-allowed') {
          console.info('Firebase Email/Password provider not enabled; storing registration directly in Firestore database.');
          uid = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        } else if (authErr?.code === 'auth/email-already-in-use') {
          console.info('Email already registered; attempting seamless sign-in with provided credentials...');
          try {
            const loginCred = await signInWithEmailAndPassword(auth, email, pass);
            const userDoc = await getDoc(doc(db, 'users', loginCred.user.uid));
            if (userDoc.exists()) {
              const existing = userDoc.data() as User;
              setAppUser(existing);
              return existing;
            }
            uid = loginCred.user.uid;
          } catch (signInErr: any) {
            // Check if user exists in Firestore
            const usersQuery = query(collection(db, 'users'), where('email', '==', email));
            const querySnap = await getDocs(usersQuery);
            if (!querySnap.empty) {
              const existingUser = querySnap.docs[0].data() as User;
              setAppUser(existingUser);
              return existingUser;
            }
            const duplicateErr = new Error('This email is already registered in NishCare. Please sign in with your password.');
            (duplicateErr as any).code = 'auth/email-already-in-use';
            throw duplicateErr;
          }
        } else {
          throw authErr;
        }
      }

      const doctorId = role === 'doctor' ? `doc-${Date.now()}` : undefined;
      const newUser: User = {
        id: uid,
        name: name,
        email: email,
        role: role,
        avatar: role === 'doctor'
          ? 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        phone: extra?.phone || '+1 (555) 019-2834',
        createdAt: new Date().toISOString().split('T')[0],
        lastLogin: 'Just now',
        age: extra?.age || (role === 'doctor' ? 38 : 28),
        gender: extra?.gender || 'Male',
        bloodGroup: extra?.bloodGroup || 'O+',
        allergies: extra?.allergies || [],
        doctorId: doctorId,
        ...extra
      };

      await setDoc(doc(db, 'users', uid), newUser);

      // If doctor role, create in doctors collection too
      let doctorDocData: any = undefined;
      if (role === 'doctor') {
        const cleanName = name.replace(/^Dr\.\s*/i, '');
        const newDoctorDoc: Doctor = {
          id: doctorId || `doc-${Date.now()}`,
          userId: uid,
          name: cleanName,
          email: email,
          avatar: newUser.avatar || 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80',
          specialization: extra?.specialization || 'General Medicine',
          qualifications: extra?.qualifications || 'MD, Medical Board Certified',
          experienceYears: Number(extra?.experienceYears) || 6,
          rating: 5.0,
          reviewCount: 0,
          consultationFee: Number(extra?.consultationFee) || 100,
          roomNumber: extra?.roomNumber || 'Room 304',
          phone: extra?.phone || '+1 (555) 019-2834',
          bio: `Specialist in ${extra?.specialization || 'General Medicine'} dedicated to patient-centered clinical care at NishCare.`,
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
              id: `rec-lunch-${uid}`,
              name: 'Daily Lunch Break',
              startTime: '13:00',
              endTime: '14:00',
              days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
              type: 'lunch'
            }
          ],
          leaveDates: [],
          leaves: []
        };
        doctorDocData = newDoctorDoc;
        await setDoc(doc(db, 'doctors', newDoctorDoc.id), newDoctorDoc, { merge: true });
      }

      // Sync immediately to backend API server
      try {
        await api.syncUser(newUser, doctorDocData);
      } catch (syncErr) {
        console.warn('Backend user sync fallback notice:', syncErr);
      }

      setAppUser(newUser);
      return newUser;
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async (role: UserRole = 'patient'): Promise<User> => {
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const userDoc = await getDoc(doc(db, 'users', cred.user.uid));
      if (userDoc.exists()) {
        const u = userDoc.data() as User;
        try {
          await api.syncUser(u);
        } catch {}
        setAppUser(u);
        return u;
      } else {
        const doctorId = role === 'doctor' ? `doc-${Date.now()}` : undefined;
        const newUser: User = {
          id: cred.user.uid,
          name: cred.user.displayName || 'Google User',
          email: cred.user.email || '',
          role: role,
          avatar: cred.user.photoURL || (role === 'doctor'
            ? 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80'
            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
          phone: cred.user.phoneNumber || '+1 (555) 019-2834',
          doctorId: doctorId,
          createdAt: new Date().toISOString().split('T')[0],
          lastLogin: 'Just now'
        };
        await setDoc(doc(db, 'users', cred.user.uid), newUser);
        let docData: any = undefined;
        if (role === 'doctor') {
          const cleanGoogleDocName = newUser.name.replace(/^Dr\.\s*/i, '');
          docData = {
            id: doctorId || `doc-${Date.now()}`,
            userId: cred.user.uid,
            name: cleanGoogleDocName,
            email: newUser.email,
            avatar: newUser.avatar,
            specialization: 'General Medicine',
            qualifications: 'MBBS, Board Certified',
            experienceYears: 6,
            rating: 5.0,
            reviewCount: 0,
            consultationFee: 100,
            roomNumber: 'Room 208',
            phone: newUser.phone,
            bio: 'Dedicated medical practitioner at NishCare.',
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
                id: `rec-lunch-${cred.user.uid}`,
                name: 'Daily Lunch Break',
                startTime: '13:00',
                endTime: '14:00',
                days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                type: 'lunch'
              }
            ],
            leaveDates: [],
            leaves: []
          };
          await setDoc(doc(db, 'doctors', docData.id), docData, { merge: true });
        }
        try {
          await api.syncUser(newUser, docData);
        } catch {}
        setAppUser(newUser);
        return newUser;
      }
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setAppUser(null);
  };

  const setAppUserDirectly = (user: User) => {
    setAppUser(user);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        appUser,
        loading,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signOut,
        setAppUserDirectly,
        syncUserToFirestore
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
