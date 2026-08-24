import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Doctor, AISymptomAnalysisResult } from '../../types';
import { api } from '../../lib/api';
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  ShieldAlert,
  HelpCircle,
  Clock,
  HeartPulse,
  Activity,
  ArrowRight,
  RotateCcw,
  Info,
  ChevronRight,
  Pill,
  Thermometer,
  ShieldCheck,
  Calendar
} from 'lucide-react';

interface Props {
  currentUser: User;
  doctors: Doctor[];
  onBookWithSpecialty: (specialty: string, initialSymptoms?: string, aiSummary?: any) => void;
}

const QUICK_SYMPTOM_PRESETS = [
  'Throbbing headache with light sensitivity for 2 days',
  'Persistent dry cough with mild fever and fatigue',
  'Sharp knee pain when walking down stairs',
  'Red itchy skin rash on forearm with dry patches',
  'Acid reflux and upper stomach burning after eating',
  'Sudden lower back stiffness and muscle spasms'
];

export const AISymptomChecker: React.FC<Props> = ({
  currentUser,
  doctors,
  onBookWithSpecialty
}) => {
  const [symptoms, setSymptoms] = useState('');
  const [duration, setDuration] = useState('2-3 days');
  const [severity, setSeverity] = useState<number>(5);
  const [patientAge, setPatientAge] = useState<number>(currentUser.age || 32);
  const [patientGender, setPatientGender] = useState<string>(currentUser.gender || 'Other');
  const [existingConditions, setExistingConditions] = useState<string>('');
  const [allergies, setAllergies] = useState<string>(currentUser.allergies?.join(', ') || 'None');
  const [medications, setMedications] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysisResult, setAnalysisResult] = useState<AISymptomAnalysisResult | null>(null);

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!symptoms.trim()) {
      setError('Please describe your symptoms before analyzing.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const result = await api.analyzeSymptoms({
        symptoms: symptoms.trim(),
        duration,
        severity,
        patientAge,
        patientGender,
        existingConditions: existingConditions.split(',').map(s => s.trim()).filter(Boolean),
        allergies: allergies.split(',').map(s => s.trim()).filter(Boolean),
        currentMedications: medications.split(',').map(s => s.trim()).filter(Boolean)
      });

      setAnalysisResult(result);
    } catch (err: any) {
      console.error('Symptom analysis error:', err);
      setError(err?.message || 'Unable to complete AI analysis. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSymptoms('');
    setAnalysisResult(null);
    setError('');
  };

  // Find matching doctors for the recommended specialty
  const matchedDoctors = analysisResult ? doctors.filter(d => 
    d && (
      (d.specialization && analysisResult.recommendedSpecialty && 
       d.specialization.toLowerCase().includes(analysisResult.recommendedSpecialty.toLowerCase())) ||
      (analysisResult.recommendedSpecialty && analysisResult.recommendedSpecialty.toLowerCase().includes(d.specialization?.toLowerCase() || ''))
    )
  ) : [];

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'Emergency':
        return 'bg-red-600 text-white border-red-700 shadow-red-500/20';
      case 'High':
        return 'bg-rose-500 text-white border-rose-600 shadow-rose-500/20';
      case 'Medium':
        return 'bg-amber-500 text-white border-amber-600 shadow-amber-500/20';
      case 'Low':
      default:
        return 'bg-emerald-600 text-white border-emerald-700 shadow-emerald-500/20';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="max-w-2xl space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold text-blue-100">
            <Sparkles className="w-3.5 h-3.5 text-blue-200" /> Powered by Clinical Gemini AI
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            AI Symptom Analysis & Clinical Triage
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
            Describe how you are feeling in plain words. Our clinical AI will evaluate urgency, outline potential causes to discuss with a physician, provide safe at-home comfort measures, and match you with the right specialist.
          </p>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Form: Symptom Intake (5 cols on lg) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Symptom Intake Form
            </h3>
            {analysisResult && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 font-semibold flex items-center gap-1 cursor-pointer transition"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleAnalyze} className="space-y-4">
            {/* Symptoms Description */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                1. Describe what symptoms you are experiencing *
              </label>
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="e.g., Throbbing pain behind my left temple for the last 3 days, accompanied by nausea, sensitivity to fluorescent light, and neck stiffness..."
                rows={4}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition"
                required
              />
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                Or pick a common symptom pattern:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SYMPTOM_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSymptoms(preset)}
                    className="text-[10px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/60 transition cursor-pointer text-left"
                  >
                    {preset.slice(0, 38)}...
                  </button>
                ))}
              </div>
            </div>

            {/* Duration & Severity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Duration / Onset
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Today / Just started">Today / Just started (&lt; 24h)</option>
                  <option value="2-3 days">2-3 days</option>
                  <option value="1 week">About 1 week</option>
                  <option value="2-4 weeks">2-4 weeks</option>
                  <option value="More than a month">More than a month (Chronic)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <span>Discomfort Level</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                    severity >= 8 ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' :
                    severity >= 5 ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' :
                    'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}>
                    {severity}/10 ({severity >= 8 ? 'Severe' : severity >= 5 ? 'Moderate' : 'Mild'})
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={severity}
                  onChange={(e) => setSeverity(Number(e.target.value))}
                  className="w-full accent-blue-600 mt-1 cursor-pointer"
                />
              </div>
            </div>

            {/* Health Context Details */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Age
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={patientAge}
                  onChange={(e) => setPatientAge(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Gender
                </label>
                <select
                  value={patientGender}
                  onChange={(e) => setPatientGender(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other / Prefer not to say</option>
                </select>
              </div>
            </div>

            {/* Pre-existing Conditions & Known Allergies */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Known Health Conditions (optional)
                </label>
                <input
                  type="text"
                  value={existingConditions}
                  onChange={(e) => setExistingConditions(e.target.value)}
                  placeholder="e.g. Asthma, Hypertension, Type 2 Diabetes"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Allergies (optional)
                </label>
                <input
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="e.g. Penicillin, Sulfa, Peanuts"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !symptoms.trim()}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Analyzing Symptoms with AI...' : 'Run Clinical AI Analysis'}
            </button>
          </form>
        </div>

        {/* Right Column: AI Analysis Result (7 cols on lg) */}
        <div className="lg:col-span-7 space-y-4">
          {loading && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto animate-pulse">
                <Sparkles className="w-6 h-6 animate-spin" />
              </div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                Clinical AI is evaluating symptom presentation...
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Comparing symptoms against evidence-based medical decision frameworks, analyzing urgency, identifying potential red flags, and matching recommended specialties.
              </p>
            </div>
          )}

          {!loading && !analysisResult && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto">
                <Activity className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No Symptom Analysis Run Yet
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Enter your symptoms on the left and click "Run Clinical AI Analysis" to receive a tailored triage evaluation, home care tips, and direct specialist match.
              </p>
            </div>
          )}

          {!loading && analysisResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Emergency Banner if high urgency */}
              {(analysisResult.urgencyLevel === 'Emergency' || analysisResult.urgencyLevel === 'High') && (
                <div className="p-4 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/60 rounded-2xl text-rose-800 dark:text-rose-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                    <h4 className="text-xs font-black uppercase tracking-wider">
                      High Priority Clinical Alert
                    </h4>
                  </div>
                  <p className="text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                    If you are experiencing severe difficulty breathing, sudden crushing chest pressure, facial drooping, or sudden confusion, please call 911 or visit your nearest Emergency Department immediately.
                  </p>
                </div>
              )}

              {/* Main Analysis Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
                {/* Top Badge & Chief Complaint */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Chief Complaint Summary
                    </span>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      {analysisResult.chiefComplaint}
                    </h3>
                  </div>

                  <div className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider shadow-xs flex items-center gap-1.5 self-start sm:self-auto ${getUrgencyColor(analysisResult.urgencyLevel)}`}>
                    <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    Urgency: {analysisResult.urgencyLevel}
                  </div>
                </div>

                {/* Clinical Summary */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-tight flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Clinical Assessment Overview
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-850 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                    {analysisResult.summary}
                  </p>
                </div>

                {/* Recommended Specialty Match & Booking CTA */}
                <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-900/60 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Recommended Clinical Specialty
                    </span>
                    <h4 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      {analysisResult.recommendedSpecialty}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {matchedDoctors.length > 0
                        ? `${matchedDoctors.length} specialist(s) available for appointment`
                        : 'Book consultation with our clinical staff'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBookWithSpecialty(analysisResult.recommendedSpecialty, symptoms, analysisResult)}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    Book {analysisResult.recommendedSpecialty}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Two Column Grid: Potential Considerations & Red Flags */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Considerations */}
                  <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
                      Potential Diagnostic Considerations
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      {analysisResult.potentialConsiderations.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Red Flags */}
                  <div className="space-y-2 p-4 bg-rose-50/60 dark:bg-rose-950/30 rounded-2xl border border-rose-100 dark:border-rose-900/40">
                    <h4 className="text-xs font-bold text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                      Red Flags to Watch For
                    </h4>
                    <ul className="space-y-1.5 text-xs text-rose-700 dark:text-rose-300">
                      {analysisResult.redFlags.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Safe Home Care & Doctor Questions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Home Care */}
                  <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Thermometer className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      At-Home Relief & Comfort Measures
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      {analysisResult.homeCareGuidance.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Doctor Checklist */}
                  <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      Questions for Your Consultation
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      {analysisResult.suggestedDoctorQuestions.map((q, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-blue-600 dark:text-blue-400 font-bold">Q{idx + 1}:</span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Disclaimer */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 dark:text-slate-500 italic">
                  {analysisResult.disclaimer}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};
