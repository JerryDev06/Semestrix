# Design Document: Semestrix

## Overview

Semestrix is a single-page web application (SPA) for college students that consolidates three academic management modules — Expense Tracker, Attendance Tracker, and Deadline Board — into one unified dashboard. The app runs entirely in the browser with no backend; all state is persisted to `localStorage`. It ships with a dark theme by default and is fully mobile-responsive.

The primary design goals are:

- Zero-dependency or minimal-dependency frontend (plain HTML/CSS/JS or a lightweight framework)
- Instant feedback on all user actions (no network round-trips)
- Correct, deterministic calculations for attendance projections and deadline urgency
- Resilient data layer that gracefully handles `localStorage` unavailability

---

## Architecture

The app follows a **module-per-tab** architecture with a shared data layer.

```mermaid
graph TD
    UI[Single HTML Page]
    NAV[Tab Navigator]
    DASH[Dashboard Module]
    EXP[Expense Tracker Module]
    ATT[Attendance Tracker Module]
    DL[Deadline Board Module]
    STORE[localStorage Store]

    UI --> NAV
    NAV --> DASH
    NAV --> EXP
    NAV --> ATT
    NAV --> DL
    DASH --> STORE
    EXP --> STORE
    ATT --> STORE
    DL --> STORE
```

### Key Architectural Decisions

1. **No build step required** — The app is plain HTML + CSS + vanilla JavaScript (ES6 modules). This keeps the project portable and immediately runnable by opening `index.html`.
2. **Single source of truth in localStorage** — All modules read from and write to a shared `localStorage` namespace. The Dashboard derives its values by reading the same keys the other modules write.
3. **Event-driven re-render** — Each module exposes a `render()` function. After any mutation, the active module calls its own `render()` and the Dashboard re-renders its summary widgets.
4. **Defensive localStorage access** — All reads/writes are wrapped in try/catch so the app degrades gracefully when storage is blocked (e.g., private browsing with strict settings).

---

## Components and Interfaces

### Tab Navigator

Responsible for showing/hiding module panels and marking the active tab.

```
TabNavigator
  - tabs: ['dashboard', 'expenses', 'attendance', 'deadlines']
  - activeTab: string
  + switchTab(tabName: string): void   // updates activeTab, re-renders active panel
  + init(): void                        // sets Dashboard as default active tab
```

### Expense Tracker Module

```
ExpenseTracker
  + render(): void
  + addExpense(name: string, amount: number, category: Category): Result
  + deleteExpense(id: string): void
  + setBudget(amount: number): void
  + getTotalSpent(): number
  + getRemainingBudget(): number
  + getCategoryBreakdown(): Map<Category, number>
```

### Attendance Tracker Module

```
AttendanceTracker
  + render(): void
  + addSubject(name: string, requiredPct: number): Result
  + deleteSubject(id: string): void
  + markAttendance(subjectId: string, status: 'present' | 'absent'): void
  + getAttendancePct(subjectId: string): number
  + getStatus(subjectId: string): AttendanceStatus
  + getProjection(subjectId: string): { canSkip?: number; mustAttend?: number }
```

### Deadline Board Module

```
DeadlineBoard
  + render(): void
  + addDeadline(taskName: string, subjectName: string, dueDate: Date): Result
  + deleteDeadline(id: string): void
  + toggleDone(id: string): void
  + getSortedDeadlines(): Deadline[]
  + getUrgencyLevel(dueDate: Date): UrgencyLevel
```

### Dashboard Module

```
Dashboard
  + render(): void
  + getRemainingBudget(): number
  + getAverageAttendance(): number | null
  + getTodayDeadlineCount(): number
  + getAlerts(): Alert[]
```

### Storage Service

```
StorageService
  + get<T>(key: string): T | null
  + set<T>(key: string, value: T): void
  + remove(key: string): void
  + isAvailable(): boolean
```

---

## Data Models

All data is serialized as JSON and stored under namespaced `localStorage` keys.

### localStorage Keys

