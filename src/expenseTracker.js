/**
 * Expense Tracker — pure functions for managing expenses.
 * All persistence is handled via StorageService.
 */
import StorageService from './storage.js';

export const CATEGORIES = ['Food', 'Transport', 'Academic Expenses', 'Other'];
const STORAGE_KEY = 'semestrix_expenses';
const BUDGET_KEY = 'semestrix_budget';

/**
 * Validate expense inputs.
 * @param {string} name
 * @param {*} amount
 * @param {string} category
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateExpense(name, amount, category) {
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim() === '') {
    errors.push('Name is required.');
  }

  const numAmount = Number(amount);
  if (amount === '' || amount === null || amount === undefined || isNaN(numAmount) || numAmount <= 0) {
    errors.push('Amount must be a positive number.');
  }

  if (!category || !CATEGORIES.includes(category)) {
    errors.push('Please select a category.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Load expenses from localStorage.
 * @returns {Array}
 */
export function loadExpenses() {
  return StorageService.get(STORAGE_KEY) ?? [];
}

/**
 * Persist expenses to localStorage.
 * @param {Array} expenses
 */
function saveExpenses(expenses) {
  StorageService.set(STORAGE_KEY, expenses);
}

/**
 * Add a new expense.
 * @param {string} name
 * @param {number|string} amount
 * @param {string} category
 * @returns {{ success: boolean, expense?: object, errors?: string[] }}
 */
export function addExpense(name, amount, category) {
  const { valid, errors } = validateExpense(name, amount, category);
  if (!valid) {
    return { success: false, errors };
  }

  const expense = {
    id: crypto.randomUUID(),
    name: name.trim(),
    amount: Number(amount),
    category,
    createdAt: new Date().toISOString(),
  };

  const expenses = loadExpenses();
  expenses.push(expense);
  saveExpenses(expenses);

  return { success: true, expense };
}

/**
 * Delete an expense by id.
 * @param {string} id
 */
export function deleteExpense(id) {
  const expenses = loadExpenses().filter((e) => e.id !== id);
  saveExpenses(expenses);
}

/**
 * Set the monthly budget. Validates that amount is a positive number.
 * @param {number|string} amount
 * @returns {{ success: boolean, errors?: string[] }}
 */
export function setBudget(amount) {
  const num = Number(amount);
  if (amount === '' || amount === null || amount === undefined || isNaN(num) || num <= 0) {
    return { success: false, errors: ['Budget must be a positive number.'] };
  }
  StorageService.set(BUDGET_KEY, num);
  return { success: true };
}

/**
 * Load the current budget from localStorage.
 * @returns {number|null}
 */
export function loadBudget() {
  return StorageService.get(BUDGET_KEY);
}

/**
 * Calculate the total amount spent across all expenses.
 * @returns {number}
 */
export function getTotalSpent() {
  return loadExpenses().reduce((sum, e) => sum + e.amount, 0);
}

/**
 * Calculate the remaining budget (budget - total spent).
 * Returns null when no budget is set.
 * @returns {number|null}
 */
export function getRemainingBudget() {
  const budget = loadBudget();
  if (budget === null) return null;
  return budget - getTotalSpent();
}

/**
 * Get a breakdown of spending by category.
 * @returns {Object.<string, number>} Map of category → total amount
 */
export function getCategoryBreakdown() {
  const expenses = loadExpenses();
  const breakdown = {};
  for (const cat of CATEGORIES) {
    breakdown[cat] = 0;
  }
  for (const expense of expenses) {
    if (breakdown[expense.category] !== undefined) {
      breakdown[expense.category] += expense.amount;
    }
  }
  return breakdown;
}
