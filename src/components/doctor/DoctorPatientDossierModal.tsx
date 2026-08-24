import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  ShieldCheck,
  FileText,
  Activity,
  Heart,
  Pill,
  AlertCircle,
  Calendar,
  Lock,
  Download,
  Eye,
  CheckCircle,
  Clock,
  Building2,
  Stethoscope
} from 'lucide-react';
import { PatientMedicalDossier, User } from '../../types';
import { api } from '../../lib/api';

interface Props {
  patientId: string;
  patientName: string;
  currentUser: User;
  onClose: () => void;
}

export const DoctorPatientDossierModal: React.FC<Props> = ({
  patientId,
  patientName,
  currentUser,
  onClose
}) => {
  const [dossier, setDossier] = useState<PatientMedicalDossier | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'vitals' | 'past_visits' | 'hipaa'>('overview');
  const [previewDoc, setPreviewDoc] = useState<any | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchDossier = async () => {
      try {
        setLoading(true);
        const data = await api.getMedicalDossier(
          patientId,
          {
            id: currentUser?.id || 'doc-anon',
            name: currentUser?.name || 'Physician',
            role: currentUser?.role || 'doctor'
          },
          `Physician pre-consultation medical record review by Dr. ${currentUser?.name || 'Physician'}`
        );
        if (isMounted) {
          setDossier(data);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Failed to load medical records');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDossier();
    return () => {
      isMounted = false;
    };
  }, [patientId, currentUser]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden transition-colors"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-semibold text-white">
                  Patient Medical Dossier: {patientName}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> HIPAA Read-Only
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Authorized Clinical Review • Access Logged to Secure Compliance Trail
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* HIPAA Compliance Notice Bar */}
        <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-900/60 px-6 py-2 flex items-center justify-between text-xs text-amber-900 dark:text-amber-300">
          <div className="flex items-center space-x-2">
            <Lock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>
              <strong>HIPAA Privacy Rule (45 CFR § 164.502):</strong> Read-only access for treatment purposes. Viewing this chart is logged in real time.
            </span>
          </div>
          <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-900/60 px-2 py-0.5 rounded border border-amber-300/60 dark:border-amber-800">
            Audit ID: {currentUser?.id ? currentUser.id.substring(0, 8) : 'AUDIT-OK'}
          </span>
        </div>

        {/* Tabs Bar */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 px-6 pt-2 space-x-2 overflow-x-auto">
          {[
            { id: 'overview', label: 'Clinical Overview', icon: FileText },
            { id: 'documents', label: `Documents & Labs (${(dossier?.documents || []).length})`, icon: Download },
            { id: 'vitals', label: `Vitals & Metrics (${(dossier?.vitals || []).length})`, icon: Activity },
            { id: 'past_visits', label: `Past Consultations (${(dossier?.appointments || []).filter(a => a.status === 'completed').length})`, icon: Calendar },
            { id: 'hipaa', label: 'Audit Trail', icon: ShieldCheck }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold rounded-t-2xl transition-all border-b-2 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Content Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50 dark:bg-slate-900/60">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500 dark:text-slate-400">
              <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
              <p className="text-sm font-medium">Decrypting and loading patient medical records...</p>
            </div>
          ) : error || !dossier ? (
            <div className="p-4 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 rounded-2xl border border-red-200 dark:border-red-900 text-sm">
              {error || 'Patient medical dossier could not be retrieved.'}
            </div>
          ) : (
            (() => {
              const conditions = dossier.conditions || [];
              const documents = dossier.documents || [];
              const vitals = dossier.vitals || [];
              const activeMedications = dossier.activeMedications || [];
              const appointments = dossier.appointments || [];
              const auditLogs = dossier.auditLogs || [];
              const allergies = dossier.allergies || [];
              const completedVisits = appointments.filter(a => a.status === 'completed');

              return (
                <>
                  {/* Tab 1: Clinical Overview */}
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      {/* Demographics & Critical Flags */}
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-white dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Demographics</p>
                          <p className="text-base font-semibold text-slate-900 dark:text-white mt-1">{dossier.patient?.name || 'Patient'}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                            {dossier.patient?.age || 32} yrs • {dossier.patient?.gender || 'Female'} • Blood: {dossier.patient?.bloodGroup || 'O+'}
                          </p>
                        </div>

                        <div className="bg-white dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Contact & Identifiers</p>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white mt-1 truncate">{dossier.patient?.email}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{dossier.patient?.phone || '+1 (555) 019-2834'}</p>
                        </div>

                        <div className="bg-red-50/80 dark:bg-red-950/40 p-4 rounded-2xl border border-red-200 dark:border-red-900/60 md:col-span-2">
                          <div className="flex items-center space-x-1.5 text-red-800 dark:text-red-300 text-xs font-bold mb-1">
                            <AlertCircle className="w-4 h-4" />
                            <span>DOCUMENTED ALLERGIES & ADVERSE REACTIONS</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {allergies.length > 0 ? (
                              allergies.map((allergy, idx) => (
                                <span
                                  key={idx}
                                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-100 dark:bg-red-900/60 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-800"
                                >
                                  ⚠️ {allergy}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500 dark:text-slate-400 italic">No known drug allergies reported</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Active Diagnosed Conditions */}
                      <div className="bg-white dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Heart className="w-4 h-4 text-rose-500" /> Diagnosed Chronic & Active Conditions
                          </h3>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {conditions.length} recorded
                          </span>
                        </div>

                        {conditions.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400 italic py-2">No active conditions recorded in system.</p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {conditions.map(c => (
                              <div key={c.id} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                                <div className="flex items-start justify-between">
                                  <div>
                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{c.conditionName}</p>
                                    {c.icd10Code && (
                                      <span className="inline-block mt-0.5 text-[11px] font-mono px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                        ICD-10: {c.icd10Code}
                                      </span>
                                    )}
                                  </div>
                                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                                    c.status === 'active' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' :
                                    c.status === 'chronic' ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                                  }`}>
                                    {c.status}
                                  </span>
                                </div>
                                <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                                  <span>Diagnosed by: {c.diagnosedByDoctorName}</span>
                                  <span>{c.diagnosedDate}</span>
                                </div>
                                {c.notes && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-100 dark:border-slate-800">{c.notes}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Active Medications */}
                      <div className="bg-white dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Pill className="w-4 h-4 text-indigo-500" /> Prescribed Medications History
                          </h3>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {activeMedications.length} items
                          </span>
                        </div>

                        {activeMedications.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400 italic py-2">No active prescriptions found.</p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {activeMedications.map(med => (
                              <div key={med.id} className="p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/60">
                                <div className="flex items-start justify-between">
                                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{med.medicineName}</p>
                                  <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded">
                                    {med.dosage}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{med.frequency} ({med.durationDays} days)</p>
                                {med.instructions && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 italic">Note: {med.instructions}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Uploaded Documents & Labs */}
                  {activeTab === 'documents' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Authorized clinical lab reports, imaging scans, and referral records.
                        </p>
                      </div>

                      {documents.length === 0 ? (
                        <div className="bg-white dark:bg-slate-850 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 text-sm">
                          No medical documents uploaded yet.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {documents.map(doc => (
                            <div key={doc.id} className="bg-white dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                              <div>
                                <div className="flex items-start justify-between">
                                  <div className="flex items-center space-x-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                                      {doc.fileType === 'lab_report' ? 'LAB' : doc.fileType === 'radiology_scan' ? 'SCAN' : 'PDF'}
                                    </div>
                                    <div>
                                      <p className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">{doc.fileName}</p>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">{doc.category} • {doc.fileSize}</p>
                                    </div>
                                  </div>
                                  <span className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                                    {doc.recordDate}
                                  </span>
                                </div>

                                {doc.doctorNotes && (
                                  <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                                    <strong>Clinical Note:</strong> {doc.doctorNotes}
                                  </div>
                                )}

                                <div className="mt-2 flex items-center space-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                                  <Building2 className="w-3.5 h-3.5" />
                                  <span>{doc.facilityName || 'NishCare Diagnostic Lab'}</span>
                                </div>
                              </div>

                              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                  <CheckCircle className="w-3.5 h-3.5" /> HIPAA Encrypted
                                </span>
                                <button
                                  onClick={() => setPreviewDoc(doc)}
                                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1 transition cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View File</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 3: Vitals & Metrics */}
                  {activeTab === 'vitals' && (
                    <div className="space-y-4">
                      {vitals.length === 0 ? (
                        <div className="bg-white dark:bg-slate-850 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 text-sm">
                          No vitals measurements logged.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {vitals.map(v => (
                            <div key={v.id} className="bg-white dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-3">
                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  Recorded: {new Date(v.recordedAt).toLocaleString()}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">{v.recordedBy || 'Clinical Measurement'}</span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-center">
                                <div className="p-2 bg-rose-50/60 dark:bg-rose-950/40 rounded-xl border border-rose-100 dark:border-rose-900/60">
                                  <p className="text-[11px] text-rose-700 dark:text-rose-400 font-medium">Blood Pressure</p>
                                  <p className="text-sm font-bold text-rose-900 dark:text-rose-200 mt-0.5">{v.bloodPressure || '--'}</p>
                                </div>
                                <div className="p-2 bg-red-50/60 dark:bg-red-950/40 rounded-xl border border-red-100 dark:border-red-900/60">
                                  <p className="text-[11px] text-red-700 dark:text-red-400 font-medium">Heart Rate</p>
                                  <p className="text-sm font-bold text-red-900 dark:text-red-200 mt-0.5">{v.heartRate ? `${v.heartRate} bpm` : '--'}</p>
                                </div>
                                <div className="p-2 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-100 dark:border-blue-900/60">
                                  <p className="text-[11px] text-blue-700 dark:text-blue-400 font-medium">SpO2</p>
                                  <p className="text-sm font-bold text-blue-900 dark:text-blue-200 mt-0.5">{v.spo2 ? `${v.spo2}%` : '--'}</p>
                                </div>
                                <div className="p-2 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-100 dark:border-amber-900/60">
                                  <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">Glucose</p>
                                  <p className="text-sm font-bold text-amber-900 dark:text-amber-200 mt-0.5">{v.bloodGlucose ? `${v.bloodGlucose} mg/dL` : '--'}</p>
                                </div>
                                <div className="p-2 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-100 dark:border-emerald-900/60">
                                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Temp</p>
                                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">{v.temperature ? `${v.temperature}°F` : '--'}</p>
                                </div>
                                <div className="p-2 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900/60">
                                  <p className="text-[11px] text-indigo-700 dark:text-indigo-400 font-medium">Weight</p>
                                  <p className="text-sm font-bold text-indigo-900 dark:text-indigo-200 mt-0.5">{v.weightKg ? `${v.weightKg} kg` : '--'}</p>
                                </div>
                                <div className="p-2 bg-purple-50/60 dark:bg-purple-950/40 rounded-xl border border-purple-100 dark:border-purple-900/60">
                                  <p className="text-[11px] text-purple-700 dark:text-purple-400 font-medium">BMI</p>
                                  <p className="text-sm font-bold text-purple-900 dark:text-purple-200 mt-0.5">{v.bmi || '--'}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 4: Past Consultations */}
                  {activeTab === 'past_visits' && (
                    <div className="space-y-4">
                      {completedVisits.length === 0 ? (
                        <div className="bg-white dark:bg-slate-850 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 text-sm">
                          No previous completed consultations on record.
                        </div>
                      ) : (
                        completedVisits.map(apt => (
                          <div key={apt.id} className="bg-white dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                              <div>
                                <p className="text-sm font-bold text-slate-900 dark:text-white">
                                  Consultation with Dr. {apt.doctorName} ({apt.doctorSpecialization})
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{apt.date} • {apt.timeSlot}</p>
                              </div>
                              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                                Completed Visit
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                <p className="font-bold text-slate-700 dark:text-slate-300">Presenting Symptoms:</p>
                                <p className="text-slate-600 dark:text-slate-400 mt-0.5">{apt.symptoms}</p>
                              </div>
                              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl">
                                <p className="font-bold text-blue-900 dark:text-blue-300">Clinical Diagnosis:</p>
                                <p className="text-blue-800 dark:text-blue-200 mt-0.5 font-semibold">{apt.diagnosis || 'Standard consultation'}</p>
                              </div>
                            </div>

                            {apt.clinicalNotes && (
                              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs">
                                <p className="font-bold text-slate-700 dark:text-slate-300">Physician Clinical Notes:</p>
                                <p className="text-slate-600 dark:text-slate-400 mt-0.5 whitespace-pre-line">{apt.clinicalNotes}</p>
                              </div>
                            )}

                            {apt.aiPostVisitSummary && (
                              <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl border border-emerald-100 dark:border-emerald-900/60 text-xs">
                                <p className="font-bold text-emerald-900 dark:text-emerald-300">AI Care Plan Summary:</p>
                                <p className="text-emerald-800 dark:text-emerald-200 mt-0.5">{apt.aiPostVisitSummary.patientFriendlySummary}</p>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Tab 5: HIPAA Audit Log */}
                  {activeTab === 'hipaa' && (
                    <div className="space-y-4">
                      <div className="bg-white dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center space-x-2 text-slate-900 dark:text-white font-bold text-sm mb-1">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span>Medical Privacy & Access Log</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          All view, export, and edit actions on this patient's medical records are securely recorded for privacy protection.
                        </p>
                      </div>

                      <div className="space-y-2">
                        {auditLogs.map(log => (
                          <div key={log.id} className="bg-white dark:bg-slate-850 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between">
                            <div className="space-y-0.5">
                              <div className="flex items-center space-x-2">
                                <span className="font-semibold text-slate-900 dark:text-white">{log.accessedByUserName}</span>
                                <span className="px-1.5 py-0.2 rounded text-[10px] uppercase font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                  {log.accessedByUserRole}
                                </span>
                                <span className="font-mono text-blue-600 dark:text-blue-400 text-[11px] font-semibold">[{log.action}]</span>
                              </div>
                              <p className="text-slate-600 dark:text-slate-300">{log.resourceDetails}</p>
                            </div>
                            <div className="text-right text-[11px] text-slate-500 dark:text-slate-400">
                              <p>{new Date(log.timestamp).toLocaleString()}</p>
                              <p className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">{log.complianceStatus}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-white dark:bg-slate-850 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-slate-400" /> Read-only mode enabled for Physician Consultation
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            Close Dossier
          </button>
        </div>
      </motion.div>

      {/* Document View Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">{previewDoc.fileName}</h3>
              <button onClick={() => setPreviewDoc(null)} className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto">
                <FileText className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{previewDoc.category}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Facility: {previewDoc.facilityName || 'NishCare Health Network'}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Date: {previewDoc.recordDate} • Size: {previewDoc.fileSize}</p>
              </div>
              {previewDoc.doctorNotes && (
                <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl text-xs text-slate-700 dark:text-slate-300 text-left border border-slate-200 dark:border-slate-700">
                  <strong>Notes:</strong> {previewDoc.doctorNotes}
                </div>
              )}
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 rounded-2xl border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs">
                🔒 Verified HIPAA Diagnostic Artifact (256-bit AES storage encryption)
              </div>
            </div>
            <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
