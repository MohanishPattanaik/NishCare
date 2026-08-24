import { GoogleGenAI, Type } from '@google/genai';
import { AIPreVisitSummary, AIPostVisitSummary, AISymptomAnalysisResult, PrescriptionItem } from '../src/types';

// Lazy-initialize Gemini client
let aiClient: GoogleGenAI | null = null;

function getAI(): GoogleGenAI | null {
  if (aiClient) return aiClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('[Gemini AI] GEMINI_API_KEY is not set in environment. Using intelligent clinical heuristic fallback.');
    return null;
  }
  try {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    return aiClient;
  } catch (err) {
    console.error('[Gemini AI] Error initializing GoogleGenAI client:', err);
    return null;
  }
}

// Candidate models for automatic failover when high demand occurs
const CANDIDATE_MODELS = ['gemini-3.7-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];

async function executeGeminiWithRetry(
  generateFn: (model: string) => Promise<string | undefined>
): Promise<string | null> {
  for (const model of CANDIDATE_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const text = await generateFn(model);
        if (text && typeof text === 'string' && text.trim().length > 0) {
          return text;
        }
      } catch (err: any) {
        const isTransient =
          err?.status === 'UNAVAILABLE' ||
          err?.message?.includes('503') ||
          err?.message?.includes('high demand') ||
          err?.message?.includes('RESOURCE_EXHAUSTED') ||
          err?.message?.includes('429');

        console.warn(`[Gemini AI] Error on model ${model} (attempt ${attempt + 1}):`, err?.message || err);

        if (isTransient && attempt === 0) {
          // Short delay before 1 retry on the same model
          await new Promise((resolve) => setTimeout(resolve, 600));
          continue;
        }
        // Move to next candidate model
        break;
      }
    }
  }
  return null;
}

/**
 * Safely extracts and parses JSON from Gemini responses (including markdown fenced blocks).
 */
function safeParseJson<T>(rawText: string | null | undefined): T | null {
  if (!rawText || typeof rawText !== 'string') return null;
  let text = rawText.trim();
  if (text.startsWith('```json')) {
    text = text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
  } else if (text.startsWith('```')) {
    text = text.replace(/^```\s*/i, '').replace(/\s*```$/i, '');
  }
  text = text.trim();

  // Find first '{' and last '}' if extra wrapper exists
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.substring(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(text) as T;
  } catch (err) {
    console.warn('[Gemini AI] JSON parse failed on raw text:', text.slice(0, 100));
    return null;
  }
}

/**
 * Generate comprehensive AI Symptom Analysis (Triage, Differential, Red Flags, Specialist recommendation)
 */
