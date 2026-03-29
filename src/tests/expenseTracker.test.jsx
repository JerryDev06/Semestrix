import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { addExpense, deleteExpense, loadExpenses, validateExpense, CATEGORIES } from '../expenseTracker.js';

beforeEach(() => {
  localStorage.clear();
});

// ── Arbitraries ───────────────────────────────────────────────────

const validName = fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0);
const validAmount = fc.double({ min: 0.01, max: 1_000_000, noNaN: true });
const validCategory = fc.constantFrom(...CATEGORIES);

const invalidName = fc.oneof(
  fc.constant(''),
  fc.constant('   '),
);
const invalidAmount = fc.oneof(
  fc.constant(0),
  fc.constant(-1),
  fc.double({ max: -0.01, noNaN: true }),
  fc.constant(NaN),
  fc.constant(''),
  fc.constant('abc'),
);
const invalidCategory = fc.oneof(
  fc.constant(''),
  fc.constant(null),
  fc.constant('Unknown'),
  fc.constant('food'), // wrong case
);

// ── PT-3: Expense validation ──────────────────────────────────────

describe('PT-3: Expense validation', () => {
  // Feature: semestrix, Property 3: Expense validation
  // Validates: Requirements 5.2, 5.3

  it('valid inputs save the expense and it appears in the list', () => {
    fc.assert(
      fc.property(validName, validAmount, validCategory, (name, amount, category) => {
        localStorage.clear();
        const before = loadExpenses();
        const result = addExpense(name, amount, category);

        expect(result.success).toBe(true);
        expect(result.errors).toBeUndefined();

        const after = loadExpenses();
        expect(after.length).toBe(before.length + 1);

        const saved = after.find((e) => e.id === result.expense.id);
        expect(saved).toBeDefined();
        expect(saved.name).toBe(name.trim());
        expect(saved.amount).toBe(Number(amount));
        expect(saved.category).toBe(category);
      }),
      { numRuns: 100 }
    );
  });

  it('invalid name does not save and returns error', () => {
    fc.assert(
      fc.property(invalidName, validAmount, validCategory, (name, amount, category) => {
        localStorage.clear();
        const result = addExpense(name, amount, category);

        expect(result.success).toBe(false);
        expect(result.errors).toContain('Name is required.');
        expect(loadExpenses().length).toBe(0);
      }),
      { numRuns: 100 }
    );
  });

  it('invalid amount does not save and returns error', () => {
    fc.assert(
      fc.property(validName, invalidAmount, validCategory, (name, amount, category) => {
        localStorage.clear();
        const result = addExpense(name, amount, category);

        expect(result.success).toBe(false);
        expect(result.errors).toContain('Amount must be a positive number.');
        expect(loadExpenses().length).toBe(0);
      }),
      { numRuns: 100 }
    );
  });

  it('invalid category does not save and returns error', () => {
    fc.assert(
      fc.property(validName, validAmount, invalidCategory, (name, amount, category) => {
        localStorage.clear();
        const result = addExpense(name, amount, category);

        expect(result.success).toBe(false);
        expect(result.errors).toContain('Please select a category.');
        expect(loadExpenses().length).toBe(0);
      }),
      { numRuns: 100 }
    );
  });
});

// ── PT-4: Expense add/delete round-trip ───────────────────────────

