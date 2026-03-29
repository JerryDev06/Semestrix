/**
 * Deadline Board — pure functions for managing deadlines.
 * All persistence is handled via StorageService.
 */
import StorageService from './storage.js';

const DEADLINES_KEY = 'semestrix_deadlines';

// ── Loaders ──────────────────────────────────────────────────────

/**
 * Load deadlines from localStorage.
 * @returns {Array}
 */
export function loadDeadlines() {
  return StorageService.get(DEADLINES_KEY) ?? [];
}

/**
 * Persist deadlines to localStorage.
 * @param {Array} deadlines
 */
function saveDeadlines(deadlines) {
  StorageService.set(DEADLINES_KEY, deadlines);
}

// ── Validation ───────────────────────────────────────────────────

/**
 * Validate deadline inputs.
 * @param {string} taskName
 * @param {string} dueDate
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateDeadline(taskName, dueDate) {
  const errors = [];

  if (!taskName || typeof taskName !== 'string' || taskName.trim() === '') {
    errors.push('Task name is required.');
  }

  if (!dueDate || typeof dueDate !== 'string' || dueDate.trim() === '') {
    errors.push('Due date is required.');
  }

  return { valid: errors.length === 0, errors };
}

// ── addDeadline ──────────────────────────────────────────────────

/**
 * Add a new deadline.
 * @param {string} taskName
 * @param {string} subjectName
 * @param {string} dueDate  YYYY-MM-DD
 * @returns {{ success: boolean, deadline?: object, errors?: string[] }}
 */
export function addDeadline(taskName, subjectName, dueDate) {
  const { valid, errors } = validateDeadline(taskName, dueDate);
  if (!valid) {
    return { success: false, errors };
  }

  const deadline = {
    id: crypto.randomUUID(),
    taskName: taskName.trim(),
    subjectName: subjectName ? subjectName.trim() : '',
    dueDate: dueDate.trim(),
    done: false,
  };

  const deadlines = loadDeadlines();
  deadlines.push(deadline);
  saveDeadlines(deadlines);

  return { success: true, deadline };
}

// ── deleteDeadline ───────────────────────────────────────────────

/**
 * Delete a deadline by id and persist.
 * @param {string} id
 */
export function deleteDeadline(id) {
  const deadlines = loadDeadlines().filter((d) => d.id !== id);
  saveDeadlines(deadlines);
}

// ── toggleDone ───────────────────────────────────────────────────

/**
 * Flip the done boolean for a deadline and persist.
 * @param {string} id
 */
export function toggleDone(id) {
  const deadlines = loadDeadlines().map((d) =>
    d.id === id ? { ...d, done: !d.done } : d
  );
  saveDeadlines(deadlines);
}

// ── getSortedDeadlines ───────────────────────────────────────────

/**
 * Return deadlines sorted by dueDate ascending (earliest first).
 * @returns {Array}
 */
export function getSortedDeadlines() {
  return [...loadDeadlines()].sort((a, b) => {
    if (a.dueDate < b.dueDate) return -1;
    if (a.dueDate > b.dueDate) return 1;
    return 0;
  });
}

// ── getUrgencyLevel ──────────────────────────────────────────────

/**
 * Get urgency level for a due date string (YYYY-MM-DD).
 * Red: dueDate <= today (today or overdue)
 * Yellow: dueDate > today AND dueDate <= today + 7 days
 * Green: dueDate > today + 7 days
 * @param {string} dueDate  YYYY-MM-DD
 * @returns {'Red'|'Yellow'|'Green'}
 */
export function getUrgencyLevel(dueDate) {
  const today = getTodayString();
  const sevenDaysLater = getDatePlusDays(today, 7);

  if (dueDate <= today) return 'Red';
  if (dueDate <= sevenDaysLater) return 'Yellow';
  return 'Green';
}

// ── Date helpers ─────────────────────────────────────────────────

/**
 * Get today's date as YYYY-MM-DD string.
 * @returns {string}
 */
export function getTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Add N days to a YYYY-MM-DD string and return the result as YYYY-MM-DD.
 * @param {string} dateStr
 * @param {number} days
 * @returns {string}
 */
export function getDatePlusDays(dateStr, days) {
  const date = new Date(dateStr + 'T00:00:00');
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