export async function generateFullSymptomAnalysis(data: {
  symptoms: string;
  duration?: string;
  severity?: number;
  patientAge?: number;
  patientGender?: string;
  existingConditions?: string[];
  allergies?: string[];
  currentMedications?: string[];
}): Promise<AISymptomAnalysisResult> {
  const { symptoms, duration, severity, patientAge, patientGender, existingConditions, allergies, currentMedications } = data;
  const ai = getAI();

  if (ai) {
    try {
      const prompt = `You are an expert clinical triage and medical decision-support AI on the NishCare medical platform.
Analyze these patient-reported symptoms and provide an empathetic, structured clinical assessment with triage classification, recommended medical specialty, red flags, and doctor questions.

Patient Presentation:
- Symptoms: ${symptoms}
- Duration / Onset: ${duration || 'Unspecified'}
- Severity Scale (1 to 10): ${severity !== undefined ? `${severity}/10` : 'Not rated'}
- Age & Gender: ${patientAge ? `${patientAge} years old` : 'Age unspecified'}, ${patientGender || 'Gender unspecified'}
- Existing Medical Conditions: ${existingConditions && existingConditions.length > 0 ? existingConditions.join(', ') : 'None reported'}
- Known Allergies: ${allergies && allergies.length > 0 ? allergies.join(', ') : 'None reported'}
- Current Medications: ${currentMedications && currentMedications.length > 0 ? currentMedications.join(', ') : 'None reported'}

Instructions:
1. Determine Urgency Level: "Low" (routine/minor), "Medium" (needs appointment in 1-3 days), "High" (urgent medical review needed), or "Emergency" (immediate ER care required).
2. Formulate a concise Chief Complaint summary.
3. Provide a clear, supportive 2-3 sentence overview explaining the clinical assessment.
4. Recommend the most appropriate medical specialty (e.g., General Medicine, Cardiology, Neurology, Dermatology, Orthopedics, Pediatrics, ENT, Gastroenterology, Ophthalmology, Psychiatry).
5. List 2-4 potential considerations / conditions to discuss with a physician (non-definitive differential thoughts).
6. List 2-4 critical red-flag warning signs that mandate immediate emergency medical attention.
7. Provide 3-4 safe, evidence-based home care / comfort measures while awaiting medical review.
8. List 3 targeted questions the patient should ask their doctor during their appointment.

Output strictly valid JSON matching this schema:
{
  "urgencyLevel": "Low" | "Medium" | "High" | "Emergency",
  "chiefComplaint": "Concise summary of main issue",
  "summary": "Clear, reassuring clinical overview of what might be causing the symptoms",
  "recommendedSpecialty": "e.g. General Medicine, Cardiology, Neurology, Dermatology, Orthopedics, Pediatrics, etc.",
  "potentialConsiderations": [
    "Possible condition / etiology 1",
    "Possible condition / etiology 2"
  ],
  "redFlags": [
    "Emergency symptom 1 (e.g. sudden numbness, chest pain, high persistent fever)",
    "Emergency symptom 2"
  ],
  "homeCareGuidance": [
    "Comfort guidance 1 (e.g. hydration, rest)",
    "Comfort guidance 2"
  ],
  "suggestedDoctorQuestions": [
    "Targeted question 1 to ask physician",
    "Targeted question 2 to ask physician",
    "Targeted question 3 to ask physician"
  ],
  "disclaimer": "This AI analysis is provided for educational and triage guidance only. It is not a medical diagnosis. Please consult a licensed healthcare professional for medical advice."
}`;

      const responseText = await executeGeminiWithRetry(async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                urgencyLevel: { type: Type.STRING, description: "Low, Medium, High, or Emergency" },
                chiefComplaint: { type: Type.STRING },
                summary: { type: Type.STRING },
                recommendedSpecialty: { type: Type.STRING },
                potentialConsiderations: { type: Type.ARRAY, items: { type: Type.STRING } },
                redFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
                homeCareGuidance: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedDoctorQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                disclaimer: { type: Type.STRING }
              },
              required: ["urgencyLevel", "chiefComplaint", "summary", "recommendedSpecialty", "potentialConsiderations", "redFlags", "homeCareGuidance", "suggestedDoctorQuestions"]
            }
          }
        });
        return response.text;
      });

      const parsed = safeParseJson<any>(responseText);
      if (parsed) {
        return {
          urgencyLevel: (['Low', 'Medium', 'High', 'Emergency'].includes(parsed.urgencyLevel)
            ? parsed.urgencyLevel
            : 'Medium') as any,
          chiefComplaint: parsed.chiefComplaint || symptoms.slice(0, 100),
          summary: parsed.summary || 'Clinical assessment generated based on reported symptoms.',
          recommendedSpecialty: parsed.recommendedSpecialty || inferSpecialty(symptoms),
          potentialConsiderations: Array.isArray(parsed.potentialConsiderations) && parsed.potentialConsiderations.length > 0
            ? parsed.potentialConsiderations
            : ['Non-specific symptomatic presentation', 'Benign functional etiology'],
          redFlags: Array.isArray(parsed.redFlags) && parsed.redFlags.length > 0
            ? parsed.redFlags
            : ['Sudden escalation of pain intensity', 'Shortness of breath or confusion'],
          homeCareGuidance: Array.isArray(parsed.homeCareGuidance) && parsed.homeCareGuidance.length > 0
            ? parsed.homeCareGuidance
            : ['Rest in a comfortable posture', 'Maintain good hydration with water or electrolyte fluids'],
          suggestedDoctorQuestions: Array.isArray(parsed.suggestedDoctorQuestions) && parsed.suggestedDoctorQuestions.length > 0
            ? parsed.suggestedDoctorQuestions
            : [
                'What diagnostic tests or blood work are recommended?',
                'Are there specific activity or dietary modifications I should adopt?',
                'What symptoms should trigger an immediate re-visit?'
              ],
          disclaimer: parsed.disclaimer || 'This AI analysis is provided for educational and triage guidance only. It is not a medical diagnosis.',
          generatedAt: new Date().toISOString()
        };
      }
    } catch (err) {
      console.warn('[Gemini AI] Full symptom analysis failed, activating clinical heuristic engine:', err);
    }
  }

  // Robust Clinical Heuristic Fallback
  return fallbackSymptomAnalysis(data);
}

