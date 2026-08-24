import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MedicationReminder } from '../../types';
import { api } from '../../lib/api';
import { Pill, Check, Clock, Bell, X, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

interface Props {
  patientId: string;
  onRefresh?: () => void;
}

export const MedicationReminderBanner: React.FC<Props> = ({ patientId, onRefresh }) => {
  const [reminders, setReminders] = useState<MedicationReminder[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const loadReminders = async () => {
    try {
      const data = await api.getMedications(patientId);
      setReminders(data);
    } catch (err) {
      console.error('Failed to load medication reminders:', err);
    }
  };

  useEffect(() => {
    if (patientId) {
      loadReminders();
    }
  }, [patientId]);

  const pendingReminders = reminders.filter(
    r => r && r.id && r.status === 'pending' && !dismissedIds.has(r.id)
  );

  if (pendingReminders.length === 0) return null;

  const current = pendingReminders[0];

  const handleMarkTaken = async (id: string) => {
    try {
      await api.updateMedicationStatus(id, 'taken');
      // Trigger subtle celebration confetti
      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.2, x: 0.85 },
          colors: ['#0284c7', '#10b981', '#38bdf8']
        });
      } catch (e) {}
      await loadReminders();
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Error updating medication status:', err);
    }
  };

  const handleSnooze = async (id: string) => {
    setDismissedIds(prev => new Set(prev).add(id));
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        className="w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white px-4 py-2.5 shadow-md flex items-center justify-between gap-4 z-40 relative"
      >
        <div className="flex items-center gap-3 max-w-2xl">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <Pill className="w-4 h-4 text-white animate-bounce" />
          </div>
          <div className="text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold uppercase tracking-wider text-[10px] bg-white/25 px-2 py-0.5 rounded-full">
                Medication Due ({current.timingSlot} • {current.scheduledTime})
              </span>
              <span className="font-semibold text-emerald-50">{current.medicineName}</span>
            </div>
            <p className="text-white/90 truncate max-w-md mt-0.5">
              {current.instructions} • {current.dosage}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleMarkTaken(current.id)}
            className="px-3 py-1 bg-white text-emerald-800 font-bold text-xs rounded-lg hover:bg-emerald-50 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Mark Taken
          </button>
          <button
            onClick={() => handleSnooze(current.id)}
            className="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white text-xs font-medium rounded-lg transition flex items-center gap-1 cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" /> Snooze
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
