/**
 * Attendance Tracker — pure functions for managing subjects and attendance records.
 * All persistence is handled via StorageService.
 */
import StorageService from './storage.js';

const SUBJECTS_KEY = 'semestrix_subjects';
const ATTENDANCE_KEY = 'semestrix_attendance';

// ── Loaders ──────────────────────────────────────────────────────

/**
 * Load subjects from localStorage.
 * @returns {Array}
 */
export function loadSubjects() {
  return StorageService.get(SUBJECTS_KEY) ?? [];
}

/**
 * Load attendance records from localStorage.
 * @returns {Array}
 */
export function loadAttendanceRecords() {
  return StorageService.get(ATTENDANCE_KEY) ?? [];
}

// ── Persistence helpers ──────────────────────────────────────────

function saveSubjects(subjects) {
  StorageService.set(SUBJECTS_KEY, subjects);
}

function saveAttendanceRecords(records) {
  StorageService.set(ATTENDANCE_KEY, records);
}

// ── Subject validation ───────────────────────────────────────────

/**
 * Validate subject inputs.
 * @param {string} name
 * @param {*} requiredPct
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateSubject(name, requiredPct) {
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim() === '') {
    errors.push('Subject name is required.');
  }

  const num = Number(requiredPct);
  if (
    requiredPct === '' ||
    requiredPct === null ||
    requiredPct === undefined ||
    isNaN(num) ||
    num < 1 ||
    num > 100
  ) {
    errors.push('Required attendance must be between 1 and 100.');
  }

  return { valid: errors.length === 0, errors };
}

// ── addSubject ───────────────────────────────────────────────────

/**
 * Add a new subject.
 * @param {string} name
 * @param {number|string} [requiredPct=75]
 * @returns {{ success: boolean, subject?: object, errors?: string[] }}
 */
export function addSubject(name, requiredPct = 75) {
  const { valid, errors } = validateSubject(name, requiredPct);
  if (!valid) {
    return { success: false, errors };
  }

  const subject = {
    id: crypto.randomUUID(),
    name: name.trim(),
    requiredPct: Number(requiredPct),
  };

  const subjects = loadSubjects();
  subjects.push(subject);
  saveSubjects(subjects);

  return { success: true, subject };
}

// ── deleteSubject ────────────────────────────────────────────────

/**
 * Delete a subject by id and remove all its attendance records.
 * @param {string} id
 */
export function deleteSubject(id) {
  const subjects = loadSubjects().filter((s) => s.id !== id);
  saveSubjects(subjects);

  const records = loadAttendanceRecords().filter((r) => r.subjectId !== id);
  saveAttendanceRecords(records);
}

// ── markAttendance ───────────────────────────────────────────────

/**
 * Append an AttendanceRecord for the given subject and persist.
 * @param {string} subjectId
 * @param {'present'|'absent'} status
 */
export function markAttendance(subjectId, status) {
  const record = {
    id: crypto.randomUUID(),
    subjectId,
    status,
    recordedAt: new Date().toISOString(),
  };
  const records = loadAttendanceRecords();
  records.push(record);
  saveAttendanceRecords(records);
}

// ── getAttendancePct ─────────────────────────────────────────────

/**
 * Calculate attendance percentage for a subject.
 * Returns 0 when there are no records.
 * @param {string} subjectId
 * @returns {number}
 */
export function getAttendancePct(subjectId) {
  const records = loadAttendanceRecords().filter((r) => r.subjectId === subjectId);
  if (records.length === 0) return 0;
  const present = records.filter((r) => r.status === 'present').length;
  return (present / records.length) * 100;
}

// ── getStatus ────────────────────────────────────────────────────

/**
 * Get attendance status for a subject.
 * @param {string} subjectId
 * @returns {'Safe'|'Warning'|'Danger'}
 */
export function getStatus(subjectId) {
  const subject = loadSubjects().find((s) => s.id === subjectId);
  if (!subject) return 'Danger';
  const pct = getAttendancePct(subjectId);
  const R = subject.requiredPct;
  if (pct >= R) return 'Safe';
  if (pct >= R - 5) return 'Warning';
  return 'Danger';
}

// ── getProjection ────────────────────────────────────────────────

/**
 * Get projection for a subject.
 * When safe: canSkip = floor((P - R/100 * T) / (R/100))
 * When below: mustAttend = ceil((R/100 * T - P) / (1 - R/100))
 * @param {string} subjectId
 * @returns {{ canSkip?: number, mustAttend?: number }}
 */
export function getProjection(subjectId) {
  const subject = loadSubjects().find((s) => s.id === subjectId);
  if (!subject) return {};
  const records = loadAttendanceRecords().filter((r) => r.subjectId === subjectId);
  const T = records.length;
  const P = records.filter((r) => r.status === 'present').length;
  const R = subject.requiredPct;

  if (T === 0) return { mustAttend: 0 };

  const pct = (P / T) * 100;

  if (pct >= R) {
    const canSkip = Math.floor((P - (R / 100) * T) / (R / 100));
    return { canSkip };
  } else {
    const mustAttend = Math.ceil(((R / 100) * T - P) / (1 - R / 100));
    return { mustAttend };
  }
}