/**
 * Generate AI Pre-visit Symptom Summary for the doctor
 * Guidance prompt: "Analyze these symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor. Symptoms: <symptoms>"
 */
export async function generatePreVisitSummary(
  symptoms: string,
  extraContext?: {
    duration?: string;
    severity?: number;
    patientAge?: number;
    patientGender?: string;
    existingConditions?: string[];
    allergies?: string[];
    specialization?: string;
  }
): Promise<AIPreVisitSummary> {
  const ai = getAI();

  if (ai) {
    try {
      const prompt = `You are a clinical decision support AI assistant for medical professionals on the NishCare platform.
Analyze these patient symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor.

Patient Context:
- Symptoms: ${symptoms}
- Reported Duration: ${extraContext?.duration || 'Not specified'}
- Severity Scale (1-10): ${extraContext?.severity !== undefined ? extraContext.severity : 'Not specified'}
- Patient Age/Gender: ${extraContext?.patientAge ? `${extraContext.patientAge} yrs` : 'Unknown'}, ${extraContext?.patientGender || 'Unknown'}
- Existing Conditions: ${extraContext?.existingConditions && extraContext.existingConditions.length > 0 ? extraContext.existingConditions.join(', ') : 'None reported'}
- Known Allergies: ${extraContext?.allergies && extraContext.allergies.length > 0 ? extraContext.allergies.join(', ') : 'None reported'}
- Consulting Specialty: ${extraContext?.specialization || 'General Medicine'}

Output valid JSON matching this schema:
{
  "urgencyLevel": "Low" | "Medium" | "High" | "Emergency",
  "chiefComplaint": "Concise clinical statement of primary complaint",
  "suggestedQuestions": [
    "Suggested targeted question 1 for doctor",
    "Suggested targeted question 2 for doctor",
    "Suggested targeted question 3 for doctor"
  ],
  "potentialRedFlags": [
    "Red flag warning symptom 1 if any",
    "Red flag warning symptom 2 if any"
  ],
  "clinicalSummary": "Synthesized 2-3 sentence overview for the doctor before entering the consultation",
  "recommendedSpecialty": "${extraContext?.specialization || 'General Medicine'}",
  "homeCareGuidance": [
    "Safe immediate home care tip 1",
    "Safe immediate home care tip 2"
  ]
}`;

      const responseText = await executeGeminiWithRetry(async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                urgencyLevel: {
                  type: Type.STRING,
                  description: "Urgency level: Low, Medium, High, or Emergency"
                },
                chiefComplaint: {
                  type: Type.STRING,
                  description: "Concise chief complaint summary"
                },
                suggestedQuestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Three targeted diagnostic questions for the doctor"
                },
                potentialRedFlags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Warning signs to monitor"
                },
                clinicalSummary: {
                  type: Type.STRING,
                  description: "Brief synthesized clinical summary for doctor"
                },
                recommendedSpecialty: {
                  type: Type.STRING
                },
                homeCareGuidance: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["urgencyLevel", "chiefComplaint", "suggestedQuestions", "clinicalSummary"]
            }
          }
        });
        return response.text;
      });

      const parsed = safeParseJson<any>(responseText);
      if (parsed) {
        return {
          urgencyLevel: (['Low', 'Medium', 'High', 'Emergency'].includes(parsed.urgencyLevel)
            ? parsed.urgencyLevel
            : 'Medium') as any,
          chiefComplaint: parsed.chiefComplaint || symptoms.slice(0, 100),
          suggestedQuestions: Array.isArray(parsed.suggestedQuestions) && parsed.suggestedQuestions.length > 0
            ? parsed.suggestedQuestions.slice(0, 3)
            : [
                'How long have the specific symptoms been occurring consecutively?',
                'Are symptoms exacerbated by physical activity or specific triggers?',
                'Have you had similar episodes or family history of related conditions?'
              ],
          potentialRedFlags: Array.isArray(parsed.potentialRedFlags) ? parsed.potentialRedFlags : [],
          clinicalSummary: parsed.clinicalSummary || 'Patient registered pre-visit symptom evaluation.',
          recommendedSpecialty: parsed.recommendedSpecialty || extraContext?.specialization || inferSpecialty(symptoms),
          homeCareGuidance: Array.isArray(parsed.homeCareGuidance) ? parsed.homeCareGuidance : [
            'Stay adequately hydrated and record symptom triggers in a log',
            'Avoid heavy physical strain until reviewed by physician'
          ],
          generatedAt: new Date().toISOString()
        };
      }
    } catch (error) {
      console.warn('[Gemini AI] Pre-visit API call failed, falling back to clinical heuristics:', error);
    }
  }

  // Graceful rule-based clinical fallback
  return fallbackPreVisitAnalysis(symptoms, extraContext);
}