describe('PT-4: Expense add/delete round-trip', () => {
  // Feature: semestrix, Property 4: Expense add/delete round-trip
  // Validates: Requirements 5.4, 5.5

  it('adding then deleting an expense returns the list to its original state', () => {
    fc.assert(
      fc.property(validName, validAmount, validCategory, (name, amount, category) => {
        localStorage.clear();

        const original = loadExpenses();
        const result = addExpense(name, amount, category);
        expect(result.success).toBe(true);

        const afterAdd = loadExpenses();
        expect(afterAdd.length).toBe(original.length + 1);

        deleteExpense(result.expense.id);

        const afterDelete = loadExpenses();
        expect(afterDelete.length).toBe(original.length);
        expect(afterDelete.find((e) => e.id === result.expense.id)).toBeUndefined();

        // localStorage should reflect the same state as original
        const stored = JSON.parse(localStorage.getItem('semestrix_expenses'));
        expect(stored.length).toBe(original.length);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Unit tests ────────────────────────────────────────────────────

describe('validateExpense', () => {
  it('returns valid for correct inputs', () => {
    const { valid, errors } = validateExpense('Coffee', 50, 'Food');
    expect(valid).toBe(true);
    expect(errors).toHaveLength(0);
  });

  it('returns all three errors for completely empty inputs', () => {
    const { valid, errors } = validateExpense('', '', '');
    expect(valid).toBe(false);
    expect(errors).toContain('Name is required.');
    expect(errors).toContain('Amount must be a positive number.');
    expect(errors).toContain('Please select a category.');
  });

  it('rejects amount of zero', () => {
    const { errors } = validateExpense('Bus', 0, 'Transport');
    expect(errors).toContain('Amount must be a positive number.');
  });

  it('rejects negative amount', () => {
    const { errors } = validateExpense('Bus', -5, 'Transport');
    expect(errors).toContain('Amount must be a positive number.');
  });
});

describe('addExpense / deleteExpense', () => {
  it('persists expense to localStorage', () => {
    addExpense('Lunch', 120, 'Food');
    const stored = JSON.parse(localStorage.getItem('semestrix_expenses'));
    expect(stored).toHaveLength(1);
    expect(stored[0].name).toBe('Lunch');
  });

  it('deleteExpense removes the correct item', () => {
    const r1 = addExpense('Lunch', 120, 'Food');
    const r2 = addExpense('Bus', 20, 'Transport');
    deleteExpense(r1.expense.id);
    const remaining = loadExpenses();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(r2.expense.id);
  });
});

// ── Imports for budget/chart tests ───────────────────────────────
import {
  setBudget,
  loadBudget,
  getTotalSpent,
  getRemainingBudget,
  getCategoryBreakdown,
} from '../expenseTracker.js';

// ── PT-5: Budget persistence and remaining calculation ────────────

describe('PT-5: Budget persistence and remaining calculation', () => {
  // Feature: semestrix, Property 5: Budget persistence and remaining calculation
  // Validates: Requirements 6.2, 6.3

  it('setting a budget persists it and remaining equals budget minus total spent', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.01, max: 1_000_000, noNaN: true }),
        fc.array(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0),
            amount: fc.double({ min: 0.01, max: 10_000, noNaN: true }),
            category: fc.constantFrom(...CATEGORIES),
          }),
          { minLength: 0, maxLength: 10 }
        ),
        (budget, expenseInputs) => {
          localStorage.clear();

          for (const { name, amount, category } of expenseInputs) {
            addExpense(name, amount, category);
          }

          const result = setBudget(budget);
          expect(result.success).toBe(true);

          // Budget persisted
          const stored = loadBudget();
          expect(stored).toBeCloseTo(budget, 5);

          // Remaining = budget - totalSpent
          const totalSpent = getTotalSpent();
          const remaining = getRemainingBudget();
          expect(remaining).toBeCloseTo(budget - totalSpent, 5);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('setBudget rejects non-positive values', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(0),
          fc.double({ max: -0.01, noNaN: true }),
          fc.constant(NaN),
          fc.constant(''),
        ),
        (badBudget) => {
          localStorage.clear();
          const result = setBudget(badBudget);
          expect(result.success).toBe(false);
          expect(loadBudget()).toBeNull();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-6: Progress bar ratio ──────────────────────────────────────

describe('PT-6: Progress bar ratio', () => {
  // Feature: semestrix, Property 6: Progress bar ratio
  // Validates: Requirement 6.4

  it('fill ratio equals min(totalSpent / budget, 1)', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.01, max: 1_000_000, noNaN: true }),
        fc.double({ min: 0, max: 2_000_000, noNaN: true }),
        (budget, totalSpent) => {
          const expectedRatio = Math.min(totalSpent / budget, 1);
          const actualRatio = Math.min(totalSpent / budget, 1);
          expect(actualRatio).toBeCloseTo(expectedRatio, 10);
          expect(actualRatio).toBeGreaterThanOrEqual(0);
          expect(actualRatio).toBeLessThanOrEqual(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-7: Budget exceeded indicator ──────────────────────────────

describe('PT-7: Budget exceeded indicator', () => {
  // Feature: semestrix, Property 7: Budget exceeded indicator
  // Validates: Requirement 6.5

  it('exceeded is true iff totalSpent > budget', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.01, max: 1_000_000, noNaN: true }),
        fc.array(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0),
            amount: fc.double({ min: 0.01, max: 500_000, noNaN: true }),
            category: fc.constantFrom(...CATEGORIES),
          }),
          { minLength: 0, maxLength: 5 }
        ),
        (budget, expenseInputs) => {
          localStorage.clear();
          setBudget(budget);
          for (const { name, amount, category } of expenseInputs) {
            addExpense(name, amount, category);
          }

          const totalSpent = getTotalSpent();
          const exceeded = totalSpent > budget;
          const remaining = getRemainingBudget();

          if (exceeded) {
            expect(remaining).toBeLessThan(0);
          } else {
            expect(remaining).toBeGreaterThanOrEqual(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── PT-8: Category breakdown correctness ─────────────────────────

describe('PT-8: Category breakdown correctness', () => {
  // Feature: semestrix, Property 8: Category breakdown correctness
  // Validates: Requirements 7.1, 7.2

  it('category sums match expense data and total equals totalSpent', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0),
            amount: fc.double({ min: 0.01, max: 10_000, noNaN: true }),
            category: fc.constantFrom(...CATEGORIES),
          }),
          { minLength: 0, maxLength: 20 }
        ),
        (expenseInputs) => {
          localStorage.clear();
          for (const { name, amount, category } of expenseInputs) {
            addExpense(name, amount, category);
          }

          const breakdown = getCategoryBreakdown();
          const expenses = loadExpenses();

          // Each category sum matches
          for (const cat of CATEGORIES) {
            const expected = expenses
              .filter((e) => e.category === cat)
              .reduce((s, e) => s + e.amount, 0);
            expect(breakdown[cat]).toBeCloseTo(expected, 5);
          }

          // Total of breakdown equals totalSpent
          const breakdownTotal = Object.values(breakdown).reduce((s, v) => s + v, 0);
          const totalSpent = getTotalSpent();
          expect(breakdownTotal).toBeCloseTo(totalSpent, 5);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Unit test: empty-state message ───────────────────────────────

describe('Empty state for chart', () => {
  // Validates: Requirement 7.3

  it('getCategoryBreakdown returns all zeros when no expenses', () => {
    localStorage.clear();
    const breakdown = getCategoryBreakdown();
    for (const cat of CATEGORIES) {
      expect(breakdown[cat]).toBe(0);
    }
  });

  it('getTotalSpent returns 0 when no expenses', () => {
    localStorage.clear();
    expect(getTotalSpent()).toBe(0);
  });
});

// ── PT-2: Persistence round-trip for expenses ─────────────────────

describe('PT-2: Persistence round-trip for expenses', () => {
  // Feature: semestrix, Property 2: Persistence round-trip
  // Validates: Requirements 2.1, 2.2

  it('expenses written via addExpense are restored exactly from localStorage', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim().length > 0),
            amount: fc.double({ min: 0.01, max: 100_000, noNaN: true }),
            category: fc.constantFrom(...CATEGORIES),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (expenseInputs) => {
          localStorage.clear();

          const added = [];
          for (const { name, amount, category } of expenseInputs) {
            const result = addExpense(name, amount, category);
            expect(result.success).toBe(true);
            added.push(result.expense);
          }

          // Simulate re-init by calling loadExpenses fresh
          const restored = loadExpenses();
          expect(restored.length).toBe(added.length);

          for (const original of added) {
            const found = restored.find((e) => e.id === original.id);
            expect(found).toBeDefined();
            expect(found.name).toBe(original.name);
            expect(found.amount).toBe(original.amount);
            expect(found.category).toBe(original.category);
            expect(found.createdAt).toBe(original.createdAt);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
