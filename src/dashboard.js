/**
 * Dashboard — pure functions that aggregate data from all modules.
 * Reads from the same localStorage keys used by each module.
 */
import { loadBudget, getTotalSpent } from './expenseTracker.js';
import { loadSubjects, getAttendancePct } from './attendanceTracker.js';
import { loadDeadlines, getTodayString } from './deadlineBoard.js';

// ── getRemainingBudget ────────────────────────────────────────────

/**
 * Get the remaining budget (budget - total spent).
 * Returns null when no budget is set.
 * @returns {number|null}
 */
export function getRemainingBudget() {
  const budget = loadBudget();
  if (budget === null) return null;
  return budget - getTotalSpent();
}

// ── getAverageAttendance ──────────────────────────────────────────

/**
 * Get the mean attendance percentage across all subjects.
 * Returns null when there are no subjects.
 * @returns {number|null}
 */
export function getAverageAttendance() {
  const subjects = loadSubjects();
  if (subjects.length === 0) return null;
  const total = subjects.reduce((sum, s) => sum + getAttendancePct(s.id), 0);
  return total / subjects.length;
}

// ── getTodayDeadlineCount ─────────────────────────────────────────

/**
 * Count deadlines whose dueDate equals today's date.
 * @returns {number}
 */
export function getTodayDeadlineCount() {
  const today = getTodayString();
  return loadDeadlines().filter((d) => !d.done && d.dueDate === today).length;
}

// ── getAlerts ─────────────────────────────────────────────────────

/**
 * Get active alerts for the dashboard.
 * - 'attendance': subject attendance below required
 * - 'budget-warning': total spent > 90% of budget
 * - 'budget-exceeded': total spent > 100% of budget
 * @returns {Array<{ type: string, message: string, subjectId?: string }>}
 */
export function getAlerts() {
  const alerts = [];

  // Deadline alerts — incomplete tasks due today
  const today = getTodayString();
  const todayDeadlines = loadDeadlines().filter((d) => !d.done && d.dueDate === today);
  for (const d of todayDeadlines) {
    alerts.push({
      type: 'deadline-today',
      message: `⏰ ${d.taskName} is due today!`,
    });
  }

  // Deadline alerts — incomplete tasks overdue (before today)
  const overdueDeadlines = loadDeadlines().filter((d) => !d.done && d.dueDate < today);
  for (const d of overdueDeadlines) {
    alerts.push({
      type: 'deadline-overdue',
      message: `🔥 ${d.taskName} is overdue!`,
    });
  }

  // Attendance alerts
  const subjects = loadSubjects();
  for (const subject of subjects) {
    const pct = getAttendancePct(subject.id);
    if (pct < subject.requiredPct) {
      alerts.push({
        type: 'attendance',
        message: `${subject.name}: attendance ${pct.toFixed(1)}% is below required ${subject.requiredPct}%`,
        subjectId: subject.id,
      });
    }
  }

  // Budget alerts
  const budget = loadBudget();
  if (budget !== null && budget > 0) {
    const spent = getTotalSpent();
    if (spent > budget) {
      alerts.push({
        type: 'budget-exceeded',
        message: `Budget exceeded! Spent ₹${spent.toFixed(2)} of ₹${budget.toFixed(2)}`,
      });
    } else if (spent > budget * 0.9) {
      alerts.push({
        type: 'budget-warning',
        message: `Budget nearly exhausted. Spent ₹${spent.toFixed(2)} of ₹${budget.toFixed(2)}`,
      });
    }
  }

  return alerts;
}