/**
 * Generate Patient-Friendly Post-visit Summary & Medication Schedule
 * Guidance prompt: "Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps: <notes>"
 */
export async function generatePostVisitSummary(
  clinicalNotes: string,
  diagnosis: string,
  prescriptions: PrescriptionItem[],
  followUpDate?: string
): Promise<AIPostVisitSummary> {
  const ai = getAI();

  const rxString = prescriptions.map(p => 
    `- ${p.medicineName} (${p.dosage}): ${p.frequency}, Duration: ${p.durationDays} days. Instructions: ${p.instructions}`
  ).join('\n');

  if (ai) {
    try {
      const prompt = `You are an empathetic, clear medical communicator converting doctor's clinical notes into a patient-friendly post-visit summary on the NishCare platform.
Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps.

Doctor's Diagnosis: ${diagnosis}
Clinical Notes: ${clinicalNotes}
Prescriptions:
${rxString || 'No prescription specified'}
Recommended Follow-up: ${followUpDate || 'As needed / within 2 weeks'}

Requirements:
- Translate all medical terminology into warm, reassuring, easy-to-understand language.
- Create an organized medication schedule explaining when, how, and why to take each medicine.
- Provide actionable lifestyle, dietary, and recuperation advice.
- Highlight clear red-flag symptoms that should prompt emergency re-consultation.
- Outline clear follow-up instructions.

Output valid JSON matching schema:
{
  "patientFriendlySummary": "Warm, encouraging, simple explanation of diagnosis and plan (2-3 paragraphs)",
  "medicationSchedule": [
    {
      "medicineName": "Name and dosage",
      "timing": "When to take (e.g., Morning after breakfast, Bedtime)",
      "instructions": "Specific instructions (e.g., Take with a full glass of water, finish full course)",
      "purpose": "What this medicine does in simple terms"
    }
  ],
  "lifestyleAdvice": [
    "Practical daily advice 1",
    "Practical daily advice 2",
    "Practical daily advice 3"
  ],
  "redFlagsToWatch": [
    "Warning symptom that requires immediate medical attention 1",
    "Warning symptom 2"
  ],
  "followUpInstructions": "Clear next steps for follow-up consultation and monitoring",
  "followUpDate": "${followUpDate || '2 weeks'}"
}`;

      const responseText = await executeGeminiWithRetry(async (modelName) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                patientFriendlySummary: {
                  type: Type.STRING,
                  description: "Plain English summary of the visit and health status"
                },
                medicationSchedule: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      medicineName: { type: Type.STRING },
                      timing: { type: Type.STRING },
                      instructions: { type: Type.STRING },
                      purpose: { type: Type.STRING }
                    },
                    required: ["medicineName", "timing", "instructions", "purpose"]
                  }
                },
                lifestyleAdvice: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                redFlagsToWatch: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                followUpInstructions: { type: Type.STRING },
                followUpDate: { type: Type.STRING }
              },
              required: ["patientFriendlySummary", "medicationSchedule", "lifestyleAdvice", "redFlagsToWatch", "followUpInstructions"]
            }
          }
        });
        return response.text;
      });

      const parsed = safeParseJson<any>(responseText);
      if (parsed) {
        return {
          patientFriendlySummary: parsed.patientFriendlySummary || 'Thank you for your visit today. Please review your personalized treatment plan below.',
          medicationSchedule: Array.isArray(parsed.medicationSchedule) ? parsed.medicationSchedule : [],
          lifestyleAdvice: Array.isArray(parsed.lifestyleAdvice) ? parsed.lifestyleAdvice : [
            'Stay well-hydrated with 6-8 glasses of water daily',
            'Ensure 7-8 hours of uninterrupted rest',
            'Avoid strenuous exertion until initial symptoms subside'
          ],
          redFlagsToWatch: Array.isArray(parsed.redFlagsToWatch) ? parsed.redFlagsToWatch : [
            'Sudden worsening of symptoms or fever above 102°F',
            'Severe shortness of breath or persistent dizziness',
            'Any signs of allergic reaction such as rash or swelling'
          ],
          followUpInstructions: parsed.followUpInstructions || 'Please monitor your symptoms and reach out if there is no improvement in 3-5 days.',
          followUpDate: parsed.followUpDate || followUpDate,
          generatedAt: new Date().toISOString()
        };
      }
    } catch (error) {
      console.warn('[Gemini AI] Post-visit API call failed, falling back to clinical heuristics:', error);
    }
  }

  // Graceful rule-based post-visit fallback
  return fallbackPostVisitSummary(clinicalNotes, diagnosis, prescriptions, followUpDate);
}