| Key | Type | Description |
|-----|------|-------------|
| `semestrix_expenses` | `Expense[]` | All expense records |
| `semestrix_budget` | `number` | Monthly budget value |
| `semestrix_subjects` | `Subject[]` | All subject records |
| `semestrix_attendance` | `AttendanceRecord[]` | All attendance entries |
| `semestrix_deadlines` | `Deadline[]` | All deadline records |

### Expense

```typescript
interface Expense {
  id: string;           // UUID
  name: string;         // non-empty
  amount: number;       // positive float
  category: Category;   // 'Food' | 'Transport' | 'Recharge' | 'Other'
  createdAt: string;    // ISO 8601 date string
}
```

### Subject

```typescript
interface Subject {
  id: string;
  name: string;         // non-empty
  requiredPct: number;  // 1–100, default 75
}
```

### AttendanceRecord

```typescript
interface AttendanceRecord {
  id: string;
  subjectId: string;
  status: 'present' | 'absent';
  recordedAt: string;   // ISO 8601 date string
}
```

### Deadline

```typescript
interface Deadline {
  id: string;
  taskName: string;     // non-empty
  subjectName: string;  // optional
  dueDate: string;      // ISO 8601 date string (date only)
  done: boolean;
}
```

### Derived / Computed Types

```typescript
type Category = 'Food' | 'Transport' | 'Recharge' | 'Other';
type AttendanceStatus = 'Safe' | 'Warning' | 'Danger';
type UrgencyLevel = 'Red' | 'Yellow' | 'Green';

interface Alert {
  type: 'attendance' | 'budget-warning' | 'budget-exceeded';
  message: string;
  subjectId?: string;
}
```

### Attendance Projection Formulas

Let:
- `P` = total present classes
- `T` = total classes held (present + absent)
- `R` = required attendance percentage (0–100)

**Current percentage:** `pct = (P / T) * 100`  (0 when T = 0)

**Classes that can be skipped** (when `pct >= R`):
```
canSkip = floor((P - R/100 * T) / (R/100))
```
Derived by solving: `P / (T + n) >= R/100` for the largest integer `n`.

**Classes that must be attended** (when `pct < R`):
```
mustAttend = ceil((R/100 * T - P) / (1 - R/100))
```
Derived by solving: `(P + n) / (T + n) >= R/100` for the smallest integer `n`.

### Urgency Level Rules

Given today's date `D` and deadline date `due`:
- `due == D` → Red
- `due > D && due <= D + 7 days` → Yellow
- `due > D + 7 days` → Green


---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Tab switching shows correct panel

*For any* tab name in {Dashboard, Expenses, Attendance, Deadlines}, after switching to that tab, exactly that module's panel should be visible and all other panels should be hidden.

**Validates: Requirements 1.2, 1.4**

---

### Property 2: Persistence round-trip

*For any* set of records (expenses, subjects, attendance entries, deadlines) written through the app's mutation functions, re-initializing the app from localStorage should restore exactly those records with the same field values.

**Validates: Requirements 2.1, 2.2**

---

### Property 3: Expense validation

*For any* combination of name, amount, and category inputs: if all three are valid (non-empty name, positive numeric amount, recognized category), the expense is saved and appears in the list; if any field is invalid, no record is saved and a validation error is displayed.

**Validates: Requirements 5.2, 5.3**

---

### Property 4: Expense add/delete round-trip

*For any* valid expense, adding it to the list and then deleting it should result in the list returning to its original state, with localStorage reflecting the same.

**Validates: Requirements 5.4, 5.5**

---

### Property 5: Budget persistence and remaining calculation

*For any* positive budget value `B` and any list of expenses with total `S`, setting the budget should persist `B` to localStorage, and the displayed remaining budget should equal `B - S`.

**Validates: Requirements 6.2, 6.3**

---

### Property 6: Progress bar ratio

*For any* budget `B > 0` and total spent `S >= 0`, the progress bar's fill ratio should equal `min(S / B, 1)`.

**Validates: Requirements 6.4**

