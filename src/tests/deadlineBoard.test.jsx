import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import {
  addDeadline,
  deleteDeadline,
  toggleDone,
  getSortedDeadlines,
  getUrgencyLevel,
  loadDeadlines,
  getTodayString,
  getDatePlusDays,
} from '../deadlineBoard.js';
import StorageService from '../storage.js';

beforeEach(() => {
  localStorage.clear();
});

// ── Arbitraries ───────────────────────────────────────────────────

const validTaskName = fc
  .string({ minLength: 1, maxLength: 50 })
  .filter((s) => s.trim().length > 0);

const validSubjectName = fc.string({ minLength: 0, maxLength: 50 });

// Generate YYYY-MM-DD date strings
const validDueDate = fc
  .integer({ min: 2020, max: 2030 })
  .chain((year) =>
    fc.integer({ min: 1, max: 12 }).chain((month) => {
      const maxDay = new Date(year, month, 0).getDate();
      return fc.integer({ min: 1, max: maxDay }).map((day) => {
        const m = String(month).padStart(2, '0');
        const d = String(day).padStart(2, '0');
        return `${year}-${m}-${d}`;
      });
    })
  );

const missingTaskName = fc.oneof(fc.constant(''), fc.constant('   '));
const missingDueDate = fc.oneof(fc.constant(''), fc.constant('   '));

// ── PT-15: Deadline validation ────────────────────────────────────

describe('PT-15: Deadline validation', () => {
  // Feature: semestrix, Property 15: Deadline validation
  // Validates: Requirements 11.2

  it('valid taskName and dueDate saves the deadline', () => {
    fc.assert(
      fc.property(validTaskName, validSubjectName, validDueDate, (taskName, subjectName, dueDate) => {
        localStorage.clear();
        const result = addDeadline(taskName, subjectName, dueDate);

        expect(result.success).toBe(true);
        expect(result.errors).toBeUndefined();

        const deadlines = loadDeadlines();
        expect(deadlines.length).toBe(1);
        expect(deadlines[0].taskName).toBe(taskName.trim());
        expect(deadlines[0].dueDate).toBe(dueDate.trim());
      }),
      { numRuns: 100 }
    );
  });

  it('missing taskName is rejected with error', () => {
    fc.assert(
      fc.property(missingTaskName, validDueDate, (taskName, dueDate) => {
        localStorage.clear();
        const result = addDeadline(taskName, '', dueDate);

        expect(result.success).toBe(false);
        expect(result.errors).toContain('Task name is required.');
        expect(loadDeadlines().length).toBe(0);
      }),
      { numRuns: 100 }
    );
  });

  it('missing dueDate is rejected with error', () => {
    fc.assert(
      fc.property(validTaskName, missingDueDate, (taskName, dueDate) => {
        localStorage.clear();
        const result = addDeadline(taskName, '', dueDate);

        expect(result.success).toBe(false);
        expect(result.errors).toContain('Due date is required.');
        expect(loadDeadlines().length).toBe(0);
      }),
      { numRuns: 100 }
    );
  });
});

// ── PT-16: Deadline add/delete round-trip ─────────────────────────

