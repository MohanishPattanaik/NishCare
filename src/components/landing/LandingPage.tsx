import React from 'react';
import { Doctor, User } from '../../types';
import {
  User as UserIcon,
  Stethoscope,
  Shield,
  Calendar,
  Clock,
  CheckCircle2,
  ArrowRight,
  FileText,
  Bell,
  Star,
  ChevronRight,
  LogIn,
  UserPlus
} from 'lucide-react';

interface Props {
  doctors: Doctor[];
  currentUser: User | null;
  onNavigatePortal: (portal: 'patient' | 'doctor' | 'admin', selectedDoctorId?: string) => void;
  onOpenCalendar: () => void;
  onOpenEmails: () => void;
  onOpenRegister: (role?: 'patient' | 'doctor') => void;
  onOpenLogin: (role?: 'patient' | 'doctor' | 'admin') => void;
}

export const LandingPage: React.FC<Props> = ({
  doctors,
  onNavigatePortal,
  onOpenRegister,
  onOpenLogin
}) => {
  return (
    <div className="space-y-12 max-w-6xl mx-auto pb-12 transition-colors duration-150">
      {/* --- HERO / WELCOME HEADER --- */}
      <section className="bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 dark:from-blue-900 dark:via-indigo-950 dark:to-slate-900 rounded-3xl text-white p-8 sm:p-12 shadow-xl relative overflow-hidden border border-blue-600/30 dark:border-slate-800">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-100 text-xs font-semibold backdrop-blur-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            Online Consultations & Clinic Appointments
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Healthcare made simple for patients and doctors.
          </h1>

          <p className="text-base sm:text-lg text-blue-100/90 leading-relaxed max-w-2xl">
            Book appointments with trusted specialists, access your medical records, and manage your health anytime, anywhere.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigatePortal('patient')}
              className="px-5 py-2.5 bg-white dark:bg-slate-100 text-blue-800 hover:bg-blue-50 font-bold text-sm rounded-xl shadow-md transition cursor-pointer flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" /> Book an Appointment
            </button>
            <button
              onClick={() => onOpenRegister('patient')}
              className="px-5 py-2.5 bg-blue-600/60 hover:bg-blue-600 dark:bg-blue-600/80 text-white font-semibold text-sm rounded-xl border border-blue-400/40 transition cursor-pointer flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" /> New Patient Sign Up
            </button>
            <button
              onClick={() => onOpenLogin('patient')}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm rounded-xl border border-white/20 transition cursor-pointer flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" /> Sign In
            </button>
          </div>
        </div>
      </section>

      {/* --- CHOOSE YOUR PORTAL (3 CLEAR CARDS) --- */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Choose Your Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Select who you are to access your personalized portal with direct sign in and registration
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Patient Portal */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400 flex items-center justify-center">
                <UserIcon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Patient Portal
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Book doctor visits, see your prescriptions, view test reports, and track your daily medicines.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <button
                onClick={() => onNavigatePortal('patient')}
                className="w-full py-2 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Go to Patient Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenLogin('patient')}
                  className="flex-1 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[11px] rounded-lg transition text-center cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  onClick={() => onOpenRegister('patient')}
                  className="flex-1 py-1.5 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white font-semibold text-[11px] rounded-lg transition text-center cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            </div>
          </div>

          {/* Doctor Portal */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-slate-200 dark:border-slate-800 hover:border-teal-500 dark:hover:border-teal-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                <Stethoscope className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Doctor Portal
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                View your daily appointment list, review patient histories, write prescriptions, and set your available hours.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <button
                onClick={() => onNavigatePortal('doctor')}
                className="w-full py-2 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Go to Doctor Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenLogin('doctor')}
                  className="flex-1 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[11px] rounded-lg transition text-center cursor-pointer"
                >
                  Doctor Sign In
                </button>
                <button
                  onClick={() => onOpenRegister('doctor')}
                  className="flex-1 py-1.5 bg-teal-700 dark:bg-teal-600 hover:bg-teal-800 dark:hover:bg-teal-500 text-white font-semibold text-[11px] rounded-lg transition text-center cursor-pointer"
                >
                  Join as Doctor
                </button>
              </div>
            </div>
          </div>

          {/* Admin Portal */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-slate-200 dark:border-slate-800 hover:border-purple-500 dark:hover:border-purple-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-400 flex items-center justify-center">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Admin Dashboard
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Add and manage doctors with custom profile photos, adjust schedules, and oversee all appointments.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <button
                onClick={() => onNavigatePortal('admin')}
                className="w-full py-2 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Go to Admin Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onOpenLogin('admin')}
                className="w-full py-1.5 bg-purple-100 dark:bg-purple-950/80 hover:bg-purple-200 dark:hover:bg-purple-900 text-purple-800 dark:text-purple-300 font-semibold text-[11px] rounded-lg transition text-center cursor-pointer"
              >
                Admin Sign In
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* --- MEET OUR DOCTORS --- */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Our Doctors & Specialists
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Experienced doctors available for in-person and online consultations
            </p>
          </div>

          <button
            onClick={() => onNavigatePortal('patient')}
            className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 flex items-center gap-1 cursor-pointer"
          >
            View All in Patient Portal <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {doctors.map((doc, idx) => (
            <div
              key={`${doc.id}-${idx}`}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="flex items-start gap-3.5">
                <img
                  src={doc.avatar}
                  alt={doc.name}
                  className="w-14 h-14 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80';
                  }}
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                    {doc.name?.startsWith('Dr.') ? doc.name : `Dr. ${doc.name || 'Physician'}`}
                  </h3>
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 truncate">{doc.specialization || 'General Medicine'}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{doc.qualifications || 'MD, Medical Board Certified'}</p>

                  <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    <span className="flex items-center text-amber-500 font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400 mr-0.5" />
                      {doc.rating || 5.0}
                    </span>
                    <span>•</span>
                    <span>{doc.experienceYears || 5}+ years exp</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  {doc.workingDays?.length || doc.availableDays?.length || 5} days/week
                </span>
                <button
                  onClick={() => onNavigatePortal('patient', doc.id)}
                  className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Book Appointment
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- SIMPLE BENEFITS (3 CLEAN ITEMS) --- */}
      <section className="bg-slate-100 dark:bg-slate-900/90 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Instant Online Booking</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Choose your doctor, pick an open date, and receive instant confirmation.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Digital Medical History</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Your prescriptions, lab test reports, and visit notes are organized safely.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Medicine & Visit Reminders</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Get helpful reminders for upcoming appointments and daily medication times.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
