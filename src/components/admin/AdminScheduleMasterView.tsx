import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calendar,
  Clock,
  Coffee,
  Palmtree,
  User,
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  CalendarRange,
  ChevronRight,
  ShieldCheck,
  RefreshCw,
  Eye
} from 'lucide-react';
import { Doctor } from '../../types';
import { api } from '../../lib/api';

interface Props {
  doctors: Doctor[];
  onRefresh: () => void;
}

export const AdminScheduleMasterView: React.FC<Props> = ({ doctors, onRefresh }) => {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const data = await api.getAllDoctorSchedules();
      const validData = Array.isArray(data) ? data : [];
      
      const combined: any[] = [];
      const seenIds = new Set<string>();

      validData.forEach(item => {
        const id = item.doctorId || item.doctor?.id || item.id;
        if (id && !seenIds.has(id)) {
          seenIds.add(id);
          combined.push(item);
        }
      });

      // Ensure any doctor from props is also in the schedules view
      doctors.forEach(doc => {
        if (!doc) return;
        const rawId = doc.id;
        const email = doc.email?.toLowerCase();
        const userId = doc.userId;

        const alreadyExists = combined.some(s => {
          const sId = s.doctorId || s.doctor?.id || s.id;
          const sUserId = s.userId || s.doctor?.userId;
          const sEmail = (s.email || s.doctor?.email || '').toLowerCase();
          return (rawId && sId === rawId) ||
                 (userId && sUserId === userId) ||
                 (email && sEmail === email && email.includes('@')) ||
                 (rawId && sUserId && (rawId === `doc-${sUserId}` || rawId === sUserId)) ||
                 (sId && userId && (sId === `doc-${userId}` || sId === userId));
        });

        if (!alreadyExists && rawId) {
          seenIds.add(rawId);
          combined.push({
            doctorId: doc.id,
            doctorName: doc.name,
            specialization: doc.specialization,
            avatar: doc.avatar,
            email: doc.email,
            roomNumber: doc.roomNumber || 'Room 101',
            slotDurationMinutes: doc.slotDurationMinutes || 30,
            workingDays: doc.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            workingHours: doc.workingHours || { start: '09:00', end: '17:00' },
            weeklySchedule: doc.weeklySchedule || [
              { day: 'Monday', enabled: true, startTime: '09:00', endTime: '17:00' },
              { day: 'Tuesday', enabled: true, startTime: '09:00', endTime: '17:00' },
              { day: 'Wednesday', enabled: true, startTime: '09:00', endTime: '17:00' },
              { day: 'Thursday', enabled: true, startTime: '09:00', endTime: '17:00' },
              { day: 'Friday', enabled: true, startTime: '09:00', endTime: '17:00' },
              { day: 'Saturday', enabled: false, startTime: '10:00', endTime: '14:00' },
              { day: 'Sunday', enabled: false, startTime: '10:00', endTime: '14:00' }
            ],
            recurringUnavailable: doc.recurringUnavailable || [
              {
                id: `rec-lunch-${doc.id}`,
                name: 'Lunch Break',
                startTime: '13:00',
                endTime: '14:00',
                days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                type: 'lunch'
              }
            ],
            leaves: doc.leaves || [],
            leaveDates: doc.leaveDates || [],
            doctor: doc
          });
        }
      });

      setSchedules(combined);
      if (combined.length > 0 && (!selectedDoctorId || !combined.some(s => (s.doctorId || s.doctor?.id || s.id) === selectedDoctorId))) {
        const firstId = combined[0]?.doctorId || combined[0]?.doctor?.id || combined[0]?.id;
        if (firstId) setSelectedDoctorId(firstId);
      }
    } catch (err) {
      console.error('Error fetching schedules:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, [doctors]);

  const selectedSchedule = schedules.find(s => (s.doctorId || s.doctor?.id || s.id) === selectedDoctorId) || schedules[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
        <div>
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Physician Availability & Schedule Master View</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Global roster overview of weekly clinic hours, recurring breaks, scheduled leaves, and slot capacities across all departments.
          </p>
        </div>

        <button
          onClick={() => {
            fetchSchedules();
            onRefresh();
          }}
          className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Schedules</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-xs font-semibold">Compiling all physician schedules...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Doctor Selection Cards */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 px-1">Physician Roster ({schedules.length})</p>
            {schedules.map((item, idx) => {
              const docId = item.doctorId || item.doctor?.id || item.id || `doc-${idx}`;
              const docName = item.doctorName || item.doctor?.name || 'Physician';
              const specialization = item.specialization || item.doctor?.specialization || 'General Medicine';
              const slotDuration = item.slotDurationMinutes || item.doctor?.slotDurationMinutes || 30;
              const workingDaysCount = (item.workingDays || item.doctor?.workingDays || []).length;
              const isSelected = docId === selectedDoctorId;
              const hasLeaves = (item.leaves || []).length > 0;

              return (
                <div
                  key={`${docId}-${idx}`}
                  onClick={() => setSelectedDoctorId(docId)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 dark:bg-blue-950/50 border-blue-500 dark:border-blue-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center font-bold text-xs border border-slate-800 dark:border-slate-700">
                        Dr.
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{docName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{specialization}</p>
                      </div>
                    </div>
                    {hasLeaves && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60 flex items-center gap-1">
                        <Palmtree className="w-3 h-3" /> On Leave
                      </span>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                    <span>⏱ {slotDuration} min slots</span>
                    <span>🗓 {workingDaysCount} active days/wk</span>
                    <span className="font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-0.5">
                      Details <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Selected Doctor's Detailed Schedule Calendar */}
          {selectedSchedule && (
            <div className="lg:col-span-2 space-y-6">
              {/* Doctor Quick Summary */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs transition-colors">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-2xl bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                      <Stethoscope className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">Dr. {selectedSchedule.doctorName || selectedSchedule.doctor?.name || 'Physician'}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {selectedSchedule.specialization || selectedSchedule.doctor?.specialization || 'Specialist'} • Room {selectedSchedule.roomNumber || selectedSchedule.doctor?.roomNumber || '204'} • Base Hours: {selectedSchedule.workingHours?.start || '09:00'} - {selectedSchedule.workingHours?.end || '17:00'}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60 rounded-full text-xs font-bold">
                    Active Roster
                  </span>
                </div>

                {/* Weekly Operating Grid */}
                <div className="mt-5">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Weekly Availability Schedule
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {selectedSchedule.weeklySchedule && selectedSchedule.weeklySchedule.length > 0 ? (
                      selectedSchedule.weeklySchedule.map((ws: any) => (
                        <div
                          key={ws.day}
                          className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                            ws.enabled
                              ? 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800'
                              : 'bg-slate-50/40 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800/60 opacity-50'
                          }`}
                        >
                          <span className="font-semibold text-slate-900 dark:text-white">{ws.day}</span>
                          {ws.enabled ? (
                            <span className="font-mono text-blue-700 dark:text-blue-400 font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                              {ws.startTime} - {ws.endTime}
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 italic">Off Duty</span>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 italic">Default standard schedule</p>
                    )}
                  </div>
                </div>

                {/* Recurring Breaks */}
                <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-1.5">
                    <Coffee className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Recurring Breaks & Unavailable Blocks
                  </p>

                  {selectedSchedule.recurringUnavailable && selectedSchedule.recurringUnavailable.length > 0 ? (
                    <div className="space-y-2">
                      {selectedSchedule.recurringUnavailable.map((b: any) => (
                        <div
                          key={b.id}
                          className="p-3 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200/80 dark:border-amber-900/60 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">{b.name}</p>
                            <p className="text-[11px] text-amber-900 dark:text-amber-300 mt-0.5">Days: {b.days.join(', ')}</p>
                          </div>
                          <span className="font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                            {b.startTime} - {b.endTime}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 dark:text-slate-500 italic">No recurring breaks defined.</p>
                  )}
                </div>

                {/* Leaves & Out of Office */}
                <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-1.5">
                    <Palmtree className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Scheduled Out-of-Office Leaves
                  </p>

                  {selectedSchedule.leaves && selectedSchedule.leaves.length > 0 ? (
                    <div className="space-y-2">
                      {selectedSchedule.leaves.map((l: any) => (
                        <div
                          key={l.id}
                          className="p-3 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-slate-900 dark:text-white">{l.reason}</span>
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 uppercase border border-emerald-200 dark:border-emerald-800">
                                {l.type}
                              </span>
                            </div>
                            <p className="text-xs text-emerald-900 dark:text-emerald-300 font-medium mt-0.5">
                              {l.startDate === l.endDate ? l.startDate : `${l.startDate} to ${l.endDate}`}
                            </p>
                          </div>
                          <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                            Bookings Protected
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 dark:text-slate-500 italic">No active leaves scheduled.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