/**
 * Infer medical specialization based on symptom text
 */
function inferSpecialty(symptoms: string): string {
  const text = (symptoms || '').toLowerCase();
  if (text.match(/chest|heart|palpitation|pulse|blood pressure|angina/)) return 'Cardiology';
  if (text.match(/headache|migraine|dizzy|vertigo|numbness|seizure|nerve|memory|brain/)) return 'Neurology';
  if (text.match(/skin|rash|itch|eczema|mole|acne|lesion|psoriasis/)) return 'Dermatology';
  if (text.match(/bone|joint|knee|back|spine|fracture|muscle|shoulder|wrist|ankle|arthritis/)) return 'Orthopedics';
  if (text.match(/child|infant|baby|pediatric|toddler|vaccin/)) return 'Pediatrics';
  if (text.match(/ear|nose|throat|sinus|hearing|tonsil|voice/)) return 'ENT (Otolaryngology)';
  if (text.match(/eye|vision|blur|cornea|glaucoma/)) return 'Ophthalmology';
  if (text.match(/stomach|digest|acid|nausea|vomit|diarrhea|bowel|abdomen|constipat/)) return 'Gastroenterology';
  if (text.match(/anxiety|depress|panic|sleep|stress|mood/)) return 'Psychiatry & Behavioral Health';
  return 'General Medicine';
}

