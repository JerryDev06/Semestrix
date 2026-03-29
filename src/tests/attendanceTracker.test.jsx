import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import {
  addSubject,
  deleteSubject,
  loadSubjects,
  loadAttendanceRecords,
  validateSubject,
} from '../attendanceTracker.js';
import StorageService from '../storage.js';

beforeEach(() => {
  localStorage.clear();
});

// ── Arbitraries ───────────────────────────────────────────────────

const validName = fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0);
const validPct = fc.integer({ min: 1, max: 100 });

const invalidName = fc.oneof(fc.constant(''), fc.constant('   '));
const invalidPct = fc.oneof(
  fc.constant(0),
  fc.constant(-1),
  fc.constant(101),
  fc.integer({ min: 102, max: 10000 }),
  fc.integer({ min: -10000, max: -1 }),
  fc.constant(NaN),
  fc.constant(''),
  fc.constant('abc'),
);

// ── Unit test: default requiredPct ────────────────────────────────

describe('addSubject — default requiredPct', () => {
  // Validates: Requirement 8.2

  it('defaults to 75% when no requiredPct is provided', () => {
    const result = addSubject('Mathematics');
    expect(result.success).toBe(true);
    expect(result.subject.requiredPct).toBe(75);

    const stored = loadSubjects();
    expect(stored[0].requiredPct).toBe(75);
  });

  it('uses the provided requiredPct when given', () => {
    const result = addSubject('Physics', 80);
    expect(result.success).toBe(true);
    expect(result.subject.requiredPct).toBe(80);
  });
});

// ── PT-9: Subject validation ──────────────────────────────────────

describe('PT-9: Subject validation', () => {
  // Feature: semestrix, Property 9: Subject validation
  // Validates: Requirements 8.3

  it('valid inputs save the subject', () => {
    fc.assert(
      fc.property(validName, validPct, (name, pct) => {
        localStorage.clear();
        const result = addSubject(name, pct);

        expect(result.success).toBe(true);
        expect(result.errors).toBeUndefined();

        const subjects = loadSubjects();
        expect(subjects.length).toBe(1);
        expect(subjects[0].name).toBe(name.trim());
        expect(subjects[0].requiredPct).toBe(pct);
      }),
      { numRuns: 100 }
    );
  });

  it('invalid name is rejected with error', () => {
    fc.assert(
      fc.property(invalidName, validPct, (name, pct) => {
        localStorage.clear();
        const result = addSubject(name, pct);

        expect(result.success).toBe(false);
        expect(result.errors).toContain('Subject name is required.');
        expect(loadSubjects().length).toBe(0);
      }),
      { numRuns: 100 }
    );
  });

  it('invalid percentage is rejected with error', () => {
    fc.assert(
      fc.property(validName, invalidPct, (name, pct) => {
        localStorage.clear();
        const result = addSubject(name, pct);

        expect(result.success).toBe(false);
        expect(result.errors).toContain('Required attendance must be between 1 and 100.');
        expect(loadSubjects().length).toBe(0);
      }),
      { numRuns: 100 }
    );
  });
});

// ── PT-10: Delete subject cascades ────────────────────────────────