---

### Property 7: Budget exceeded indicator

*For any* state where total spent `S > B` (monthly budget), the budget-exceeded visual indicator should be present; when `S <= B`, it should be absent.

**Validates: Requirements 6.5**

---

### Property 8: Category breakdown correctness

*For any* list of expenses, the category breakdown data fed to the chart should equal the sum of amounts grouped by category, and the total of all category sums should equal the total spent.

**Validates: Requirements 7.1, 7.2**

---

### Property 9: Subject validation

*For any* subject input: if the name is non-empty and the required attendance percentage is in [1, 100], the subject is saved; otherwise no record is saved and a validation error is displayed.

**Validates: Requirements 8.3**

---

### Property 10: Subject add/delete cascade

*For any* subject with any number of associated attendance records, deleting the subject should remove the subject and all its attendance records from localStorage, leaving no orphaned records.

**Validates: Requirements 8.4, 8.5**

---

### Property 11: Attendance percentage formula

*For any* sequence of present/absent marks for a subject, the computed attendance percentage should equal `(count of present) / (total marks) * 100`, and should be `0` when there are no marks.

**Validates: Requirements 9.3, 9.4**

---

### Property 12: Attendance status classification

*For any* subject with attendance percentage `pct` and required percentage `R`:
- `pct >= R` → status is Safe
- `R - 5 <= pct < R` → status is Warning
- `pct < R - 5` → status is Danger

**Validates: Requirements 10.1**

---

### Property 13: Skip projection correctness

*For any* subject where `pct >= R` (with `P` present, `T` total, `R` required), the computed `canSkip` value `n` should satisfy: `P / (T + n) >= R/100` and `P / (T + n + 1) < R/100`.

**Validates: Requirements 10.2**

---

### Property 14: Must-attend projection correctness

*For any* subject where `pct < R` (with `P` present, `T` total, `R` required), the computed `mustAttend` value `n` should satisfy: `(P + n) / (T + n) >= R/100` and `(P + n - 1) / (T + n - 1) < R/100`.

**Validates: Requirements 10.3**

---

### Property 15: Deadline validation

*For any* deadline input: if task name is non-empty and due date is present, the deadline is saved; if either is missing, no record is saved and a validation error is displayed.

**Validates: Requirements 11.2**

---

### Property 16: Deadline add/delete round-trip

*For any* valid deadline, adding it and then deleting it should return the list to its original state with localStorage updated accordingly.

**Validates: Requirements 11.3, 11.4**

---

### Property 17: Deadline sort order

*For any* list of deadlines, the sorted output should be in non-decreasing order of due date (earliest first).

**Validates: Requirements 12.1**

---

### Property 18: Urgency level classification

*For any* deadline with due date `due` and current date `today`:
- `due == today` → Red
- `today < due <= today + 7 days` → Yellow
- `due > today + 7 days` → Green

**Validates: Requirements 12.2, 12.3, 12.4, 12.5**

---

### Property 19: Done toggle round-trip

*For any* deadline, toggling done twice should return it to its original done state, and localStorage should reflect the final state after each toggle.

**Validates: Requirements 13.2, 13.3**

---

### Property 20: Dashboard remaining budget

*For any* budget `B` and expense list with total `S`, the Dashboard's displayed remaining budget should equal `B - S`.

**Validates: Requirements 14.1**

---

### Property 21: Dashboard average attendance

*For any* non-empty set of subjects, the Dashboard's displayed average attendance should equal the arithmetic mean of each subject's individual attendance percentage.

**Validates: Requirements 14.2, 14.5**

---

### Property 22: Dashboard today deadline count

*For any* list of deadlines, the Dashboard's today count should equal the number of deadlines whose due date equals the current calendar date.

**Validates: Requirements 14.3**

---

### Property 23: Attendance alert correctness

*For any* set of subjects, the Dashboard should display an alert for every subject whose attendance percentage is below its required percentage, and no alert for subjects at or above their required percentage.

**Validates: Requirements 15.1, 15.4**