describe('PT-16: Deadline add/delete round-trip', () => {
  // Feature: semestrix, Property 16: Deadline add/delete round-trip
  // Validates: Requirements 11.3, 11.4

  it('adding then deleting a deadline returns list to original state', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            taskName: validTaskName,
            subjectName: validSubjectName,
            dueDate: validDueDate,
          }),
          { minLength: 0, maxLength: 5 }
        ),
        validTaskName,
        validSubjectName,
        validDueDate,
        (existingDeadlines, taskName, subjectName, dueDate) => {
          localStorage.clear();

          // Add existing deadlines
          for (const d of existingDeadlines) {
            addDeadline(d.taskName, d.subjectName, d.dueDate);
          }

          const before = loadDeadlines().map((d) => d.id);

          // Add new deadline
          const result = addDeadline(taskName, subjectName, dueDate);
          expect(result.success).toBe(true);
          const newId = result.deadline.id;

          // Delete it
          deleteDeadline(newId);

          // List should be back to original
          const after = loadDeadlines().map((d) => d.id);
          expect(after).toEqual(before);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-17: Sorted deadlines are in non-decreasing due-date order ──

describe('PT-17: Sorted deadlines are in non-decreasing due-date order', () => {
  // Feature: semestrix, Property 17: Deadline sort order
  // Validates: Requirements 12.1

  it('getSortedDeadlines returns deadlines in non-decreasing dueDate order', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            taskName: validTaskName,
            subjectName: validSubjectName,
            dueDate: validDueDate,
          }),
          { minLength: 0, maxLength: 10 }
        ),
        (deadlineInputs) => {
          localStorage.clear();

          for (const d of deadlineInputs) {
            addDeadline(d.taskName, d.subjectName, d.dueDate);
          }

          const sorted = getSortedDeadlines();

          for (let i = 1; i < sorted.length; i++) {
            expect(sorted[i].dueDate >= sorted[i - 1].dueDate).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-18: Urgency level classification ──────────────────────────

describe('PT-18: Urgency level classification', () => {
  // Feature: semestrix, Property 18: Urgency level classification
  // Validates: Requirements 12.2–12.5

  it('dueDate === today → Red', () => {
    const today = getTodayString();
    expect(getUrgencyLevel(today)).toBe('Red');
  });

  it('dueDate within 1–7 days from today → Yellow', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 7 }), (offset) => {
        const today = getTodayString();
        const dueDate = getDatePlusDays(today, offset);
        expect(getUrgencyLevel(dueDate)).toBe('Yellow');
      }),
      { numRuns: 100 }
    );
  });

  it('dueDate more than 7 days from today → Green', () => {
    fc.assert(
      fc.property(fc.integer({ min: 8, max: 365 }), (offset) => {
        const today = getTodayString();
        const dueDate = getDatePlusDays(today, offset);
        expect(getUrgencyLevel(dueDate)).toBe('Green');
      }),
      { numRuns: 100 }
    );
  });

  it('past due dates → Green (overdue, not today)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 365 }), (offset) => {
        const today = getTodayString();
        const dueDate = getDatePlusDays(today, -offset);
        // Past dates are not today, not in next 7 days → Green
        const level = getUrgencyLevel(dueDate);
        expect(level).toBe('Green');
      }),
      { numRuns: 100 }
    );
  });
});

// ── PT-19: Done toggle round-trip ────────────────────────────────

describe('PT-19: Done toggle round-trip', () => {
  // Feature: semestrix, Property 19: Done toggle round-trip
  // Validates: Requirements 13.2, 13.3

  it('toggling done twice returns to original done state', () => {
    fc.assert(
      fc.property(validTaskName, validSubjectName, validDueDate, (taskName, subjectName, dueDate) => {
        localStorage.clear();

        const result = addDeadline(taskName, subjectName, dueDate);
        expect(result.success).toBe(true);
        const id = result.deadline.id;

        const originalDone = loadDeadlines().find((d) => d.id === id).done;
        expect(originalDone).toBe(false);

        // First toggle
        toggleDone(id);
        const afterFirst = loadDeadlines().find((d) => d.id === id).done;
        expect(afterFirst).toBe(true);

        // Second toggle
        toggleDone(id);
        const afterSecond = loadDeadlines().find((d) => d.id === id).done;
        expect(afterSecond).toBe(originalDone);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Persistence round-trip for deadlines ─────────────────────────

describe('Persistence round-trip for deadlines', () => {
  // Feature: semestrix, Property 2 (deadlines): Persistence round-trip
  // Validates: Requirements 2.1, 2.2

  it('deadlines survive a storage round-trip with all fields intact', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            taskName: validTaskName,
            subjectName: validSubjectName,
            dueDate: validDueDate,
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (deadlineInputs) => {
          localStorage.clear();

          const added = [];
          for (const d of deadlineInputs) {
            const result = addDeadline(d.taskName, d.subjectName, d.dueDate);
            expect(result.success).toBe(true);
            added.push(result.deadline);
          }

          // Re-load from storage
          const stored = loadDeadlines();
          expect(stored.length).toBe(added.length);

          for (const original of added) {
            const found = stored.find((d) => d.id === original.id);
            expect(found).toBeDefined();
            expect(found.taskName).toBe(original.taskName);
            expect(found.subjectName).toBe(original.subjectName);
            expect(found.dueDate).toBe(original.dueDate);
            expect(found.done).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