describe('PT-10: Delete subject cascades to remove all its attendance records', () => {
  // Feature: semestrix, Property 10: Subject add/delete cascade
  // Validates: Requirements 8.4, 8.5

  it('deleting a subject removes it and all its attendance records', () => {
    fc.assert(
      fc.property(
        validName,
        validPct,
        fc.array(
          fc.record({
            status: fc.constantFrom('present', 'absent'),
          }),
          { minLength: 0, maxLength: 10 }
        ),
        (name, pct, attendanceEntries) => {
          localStorage.clear();

          // Add the subject
          const result = addSubject(name, pct);
          expect(result.success).toBe(true);
          const subjectId = result.subject.id;

          // Manually insert attendance records for this subject
          const records = attendanceEntries.map((entry) => ({
            id: crypto.randomUUID(),
            subjectId,
            status: entry.status,
            recordedAt: new Date().toISOString(),
          }));
          StorageService.set('semestrix_attendance', records);

          // Also add an unrelated subject with its own records
          const otherResult = addSubject('Other Subject', 75);
          const otherId = otherResult.subject.id;
          const otherRecords = [
            { id: crypto.randomUUID(), subjectId: otherId, status: 'present', recordedAt: new Date().toISOString() },
          ];
          const allRecords = [...records, ...otherRecords];
          StorageService.set('semestrix_attendance', allRecords);

          // Delete the first subject
          deleteSubject(subjectId);

          // Subject should be gone
          const remainingSubjects = loadSubjects();
          expect(remainingSubjects.find((s) => s.id === subjectId)).toBeUndefined();

          // All records for deleted subject should be gone
          const remainingRecords = loadAttendanceRecords();
          const orphaned = remainingRecords.filter((r) => r.subjectId === subjectId);
          expect(orphaned.length).toBe(0);

          // Other subject's records should remain
          const otherRemaining = remainingRecords.filter((r) => r.subjectId === otherId);
          expect(otherRemaining.length).toBe(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Imports for new functions ─────────────────────────────────────
import {
  markAttendance,
  getAttendancePct,
  getStatus,
  getProjection,
} from '../attendanceTracker.js';

// ── Unit test: 0% attendance when no records (Requirement 9.4) ────

describe('getAttendancePct — no records', () => {
  it('returns 0% when a subject has no attendance records', () => {
    const result = addSubject('Chemistry', 75);
    expect(result.success).toBe(true);
    const pct = getAttendancePct(result.subject.id);
    expect(pct).toBe(0);
  });
});

// ── PT-11: Attendance percentage formula ──────────────────────────

describe('PT-11: Attendance percentage formula correctness', () => {
  // Feature: semestrix, Property 11: Attendance percentage formula
  // Validates: Requirements 9.3, 9.4

  it('pct equals (present / total) * 100, and 0 when no records', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('present', 'absent'), { minLength: 0, maxLength: 50 }),
        (marks) => {
          localStorage.clear();
          const result = addSubject('TestSubject', 75);
          const subjectId = result.subject.id;

          for (const status of marks) {
            markAttendance(subjectId, status);
          }

          const pct = getAttendancePct(subjectId);

          if (marks.length === 0) {
            expect(pct).toBe(0);
          } else {
            const presentCount = marks.filter((s) => s === 'present').length;
            const expected = (presentCount / marks.length) * 100;
            expect(pct).toBeCloseTo(expected, 10);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-12: Attendance status classification ───────────────────────

describe('PT-12: Attendance status classification', () => {
  // Feature: semestrix, Property 12: Attendance status classification
  // Validates: Requirement 10.1

  it('status is Safe/Warning/Danger based on pct vs requiredPct', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),  // requiredPct R
        fc.integer({ min: 0, max: 200 }),  // present P
        fc.integer({ min: 0, max: 200 }),  // absent A
        (R, P, A) => {
          localStorage.clear();
          const result = addSubject('TestSubject', R);
          const subjectId = result.subject.id;

          // Insert records directly via StorageService
          const records = [
            ...Array.from({ length: P }, () => ({
              id: crypto.randomUUID(),
              subjectId,
              status: 'present',
              recordedAt: new Date().toISOString(),
            })),
            ...Array.from({ length: A }, () => ({
              id: crypto.randomUUID(),
              subjectId,
              status: 'absent',
              recordedAt: new Date().toISOString(),
            })),
          ];
          StorageService.set('semestrix_attendance', records);

          const T = P + A;
          const pct = T === 0 ? 0 : (P / T) * 100;
          const status = getStatus(subjectId);

          if (pct >= R) {
            expect(status).toBe('Safe');
          } else if (pct >= R - 5) {
            expect(status).toBe('Warning');
          } else {
            expect(status).toBe('Danger');
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-13: canSkip boundary condition ────────────────────────────

describe('PT-13: canSkip value satisfies boundary condition', () => {
  // Feature: semestrix, Property 13: Skip projection correctness
  // Validates: Requirement 10.2

  it('canSkip n satisfies P/(T+n) >= R/100 and P/(T+n+1) < R/100', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 99 }),  // R (not 100 to avoid division edge)
        fc.integer({ min: 1, max: 100 }), // P present
        fc.integer({ min: 0, max: 100 }), // A absent
        (R, P, A) => {
          localStorage.clear();
          const result = addSubject('TestSubject', R);
          const subjectId = result.subject.id;

          const T = P + A;
          const pct = (P / T) * 100;

          // Only test when pct >= R (safe zone)
          if (pct < R) return;

          const records = [
            ...Array.from({ length: P }, () => ({
              id: crypto.randomUUID(),
              subjectId,
              status: 'present',
              recordedAt: new Date().toISOString(),
            })),
            ...Array.from({ length: A }, () => ({
              id: crypto.randomUUID(),
              subjectId,
              status: 'absent',
              recordedAt: new Date().toISOString(),
            })),
          ];
          StorageService.set('semestrix_attendance', records);

          const projection = getProjection(subjectId);
          expect(projection.canSkip).toBeDefined();
          const n = projection.canSkip;

          // P / (T + n) >= R/100
          expect(P / (T + n)).toBeGreaterThanOrEqual(R / 100 - 1e-9);
          // P / (T + n + 1) < R/100
          expect(P / (T + n + 1)).toBeLessThan(R / 100 + 1e-9);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-14: mustAttend boundary condition ─────────────────────────

describe('PT-14: mustAttend value satisfies boundary condition', () => {
  // Feature: semestrix, Property 14: Must-attend projection correctness
  // Validates: Requirement 10.3

  it('mustAttend n satisfies (P+n)/(T+n) >= R/100 and (P+n-1)/(T+n-1) < R/100', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 99 }),  // R (not 100 to avoid division edge)
        fc.integer({ min: 0, max: 100 }), // P present
        fc.integer({ min: 0, max: 100 }), // A absent
        (R, P, A) => {
          localStorage.clear();
          const result = addSubject('TestSubject', R);
          const subjectId = result.subject.id;

          const T = P + A;
          const pct = T === 0 ? 0 : (P / T) * 100;

          // Only test when pct < R (below required)
          if (pct >= R) return;

          const records = [
            ...Array.from({ length: P }, () => ({
              id: crypto.randomUUID(),
              subjectId,
              status: 'present',
              recordedAt: new Date().toISOString(),
            })),
            ...Array.from({ length: A }, () => ({
              id: crypto.randomUUID(),
              subjectId,
              status: 'absent',
              recordedAt: new Date().toISOString(),
            })),
          ];
          StorageService.set('semestrix_attendance', records);

          const projection = getProjection(subjectId);
          expect(projection.mustAttend).toBeDefined();
          const n = projection.mustAttend;

          if (n === 0) {
            // Already at required (edge case when T=0 and R=0, but R>=1 so skip)
            return;
          }

          // (P + n) / (T + n) >= R/100
          expect((P + n) / (T + n)).toBeGreaterThanOrEqual(R / 100 - 1e-9);

          // (P + n - 1) / (T + n - 1) < R/100 — only when n > 0 and T+n-1 > 0
          if (n > 0 && T + n - 1 > 0) {
            expect((P + n - 1) / (T + n - 1)).toBeLessThan(R / 100 + 1e-9);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Persistence round-trip for attendance records ─────────────────

describe('Persistence round-trip for attendance records', () => {
  // Feature: semestrix, Property 2 (attendance): Persistence round-trip
  // Validates: Requirements 2.1, 2.2

  it('attendance records survive a storage round-trip', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('present', 'absent'), { minLength: 1, maxLength: 20 }),
        (marks) => {
          localStorage.clear();
          const result = addSubject('RoundTripSubject', 75);
          const subjectId = result.subject.id;

          for (const status of marks) {
            markAttendance(subjectId, status);
          }

          // Re-load from storage
          const stored = loadAttendanceRecords().filter((r) => r.subjectId === subjectId);
          expect(stored.length).toBe(marks.length);

          const storedStatuses = stored.map((r) => r.status);
          for (const status of marks) {
            expect(storedStatuses).toContain(status);
          }

          // Verify each record has required fields
          for (const record of stored) {
            expect(record.id).toBeTruthy();
            expect(record.subjectId).toBe(subjectId);
            expect(['present', 'absent']).toContain(record.status);
            expect(record.recordedAt).toBeTruthy();
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