function fallbackSymptomAnalysis(data: {
  symptoms: string;
  duration?: string;
  severity?: number;
  patientAge?: number;
  patientGender?: string;
  existingConditions?: string[];
  allergies?: string[];
  currentMedications?: string[];
}): AISymptomAnalysisResult {
  const symptoms = data.symptoms || '';
  const text = symptoms.toLowerCase();
  let urgency: 'Low' | 'Medium' | 'High' | 'Emergency' = 'Low';

  const emergencyKeywords = ['chest pain', 'shortness of breath', 'can\'t breathe', 'stroke', 'unconscious', 'bleeding heavily', 'seizure', 'paralysis', 'worst headache', 'coughing blood'];
  const highKeywords = ['severe', 'high fever', 'fainting', 'vomiting blood', 'fracture', 'blurred vision', 'infection', 'stabbing pain'];
  const medKeywords = ['moderate', 'persistent', 'pain', 'rash', 'dizziness', 'cough', 'swelling', 'nausea', 'migraine', 'fever', 'aches'];

  if (emergencyKeywords.some(k => text.includes(k))) {
    urgency = 'Emergency';
  } else if (highKeywords.some(k => text.includes(k)) || (data.severity !== undefined && data.severity >= 8)) {
    urgency = 'High';
  } else if (medKeywords.some(k => text.includes(k)) || (data.severity !== undefined && data.severity >= 4)) {
    urgency = 'Medium';
  }

  const specialty = inferSpecialty(symptoms);
  const chief = symptoms.length > 90 ? symptoms.slice(0, 90) + '...' : symptoms;

  return {
    urgencyLevel: urgency,
    chiefComplaint: chief || 'Clinical symptom intake evaluation',
    summary: `Based on the reported ${data.duration || 'recent'} onset of ${symptoms}, this presentation is triaged at ${urgency} priority. An evaluation with a ${specialty} specialist is recommended to establish a definitive diagnosis and personalized treatment plan.`,
    recommendedSpecialty: specialty,
    potentialConsiderations: [
      `Primary symptomatic condition managed under ${specialty}`,
      'Acute localized inflammation or physiological strain',
      'Systemic or seasonal reactive response'
    ],
    redFlags: urgency === 'Emergency' || urgency === 'High' ? [
      'Sudden onset of severe shortness of breath or radiating chest tightness',
      'Neurological deficits including facial asymmetry, numbness, or slurred speech',
      'High unyielding fever (>103°F / 39.4°C) or altered mental consciousness'
    ] : [
      'Symptoms worsening rapidly or failing to improve over 48-72 hours',
      'Development of acute localized pain or persistent vomiting',
      'Onset of dizziness or unexplained visual disturbances'
    ],
    homeCareGuidance: [
      'Maintain regular hydration with room-temperature water and electrolyte solutions',
      'Prioritize restorative bed rest and avoid strenuous physical or mental stress',
      'Maintain a log of symptom frequency, intensity, and potential environmental triggers'
    ],
    suggestedDoctorQuestions: [
      `Are my symptoms typical for common conditions seen in ${specialty}?`,
      'Do I require specialized diagnostic imaging, blood panels, or allergy testing?',
      'What are the immediate lifestyle or medication interventions you recommend?'
    ],
    disclaimer: 'This AI analysis is provided for informational and triage guidance only and does not constitute a formal medical diagnosis. For severe or worsening symptoms, please seek immediate medical evaluation.',
    generatedAt: new Date().toISOString()
  };
}

