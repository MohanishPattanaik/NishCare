import { Appointment, Doctor, EmailLog, EmailTemplateType, UserRole } from '../src/types';

/**
 * Format date and time slot into ISO/Google Calendar format
 * e.g. date: '2026-08-25', timeSlot: '10:30', durationMinutes: 30
 */
export function formatCalendarDates(dateStr: string, timeSlot: string, durationMinutes: number = 30) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeSlot.split(':').map(Number);

  const start = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const end = new Date(start.getTime() + durationMinutes * 60000);

  const formatGCal = (d: Date) => {
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  return {
    startUtc: start.toISOString(),
    endUtc: end.toISOString(),
    gCalStart: formatGCal(start),
    gCalEnd: formatGCal(end)
  };
}

/**
 * Generate Direct Google Calendar creation link
 */
export function generateGoogleCalendarUrl(appointment: Appointment, doctor: Doctor): string {
  const { gCalStart, gCalEnd } = formatCalendarDates(appointment.date, appointment.timeSlot, appointment.durationMinutes);
  
  const title = encodeURIComponent(`NishCare Visit: ${appointment.patientName} & Dr. ${doctor.name}`);
  const details = encodeURIComponent(
    `NishCare Medical Appointment\n` +
    `Doctor: Dr. ${doctor.name} (${doctor.specialization})\n` +
    `Patient: ${appointment.patientName}\n` +
    `Clinic Room: ${doctor.roomNumber}\n` +
    `Chief Symptoms: ${appointment.symptoms}\n` +
    `AI Urgency: ${appointment.aiPreVisitSummary?.urgencyLevel || 'Evaluated'}\n\n` +
    `Platform: NishCare Healthcare Management`
  );
  const location = encodeURIComponent(`NishCare Health Center, Suite ${doctor.roomNumber}, Medical Arts Blvd`);
  
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${gCalStart}/${gCalEnd}&details=${details}&location=${location}&add=${encodeURIComponent(appointment.patientEmail)},${encodeURIComponent(doctor.email)}`;
}

/**
 * Generate .ics iCalendar file content
 */
export function generateIcsContent(appointment: Appointment, doctor: Doctor): string {
  const { gCalStart, gCalEnd } = formatCalendarDates(appointment.date, appointment.timeSlot, appointment.durationMinutes);
  const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NishCare Healthcare//Appointment Platform//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:nishcare-${appointment.id}@nishcare.health`,
    `DTSTAMP:${now}`,
    `DTSTART:${gCalStart}`,
    `DTEND:${gCalEnd}`,
    `SUMMARY:NishCare Appointment: Dr. ${doctor.name} & ${appointment.patientName}`,
    `DESCRIPTION:NishCare Consultation with Dr. ${doctor.name} (${doctor.specialization}) for ${appointment.patientName}. Room ${doctor.roomNumber}.`,
    `LOCATION:NishCare Health Clinic Room ${doctor.roomNumber}`,
    `ORGANIZER;CN=NishCare Health:mailto:appointments@nishcare.health`,
    `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;CN=${appointment.patientName}:mailto:${appointment.patientEmail}`,
    `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;CN=Dr. ${doctor.name}:mailto:${doctor.email}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}

/**
 * Build rich HTML and text emails for healthcare workflows
 * Distinctly tailored for both Patient and Doctor
 */
export function buildEmailTemplate(params: {
  templateType: EmailTemplateType;
  recipientName: string;
  recipientEmail: string;
  recipientRole?: UserRole;
  appointment?: Appointment;
  doctor?: Doctor;
  extraMessage?: string;
  medicationInfo?: { name: string; dose: string; time: string; instructions: string };
}): { subject: string; html: string; text: string } {
  const { templateType, recipientName, recipientRole, appointment, doctor, extraMessage, medicationInfo } = params;
  const isDoctor = recipientRole === 'doctor' || recipientName.startsWith('Dr.');

  let subject = 'NishCare Healthcare Notification';
  let htmlBodyContent = '';
  let textBodyContent = '';

  const brandHeader = `
    <div style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); padding: 24px; text-align: center; border-radius: 12px 12px 0 0;">
      <h1 style="color: #ffffff; margin: 0; font-family: 'Segoe UI', Arial, sans-serif; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">
        ✦ NishCare Health
      </h1>
      <p style="color: #e0f2fe; margin: 6px 0 0 0; font-size: 13px;">Next-Generation Intelligent Healthcare Platform</p>
    </div>
  `;

  const brandFooter = `
    <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-radius: 0 0 12px 12px; border-top: 1px solid #e2e8f0; font-family: sans-serif; font-size: 12px; color: #64748b;">
      <p style="margin: 0 0 6px 0;">NishCare Medical Center • 100 Innovation Parkway, Suite 400</p>
      <p style="margin: 0;">Need clinical assistance? Contact 24/7 Desk at support@nishcare.health or (800) 555-NISH</p>
    </div>
  `;

  switch (templateType) {
    case 'booking_confirmed':
      if (isDoctor) {
        subject = `🩺 New Patient Booked: ${appointment?.patientName} on ${appointment?.date} at ${appointment?.timeSlot}`;
        htmlBodyContent = `
          <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;">
              <h2 style="color: #0f172a; margin: 0; font-size: 20px;">New Consultation Scheduled</h2>
              <span style="background: #e0f2fe; color: #0369a1; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700;">Doctor Notice</span>
            </div>
            <p style="font-size: 15px; line-height: 1.6;">Hello <strong>Dr. ${doctor?.name || recipientName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">A new patient consultation has been scheduled in your clinic calendar.</p>
            
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 140px;">Patient:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${appointment?.patientName} (${appointment?.patientAge || 30} y/o, ${appointment?.patientGender || 'Not specified'})</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Date & Time:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0284c7;">${appointment?.date} at ${appointment?.timeSlot} (${appointment?.durationMinutes || 30} mins)</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Contact:</td>
                  <td style="padding: 6px 0;">${appointment?.patientEmail} • ${appointment?.patientPhone}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Chief Symptoms:</td>
                  <td style="padding: 6px 0; color: #334155;"><strong>${appointment?.symptoms}</strong> (Duration: ${appointment?.symptomDuration || 'Recent'}, Severity: ${appointment?.severityScale || 5}/10)</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">AI Triage Urgency:</td>
                  <td style="padding: 6px 0;"><span style="background: #e0f2fe; color: #0284c7; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">${appointment?.aiPreVisitSummary?.urgencyLevel || 'Standard Evaluated'}</span></td>
                </tr>
              </table>
            </div>

            ${appointment?.aiPreVisitSummary?.clinicalSummary ? `
              <div style="background-color: #eff6ff; border-left: 4px solid #3b82f6; padding: 14px; border-radius: 4px; margin: 16px 0;">
                <p style="margin: 0 0 6px 0; font-weight: bold; color: #1e40af; font-size: 13px;">AI Pre-Visit Clinical Synthesis:</p>
                <p style="margin: 0; font-size: 13px; color: #1e3a8a; line-height: 1.5;">${appointment.aiPreVisitSummary.clinicalSummary}</p>
              </div>
            ` : ''}

            <p style="font-size: 14px; line-height: 1.5; color: #475569;">
              The appointment has been synchronized to your clinical schedule and Google Calendar.
            </p>
          </div>
        `;
        textBodyContent = `New patient booking: ${appointment?.patientName} on ${appointment?.date} at ${appointment?.timeSlot}. Chief Symptoms: ${appointment?.symptoms}. AI Urgency: ${appointment?.aiPreVisitSummary?.urgencyLevel || 'Standard'}.`;
      } else {
        subject = `✓ Appointment Confirmed: Dr. ${doctor?.name || 'Physician'} on ${appointment?.date} at ${appointment?.timeSlot}`;
        htmlBodyContent = `
          <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
            <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">Appointment Confirmed!</h2>
            <p style="font-size: 15px; line-height: 1.6;">Hello <strong>${recipientName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">Your medical consultation has been successfully booked and scheduled in our clinical system.</p>
            
            <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 18px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 140px;">Doctor:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0369a1;">Dr. ${doctor?.name} (${doctor?.specialization})</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Date & Time:</td>
                  <td style="padding: 6px 0; font-weight: 600;">${appointment?.date} at ${appointment?.timeSlot} (${appointment?.durationMinutes} mins)</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Clinic Location:</td>
                  <td style="padding: 6px 0; font-weight: 600;">Suite ${doctor?.roomNumber || 'Main Wing'}, NishCare Medical Clinic</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">AI Symptom Triage:</td>
                  <td style="padding: 6px 0;"><span style="background: #e0f2fe; color: #0284c7; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">${appointment?.aiPreVisitSummary?.urgencyLevel || 'Processed'}</span></td>
                </tr>
              </table>
            </div>

            <div style="margin: 20px 0; text-align: center;">
              ${appointment && doctor ? `
                <a href="${generateGoogleCalendarUrl(appointment, doctor)}" target="_blank" style="background-color: #0284c7; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; display: inline-block;">
                  📅 Add to Google Calendar
                </a>
              ` : ''}
            </div>

            <p style="font-size: 14px; line-height: 1.5; color: #475569;">
              <strong>Preparation:</strong> Please arrive 10 minutes prior to your scheduled consultation. An interactive calendar .ics file is attached to this email.
            </p>
          </div>
        `;
        textBodyContent = `Appointment Confirmed with Dr. ${doctor?.name} on ${appointment?.date} at ${appointment?.timeSlot}. Location: Suite ${doctor?.roomNumber}.`;
      }
      break;

    case 'appointment_reminder':
      if (isDoctor) {
        subject = `⏰ Schedule Reminder: Consultation with ${appointment?.patientName} (${appointment?.date} at ${appointment?.timeSlot})`;
        htmlBodyContent = `
          <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
            <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">Upcoming Consultation Reminder</h2>
            <p style="font-size: 15px; line-height: 1.6;">Hello <strong>Dr. ${doctor?.name || recipientName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">This is an automated reminder for your upcoming patient consultation:</p>

            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 140px;">Patient:</td>
                  <td style="padding: 6px 0; font-weight: 600;">${appointment?.patientName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Scheduled Time:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0284c7;">${appointment?.date} at ${appointment?.timeSlot}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Room:</td>
                  <td style="padding: 6px 0; font-weight: 600;">Suite ${doctor?.roomNumber}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Reported Symptoms:</td>
                  <td style="padding: 6px 0;">${appointment?.symptoms}</td>
                </tr>
              </table>
            </div>

            <p style="font-size: 14px; color: #64748b;">
              Patient dossier and clinical history records are accessible in the NishCare Doctor Portal.
            </p>
          </div>
        `;
        textBodyContent = `Reminder: Appointment with ${appointment?.patientName} scheduled for ${appointment?.date} at ${appointment?.timeSlot}.`;
      } else {
        subject = `⏰ Reminder: Upcoming Visit with Dr. ${doctor?.name} on ${appointment?.date} at ${appointment?.timeSlot}`;
        htmlBodyContent = `
          <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
            <div style="background-color: #eff6ff; border-left: 4px solid #0284c7; padding: 14px; border-radius: 4px; margin-bottom: 20px;">
              <h2 style="color: #0369a1; margin: 0 0 6px 0; font-size: 18px;">Upcoming Appointment Reminder</h2>
              <p style="color: #0c4a6e; margin: 0; font-size: 14px;">Your consultation with <strong>Dr. ${doctor?.name}</strong> is coming up soon.</p>
            </div>

            <p style="font-size: 15px; line-height: 1.6;">Hello <strong>${recipientName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">Please remember your scheduled medical appointment:</p>

            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 140px;">Doctor:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0284c7;">Dr. ${doctor?.name} (${doctor?.specialization})</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Date & Time:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${appointment?.date} at ${appointment?.timeSlot}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Location:</td>
                  <td style="padding: 6px 0; font-weight: 600;">Suite ${doctor?.roomNumber || 'Main Wing'}, NishCare Clinic</td>
                </tr>
              </table>
            </div>

            <div style="background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 14px; margin: 16px 0;">
              <p style="margin: 0 0 6px 0; font-weight: bold; color: #92400e; font-size: 13px;">What to bring:</p>
              <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #78350f;">
                <li>Photo ID & insurance card</li>
                <li>List of current medications & recent lab reports</li>
                <li>Arrive 10 minutes prior for check-in</li>
              </ul>
            </div>

            <p style="font-size: 14px; color: #64748b;">
              Need to reschedule or cancel? Log into your NishCare Patient Portal or call us at (800) 555-NISH.
            </p>
          </div>
        `;
        textBodyContent = `Reminder: Appointment with Dr. ${doctor?.name} on ${appointment?.date} at ${appointment?.timeSlot} in Suite ${doctor?.roomNumber}.`;
      }
      break;

    case 'booking_cancelled':
      if (isDoctor) {
        subject = `🚫 Appointment Cancelled: ${appointment?.patientName} (${appointment?.date} at ${appointment?.timeSlot})`;
        htmlBodyContent = `
          <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
            <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 14px; border-radius: 4px; margin-bottom: 20px;">
              <h2 style="color: #991b1b; margin: 0 0 6px 0; font-size: 18px;">Appointment Cancelled</h2>
              <p style="color: #b91c1c; margin: 0; font-size: 14px;">The following consultation has been cancelled and the time slot is now open.</p>
            </div>

            <p style="font-size: 15px; line-height: 1.6;">Hello <strong>Dr. ${doctor?.name || recipientName}</strong>,</p>
            
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 140px;">Patient:</td>
                  <td style="padding: 6px 0; font-weight: 600;">${appointment?.patientName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Original Slot:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #dc2626;">${appointment?.date} at ${appointment?.timeSlot}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Cancellation Reason:</td>
                  <td style="padding: 6px 0; color: #475569;">${appointment?.statusReason || 'Cancelled by patient/admin'}</td>
                </tr>
              </table>
            </div>

            <p style="font-size: 14px; color: #64748b;">
              This time slot (${appointment?.timeSlot} on ${appointment?.date}) has been released and is immediately available for other bookings.
            </p>
          </div>
        `;
        textBodyContent = `Appointment Cancelled: Patient ${appointment?.patientName} on ${appointment?.date} at ${appointment?.timeSlot}. Reason: ${appointment?.statusReason || 'Cancelled'}.`;
      } else {
        subject = `Cancellation Confirmation: Appointment with Dr. ${doctor?.name} on ${appointment?.date}`;
        htmlBodyContent = `
          <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
            <h2 style="color: #991b1b; margin-top: 0; font-size: 20px;">Appointment Cancelled</h2>
            <p style="font-size: 15px; line-height: 1.6;">Hello <strong>${recipientName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">
              Your scheduled appointment with <strong>Dr. ${doctor?.name}</strong> on <strong>${appointment?.date} at ${appointment?.timeSlot}</strong> has been cancelled.
            </p>

            <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 14px; margin: 16px 0;">
              <p style="margin: 0; font-size: 14px; color: #991b1b;">
                <strong>Reason:</strong> ${appointment?.statusReason || 'User request'}
              </p>
            </div>

            <p style="font-size: 14px; color: #64748b;">
              The time slot and calendar event have been released. If you would like to book another appointment or explore other specialists, visit NishCare anytime.
            </p>
          </div>
        `;
        textBodyContent = `Appointment with Dr. ${doctor?.name} on ${appointment?.date} at ${appointment?.timeSlot} has been cancelled. Reason: ${appointment?.statusReason || 'User request'}.`;
      }
      break;

    case 'booking_rescheduled':
      if (isDoctor) {
        subject = `🔄 Rescheduled: ${appointment?.patientName} moved to ${appointment?.date} at ${appointment?.timeSlot}`;
        htmlBodyContent = `
          <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
            <h2 style="color: #0369a1; margin-top: 0; font-size: 20px;">Consultation Rescheduled</h2>
            <p style="font-size: 15px; line-height: 1.6;">Hello <strong>Dr. ${doctor?.name || recipientName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">
              The consultation with <strong>${appointment?.patientName}</strong> has been updated to a new time slot:
            </p>

            <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 18px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 140px;">Patient:</td>
                  <td style="padding: 6px 0; font-weight: 600;">${appointment?.patientName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">New Date & Time:</td>
                  <td style="padding: 6px 0; font-weight: 700; color: #0284c7;">${appointment?.date} at ${appointment?.timeSlot}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Room:</td>
                  <td style="padding: 6px 0;">Suite ${doctor?.roomNumber}</td>
                </tr>
              </table>
            </div>

            <p style="font-size: 14px; color: #64748b;">
              Your calendar schedule has been automatically updated.
            </p>
          </div>
        `;
        textBodyContent = `Appointment with ${appointment?.patientName} rescheduled to ${appointment?.date} at ${appointment?.timeSlot}.`;
      } else {
        subject = `🔄 Rescheduled: New Appointment with Dr. ${doctor?.name} on ${appointment?.date} at ${appointment?.timeSlot}`;
        htmlBodyContent = `
          <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
            <h2 style="color: #0369a1; margin-top: 0; font-size: 20px;">Appointment Rescheduled</h2>
            <p style="font-size: 15px; line-height: 1.6;">Hello <strong>${recipientName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6;">
              Your medical consultation has been successfully moved to <strong>${appointment?.date} at ${appointment?.timeSlot}</strong> with Dr. ${doctor?.name}.
            </p>

            <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 18px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; width: 140px;">Doctor:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0369a1;">Dr. ${doctor?.name} (${doctor?.specialization})</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">New Date & Time:</td>
                  <td style="padding: 6px 0; font-weight: 700; color: #0284c7;">${appointment?.date} at ${appointment?.timeSlot}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b;">Location:</td>
                  <td style="padding: 6px 0; font-weight: 600;">Suite ${doctor?.roomNumber || 'Main Wing'}, NishCare Medical Clinic</td>
                </tr>
              </table>
            </div>

            <p style="font-size: 14px; color: #64748b;">
              Your Google Calendar invitation and attached .ics file have been updated with the new slot.
            </p>
          </div>
        `;
        textBodyContent = `Appointment rescheduled to ${appointment?.date} at ${appointment?.timeSlot} with Dr. ${doctor?.name}.`;
      }
      break;

    case 'doctor_leave_alert':
      subject = `⚠️ IMPORTANT: Doctor on Leave - Action Required for Appointment on ${appointment?.date}`;
      htmlBodyContent = `
        <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
          <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 14px; border-radius: 4px; margin-bottom: 20px;">
            <h2 style="color: #991b1b; margin: 0 0 6px 0; font-size: 18px;">Doctor Unavailability Notice</h2>
            <p style="color: #b91c1c; margin: 0; font-size: 14px;">Dr. ${doctor?.name} has been approved for leave on <strong>${appointment?.date}</strong>.</p>
          </div>

          <p style="font-size: 15px; line-height: 1.6;">Dear <strong>${recipientName}</strong>,</p>
          <p style="font-size: 15px; line-height: 1.6;">
            We sincerely apologize for the inconvenience. Due to scheduled physician leave, your appointment on <strong>${appointment?.date} at ${appointment?.timeSlot}</strong> requires rescheduling.
          </p>

          <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <p style="margin: 0 0 8px 0; font-weight: bold; color: #92400e; font-size: 14px;">Next Steps Available in Your Patient Portal:</p>
            <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #78350f;">
              <li>Select an alternate upcoming slot with Dr. ${doctor?.name} at no charge</li>
              <li>Or switch to another peer specialist within the same clinical department</li>
            </ul>
          </div>

          <p style="font-size: 14px; color: #64748b;">
            Your calendar entry has been released. Please open NishCare to pick your preferred new time.
          </p>
        </div>
      `;
      textBodyContent = `IMPORTANT: Dr. ${doctor?.name} is on leave on ${appointment?.date}. Please visit NishCare to reschedule your appointment.`;
      break;

    case 'post_visit_summary_ready':
      subject = `📋 Post-Visit Clinical Summary & Medication Schedule: Dr. ${doctor?.name}`;
      htmlBodyContent = `
        <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
          <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">Your Post-Visit Care Summary is Ready</h2>
          <p style="font-size: 15px; line-height: 1.6;">Hello <strong>${recipientName}</strong>,</p>
          <p style="font-size: 15px; line-height: 1.6;">
            Dr. ${doctor?.name} has completed your consultation records and generated an AI-synthesized, patient-friendly health summary and medication roadmap.
          </p>

          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin: 20px 0;">
            <p style="margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold;">Diagnosis</p>
            <p style="margin: 0 0 14px 0; font-size: 16px; font-weight: 600; color: #0284c7;">${appointment?.diagnosis || 'Clinical Consultation'}</p>

            <p style="margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold;">Patient Summary</p>
            <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #334155;">
              ${appointment?.aiPostVisitSummary?.patientFriendlySummary?.slice(0, 240) || 'Please check your portal for complete clinical details.'}...
            </p>
          </div>

          <p style="font-size: 14px; line-height: 1.5; color: #475569;">
            Active medication reminders have been configured in your account. Log in to NishCare to check your complete dose schedule.
          </p>
        </div>
      `;
      textBodyContent = `Post-Visit Summary ready for your appointment with Dr. ${doctor?.name}. View your full prescription and recovery plan on NishCare.`;
      break;

    case 'medication_reminder':
      subject = `⏰ Medication Reminder: ${medicationInfo?.name || 'Prescription Dose'} scheduled for ${medicationInfo?.time || 'now'}`;
      htmlBodyContent = `
        <div style="padding: 24px; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #ffffff;">
          <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">Time to Take Your Medication</h2>
          <p style="font-size: 15px; line-height: 1.6;">Hello <strong>${recipientName}</strong>,</p>
          <p style="font-size: 15px; line-height: 1.6;">This is an automated adherence alert from your NishCare care team.</p>

          <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 18px; margin: 20px 0;">
            <p style="margin: 0 0 4px 0; font-size: 12px; color: #047857; text-transform: uppercase; font-weight: bold;">Scheduled Dose</p>
            <p style="margin: 0 0 8px 0; font-size: 18px; font-weight: bold; color: #065f46;">${medicationInfo?.name} (${medicationInfo?.dose})</p>
            <p style="margin: 0; font-size: 14px; color: #047857;">Instructions: ${medicationInfo?.instructions || 'Take with water after meal'}</p>
          </div>

          <p style="font-size: 14px; color: #64748b;">
            Log into NishCare to mark this dose as taken and keep your adherence score high!
          </p>
        </div>
      `;
      textBodyContent = `Medication Reminder: Please take ${medicationInfo?.name} (${medicationInfo?.dose}) at ${medicationInfo?.time}. Instructions: ${medicationInfo?.instructions}`;
      break;

    default:
      subject = `NishCare Clinical Update for ${recipientName}`;
      htmlBodyContent = `<div style="padding: 20px; font-family: sans-serif;"><p>${extraMessage || 'You have a new update in your NishCare account.'}</p></div>`;
      textBodyContent = extraMessage || 'You have a new update in your NishCare account.';
  }

  const finalHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${subject}</title>
      </head>
      <body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Segoe UI', Helvetica, Arial, sans-serif;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
          ${brandHeader}
          ${htmlBodyContent}
          ${brandFooter}
        </div>
      </body>
    </html>
  `;

  return {
    subject,
    html: finalHtml,
    text: textBodyContent
  };
}
