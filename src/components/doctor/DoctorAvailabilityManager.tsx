import React, { useState } from 'react';
import {
  Clock,
  Coffee,
  Plus,
  Trash2,
  CheckCircle2,
  Save,
  ShieldAlert,
  Palmtree,
  CalendarRange,
  Info
} from 'lucide-react';
import { Doctor, DaySchedule, RecurringUnavailableTime } from '../../types';
import { api } from '../../lib/api';

interface Props {
  doctor: Doctor;
  onUpdate: () => void;
}

const ALL_DAYS: Array<DaySchedule['day']> = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
];

export const DoctorAvailabilityManager: React.FC<Props> = ({ doctor, onUpdate }) => {
  // Weekly Schedule State
  const initialSchedule: DaySchedule[] = doctor.weeklySchedule || ALL_DAYS.map(day => ({
    day,
    enabled: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(day),
    startTime: doctor.workingHours?.start || '09:00',
    endTime: doctor.workingHours?.end || '17:00'
  }));

  const [weeklySchedule, setWeeklySchedule] = useState<DaySchedule[]>(initialSchedule);

  // Recurring Breaks / Unavailable times
  const [recurringBreaks, setRecurringBreaks] = useState<RecurringUnavailableTime[]>(
    doctor.recurringUnavailable || [
      {
        id: 'break-1',
        name: 'Lunch & Case Review',
        startTime: '13:00',
        endTime: '14:00',
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        type: 'lunch'
      }
    ]
  );

  const [newBreakName, setNewBreakName] = useState('');
  const [newBreakStart, setNewBreakStart] = useState('13:00');
  const [newBreakEnd, setNewBreakEnd] = useState('14:00');
  const [newBreakDays, setNewBreakDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday'
  ]);
  const [newBreakType, setNewBreakType] = useState<RecurringUnavailableTime['type']>('lunch');

  // Slot Duration
  const [slotDuration, setSlotDuration] = useState<number>(doctor.slotDurationMinutes || 30);

  // Leave State (single date or range)
  const [leaveStartDate, setLeaveStartDate] = useState('');
  const [leaveEndDate, setLeaveEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveType, setLeaveType] = useState<'vacation' | 'conference' | 'medical' | 'personal' | 'emergency'>('vacation');
  const [isRangeLeave, setIsRangeLeave] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [leaveActionMsg, setLeaveActionMsg] = useState<string | null>(null);

  // Handle Weekly schedule day toggle & time change
  const handleToggleDay = (day: string) => {
    setWeeklySchedule(prev =>
      prev.map(item => (item.day === day ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleTimeChange = (day: string, field: 'startTime' | 'endTime', value: string) => {
    setWeeklySchedule(prev =>
      prev.map(item => (item.day === day ? { ...item, [field]: value } : item))
    );
  };

  // Add Recurring Break
  const handleAddRecurringBreak = () => {
    if (!newBreakName.trim()) {
      alert('Please enter a name for the break');
      return;
    }
    if (newBreakDays.length === 0) {
      alert('Please select at least one day for the break');
      return;
    }

    const createdBreak: RecurringUnavailableTime = {
      id: `break-${Date.now()}`,
      name: newBreakName.trim(),
      startTime: newBreakStart,
      endTime: newBreakEnd,
      days: newBreakDays as any,
      type: newBreakType
    };

    setRecurringBreaks(prev => [...prev, createdBreak]);
    setNewBreakName('');
  };

  const handleDeleteBreak = (breakId: string) => {
    setRecurringBreaks(prev => prev.filter(b => b.id !== breakId));
  };

  // Save Availability & Weekly Hours to Server
  const handleSaveAvailability = async () => {
    try {
      setSaving(true);
      await api.updateDoctorAvailability(doctor.id, {
        weeklySchedule,
        recurringUnavailable: recurringBreaks,
        slotDurationMinutes: slotDuration
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
      onUpdate();
    } catch (err: any) {
      alert(err.message || 'Failed to save schedule');
    } finally {
      setSaving(false);
    }
  };

  // Schedule Leave / Out-of-office
  const handleAddLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveStartDate) {
      alert('Please select a start date.');
      return;
    }
    if (!leaveReason.trim()) {
      alert('Please state the reason for your leave.');
      return;
    }

    const finalEndDate = isRangeLeave && leaveEndDate ? leaveEndDate : leaveStartDate;
    if (finalEndDate < leaveStartDate) {
      alert('End date cannot be earlier than start date.');
      return;
    }

    try {
      setSaving(true);
      const res = await api.addDoctorLeave(doctor.id, {
        startDate: leaveStartDate,
        endDate: finalEndDate,
        reason: leaveReason.trim(),
        type: leaveType
      });

      if (res.affectedAppointmentsCount > 0) {
        setLeaveActionMsg(
          `Leave recorded successfully! ${res.affectedAppointmentsCount} patient appointment(s) conflicted and were automatically marked for rescheduling with urgent notification emails.`
        );
      } else {
        setLeaveActionMsg('Leave scheduled successfully with 0 booking conflicts.');
      }

      setLeaveStartDate('');
      setLeaveEndDate('');
      setLeaveReason('');
      onUpdate();
    } catch (err: any) {
      alert(err.message || 'Failed to schedule leave');
    } finally {
      setSaving(false);
    }
  };

  // Delete Leave
  const handleDeleteLeave = async (leaveId: string) => {
    if (!confirm('Are you sure you want to remove this leave period?')) return;
    try {
      setSaving(true);
      await api.deleteDoctorLeave(doctor.id, leaveId);
      setLeaveActionMsg('Leave cancelled. Normal slot availability restored.');
      onUpdate();
    } catch (err: any) {
      alert(err.message || 'Failed to delete leave');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner Alert / Action notification */}
      {leaveActionMsg && (
        <div className="p-4 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-2xl flex items-start justify-between text-xs text-blue-900 dark:text-blue-200">
          <div className="flex items-center space-x-2">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{leaveActionMsg}</span>
          </div>
          <button
            onClick={() => setLeaveActionMsg(null)}
            className="text-blue-500 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 font-bold ml-3 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* SECTION 1: Weekly Working Hours Schedule */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800 gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Weekly Working Hours</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Customize consultation hours per day. Only available slots will be offered to patients.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Slot Duration:</span>
              <select
                value={slotDuration}
                onChange={e => setSlotDuration(Number(e.target.value))}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 font-semibold text-slate-900 dark:text-white text-xs outline-none focus:border-blue-500"
              >
                <option value={15}>15 mins</option>
                <option value={20}>20 mins</option>
                <option value={30}>30 mins (Standard)</option>
                <option value={45}>45 mins</option>
                <option value={60}>60 mins</option>
              </select>
            </div>

            <button
              onClick={handleSaveAvailability}
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saveSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Hours</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Days Table */}
        <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
          {ALL_DAYS.map(day => {
            const schedule = weeklySchedule.find(s => s.day === day) || {
              day,
              enabled: false,
              startTime: '09:00',
              endTime: '17:00'
            };

            return (
              <div
                key={day}
                className={`py-3.5 px-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  schedule.enabled ? 'bg-slate-50/70 dark:bg-slate-850/60 hover:bg-slate-50 dark:hover:bg-slate-800/80' : 'opacity-60 bg-transparent'
                }`}
              >
                <div className="flex items-center space-x-3 w-40">
                  <input
                    type="checkbox"
                    id={`day-${day}`}
                    checked={schedule.enabled}
                    onChange={() => handleToggleDay(day)}
                    className="w-4 h-4 rounded text-blue-600 dark:text-blue-500 focus:ring-blue-500 cursor-pointer"
                  />
                  <label
                    htmlFor={`day-${day}`}
                    className={`text-sm font-semibold cursor-pointer ${
                      schedule.enabled ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day}
                  </label>
                </div>

                {schedule.enabled ? (
                  <div className="flex items-center space-x-3 text-xs">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-slate-500 dark:text-slate-400">From:</span>
                      <input
                        type="time"
                        value={schedule.startTime}
                        onChange={e => handleTimeChange(day, 'startTime', e.target.value)}
                        className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-white font-semibold focus:border-blue-500 outline-none"
                      />
                    </div>
                    <span className="text-slate-400 dark:text-slate-600 font-bold">—</span>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-slate-500 dark:text-slate-400">To:</span>
                      <input
                        type="time"
                        value={schedule.endTime}
                        onChange={e => handleTimeChange(day, 'endTime', e.target.value)}
                        className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-white font-semibold focus:border-blue-500 outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 dark:text-slate-500 italic">Day Off (No Appointments)</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: Recurring Unavailable Times (Lunch Breaks, Rounds) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs transition-colors">
        <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <Coffee className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recurring Unavailable Times & Breaks</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Block recurring periods like daily lunch breaks or departmental rounds from patient booking.
            </p>
          </div>
        </div>

        {/* Existing Recurring Breaks List */}
        <div className="mt-5 space-y-3">
          {recurringBreaks.map(b => (
            <div
              key={b.id}
              className="p-3.5 bg-amber-50/50 dark:bg-amber-950/30 rounded-2xl border border-amber-200/80 dark:border-amber-900/60 flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold text-xs">
                  {b.type === 'lunch' ? '🍱' : b.type === 'rounds' ? '🏥' : '☕'}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{b.name}</p>
                  <p className="text-[11px] text-amber-900 dark:text-amber-300 mt-0.5">
                    <strong>{b.startTime} - {b.endTime}</strong> • Days: {b.days.join(', ')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDeleteBreak(b.id)}
                className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          {/* Add New Break Inline Form */}
          <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 mt-4">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Add New Recurring Unavailable Slot
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Break Title / Reason</label>
                <input
                  type="text"
                  placeholder="e.g., Daily Lunch Break"
                  value={newBreakName}
                  onChange={e => setNewBreakName(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Start Time</label>
                <input
                  type="time"
                  value={newBreakStart}
                  onChange={e => setNewBreakStart(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">End Time</label>
                <input
                  type="time"
                  value={newBreakEnd}
                  onChange={e => setNewBreakEnd(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Type</label>
                <div className="flex space-x-2">
                  <select
                    value={newBreakType}
                    onChange={e => setNewBreakType(e.target.value as any)}
                    className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="lunch">Lunch</option>
                    <option value="rounds">Ward Rounds</option>
                    <option value="meeting">Meeting</option>
                    <option value="break">Other Break</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleAddRecurringBreak}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            {/* Applicable Days Selector */}
            <div className="mt-3 flex items-center space-x-2 flex-wrap text-xs">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Applies on:</span>
              {ALL_DAYS.map(d => {
                const isSelected = newBreakDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setNewBreakDays(prev => prev.filter(item => item !== d));
                      } else {
                        setNewBreakDays(prev => [...prev, d]);
                      }
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750'
                    }`}
                  >
                    {d.substring(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: Leave Management & Conflict Engine (Dates or Date Ranges) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs transition-colors">
        <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <Palmtree className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Scheduled Leaves & Out-of-Office</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Mark single days or multi-day date ranges on leave. NishCare automatically protects your schedule and alerts affected patients.
            </p>
          </div>
        </div>

        {/* Schedule Leave Form */}
        <form onSubmit={handleAddLeave} className="mt-5 p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <CalendarRange className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Book Out-of-Office Leave Period
            </p>

            <div className="flex items-center space-x-2 text-xs">
              <input
                type="checkbox"
                id="isRange"
                checked={isRangeLeave}
                onChange={e => setIsRangeLeave(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <label htmlFor="isRange" className="text-slate-700 dark:text-slate-300 font-medium cursor-pointer">
                Multi-day Date Range
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                {isRangeLeave ? 'Start Date' : 'Leave Date'}
              </label>
              <input
                type="date"
                value={leaveStartDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => setLeaveStartDate(e.target.value)}
                required
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>

            {isRangeLeave && (
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">End Date</label>
                <input
                  type="date"
                  value={leaveEndDate}
                  min={leaveStartDate || new Date().toISOString().split('T')[0]}
                  onChange={e => setLeaveEndDate(e.target.value)}
                  required
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                />
              </div>
            )}

            <div className={isRangeLeave ? 'md:col-span-1' : 'md:col-span-2'}>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Reason / Purpose</label>
              <input
                type="text"
                placeholder="e.g., Annual Cardiology Conference"
                value={leaveReason}
                onChange={e => setLeaveReason(e.target.value)}
                required
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Category</label>
              <div className="flex space-x-2">
                <select
                  value={leaveType}
                  onChange={e => setLeaveType(e.target.value as any)}
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                >
                  <option value="vacation">Vacation</option>
                  <option value="conference">Conference</option>
                  <option value="medical">Medical / Sick</option>
                  <option value="personal">Personal Leave</option>
                  <option value="emergency">Emergency</option>
                </select>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Automatic Conflict Detection: Existing bookings on these dates will be transitioned to 'Reschedule Required' and patients notified.
          </p>
        </form>

        {/* Existing Leaves List */}
        <div className="mt-6">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">Active & Upcoming Leaves</p>
          {(!doctor.leaves || doctor.leaves.length === 0) && (!doctor.leaveDates || doctor.leaveDates.length === 0) ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2">No active leaves scheduled.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {doctor.leaves && doctor.leaves.length > 0 ? (
                doctor.leaves.map(l => (
                  <div
                    key={l.id}
                    className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-start justify-between"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{l.reason}</span>
                        <span className="text-[10px] uppercase tracking-wide font-bold px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                          {l.type || 'Leave'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mt-1">
                        📅 {l.startDate === l.endDate ? l.startDate : `${l.startDate} to ${l.endDate}`}
                      </p>
                    </div>

                    <button
                      onClick={() => handleDeleteLeave(l.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                      title="Cancel Leave"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              ) : (
                doctor.leaveDates.map((dateStr, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">Doctor Leave</span>
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mt-0.5">📅 {dateStr}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
