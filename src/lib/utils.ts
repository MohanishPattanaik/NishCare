import { Doctor, User } from '../types';

/**
 * Deduplicate and deeply merge a list of Doctor objects.
 * Matches on id, userId, email, and doc-<userId> patterns to ensure
 * absolute uniqueness of keys and IDs.
 */
export function deduplicateDoctors(doctorsList: (Doctor | any)[]): Doctor[] {
  const result: Doctor[] = [];
  const seenIds = new Set<string>();

  for (const doc of doctorsList) {
    if (!doc) continue;

    const rawId = (doc.id || '').trim();
    const rawUserId = (doc.userId || '').trim();
    const rawEmail = (doc.email || '').trim().toLowerCase();

    // Check if an entry in result represents the same doctor
    const existingIndex = result.findIndex(existing => {
      const eId = (existing.id || '').trim();
      const eUserId = (existing.userId || '').trim();
      const eEmail = (existing.email || '').trim().toLowerCase();

      // 1. Direct ID match
      if (rawId && eId && rawId === eId) return true;

      // 2. Direct userId match
      if (rawUserId && eUserId && rawUserId === eUserId) return true;

      // 3. Direct Email match (if email is valid)
      if (rawEmail && eEmail && rawEmail === eEmail && rawEmail.includes('@')) return true;

      // 4. Cross ID <-> doc-{userId} match
      if (rawId && eUserId && (rawId === `doc-${eUserId}` || rawId === eUserId)) return true;
      if (eId && rawUserId && (eId === `doc-${rawUserId}` || eId === rawUserId)) return true;

      return false;
    });

    if (existingIndex >= 0) {
      // Merge properties into existing item, preserving the primary ID and prioritizing real registered emails
      const target = result[existingIndex];
      const isPlaceholder = (em?: string) => !em || !em.includes('@') || em.startsWith('doc-') || em.startsWith('usr-') || em.startsWith('doctor17') || em.startsWith('doctor-');
      
      const bestEmail = (!isPlaceholder(doc.email) ? doc.email : (!isPlaceholder(target.email) ? target.email : doc.email || target.email));
      const bestName = (doc.name && doc.name !== 'Physician') ? doc.name : (target.name || doc.name);

      const merged: Doctor = {
        ...target,
        ...doc,
        id: target.id || doc.id,
        userId: target.userId || doc.userId || target.id,
        name: bestName,
        email: bestEmail,
        specialization: doc.specialization || target.specialization || 'General Medicine',
        qualifications: doc.qualifications || target.qualifications || 'MD, Medical Board Certified',
        workingDays: doc.workingDays || target.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        workingHours: doc.workingHours || target.workingHours || { start: '09:00', end: '17:00' },
        weeklySchedule: doc.weeklySchedule || target.weeklySchedule,
        slotDurationMinutes: doc.slotDurationMinutes || target.slotDurationMinutes || 30,
        roomNumber: doc.roomNumber || target.roomNumber || 'Room 304',
        leaveDates: Array.from(new Set([...(target.leaveDates || []), ...(doc.leaveDates || [])])),
        leaves: [...(target.leaves || []), ...(doc.leaves || [])].filter((l, i, arr) => arr.findIndex(x => x.id === l.id) === i),
        recurringUnavailable: [...(target.recurringUnavailable || []), ...(doc.recurringUnavailable || [])].filter((r, i, arr) => arr.findIndex(x => x.id === r.id) === i)
      };
      result[existingIndex] = merged;
    } else {
      // Create new clean entry
      const safeId = rawId || (rawUserId ? `doc-${rawUserId}` : `doc-${Math.random().toString(36).substring(2, 9)}`);
      const safeDoc: Doctor = {
        ...doc,
        id: safeId,
        userId: rawUserId || safeId,
        name: doc.name || 'Physician',
        email: rawEmail || `${safeId}@nishcare.health`,
        specialization: doc.specialization || 'General Medicine',
        qualifications: doc.qualifications || 'MD, Medical Board Certified',
        experienceYears: doc.experienceYears || 5,
        rating: doc.rating || 5.0,
        reviewCount: doc.reviewCount || 0,
        consultationFee: doc.consultationFee || 100,
        roomNumber: doc.roomNumber || 'Room 304',
        phone: doc.phone || '+1 (555) 019-2834',
        bio: doc.bio || `Specialist in ${doc.specialization || 'General Medicine'} at NishCare.`,
        workingDays: doc.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        workingHours: doc.workingHours || { start: '09:00', end: '17:00' },
        slotDurationMinutes: doc.slotDurationMinutes || 30,
        leaveDates: doc.leaveDates || [],
        leaves: doc.leaves || [],
        recurringUnavailable: doc.recurringUnavailable || []
      };

      // Double check ID uniqueness
      let finalId = safeDoc.id;
      let counter = 1;
      while (seenIds.has(finalId)) {
        finalId = `${safeDoc.id}-${counter++}`;
      }
      safeDoc.id = finalId;
      seenIds.add(finalId);
      result.push(safeDoc);
    }
  }

  return result;
}

/**
 * Deduplicate a list of User objects by ID or Email.
 */
export function deduplicateUsers(usersList: (User | any)[]): User[] {
  const result: User[] = [];
  const seenIds = new Set<string>();

  for (const u of usersList) {
    if (!u) continue;
    const rawId = (u.id || '').trim();
    const rawEmail = (u.email || '').trim().toLowerCase();

    const existingIndex = result.findIndex(existing => {
      const eId = (existing.id || '').trim();
      const eEmail = (existing.email || '').trim().toLowerCase();
      if (rawId && eId && rawId === eId) return true;
      if (rawEmail && eEmail && rawEmail === eEmail && rawEmail.includes('@')) return true;
      return false;
    });

    if (existingIndex >= 0) {
      result[existingIndex] = { ...result[existingIndex], ...u };
    } else {
      const safeId = rawId || `usr-${Math.random().toString(36).substring(2, 9)}`;
      let finalId = safeId;
      let counter = 1;
      while (seenIds.has(finalId)) {
        finalId = `${safeId}-${counter++}`;
      }
      const cleanUser: User = { ...u, id: finalId };
      seenIds.add(finalId);
      result.push(cleanUser);
    }
  }

  return result;
}
