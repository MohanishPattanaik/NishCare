import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Appointment } from '../../types';
import { Calendar, CheckCircle, ExternalLink, Download, X, RefreshCw, Sparkles } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  appointments: Appointment[];
  userRole: 'patient' | 'doctor' | 'admin';
}

export const GoogleCalendarModal: React.FC<Props> = ({ isOpen, onClose, appointments, userRole }) => {
  const [syncing, setSyncing] = useState<boolean>(false);

  if (!isOpen) return null;

  const activeAppointments = appointments.filter(a => a.status === 'confirmed');

  const handleSyncNow = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] transition-colors"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900 flex items-center justify-center font-bold">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Google Calendar Sync Hub</h2>
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> Connected
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sync appointments with your personal calendar and download reminder files
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Integration Status Card */}
        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="bg-blue-50/60 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900 dark:text-white">Primary Google Calendar</span>
                <span className="text-xs bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded-full font-bold">Auto-Sync Active</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Calendar events are created with physician details, clinic room, and AI triage summaries automatically.
              </p>
            </div>

            <button
              onClick={handleSyncNow}
              disabled={syncing}
              className="px-3.5 py-2 text-xs font-bold text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-750 border border-blue-200 dark:border-blue-800 rounded-xl flex items-center gap-1.5 shadow-xs transition shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-blue-600 dark:text-blue-400' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Calendar'}
            </button>
          </div>

          {/* Active Synced Appointments */}
          <div>
            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2.5">
              Active Synced Appointments ({activeAppointments.length})
            </h4>

            {activeAppointments.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500">
                <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No upcoming confirmed appointments scheduled</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {activeAppointments.map(apt => (
                  <div
                    key={apt.id}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-800 dark:text-slate-200">
                          {userRole === 'doctor' ? apt.patientName : `Dr. ${apt.doctorName}`}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold border border-blue-100 dark:border-blue-800">
                          {apt.doctorSpecialization}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        📅 {apt.date} at <strong>{apt.timeSlot}</strong> • Room: {apt.doctorRoomNumber}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {apt.googleCalendarHtmlLink && (
                        <a
                          href={apt.googleCalendarHtmlLink}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:text-blue-800 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-xl flex items-center gap-1.5 transition border border-blue-200 dark:border-blue-800 shadow-xs"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open Calendar
                        </a>
                      )}
                      <a
                        href={`/api/calendar/ics/${apt.id}`}
                        download={`nishcare-${apt.id}.ics`}
                        className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition"
                        title="Download .ics file"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sync Rules Summary */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Synchronization Workflow:
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-500 dark:text-slate-400">
              <li><strong>On Booking:</strong> Google Calendar invite dispatched instantly to patient and doctor emails.</li>
              <li><strong>On Reschedule:</strong> Event timings and clinic notes are automatically amended in real-time.</li>
              <li><strong>On Doctor Leave / Cancellation:</strong> Event status is updated to released/cancelled immediately.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-xl transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
