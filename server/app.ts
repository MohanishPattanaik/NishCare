import express, { Express } from 'express';
import dotenv from 'dotenv';
import { db } from './db';
import { generatePreVisitSummary, generatePostVisitSummary, generateFullSymptomAnalysis } from './ai';
import { generateIcsContent, buildEmailTemplate } from './calendar';
import { emailEngine } from './emailService';

dotenv.config();

export function createExpressApp(): Express {
  const app = express();

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // Background cron-like worker for email retries, schedule reminders, and medication ticks
  if (typeof setInterval !== 'undefined' && process.env.DISABLE_BACKGROUND_WORKER !== 'true') {
    setInterval(async () => {
      try {
        await db.retryFailedEmails();
        db.checkAndSendUpcomingReminders();
      } catch (err) {
        console.error('Background email worker error:', err);
      }
    }, 20000); // every 20 seconds
  }

  const apiRouter = express.Router();

  // Health check
  apiRouter.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), platform: 'NishCare' });
  });

  // Auth & Users
  apiRouter.get('/users', (req, res) => {
    res.json(db.getUsers());
  });

  // Bulk sync roster (users & doctors) from client
  apiRouter.post('/roster/sync', (req, res) => {
    const { users, doctors } = req.body;
    const result = db.syncRoster(users || [], doctors || []);
    res.json({ success: true, ...result });
  });

  // Sync / Upsert User & linked Doctor directly (used during registration / login)
  apiRouter.post('/users/sync', (req, res) => {
    const { user, doctorData } = req.body;
    const userData = user || req.body;
    if (!userData || !userData.email) {
      return res.status(400).json({ error: 'Valid user data with email is required' });
    }
    const savedUser = db.upsertUser(userData);

    // If doctor or doctorData provided, also upsert doctor
    let savedDoctor = null;
    if (userData.role === 'doctor' || doctorData) {
      const docPayload = {
        id: userData.doctorId || doctorData?.id,
        userId: savedUser.id,
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
        avatar: userData.avatar,
        ...doctorData
      };
      savedDoctor = db.upsertDoctor(docPayload);
      if (!savedUser.doctorId) {
        savedUser.doctorId = savedDoctor.id;
      }
    }

    res.status(200).json({ success: true, user: savedUser, doctor: savedDoctor });
  });

  apiRouter.post('/users/register', (req, res) => {
    const { name, email, phone, age, gender, bloodGroup, allergies, role, doctorId, specialization, qualifications, roomNumber, consultationFee, experienceYears } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }
    const userRole = role || 'patient';
    const user = db.upsertUser({
      name,
      email,
      phone,
      age: Number(age) || (userRole === 'doctor' ? 38 : 30),
      gender: gender || 'Other',
      bloodGroup: bloodGroup || 'O+',
      allergies: allergies ? (Array.isArray(allergies) ? allergies : allergies.split(',').map((s: string) => s.trim())) : [],
      role: userRole,
      doctorId: doctorId
    });

    let doctor = null;
    if (userRole === 'doctor') {
      doctor = db.upsertDoctor({
        id: doctorId,
        userId: user.id,
        name,
        email,
        phone,
        specialization: specialization || 'General Medicine',
        qualifications: qualifications || 'MBBS, MD',
        roomNumber: roomNumber || 'Room 301',
        consultationFee: consultationFee || 100,
        experienceYears: experienceYears || 5
      });
      user.doctorId = doctor.id;
    }

    res.status(201).json({ user, doctor });
  });

  apiRouter.delete('/users/:id', (req, res) => {
    const { id } = req.params;
    const result = db.deleteUser(id);
    if (!result.success) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({
      success: true,
      message: `User ${result.user?.name || id} successfully deleted`,
      ...result
    });
  });

  // Doctors
  apiRouter.get('/doctors', (req, res) => {
    res.json(db.getDoctors());
  });

  apiRouter.post('/doctors', (req, res) => {
    const docData = req.body;
    if (!docData.name || !docData.specialization) {
      return res.status(400).json({ error: 'Doctor name and specialization are required' });
    }
    const doctor = db.createDoctor(docData);
    res.status(201).json(doctor);
  });

  apiRouter.put('/doctors/:id', (req, res) => {
    const updated = db.updateDoctor(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Doctor not found' });
    }
    res.json(updated);
  });

  // Update Doctor Availability (Weekly Schedule, Recurring Breaks, Slot Duration)
  apiRouter.put('/doctors/:id/availability', (req, res) => {
    const { id } = req.params;
    const { weeklySchedule, recurringUnavailable, slotDurationMinutes, workingHours, workingDays } = req.body;
    const updated = db.updateDoctorAvailability(id, {
      weeklySchedule,
      recurringUnavailable,
      slotDurationMinutes,
      workingHours,
      workingDays
    });
    if (!updated) {
      return res.status(404).json({ error: 'Doctor not found' });
    }
    res.json(updated);
  });

  // Doctor Leaves (Add Leave date/range with automatic conflict notification)
  apiRouter.post('/doctors/:id/leaves', (req, res) => {
    const { id } = req.params;
    const { startDate, endDate, reason, type } = req.body;
    if (!startDate || !reason) {
      return res.status(400).json({ error: 'startDate and reason are required' });
    }
    const result = db.addDoctorLeave(id, { startDate, endDate, reason, type });
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    res.status(201).json(result);
  });

  // Delete a Doctor Leave
  apiRouter.delete('/doctors/:id/leaves/:leaveId', (req, res) => {
    const { id, leaveId } = req.params;
    const result = db.deleteDoctorLeave(id, leaveId);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    res.json(result);
  });

  // Admin Master Schedule View for all doctors
  apiRouter.get('/doctors/schedules/all', (req, res) => {
    res.json(db.getAllDoctorSchedules());
  });

  // Calculate available slots for doctor on date
  apiRouter.get('/doctors/:id/available-slots', (req, res) => {
    const { id } = req.params;
    const { date } = req.query;

    if (!date || typeof date !== 'string') {
      return res.status(400).json({ error: 'Query parameter "date" (YYYY-MM-DD) is required' });
    }

    const doctor = db.getDoctorById(id);
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    // 1. Check if doctor is on leave
    const leaveStatus = db.isDoctorOnLeave(doctor, date);
    if (leaveStatus.onLeave) {
      return res.json({
        date,
        isOnLeave: true,
        leaveReason: leaveStatus.reason || 'Doctor is on scheduled leave',
        leaveType: leaveStatus.type,
        slots: []
      });
    }

    // 2. Day of week check
    const dateObj = new Date(date + 'T12:00:00Z');
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) as any;

    let dayStart = doctor.workingHours?.start || '09:00';
    let dayEnd = doctor.workingHours?.end || '17:00';
    let isDayEnabled = true;

    if (doctor.weeklySchedule && doctor.weeklySchedule.length > 0) {
      const dayConfig = doctor.weeklySchedule.find(s => s.day === dayName);
      if (dayConfig) {
        isDayEnabled = dayConfig.enabled;
        dayStart = dayConfig.startTime;
        dayEnd = dayConfig.endTime;
      } else {
        isDayEnabled = doctor.workingDays ? doctor.workingDays.includes(dayName) : true;
      }
    } else if (doctor.workingDays) {
      isDayEnabled = doctor.workingDays.includes(dayName);
    }

    if (!isDayEnabled) {
      return res.json({
        date,
        isOffDay: true,
        dayName,
        message: `Doctor does not consult on ${dayName}s`,
        slots: []
      });
    }

    // 3. Generate slots based on day's working hours and slot duration
    const slotDuration = doctor.slotDurationMinutes || 30;
    const [startH, startM] = dayStart.split(':').map(Number);
    const [endH, endM] = dayEnd.split(':').map(Number);

    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    // Compile break times & recurring unavailable blocks for this day
    const recurringBlocks = (doctor.recurringUnavailable || []).filter(
      r => !r.days || r.days.length === 0 || r.days.includes(dayName)
    );
    const legacyBreaks = doctor.breakTimes || [];

    const existingAppointments = db.getAppointments().filter(
      apt => (apt.doctorId === doctor.id || apt.doctorId === id || (doctor.userId && apt.doctorId === doctor.userId)) &&
             apt.date === date && (apt.status === 'confirmed' || apt.status === 'completed')
    );
    const bookedTimeSlots = new Set(existingAppointments.map(a => a.timeSlot));

    const slots = [];
    for (let m = startMinutes; m + slotDuration <= endMinutes; m += slotDuration) {
      const h = Math.floor(m / 60);
      const min = m % 60;
      const timeSlotStr = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;

      // Check recurring unavailable blocks
      let inBreak = false;
      let breakReason = '';

      for (const block of recurringBlocks) {
        const [bStartH, bStartM] = block.startTime.split(':').map(Number);
        const [bEndH, bEndM] = block.endTime.split(':').map(Number);
        const bStart = bStartH * 60 + bStartM;
        const bEnd = bEndH * 60 + bEndM;
        if (m >= bStart && m < bEnd) {
          inBreak = true;
          breakReason = block.name;
          break;
        }
      }

      if (!inBreak) {
        for (const b of legacyBreaks) {
          const [bStartH, bStartM] = b.start.split(':').map(Number);
          const [bEndH, bEndM] = b.end.split(':').map(Number);
          const bStart = bStartH * 60 + bStartM;
          const bEnd = bEndH * 60 + bEndM;
          if (m >= bStart && m < bEnd) {
            inBreak = true;
            breakReason = 'Scheduled Break';
            break;
          }
        }
      }

      const isBooked = bookedTimeSlots.has(timeSlotStr);

      slots.push({
        time: timeSlotStr,
        available: !inBreak && !isBooked,
        isBreak: inBreak,
        breakReason: inBreak ? breakReason : undefined,
        isBooked
      });
    }

    res.json({
      date,
      isOnLeave: false,
      dayName,
      workingHours: { start: dayStart, end: dayEnd },
      slotDurationMinutes: slotDuration,
      slots
    });
  });

  // Appointments
  apiRouter.get('/appointments', (req, res) => {
    const { patientId, doctorId, status } = req.query;
    const appointments = db.getAppointments({
      patientId: typeof patientId === 'string' ? patientId : undefined,
      doctorId: typeof doctorId === 'string' ? doctorId : undefined,
      status: typeof status === 'string' ? status : undefined
    });
    res.json(appointments);
  });

  // AI Comprehensive Symptom Analysis (Triage, Differential, Specialty Recommendation)
  apiRouter.post(['/ai/analyze-symptoms', '/ai/symptom-analysis'], async (req, res) => {
    try {
      const { symptoms, duration, severity, patientAge, patientGender, existingConditions, allergies, currentMedications } = req.body;
      if (!symptoms || typeof symptoms !== 'string' || !symptoms.trim()) {
        return res.status(400).json({ error: 'Valid symptoms description is required' });
      }

      const numSeverity = severity !== undefined && severity !== null && !isNaN(Number(severity)) ? Number(severity) : undefined;
      const numAge = patientAge !== undefined && patientAge !== null && !isNaN(Number(patientAge)) ? Number(patientAge) : undefined;

      const result = await generateFullSymptomAnalysis({
        symptoms: symptoms.trim(),
        duration: duration || 'Not specified',
        severity: numSeverity,
        patientAge: numAge,
        patientGender: patientGender || undefined,
        existingConditions: Array.isArray(existingConditions) ? existingConditions : [],
        allergies: Array.isArray(allergies) ? allergies : [],
        currentMedications: Array.isArray(currentMedications) ? currentMedications : []
      });

      res.json(result);
    } catch (err: any) {
      console.error('Error in /api/ai/analyze-symptoms:', err);
      res.status(500).json({ error: 'Failed to analyze symptoms', details: err?.message });
    }
  });

  // AI Pre-Visit Symptom Analysis (Gemini 3.7 Flash)
  apiRouter.post('/ai/pre-visit-analysis', async (req, res) => {
    try {
      const { symptoms, duration, severity, patientAge, patientGender, existingConditions, allergies, specialization } = req.body;
      if (!symptoms || typeof symptoms !== 'string' || !symptoms.trim()) {
        return res.status(400).json({ error: 'Symptoms description is required' });
      }

      const numSeverity = severity !== undefined && severity !== null && !isNaN(Number(severity)) ? Number(severity) : undefined;
      const numAge = patientAge !== undefined && patientAge !== null && !isNaN(Number(patientAge)) ? Number(patientAge) : undefined;

      const summary = await generatePreVisitSummary(symptoms.trim(), {
        duration: duration || 'Not specified',
        severity: numSeverity,
        patientAge: numAge,
        patientGender: patientGender || undefined,
        existingConditions: Array.isArray(existingConditions) ? existingConditions : [],
        allergies: Array.isArray(allergies) ? allergies : [],
        specialization: specialization || undefined
      });

      res.json(summary);
    } catch (err: any) {
      console.error('Error in /api/ai/pre-visit-analysis:', err);
      res.status(500).json({ error: 'Failed to generate pre-visit symptom analysis', details: err?.message });
    }
  });

  // Book Appointment with atomic double-booking protection & pre-visit AI
  apiRouter.post('/appointments/book', async (req, res) => {
    try {
      const {
        patientId,
        doctorId,
        doctorEmail,
        doctorName,
        doctorUserId,
        doctorPhone,
        doctorSpecialization,
        doctorRoomNumber,
        date,
        timeSlot,
        symptoms,
        symptomDuration,
        severityScale,
        existingConditions,
        allergies,
        aiPreVisitSummary
      } = req.body;

      if (!patientId || !doctorId || !date || !timeSlot || !symptoms) {
        return res.status(400).json({ error: 'Missing required booking details (patientId, doctorId, date, timeSlot, symptoms)' });
      }

      const patient = db.getUserById(patientId);
      if (!patient) {
        return res.status(404).json({ error: 'Patient account not found' });
      }

      // If pre-visit AI summary was not pre-generated, generate it server-side now
      let finalSummary = aiPreVisitSummary;
      if (!finalSummary) {
        const doctor = db.getDoctorById(doctorId, {
          email: doctorEmail,
          name: doctorName,
          userId: doctorUserId,
          specialization: doctorSpecialization
        });
        finalSummary = await generatePreVisitSummary(symptoms, {
          duration: symptomDuration,
          severity: severityScale,
          patientAge: patient.age,
          patientGender: patient.gender,
          existingConditions,
          allergies: allergies || patient.allergies,
          specialization: doctor?.specialization || doctorSpecialization
        });
      }

      const result = db.bookAppointment({
        patient,
        doctorId,
        doctorEmail,
        doctorName,
        doctorUserId,
        doctorPhone,
        doctorSpecialization,
        doctorRoomNumber,
        date,
        timeSlot,
        symptoms,
        symptomDuration,
        severityScale: Number(severityScale) || 5,
        existingConditions: Array.isArray(existingConditions) ? existingConditions : [],
        allergies: Array.isArray(allergies) ? allergies : patient.allergies,
        aiPreVisitSummary: finalSummary
      });

      if (!result.success) {
        return res.status(409).json({ error: result.error });
      }

      res.status(201).json(result.appointment);
    } catch (err: any) {
      console.error('Error in /api/appointments/book:', err);
      res.status(500).json({ error: 'Failed to book appointment', details: err?.message });
    }
  });

  // Reschedule Appointment
  apiRouter.post('/appointments/:id/reschedule', (req, res) => {
    const { id } = req.params;
    const { date, timeSlot } = req.body;
    if (!date || !timeSlot) {
      return res.status(400).json({ error: 'New date and timeSlot are required' });
    }
    const result = db.rescheduleAppointment(id, date, timeSlot);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    res.json(result.appointment);
  });

  // Cancel Appointment
  apiRouter.post('/appointments/:id/cancel', (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;
    const result = db.cancelAppointment(id, reason);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    res.json(result.appointment);
  });

  // AI Post-Visit Summary Generator (Gemini 3.7 Flash)
  apiRouter.post('/ai/post-visit-analysis', async (req, res) => {
    try {
      const { clinicalNotes, diagnosis, prescriptions, followUpDate } = req.body;
      if (!clinicalNotes && !diagnosis) {
        return res.status(400).json({ error: 'Clinical notes or diagnosis is required' });
      }

      const summary = await generatePostVisitSummary(
        clinicalNotes || '',
        diagnosis || '',
        prescriptions || [],
        followUpDate
      );

      res.json(summary);
    } catch (err: any) {
      console.error('Error in /api/ai/post-visit-analysis:', err);
      res.status(500).json({ error: 'Failed to generate post-visit summary', details: err?.message });
    }
  });

  // Doctor Submit Consultation Notes & Prescriptions
  apiRouter.post('/appointments/:id/submit-notes', async (req, res) => {
    try {
      const { id } = req.params;
      const { diagnosis, clinicalNotes, prescriptions, followUpDate, aiPostVisitSummary } = req.body;

      if (!diagnosis) {
        return res.status(400).json({ error: 'Diagnosis is required' });
      }

      let finalPostSummary = aiPostVisitSummary;
      if (!finalPostSummary) {
        finalPostSummary = await generatePostVisitSummary(
          clinicalNotes || '',
          diagnosis,
          prescriptions || [],
          followUpDate
        );
      }

      const result = db.submitClinicalNotes({
        appointmentId: id,
        diagnosis,
        clinicalNotes: clinicalNotes || '',
        prescriptions: prescriptions || [],
        followUpDate,
        aiPostVisitSummary: finalPostSummary
      });

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json(result.appointment);
    } catch (err: any) {
      console.error('Error in /api/appointments/:id/submit-notes:', err);
      res.status(500).json({ error: 'Failed to submit consultation notes', details: err?.message });
    }
  });

  // Medications
  apiRouter.get('/medications', (req, res) => {
    const { patientId } = req.query;
    res.json(db.getReminders(typeof patientId === 'string' ? patientId : undefined));
  });

  apiRouter.put('/medications/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!['taken', 'skipped', 'snoozed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const updated = db.updateReminderStatus(id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Medication reminder not found' });
    }
    res.json(updated);
  });

  // Emails & Background Outbox Engine
  apiRouter.get('/emails', (req, res) => {
    res.json(db.getEmails());
  });

  apiRouter.get('/emails/engine-status', async (req, res) => {
    try {
      const status = await emailEngine.getStatus();
      const allEmails = db.getEmails();
      const deliveredCount = allEmails.filter(e => e.status === 'delivered').length;
      const failedCount = allEmails.filter(e => e.status === 'failed' || e.status === 'retrying').length;
      res.json({
        ...status,
        totalQueued: allEmails.length,
        totalDelivered: deliveredCount,
        totalFailed: failedCount
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to retrieve email engine status', details: err?.message });
    }
  });

  apiRouter.post('/emails/retry', async (req, res) => {
    try {
      const result = await db.retryFailedEmails();
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to trigger email retry', details: err?.message });
    }
  });

  apiRouter.post('/emails/send-test', async (req, res) => {
    try {
      const { recipientEmail, recipientName, subject, message } = req.body;
      if (!recipientEmail) {
        return res.status(400).json({ error: 'Recipient email is required' });
      }

      const queued = db.queueEmail({
        recipientEmail,
        recipientName: recipientName || 'Test Recipient',
        recipientRole: 'patient',
        subject: subject || 'NishCare Email Engine Test Dispatch',
        templateType: 'custom_notification',
        bodyHtml: `
          <div style="padding: 24px; font-family: sans-serif; color: #1e293b;">
            <h2 style="color: #0284c7; margin-top: 0;">NishCare Email Engine Verification</h2>
            <p>Hello <strong>${recipientName || recipientEmail}</strong>,</p>
            <p>This is a live test notification generated from the NishCare backend email engine.</p>
            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <p style="margin: 0; color: #15803d; font-weight: 600;">✓ Email delivery pipeline verified successfully.</p>
              ${message ? `<p style="margin: 8px 0 0 0; color: #334155; font-size: 14px;"><strong>Custom Note:</strong> ${message}</p>` : ''}
            </div>
            <p style="font-size: 12px; color: #64748b;">Timestamp: ${new Date().toISOString()}</p>
          </div>
        `,
        bodyText: `NishCare Email Engine Test: Live notification verified for ${recipientEmail}. ${message || ''}`
      });

      res.status(201).json({ success: true, email: queued });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to send test email', details: err?.message });
    }
  });

  // Appointment Email Notification Triggers (Reminders & Confirmations)
  apiRouter.post('/appointments/:id/reminder', (req, res) => {
    try {
      const { id } = req.params;
      const result = db.sendAppointmentReminder(id);
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }
      res.json({
        success: true,
        message: `Appointment reminder dispatched to both patient and doctor (${result.count} emails)`,
        appointment: result.appointment
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to dispatch appointment reminder', details: err?.message });
    }
  });

  apiRouter.post('/appointments/:id/resend-confirmation', (req, res) => {
    try {
      const { id } = req.params;
      const apt = db.getAppointmentById(id);
      if (!apt) return res.status(404).json({ error: 'Appointment not found' });
      const doctor = db.getDoctorById(apt.doctorId);

      // Re-trigger confirmation emails
      const patientEmailTpl = buildEmailTemplate({
        templateType: 'booking_confirmed',
        recipientName: apt.patientName,
        recipientEmail: apt.patientEmail,
        recipientRole: 'patient',
        appointment: apt,
        doctor: doctor || undefined
      });

      db.queueEmail({
        recipientEmail: apt.patientEmail,
        recipientName: apt.patientName,
        recipientRole: 'patient',
        subject: patientEmailTpl.subject,
        templateType: 'booking_confirmed',
        bodyHtml: patientEmailTpl.html,
        bodyText: patientEmailTpl.text,
        appointmentId: apt.id,
        appointment: apt,
        doctor: doctor || undefined
      });

      if (doctor) {
        const doctorEmailTpl = buildEmailTemplate({
          templateType: 'booking_confirmed',
          recipientName: `Dr. ${doctor.name}`,
          recipientEmail: doctor.email,
          recipientRole: 'doctor',
          appointment: apt,
          doctor
        });

        db.queueEmail({
          recipientEmail: doctor.email,
          recipientName: `Dr. ${doctor.name}`,
          recipientRole: 'doctor',
          subject: doctorEmailTpl.subject,
          templateType: 'booking_confirmed',
          bodyHtml: doctorEmailTpl.html,
          bodyText: doctorEmailTpl.text,
          appointmentId: apt.id,
          appointment: apt,
          doctor
        });
      }

      res.json({ success: true, message: 'Confirmation re-sent to patient and doctor' });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to resend confirmation email', details: err?.message });
    }
  });

  // Download .ics Calendar File
  apiRouter.get('/calendar/ics/:id', (req, res) => {
    const apt = db.getAppointmentById(req.params.id);
    if (!apt) {
      return res.status(404).send('Appointment not found');
    }
    const doc = db.getDoctorById(apt.doctorId);
    if (!doc) {
      return res.status(404).send('Doctor not found');
    }

    const icsContent = generateIcsContent(apt, doc);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="nishcare-appointment-${apt.id}.ics"`);
    res.send(icsContent);
  });

  // Medical History & Patient Dossier (with automatic HIPAA access logging)
  apiRouter.get('/medical-history/:patientId', (req, res) => {
    const { patientId } = req.params;
    const { accessedByUserId, accessedByUserName, accessedByUserRole, contextReason } = req.query;

    let accessedByUser: { id: string; name: string; role: 'patient' | 'doctor' | 'admin' } | undefined = undefined;
    if (accessedByUserId && accessedByUserRole) {
      accessedByUser = {
        id: String(accessedByUserId),
        name: String(accessedByUserName || 'Clinical User'),
        role: accessedByUserRole as any
      };
    }

    const dossier = db.getMedicalDossier(patientId, accessedByUser, contextReason ? String(contextReason) : undefined);
    if (!dossier) {
      return res.status(404).json({ error: 'Patient medical dossier not found' });
    }

    res.json(dossier);
  });

  // Upload Medical Document (PDF, Lab Reports, Scans)
  apiRouter.post('/medical-history/:patientId/documents', (req, res) => {
    const { patientId } = req.params;
    const { fileName, fileType, category, fileSize, mimeType, uploadedBy, uploadedByRole, doctorNotes, dataUrl, recordDate, facilityName } = req.body;

    if (!fileName || !category) {
      return res.status(400).json({ error: 'fileName and category are required' });
    }

    const document = db.addMedicalDocument({
      patientId,
      fileName,
      fileType: fileType || 'lab_report',
      category,
      fileSize,
      mimeType,
      uploadedBy: uploadedBy || 'Self (Patient Portal)',
      uploadedByRole: uploadedByRole || 'patient',
      doctorNotes,
      dataUrl,
      recordDate: recordDate || new Date().toISOString().split('T')[0],
      facilityName
    });

    res.status(201).json(document);
  });

  // Delete Medical Document
  apiRouter.delete('/medical-history/:patientId/documents/:docId', (req, res) => {
    const { patientId, docId } = req.params;
    const success = db.deleteMedicalDocument(docId, patientId);
    if (!success) {
      return res.status(404).json({ error: 'Document not found' });
    }
    res.json({ success: true, message: 'Document deleted successfully' });
  });

  // Add Diagnosed Medical Condition
  apiRouter.post('/medical-history/:patientId/conditions', (req, res) => {
    const { patientId } = req.params;
    const { conditionName, icd10Code, diagnosedDate, diagnosedByDoctorName, status, notes } = req.body;

    if (!conditionName) {
      return res.status(400).json({ error: 'conditionName is required' });
    }

    const condition = db.addPatientCondition({
      patientId,
      conditionName,
      icd10Code,
      diagnosedDate,
      diagnosedByDoctorName: diagnosedByDoctorName || 'Attending Physician',
      status,
      notes
    });

    res.status(201).json(condition);
  });

  // Add Patient Vitals Record
  apiRouter.post('/medical-history/:patientId/vitals', (req, res) => {
    const { patientId } = req.params;
    const vitalsData = req.body;

    const record = db.addPatientVitals({
      patientId,
      ...vitalsData
    });

    res.status(201).json(record);
  });

  // Log HIPAA Access Event
  apiRouter.post('/hipaa/log-access', (req, res) => {
    const { patientId, patientName, accessedByUserId, accessedByUserName, accessedByUserRole, action, resourceDetails } = req.body;
    if (!patientId || !accessedByUserId || !action) {
      return res.status(400).json({ error: 'patientId, accessedByUserId, and action are required' });
    }

    const log = db.logHipaaAccess({
      patientId,
      patientName,
      accessedByUserId,
      accessedByUserName: accessedByUserName || 'Staff',
      accessedByUserRole: accessedByUserRole || 'doctor',
      action,
      resourceDetails: resourceDetails || 'Viewed sensitive medical records'
    });

    res.status(201).json(log);
  });

  // Get HIPAA Audit Trail
  apiRouter.get('/hipaa/audit-logs', (req, res) => {
    const { patientId } = req.query;
    const logs = db.getHipaaAuditLogs(typeof patientId === 'string' ? patientId : undefined);
    res.json(logs);
  });

  // System Stats (Admin)
  apiRouter.get('/stats', (req, res) => {
    res.json(db.getStats());
  });

  // Mount API router at both /api (standard) and root / (for serverless route rewrites)
  app.use('/api', apiRouter);
  app.use(apiRouter);

  return app;
}

export const app = createExpressApp();