function fallbackPreVisitAnalysis(
  symptoms: string,
  extraContext?: any
): AIPreVisitSummary {
  const text = (symptoms || '').toLowerCase();
  let urgency: 'Low' | 'Medium' | 'High' | 'Emergency' = 'Low';

  const emergencyKeywords = ['chest pain', 'shortness of breath', 'can\'t breathe', 'stroke', 'unconscious', 'bleeding heavily', 'seizure', 'paralysis'];
  const highKeywords = ['severe', 'high fever', 'worst headache', 'fainting', 'vomiting blood', 'fracture', 'blurred vision', 'infection'];
  const medKeywords = ['moderate', 'persistent', 'pain', 'rash', 'dizziness', 'cough', 'swelling', 'nausea', 'migraine'];

  if (emergencyKeywords.some(k => text.includes(k))) {
    urgency = 'Emergency';
  } else if (highKeywords.some(k => text.includes(k)) || (extraContext?.severity && extraContext.severity >= 8)) {
    urgency = 'High';
  } else if (medKeywords.some(k => text.includes(k)) || (extraContext?.severity && extraContext.severity >= 4)) {
    urgency = 'Medium';
  }

  const chief = symptoms.length > 90 ? symptoms.slice(0, 90) + '...' : symptoms;
  const specialty = extraContext?.specialization || inferSpecialty(symptoms);

  return {
    urgencyLevel: urgency,
    chiefComplaint: chief || 'General health consultation and symptom assessment',
    suggestedQuestions: [
      'What specific triggers or physical movements aggravate or relieve the symptoms?',
      'Have you observed any associated symptoms such as fever, changes in sleep, or appetite changes?',
      'Are you taking any over-the-counter remedies or supplements for these symptoms currently?'
    ],
    potentialRedFlags: urgency === 'High' || urgency === 'Emergency'
      ? ['Progression of pain intensity', 'Sudden onset of neurological or respiratory symptoms']
      : ['Persistent symptoms exceeding one week without relief'],
    clinicalSummary: `Patient presents reporting ${symptoms}. Categorized at ${urgency} urgency based on symptom presentation and duration.`,
    recommendedSpecialty: specialty,
    homeCareGuidance: [
      'Maintain resting state and avoid exertion until evaluated by physician',
      'Hydrate well and note down any symptom changes'
    ],
    generatedAt: new Date().toISOString()
  };
}

function fallbackPostVisitSummary(
  clinicalNotes: string,
  diagnosis: string,
  prescriptions: PrescriptionItem[],
  followUpDate?: string
): AIPostVisitSummary {
  const schedule = prescriptions.map(p => ({
    medicineName: `${p.medicineName} (${p.dosage})`,
    timing: p.frequency,
    instructions: p.instructions || 'Take as directed by doctor with water after meals',
    purpose: 'Helps resolve primary diagnosed condition and alleviate discomfort'
  }));

  return {
    patientFriendlySummary: `During your consultation today with the doctor, you were evaluated for "${diagnosis || 'your symptoms'}". Based on the clinical assessment, a focused treatment and recovery plan has been prepared to help you feel better quickly and safely. Please follow the instructions below carefully.`,
    medicationSchedule: schedule,
    lifestyleAdvice: [
      'Get ample restorative rest and avoid physical overexertion during recovery',
      'Maintain balanced hydration and nutritious meals',
      'Keep a brief daily log of symptom changes'
    ],
    redFlagsToWatch: [
      'Sudden high fever or severe spike in pain',
      'Difficulty breathing, chest tightness, or severe dizziness',
      'Adverse reactions such as skin rashes or swelling'
    ],
    followUpInstructions: followUpDate 
      ? `Schedule your follow-up consultation on or before ${followUpDate}. Contact clinic immediately if symptoms do not improve.`
      : 'Follow up in 7 to 14 days or if symptoms persist beyond the prescribed course.',
    followUpDate: followUpDate || '2 weeks',
    generatedAt: new Date().toISOString()
  };
}