---

### Property 24: Budget alert thresholds

*For any* budget `B` and total spent `S`:
- If `S > B`: budget-exceeded alert is shown (and budget-warning alert may also be shown)
- If `0.9 * B < S <= B`: budget-warning alert is shown, budget-exceeded alert is not
- If `S <= 0.9 * B`: neither budget alert is shown

**Validates: Requirements 15.2, 15.3, 15.4**

---

## Error Handling

### localStorage Unavailability

When `StorageService.isAvailable()` returns false (e.g., storage quota exceeded, private browsing with strict settings, or security policy):

- The app renders normally in-memory for the current session
- A persistent banner is shown at the top of the page: "Storage unavailable — your data will not be saved."
- All write operations are silently skipped (no crashes)

### Invalid Data in localStorage

On app load, if a stored value fails JSON parsing or schema validation:

- The corrupted key is ignored and treated as empty
- The app initializes that module with an empty state
- No error is surfaced to the user (silent recovery)

### Input Validation Errors

All validation errors are displayed inline, adjacent to the offending field. Error messages are descriptive:

- Empty name: "Name is required."
- Non-positive amount: "Amount must be a positive number."
- Missing category: "Please select a category."
- Invalid attendance percentage: "Required attendance must be between 1 and 100."
- Missing due date: "Due date is required."

Errors are cleared when the user corrects the field or resubmits successfully.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** cover specific examples, integration points, and edge cases
- **Property-based tests** verify universal properties across randomly generated inputs

### Unit Tests

Focus areas:

- Initial render: Dashboard is active, dark mode class is present, four tabs exist
- Default values: new subject defaults to 75% required attendance
- Edge cases: 0% attendance when no records exist, placeholder shown when no subjects
- localStorage unavailability: error banner appears when storage is mocked as unavailable
- Empty state: chart empty-state message shown when no expenses exist

### Property-Based Tests

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/TypeScript)

**Configuration**: Each property test runs a minimum of **100 iterations**.

Each property test must include a comment referencing the design property it validates:
```
// Feature: semestrix, Property N: <property_text>
```

Property tests to implement (one test per property):

| Test | Property | Description |
|------|----------|-------------|
| PT-1 | Property 1 | Tab switching shows correct panel |
| PT-2 | Property 2 | Persistence round-trip |
| PT-3 | Property 3 | Expense validation |
| PT-4 | Property 4 | Expense add/delete round-trip |
| PT-5 | Property 5 | Budget persistence and remaining calculation |
| PT-6 | Property 6 | Progress bar ratio |
| PT-7 | Property 7 | Budget exceeded indicator |
| PT-8 | Property 8 | Category breakdown correctness |
| PT-9 | Property 9 | Subject validation |
| PT-10 | Property 10 | Subject add/delete cascade |
| PT-11 | Property 11 | Attendance percentage formula |
| PT-12 | Property 12 | Attendance status classification |
| PT-13 | Property 13 | Skip projection correctness |
| PT-14 | Property 14 | Must-attend projection correctness |
| PT-15 | Property 15 | Deadline validation |
| PT-16 | Property 16 | Deadline add/delete round-trip |
| PT-17 | Property 17 | Deadline sort order |
| PT-18 | Property 18 | Urgency level classification |
| PT-19 | Property 19 | Done toggle round-trip |
| PT-20 | Property 20 | Dashboard remaining budget |
| PT-21 | Property 21 | Dashboard average attendance |
| PT-22 | Property 22 | Dashboard today deadline count |
| PT-23 | Property 23 | Attendance alert correctness |
| PT-24 | Property 24 | Budget alert thresholds |

### Test File Structure

```
tests/
  unit/
    navigation.test.js
    expenseTracker.test.js
    attendanceTracker.test.js
    deadlineBoard.test.js
    dashboard.test.js
    storage.test.js
  property/
    expenseTracker.prop.test.js
    attendanceTracker.prop.test.js
    deadlineBoard.prop.test.js
    dashboard.prop.test.js
```
