# Tasks: Semestrix

## Task List

- [x] 1. Project scaffold and storage service
  - [x] 1.1 Create `index.html` with dark-mode root, four tab buttons, and four module panel placeholders
  - [x] 1.2 Create `styles.css` with dark theme variables, tab styles, and responsive breakpoints (320px–1920px, vertical stack below 768px, 44px touch targets)
  - [x] 1.3 Implement `StorageService` (`storage.js`) with `get`, `set`, `remove`, and `isAvailable` methods, all wrapped in try/catch
  - [x] 1.4 Write unit test: `StorageService.isAvailable()` returns false when localStorage is mocked unavailable and the error banner appears

- [x] 2. Tab navigator
  - [x] 2.1 Implement `TabNavigator` (`navigation.js`) with `init()` (activates Dashboard) and `switchTab(name)` (shows correct panel, hides others, marks active tab)
  - [x] 2.2 Write unit test: Dashboard tab is active and its panel is visible on initial load (Requirement 1.3)
  - [x] 2.3 Write property test PT-1: for any tab name, switching to it shows only that panel (Requirement 1.2, 1.4)

- [x] 3. Expense Tracker — core CRUD
  - [x] 3.1 Implement `addExpense(name, amount, category)` with validation (non-empty name, positive number, valid category); persist to localStorage on success; return validation errors on failure
  - [x] 3.2 Implement `deleteExpense(id)` — remove from array and persist
  - [x] 3.3 Implement `render()` for the Expenses panel: expense list, inline validation errors, delete buttons
  - [x] 3.4 Write property test PT-3: expense validation — valid inputs save, invalid inputs don't and show error (Requirements 5.2, 5.3)
  - [x] 3.5 Write property test PT-4: add then delete returns list to original state (Requirements 5.4, 5.5)

- [x] 4. Expense Tracker — budget and chart
  - [x] 4.1 Implement `setBudget(amount)` with validation (positive number) and localStorage persistence
  - [x] 4.2 Implement `getTotalSpent()`, `getRemainingBudget()`, and budget display (total spent, remaining, exceeded indicator)
  - [x] 4.3 Implement progress bar rendering with fill ratio `min(totalSpent / budget, 1)`
  - [x] 4.4 Implement `getCategoryBreakdown()` and render pie/donut chart (use Chart.js or equivalent); show empty-state message when no expenses
  - [x] 4.5 Write property test PT-5: budget persistence and remaining calculation (Requirements 6.2, 6.3)
  - [x] 4.6 Write property test PT-6: progress bar ratio equals `min(S/B, 1)` (Requirement 6.4)
  - [x] 4.7 Write property test PT-7: budget-exceeded indicator present iff `S > B` (Requirement 6.5)
  - [x] 4.8 Write property test PT-8: category breakdown sums match expense data (Requirements 7.1, 7.2)
  - [x] 4.9 Write unit test: empty-state message shown when expense list is empty (Requirement 7.3)
  - [x] 4.10 Write property test PT-2: persistence round-trip for expenses (Requirements 2.1, 2.2)

- [x] 5. Attendance Tracker — subject management
  - [x] 5.1 Implement `addSubject(name, requiredPct)` with validation (non-empty name, 1–100 percentage, default 75); persist to localStorage
  - [x] 5.2 Implement `deleteSubject(id)` — remove subject and all its `AttendanceRecord`s from localStorage
  - [x] 5.3 Implement `render()` for the Attendance panel: subject list with present/absent buttons, validation errors
  - [x] 5.4 Write unit test: new subject defaults to 75% required attendance when no value provided (Requirement 8.2)
  - [x] 5.5 Write property test PT-9: subject validation — invalid inputs rejected with error (Requirement 8.3)
  - [x] 5.6 Write property test PT-10: delete subject cascades to remove all its attendance records (Requirements 8.4, 8.5)

