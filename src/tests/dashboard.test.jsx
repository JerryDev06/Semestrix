import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import {
  getRemainingBudget,
  getAverageAttendance,
  getTodayDeadlineCount,
  getAlerts,
} from '../dashboard.js';
import { addExpense, setBudget, CATEGORIES } from '../expenseTracker.js';
import { addSubject, markAttendance, loadSubjects } from '../attendanceTracker.js';
import { addDeadline } from '../deadlineBoard.js';

beforeEach(() => {
  localStorage.clear();
});

// ── Arbitraries ───────────────────────────────────────────────────

const validName = fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim().length > 0);
const validAmount = fc.double({ min: 0.01, max: 100_000, noNaN: true });
const validCategory = fc.constantFrom(...CATEGORIES);
const validBudget = fc.double({ min: 1, max: 1_000_000, noNaN: true });

// ── Unit test: placeholder for average attendance ─────────────────

describe('Average attendance placeholder', () => {
  // Validates: Requirement 14.5

  it('returns null when no subjects exist', () => {
    localStorage.clear();
    expect(getAverageAttendance()).toBeNull();
  });
});

// ── PT-20: Dashboard remaining budget ────────────────────────────

describe('PT-20: Dashboard remaining budget', () => {
  // Feature: semestrix, Property 20: Dashboard remaining budget
  // Validates: Requirements 14.1

  it('remaining budget equals B - S for any budget B and expenses summing to S', () => {
    fc.assert(
      fc.property(
        validBudget,
        fc.array(
          fc.record({
            name: validName,
            amount: validAmount,
            category: validCategory,
          }),
          { minLength: 0, maxLength: 10 }
        ),
        (budget, expenseInputs) => {
          localStorage.clear();
          setBudget(budget);
          let totalSpent = 0;
          for (const { name, amount, category } of expenseInputs) {
            addExpense(name, amount, category);
            totalSpent += amount;
          }
          const remaining = getRemainingBudget();
          expect(remaining).toBeCloseTo(budget - totalSpent, 5);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('returns null when no budget is set', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({ name: validName, amount: validAmount, category: validCategory }),
          { minLength: 0, maxLength: 5 }
        ),
        (expenseInputs) => {
          localStorage.clear();
          for (const { name, amount, category } of expenseInputs) {
            addExpense(name, amount, category);
          }
          expect(getRemainingBudget()).toBeNull();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-21: Dashboard average attendance ──────────────────────────

describe('PT-21: Dashboard average attendance', () => {
  // Feature: semestrix, Property 21: Dashboard average attendance
  // Validates: Requirements 14.2, 14.5

  it('average attendance equals arithmetic mean of each subject attendance percentage', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            name: validName,
            requiredPct: fc.integer({ min: 1, max: 100 }),
            presentCount: fc.integer({ min: 0, max: 20 }),
            absentCount: fc.integer({ min: 0, max: 20 }),
          }),
          { minLength: 1, maxLength: 8 }
        ),
        (subjectInputs) => {
          localStorage.clear();

          const subjectIds = [];
          for (const { name, requiredPct } of subjectInputs) {
            const result = addSubject(name, requiredPct);
            if (result.success) {
              subjectIds.push(result.subject.id);
            }
          }

          // Mark attendance for each subject
          for (let i = 0; i < subjectIds.length; i++) {
            const { presentCount, absentCount } = subjectInputs[i];
            for (let p = 0; p < presentCount; p++) {
              markAttendance(subjectIds[i], 'present');
            }
            for (let a = 0; a < absentCount; a++) {
              markAttendance(subjectIds[i], 'absent');
            }
          }

          const subjects = loadSubjects();
          if (subjects.length === 0) {
            expect(getAverageAttendance()).toBeNull();
            return;
          }

          // Compute expected mean manually
          let sum = 0;
          for (const subject of subjects) {
            const records = JSON.parse(localStorage.getItem('semestrix_attendance') ?? '[]');
            const subjectRecords = records.filter((r) => r.subjectId === subject.id);
            const total = subjectRecords.length;
            const present = subjectRecords.filter((r) => r.status === 'present').length;
            const pct = total === 0 ? 0 : (present / total) * 100;
            sum += pct;
          }
          const expectedMean = sum / subjects.length;

          expect(getAverageAttendance()).toBeCloseTo(expectedMean, 5);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('returns null when no subjects exist', () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        localStorage.clear();
        expect(getAverageAttendance()).toBeNull();
      }),
      { numRuns: 100 }
    );
  });
});

// ── PT-22: Dashboard today deadline count ────────────────────────

describe('PT-22: Dashboard today deadline count', () => {
  // Feature: semestrix, Property 22: Dashboard today deadline count
  // Validates: Requirements 14.3

  it('today count matches deadlines with dueDate == today', () => {
    // Get today's date string
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    // Helper to produce a date offset from today
    function offsetDate(days) {
      const d = new Date(today + 'T00:00:00');
      d.setDate(d.getDate() + days);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            taskName: validName,
            offset: fc.integer({ min: -10, max: 10 }),
          }),
          { minLength: 0, maxLength: 15 }
        ),
        (deadlineInputs) => {
          localStorage.clear();

          let expectedTodayCount = 0;
          for (const { taskName, offset } of deadlineInputs) {
            const dueDate = offsetDate(offset);
            addDeadline(taskName, '', dueDate);
            if (offset === 0) expectedTodayCount++;
          }

          expect(getTodayDeadlineCount()).toBe(expectedTodayCount);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-23: Attendance alert correctness ──────────────────────────

describe('PT-23: Attendance alert correctness', () => {
  // Feature: semestrix, Property 23: Attendance alert correctness
  // Validates: Requirements 15.1, 15.4

  it('alerts shown for all subjects below required, none for subjects at/above', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            name: validName,
            requiredPct: fc.integer({ min: 1, max: 100 }),
            presentCount: fc.integer({ min: 0, max: 20 }),
            absentCount: fc.integer({ min: 0, max: 20 }),
          }),
          { minLength: 1, maxLength: 6 }
        ),
        (subjectInputs) => {
          localStorage.clear();

          const addedSubjects = [];
          for (const { name, requiredPct } of subjectInputs) {
            const result = addSubject(name, requiredPct);
            if (result.success) {
              addedSubjects.push({ id: result.subject.id, requiredPct });
            }
          }

          for (let i = 0; i < addedSubjects.length; i++) {
            const { presentCount, absentCount } = subjectInputs[i];
            for (let p = 0; p < presentCount; p++) {
              markAttendance(addedSubjects[i].id, 'present');
            }
            for (let a = 0; a < absentCount; a++) {
              markAttendance(addedSubjects[i].id, 'absent');
            }
          }

          const alerts = getAlerts().filter((a) => a.type === 'attendance');
          const alertSubjectIds = new Set(alerts.map((a) => a.subjectId));

          const records = JSON.parse(localStorage.getItem('semestrix_attendance') ?? '[]');

          for (const { id, requiredPct } of addedSubjects) {
            const subjectRecords = records.filter((r) => r.subjectId === id);
            const total = subjectRecords.length;
            const present = subjectRecords.filter((r) => r.status === 'present').length;
            const pct = total === 0 ? 0 : (present / total) * 100;

            if (pct < requiredPct) {
              // Should have an alert
              expect(alertSubjectIds.has(id)).toBe(true);
            } else {
              // Should NOT have an alert
              expect(alertSubjectIds.has(id)).toBe(false);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-24: Budget alert thresholds ───────────────────────────────

describe('PT-24: Budget alert thresholds', () => {
  // Feature: semestrix, Property 24: Budget alert thresholds
  // Validates: Requirements 15.2, 15.3, 15.4

  it('budget-exceeded alert when S > B, budget-warning when 0.9*B < S <= B, none when S <= 0.9*B', () => {
    fc.assert(
      fc.property(
        validBudget,
        fc.double({ min: 0, max: 2_000_000, noNaN: true }),
        (budget, totalSpent) => {
          localStorage.clear();
          setBudget(budget);

          // Add a single expense equal to totalSpent (if > 0)
          if (totalSpent > 0) {
            addExpense('test', totalSpent, 'Other');
          }

          const alerts = getAlerts();
          const hasWarning = alerts.some((a) => a.type === 'budget-warning');
          const hasExceeded = alerts.some((a) => a.type === 'budget-exceeded');

          const actualSpent = totalSpent; // matches what we added

          if (actualSpent > budget) {
            // budget-exceeded must be present
            expect(hasExceeded).toBe(true);
            // budget-warning must NOT be present (exceeded takes precedence)
            expect(hasWarning).toBe(false);
          } else if (actualSpent > budget * 0.9) {
            // budget-warning must be present
            expect(hasWarning).toBe(true);
            // budget-exceeded must NOT be present
            expect(hasExceeded).toBe(false);
          } else {
            // neither alert
            expect(hasWarning).toBe(false);
            expect(hasExceeded).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
