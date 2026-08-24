import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  FileText,
  Upload,
  Calendar,
  Activity,
  Pill,
  ShieldCheck,
  Download,
  AlertCircle,
  Eye,
  Trash2,
  Clock,
  Building2,
  CheckCircle,
  Plus,
  Stethoscope
} from 'lucide-react';
import { User, PatientMedicalDossier, MedicalDocument, PatientVitalsRecord } from '../../types';
import { api } from '../../lib/api';

interface Props {
  patient: User;
}

export const PatientMedicalHistory: React.FC<Props> = ({ patient }) => {
  const [dossier, setDossier] = useState<PatientMedicalDossier | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'consultations' | 'documents' | 'vitals' | 'prescriptions' | 'privacy'>('consultations');

  // Document Upload Form State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Lab Diagnostic Report');
  const [uploadFileType, setUploadFileType] = useState<'lab_report' | 'radiology_scan' | 'discharge_summary' | 'prescription_slip' | 'vaccination_record'>('lab_report');
  const [uploadFacility, setUploadFacility] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadDate, setUploadDate] = useState(new Date().toISOString().split('T')[0]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Vitals Entry Form State
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [bp, setBp] = useState('');
  const [hr, setHr] = useState<number | ''>('');
  const [glucose, setGlucose] = useState<number | ''>('');
  const [temp, setTemp] = useState<number | ''>('');
  const [weight, setWeight] = useState<number | ''>('');
  const [height, setHeight] = useState<number | ''>('');
  const [spo2, setSpo2] = useState<number | ''>('');
  const [savingVitals, setSavingVitals] = useState(false);

  // Preview Document Modal State
  const [previewDoc, setPreviewDoc] = useState<MedicalDocument | null>(null);

  const fetchDossier = async () => {
    if (!patient || !patient.id) return;
    try {
      setLoading(true);
      const data = await api.getMedicalDossier(
        patient.id,
        {
          id: patient.id,
          name: patient.name || 'Patient',
          role: patient.role || 'patient'
        },
        'Patient viewing their own personal health record dossier'
      );
      setDossier(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load medical records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (patient?.id) {
      fetchDossier();
    }
  }, [patient?.id]);

  // Handle Document Upload
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFileName.trim()) {
      alert('Please enter a document name or test title');
      return;
    }

    try {
      setUploading(true);
      await api.uploadMedicalDocument(patient.id, {
        fileName: uploadFileName.trim(),
        fileType: uploadFileType,
        category: uploadCategory,
        recordDate: uploadDate,
        facilityName: uploadFacility.trim() || 'NishCare Diagnostic Lab',
        doctorNotes: uploadNotes.trim() || undefined,
        uploadedBy: patient.name,
        uploadedByRole: 'patient'
      });

      setShowUploadModal(false);
      setUploadFileName('');
      setUploadFacility('');
      setUploadNotes('');
      fetchDossier();
    } catch (err: any) {
      alert(err.message || 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  // Handle Document Deletion
  const handleDeleteDocument = async (docId: string) => {
    if (!confirm('Are you sure you want to permanently delete this medical record?')) return;
    try {
      await api.deleteMedicalDocument(patient.id, docId);
      fetchDossier();
    } catch (err: any) {
      alert(err.message || 'Failed to delete record');
    }
  };

  // Handle Vitals Submission
  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingVitals(true);
      let calculatedBmi: number | undefined = undefined;
      if (weight && height) {
        const heightInMeters = Number(height) / 100;
        calculatedBmi = Number((Number(weight) / (heightInMeters * heightInMeters)).toFixed(1));
      }

      await api.addPatientVitals(patient.id, {
        bloodPressure: bp.trim() || undefined,
        heartRate: hr ? Number(hr) : undefined,
        bloodGlucose: glucose ? Number(glucose) : undefined,
        temperature: temp ? Number(temp) : undefined,
        weightKg: weight ? Number(weight) : undefined,
        heightCm: height ? Number(height) : undefined,
        spo2: spo2 ? Number(spo2) : undefined,
        recordedBy: `${patient.name} (Self-Reported)`
      });

      setShowVitalsModal(false);
      setBp('');
      setHr('');
      setGlucose('');
      setTemp('');
      setWeight('');
      setHeight('');
      setSpo2('');
      fetchDossier();
    } catch (err: any) {
      alert(err.message || 'Failed to log vitals');
    } finally {
      setSavingVitals(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Loading your secure medical history...</p>
        <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Protected under HIPAA Security Safeguards
        </p>
      </div>
    );
  }

  if (error || !dossier) {
    return (
      <div className="p-6 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 rounded-3xl border border-red-200 dark:border-red-900 text-sm">
        {error || 'Unable to retrieve medical records.'}
      </div>
    );
  }

  const completedVisits = (dossier.appointments || []).filter(a => a.status === 'completed');
  const documentsList = dossier.documents || [];
  const vitalsList = dossier.vitals || [];
  const activeMedsList = dossier.activeMedications || [];
  const conditionsList = dossier.conditions || [];
  const allergiesList = dossier.allergies || [];
  const accessLogsList = dossier.accessLogs || [];

  return (
    <div className="space-y-6">
      {/* HIPAA Compliance Header Bar */}
      <div className="bg-slate-900 dark:bg-slate-950 text-white rounded-3xl p-6 shadow-md border border-slate-800 relative overflow-hidden transition-colors">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
                <FileText className="w-4 h-4" />
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight">Secure Medical Health Record</h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> HIPAA Compliant
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl">
              Access your historical clinical consultations, AI post-visit summaries, uploaded diagnostic reports, and encrypted vitals.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Document</span>
            </button>
            <button
              onClick={() => setShowVitalsModal(true)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 border border-slate-700 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Vitals</span>
            </button>
          </div>
        </div>
      </div>

      {/* Allergies & Key Highlights Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Allergies Banner */}
        <div className="bg-red-50/80 dark:bg-red-950/30 rounded-3xl border border-red-200 dark:border-red-900/60 p-4 md:col-span-2 transition-colors">
          <div className="flex items-center space-x-2 text-red-900 dark:text-red-300 text-xs font-bold mb-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span>RECORDED ALLERGIES & SENSITIVITIES</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {allergiesList.length > 0 ? (
              allergiesList.map((allergy, i) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-xl text-xs font-semibold bg-red-100 dark:bg-red-900/50 text-red-900 dark:text-red-200 border border-red-300 dark:border-red-800"
                >
                  ⚠️ {allergy}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400 italic">No drug allergies reported.</span>
            )}
          </div>
        </div>

        {/* Quick Stats Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-around text-center transition-colors">
          <div>
            <p className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{completedVisits.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Past Visits</p>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <p className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">{documentsList.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Reports</p>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">{activeMedsList.length}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Prescriptions</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl p-1.5 shadow-xs space-x-1 transition-colors overflow-x-auto">
        {[
          { id: 'consultations', label: `Past Consultations (${completedVisits.length})`, icon: Calendar },
          { id: 'documents', label: `Uploaded Documents & Labs (${documentsList.length})`, icon: FileText },
          { id: 'vitals', label: `Vitals & Health Metrics (${vitalsList.length})`, icon: Activity },
          { id: 'prescriptions', label: `Prescribed Medications (${activeMedsList.length})`, icon: Pill },
          { id: 'privacy', label: 'Privacy & HIPAA Audit Trail', icon: ShieldCheck }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Past Consultations */}
      {activeTab === 'consultations' && (
        <div className="space-y-4">
          {completedVisits.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 transition-colors">
              <Stethoscope className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No completed consultations yet.</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Your consultation summaries and AI post-visit notes will appear here once finalized by your doctor.
              </p>
            </div>
          ) : (
            completedVisits.map(apt => (
              <div key={apt.id} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Consultation with Dr. {apt.doctorName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {apt.doctorSpecialization} • Date: {apt.date} at {apt.timeSlot} • Room: {apt.doctorRoomNumber || 'Room 101'}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 self-start sm:self-auto">
                    ✓ Completed Visit
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">Your Presenting Symptoms</p>
                    <p className="text-slate-600 dark:text-slate-400">{apt.symptoms}</p>
                  </div>

                  <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/60">
                    <p className="font-bold text-blue-900 dark:text-blue-300 mb-1">Doctor's Diagnosis</p>
                    <p className="text-blue-800 dark:text-blue-200 font-semibold">{apt.diagnosis || 'Clinical Evaluation Complete'}</p>
                  </div>
                </div>

                {apt.clinicalNotes && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                    <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">Clinical Notes & Assessment:</p>
                    <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">{apt.clinicalNotes}</p>
                  </div>
                )}

                {/* AI Post-Visit Care Summary */}
                {apt.aiPostVisitSummary && (
                  <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 text-xs space-y-2">
                    <div className="flex items-center space-x-1.5 text-emerald-900 dark:text-emerald-300 font-bold">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>AI Care Plan & Key Recommendations</span>
                    </div>
                    <p className="text-emerald-800 dark:text-emerald-200 leading-relaxed">
                      {apt.aiPostVisitSummary.patientFriendlySummary}
                    </p>

                    {apt.aiPostVisitSummary.lifestyleRecommendations && apt.aiPostVisitSummary.lifestyleRecommendations.length > 0 && (
                      <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-900/60">
                        <p className="font-semibold text-emerald-900 dark:text-emerald-300 mb-1">Recommended Care Steps:</p>
                        <ul className="list-disc list-inside space-y-1 text-emerald-800 dark:text-emerald-300">
                          {apt.aiPostVisitSummary.lifestyleRecommendations.map((rec, idx) => (
                            <li key={idx}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Prescriptions issued during visit */}
                {apt.prescriptions && apt.prescriptions.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                      <Pill className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Prescribed Medications:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {apt.prescriptions.map(rx => (
                        <div key={rx.id} className="p-2.5 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/60 text-xs">
                          <p className="font-bold text-indigo-950 dark:text-indigo-200">{rx.medicineName}</p>
                          <p className="text-indigo-800 dark:text-indigo-300 font-mono mt-0.5">{rx.dosage} • {rx.frequency}</p>
                          {rx.instructions && <p className="text-slate-500 dark:text-slate-400 mt-1 italic text-[11px]">{rx.instructions}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Uploaded Documents & Labs */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Manage your diagnostic lab reports, radiology imaging scans, and medical certificates securely.
            </p>
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload New Document</span>
            </button>
          </div>

          {dossier.documents.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 transition-colors">
              <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No medical documents uploaded yet.</p>
              <button
                onClick={() => setShowUploadModal(true)}
                className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Upload First Record
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dossier.documents.map(doc => (
                <div key={doc.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs border border-blue-100 dark:border-blue-900">
                          {doc.fileType === 'lab_report' ? 'LAB' : doc.fileType === 'radiology_scan' ? 'SCAN' : 'PDF'}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{doc.fileName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{doc.category} • {doc.fileSize}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-3 p-2.5 bg-slate-50 dark:bg-slate-850 rounded-2xl text-xs text-slate-600 dark:text-slate-300 space-y-1">
                      <p className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {doc.facilityName || 'NishCare Diagnostic Lab'}
                      </p>
                      <p className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px]">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        Record Date: {doc.recordDate} • Uploaded by {doc.uploadedBy}
                      </p>
                    </div>

                    {doc.doctorNotes && (
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 italic bg-amber-50/60 dark:bg-amber-950/40 p-2 rounded-xl border border-amber-100 dark:border-amber-900/60">
                        <strong>Notes:</strong> {doc.doctorNotes}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> HIPAA Encrypted
                    </span>
                    <button
                      onClick={() => setPreviewDoc(doc)}
                      className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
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

      {/* Tab 3: Vitals & Health Metrics */}
      {activeTab === 'vitals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Track your vital signs (blood pressure, heart rate, oxygen, temperature, blood glucose, BMI).
            </p>
            <button
              onClick={() => setShowVitalsModal(true)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log New Vitals</span>
            </button>
          </div>

          {dossier.vitals.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 transition-colors">
              <Activity className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No vitals logged yet.</p>
              <button
                onClick={() => setShowVitalsModal(true)}
                className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Log First Vital Reading
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {dossier.vitals.map(v => (
                <div key={v.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3 text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(v.recordedAt).toLocaleString()}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">{v.recordedBy}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 text-center">
                    <div className="p-2.5 bg-rose-50/70 dark:bg-rose-950/30 rounded-2xl border border-rose-100 dark:border-rose-900/60">
                      <p className="text-[11px] text-rose-700 dark:text-rose-400 font-medium">Blood Pressure</p>
                      <p className="text-sm font-bold text-rose-900 dark:text-rose-200 mt-0.5">{v.bloodPressure || '--'}</p>
                    </div>
                    <div className="p-2.5 bg-red-50/70 dark:bg-red-950/30 rounded-2xl border border-red-100 dark:border-red-900/60">
                      <p className="text-[11px] text-red-700 dark:text-red-400 font-medium">Heart Rate</p>
                      <p className="text-sm font-bold text-red-900 dark:text-red-200 mt-0.5">{v.heartRate ? `${v.heartRate} bpm` : '--'}</p>
                    </div>
                    <div className="p-2.5 bg-blue-50/70 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/60">
                      <p className="text-[11px] text-blue-700 dark:text-blue-400 font-medium">SpO2</p>
                      <p className="text-sm font-bold text-blue-900 dark:text-blue-200 mt-0.5">{v.spo2 ? `${v.spo2}%` : '--'}</p>
                    </div>
                    <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-2xl border border-amber-100 dark:border-amber-900/60">
                      <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">Blood Glucose</p>
                      <p className="text-sm font-bold text-amber-900 dark:text-amber-200 mt-0.5">{v.bloodGlucose ? `${v.bloodGlucose} mg/dL` : '--'}</p>
                    </div>
                    <div className="p-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900/60">
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Temperature</p>
                      <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">{v.temperature ? `${v.temperature}°F` : '--'}</p>
                    </div>
                    <div className="p-2.5 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900/60">
                      <p className="text-[11px] text-indigo-700 dark:text-indigo-400 font-medium">Weight</p>
                      <p className="text-sm font-bold text-indigo-900 dark:text-indigo-200 mt-0.5">{v.weightKg ? `${v.weightKg} kg` : '--'}</p>
                    </div>
                    <div className="p-2.5 bg-purple-50/70 dark:bg-purple-950/30 rounded-2xl border border-purple-100 dark:border-purple-900/60">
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

      {/* Tab 4: Prescriptions */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Current and historical medications prescribed by NishCare clinicians.
          </p>

          {dossier.activeMedications.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 transition-colors">
              <Pill className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No prescribed medications found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dossier.activeMedications.map(rx => (
                <div key={rx.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2 transition-colors">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{rx.medicineName}</h4>
                      <p className="text-xs text-blue-600 dark:text-blue-400 font-mono font-bold mt-0.5">{rx.dosage}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                      {rx.durationDays} Days Course
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">{rx.frequency}</p>
                  {rx.instructions && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-850 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-800">
                      Instruction: {rx.instructions}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Privacy & HIPAA Audit Trail */}
      {activeTab === 'privacy' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
            <div className="flex items-center space-x-2 text-slate-900 dark:text-white font-bold text-sm mb-1">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>HIPAA Compliance & Record Access Audit Log</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              In accordance with the Health Insurance Portability and Accountability Act (45 CFR § 164.528), you have the right to an accounting of disclosures and access events of your Protected Health Information (PHI).
            </p>
          </div>

          <div className="space-y-2">
            {dossier.auditLogs.map(log => (
              <div key={log.id} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xs transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-900 dark:text-white">{log.accessedByUserName}</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] uppercase font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {log.accessedByUserRole}
                    </span>
                    <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold text-[11px]">
                      [{log.action}]
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{log.resourceDetails}</p>
                </div>
                <div className="text-left sm:text-right text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                  <p>{new Date(log.timestamp).toLocaleString()}</p>
                  <p className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">{log.complianceStatus}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Upload Medical Document */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 transition-colors"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Upload Medical Document / Lab Scan</h3>
              </div>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Document Title / Test Name</label>
                <input
                  type="text"
                  placeholder="e.g., Complete Blood Count (CBC) Lab Report"
                  value={uploadFileName}
                  onChange={e => setUploadFileName(e.target.value)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Category</label>
                  <select
                    value={uploadCategory}
                    onChange={e => {
                      setUploadCategory(e.target.value);
                      if (e.target.value.includes('Scan') || e.target.value.includes('X-Ray')) {
                        setUploadFileType('radiology_scan');
                      } else {
                        setUploadFileType('lab_report');
                      }
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="Lab Diagnostic Report">Lab Diagnostic Report</option>
                    <option value="Radiology & Imaging Scan">Radiology & Imaging Scan (MRI/CT/X-Ray)</option>
                    <option value="Discharge Summary">Hospital Discharge Summary</option>
                    <option value="Prescription / Pharmacy Slip">Prescription / Pharmacy Slip</option>
                    <option value="Immunization & Vaccination">Immunization & Vaccination</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Record Date</label>
                  <input
                    type="date"
                    value={uploadDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={e => setUploadDate(e.target.value)}
                    required
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Diagnostic Facility / Hospital</label>
                <input
                  type="text"
                  placeholder="e.g., NishCare Central Clinical Enclave"
                  value={uploadFacility}
                  onChange={e => setUploadFacility(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Doctor Remarks / Notes (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Fasting blood draw result for routine checkup."
                  value={uploadNotes}
                  onChange={e => setUploadNotes(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              {/* Drag and Drop Box */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 dark:border-slate-750 hover:border-blue-500 dark:hover:border-blue-400 bg-slate-50 dark:bg-slate-850 rounded-2xl p-4 text-center cursor-pointer transition-colors"
              >
                <Upload className="w-6 h-6 text-slate-400 dark:text-slate-500 mx-auto mb-1" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Click to select or drag PDF, JPG, PNG or DICOM</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Max size 25MB • 256-bit AES HIPAA encryption</p>
                <input ref={fileInputRef} type="file" className="hidden" />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-xs disabled:opacity-50 cursor-pointer"
                >
                  {uploading ? 'Encrypting & Storing...' : 'Upload Document'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Modal: Log New Vitals */}
      {showVitalsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 transition-colors"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Record Vital Signs</h3>
              </div>
              <button onClick={() => setShowVitalsModal(false)} className="text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveVitals} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Blood Pressure (mmHg)</label>
                  <input
                    type="text"
                    placeholder="120/80"
                    value={bp}
                    onChange={e => setBp(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Heart Rate (bpm)</label>
                  <input
                    type="number"
                    placeholder="72"
                    value={hr}
                    onChange={e => setHr(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Blood Glucose (mg/dL)</label>
                  <input
                    type="number"
                    placeholder="98"
                    value={glucose}
                    onChange={e => setGlucose(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">SpO2 Oxygen (%)</label>
                  <input
                    type="number"
                    placeholder="99"
                    value={spo2}
                    onChange={e => setSpo2(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Temp (°F)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="98.6"
                    value={temp}
                    onChange={e => setTemp(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="70"
                    value={weight}
                    onChange={e => setWeight(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Height (cm)</label>
                  <input
                    type="number"
                    placeholder="175"
                    value={height}
                    onChange={e => setHeight(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowVitalsModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVitals}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold text-xs disabled:opacity-50 cursor-pointer"
                >
                  {savingVitals ? 'Saving...' : 'Save Vitals Reading'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Modal: Document Preview */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">{previewDoc.fileName}</h3>
              <button onClick={() => setPreviewDoc(null)} className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
                ✕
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
                <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl text-xs text-slate-700 dark:text-slate-300 text-left border border-slate-200 dark:border-slate-700">
                  <strong>Notes:</strong> {previewDoc.doctorNotes}
                </div>
              )}
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs">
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