- [x] 6. Attendance Tracker — marking and calculations
  - [x] 6.1 Implement `markAttendance(subjectId, status)` — append `AttendanceRecord` and persist
  - [x] 6.2 Implement `getAttendancePct(subjectId)` — `(present / total) * 100`, returns 0 when no records
  - [x] 6.3 Implement `getStatus(subjectId)` — Safe / Warning / Danger based on pct vs requiredPct
  - [x] 6.4 Implement `getProjection(subjectId)` — `canSkip` when safe, `mustAttend` when below required, using the formulas in the design
  - [x] 6.5 Update `render()` to display percentage, status badge, and projection after each mark
  - [x] 6.6 Write unit test: 0% attendance displayed when subject has no records (Requirement 9.4)
  - [x] 6.7 Write property test PT-11: attendance percentage formula correctness (Requirements 9.3, 9.4)
  - [x] 6.8 Write property test PT-12: status classification matches Safe/Warning/Danger rules (Requirement 10.1)
  - [x] 6.9 Write property test PT-13: canSkip value satisfies boundary condition (Requirement 10.2)
  - [x] 6.10 Write property test PT-14: mustAttend value satisfies boundary condition (Requirement 10.3)
  - [x] 6.11 Write property test: persistence round-trip for attendance records (Requirements 2.1, 2.2)

- [x] 7. Deadline Board
  - [x] 7.1 Implement `addDeadline(taskName, subjectName, dueDate)` with validation (non-empty taskName, non-empty dueDate); persist to localStorage
  - [x] 7.2 Implement `deleteDeadline(id)` — remove and persist
  - [x] 7.3 Implement `toggleDone(id)` — flip `done` boolean and persist
  - [x] 7.4 Implement `getSortedDeadlines()` — sort by dueDate ascending
  - [x] 7.5 Implement `getUrgencyLevel(dueDate)` — Red / Yellow / Green based on today's date
  - [x] 7.6 Implement `render()` for the Deadlines panel: sorted list with urgency color indicators, strikethrough for done items, delete and done-toggle controls
  - [x] 7.7 Write property test PT-15: deadline validation — missing taskName or dueDate rejected (Requirement 11.2)
  - [x] 7.8 Write property test PT-16: add then delete returns list to original state (Requirements 11.3, 11.4)
  - [x] 7.9 Write property test PT-17: sorted deadlines are in non-decreasing due-date order (Requirement 12.1)
  - [x] 7.10 Write property test PT-18: urgency classification matches Red/Yellow/Green rules (Requirements 12.2–12.5)
  - [x] 7.11 Write property test PT-19: done toggle twice returns to original state (Requirements 13.2, 13.3)
  - [x] 7.12 Write property test: persistence round-trip for deadlines (Requirements 2.1, 2.2)

- [x] 8. Dashboard
  - [x] 8.1 Implement `getRemainingBudget()` — reads budget and expenses from storage
  - [x] 8.2 Implement `getAverageAttendance()` — mean of all subjects' attendance percentages; returns null when no subjects
  - [x] 8.3 Implement `getTodayDeadlineCount()` — count deadlines with dueDate == today
  - [x] 8.4 Implement `getAlerts()` — attendance alerts for subjects below required, budget-warning at 90%, budget-exceeded at 100%
  - [x] 8.5 Implement `render()` for the Dashboard panel: remaining budget widget, average attendance widget (placeholder when no subjects), today's deadline count, alert banners
  - [x] 8.6 Write unit test: placeholder shown for average attendance when no subjects exist (Requirement 14.5)
  - [x] 8.7 Write property test PT-20: dashboard remaining budget equals `B - S` (Requirement 14.1)
  - [x] 8.8 Write property test PT-21: dashboard average attendance equals mean of subject percentages (Requirements 14.2, 14.5)
  - [x] 8.9 Write property test PT-22: today deadline count matches deadlines with dueDate == today (Requirement 14.3)
  - [x] 8.10 Write property test PT-23: attendance alerts shown for all subjects below required, none for subjects at/above (Requirements 15.1, 15.4)
  - [x] 8.11 Write property test PT-24: budget alert thresholds — warning at >90%, exceeded at >100%, none at <=90% (Requirements 15.2, 15.3, 15.4)

- [x] 9. Integration and polish
  - [x] 9.1 Wire all modules to re-render the Dashboard summary widgets after any mutation in Expenses, Attendance, or Deadlines
  - [x] 9.2 Implement localStorage unavailability banner (shown on load when `StorageService.isAvailable()` is false)
  - [x] 9.3 Verify dark mode class is applied to root element on initial load (unit test, Requirement 3.1)
  - [x] 9.4 Manual smoke test: open `index.html` in browser, exercise all four modules, verify data persists across page reload


