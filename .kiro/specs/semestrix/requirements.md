# Requirements Document

## Introduction

Semestrix is a single-page web application for college students that consolidates expense tracking, attendance tracking, and deadline management into one dashboard. All data is persisted in the browser's localStorage with no backend or login required. The app uses a dark theme by default and is fully mobile responsive.

## Glossary

- **App**: The Semestrix single-page web application
- **Expense**: A record of money spent, consisting of a name, amount, and category
- **Category**: One of four expense classifications: Food, Transport, Recharge, or Other
- **Monthly_Budget**: A user-defined spending limit for the current month
- **Subject**: An academic course tracked for attendance purposes
- **Required_Attendance**: The minimum attendance percentage a student must maintain for a subject (default 75%)
- **Attendance_Status**: A classification of a subject's attendance health — Safe, Warning, or Danger
- **Deadline**: A task record consisting of a task name, subject name, and due date
- **Urgency_Level**: A color-coded classification of a deadline — Red (due today), Yellow (due within 7 days), Green (due later)
- **Dashboard**: The summary view aggregating data from all three modules
- **localStorage**: The browser-native key-value storage used for all data persistence

---

## Requirements

### Requirement 1: Tab-Based Navigation

**User Story:** As a college student, I want to navigate between modules using tabs, so that I can quickly switch between Dashboard, Expenses, Attendance, and Deadlines.

#### Acceptance Criteria

1. THE App SHALL display four navigation tabs: Dashboard, Expenses, Attendance, and Deadlines.
2. WHEN a user selects a tab, THE App SHALL render the corresponding module view without a full page reload.
3. THE App SHALL display the Dashboard tab as the active view on initial load.
4. WHILE a tab is active, THE App SHALL visually distinguish it from inactive tabs.

---

### Requirement 2: Data Persistence

**User Story:** As a college student, I want my data to be saved automatically, so that I don't lose my expenses, attendance records, or deadlines when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN the user adds, updates, or deletes any record, THE App SHALL persist the change to localStorage immediately.
2. WHEN the App loads, THE App SHALL restore all previously saved expenses, subjects, attendance records, and deadlines from localStorage.
3. IF localStorage is unavailable, THEN THE App SHALL display an error message informing the user that data cannot be saved.

---

### Requirement 3: Dark Mode

**User Story:** As a college student, I want the app to use a dark theme by default, so that it is comfortable to use at night.

#### Acceptance Criteria

1. THE App SHALL render in dark mode on initial load without requiring any user action.
2. THE App SHALL apply the dark theme consistently across all four module views.

---

### Requirement 4: Mobile Responsiveness

**User Story:** As a college student, I want the app to work well on my phone, so that I can update my data on the go.

#### Acceptance Criteria

1. THE App SHALL render all views correctly on screen widths from 320px to 1920px.
2. THE App SHALL stack layout elements vertically on screen widths below 768px.
3. THE App SHALL ensure all interactive controls (buttons, inputs, tabs) have a minimum touch target size of 44x44px on mobile viewports.

---

### Requirement 5: Expense Tracker — Adding and Deleting Expenses

**User Story:** As a college student, I want to add and delete expenses, so that I can keep a record of what I'm spending money on.

#### Acceptance Criteria

1. THE Expense_Tracker SHALL provide input fields for expense name, amount, and category.
2. WHEN the user submits a new expense, THE Expense_Tracker SHALL require a non-empty name, a positive numeric amount, and a selected category before saving.
3. IF the user submits an expense with a missing or invalid field, THEN THE Expense_Tracker SHALL display a descriptive validation error and SHALL NOT save the record.
4. WHEN a valid expense is submitted, THE Expense_Tracker SHALL add it to the expense list and persist it to localStorage.
5. WHEN the user deletes an expense, THE Expense_Tracker SHALL remove it from the list and update localStorage.

---

### Requirement 6: Expense Tracker — Monthly Budget

**User Story:** As a college student, I want to set a monthly budget, so that I can track how much I have left to spend.

#### Acceptance Criteria

1. THE Expense_Tracker SHALL provide an input field for the user to set a Monthly_Budget as a positive numeric value.
2. WHEN the Monthly_Budget is set, THE Expense_Tracker SHALL persist it to localStorage.
3. THE Expense_Tracker SHALL display the total amount spent and the remaining budget (Monthly_Budget minus total spent).
4. THE Expense_Tracker SHALL display a progress bar representing the ratio of total spent to Monthly_Budget.
5. WHILE total spent exceeds the Monthly_Budget, THE Expense_Tracker SHALL visually indicate that the budget has been exceeded.

---

### Requirement 7: Expense Tracker — Category Breakdown Chart

**User Story:** As a college student, I want to see a breakdown of my spending by category, so that I know where my money is going.

#### Acceptance Criteria

1. THE Expense_Tracker SHALL display a pie or donut chart showing the proportion of total spending per Category.
2. WHEN expenses are added or deleted, THE Expense_Tracker SHALL update the chart to reflect the current data.
3. WHILE no expenses have been recorded, THE Expense_Tracker SHALL display an empty state message in place of the chart.

---

### Requirement 8: Attendance Tracker — Managing Subjects

**User Story:** As a college student, I want to add and delete subjects, so that I can track attendance for each of my courses.

#### Acceptance Criteria

1. THE Attendance_Tracker SHALL provide input fields for subject name and Required_Attendance percentage.
2. WHEN a new subject is added, THE Attendance_Tracker SHALL default the Required_Attendance to 75% if no value is provided.
3. IF the user submits a subject with an empty name or an invalid attendance percentage (outside 1–100), THEN THE Attendance_Tracker SHALL display a validation error and SHALL NOT save the record.
4. WHEN a valid subject is submitted, THE Attendance_Tracker SHALL add it to the subject list and persist it to localStorage.
5. WHEN the user deletes a subject, THE Attendance_Tracker SHALL remove the subject and all its attendance records from localStorage.

---

### Requirement 9: Attendance Tracker — Marking Attendance

**User Story:** As a college student, I want to mark myself present or absent for each subject, so that the app can calculate my attendance percentage.

#### Acceptance Criteria

1. THE Attendance_Tracker SHALL display a present and an absent button for each subject.
2. WHEN the user marks present or absent for a subject, THE Attendance_Tracker SHALL record the entry and persist it to localStorage.
3. THE Attendance_Tracker SHALL calculate the current attendance percentage for each subject as: (total present classes / total classes held) × 100.
4. WHILE a subject has no attendance records, THE Attendance_Tracker SHALL display 0% attendance.

---

### Requirement 10: Attendance Tracker — Status and Projections

**User Story:** As a college student, I want to see my attendance status and how many classes I can skip or must attend, so that I can plan accordingly.

#### Acceptance Criteria

1. THE Attendance_Tracker SHALL display an Attendance_Status for each subject: Safe (at or above Required_Attendance), Warning (within 5 percentage points below Required_Attendance), or Danger (more than 5 percentage points below Required_Attendance).
2. WHEN a subject's attendance is at or above the Required_Attendance, THE Attendance_Tracker SHALL display the number of consecutive classes the student can skip while remaining at or above the Required_Attendance.
3. WHEN a subject's attendance is below the Required_Attendance, THE Attendance_Tracker SHALL display the number of consecutive classes the student must attend to reach the Required_Attendance.
4. THE Attendance_Tracker SHALL recalculate status and projections immediately after each attendance entry is recorded.

---

### Requirement 11: Deadline Board — Adding and Deleting Deadlines

**User Story:** As a college student, I want to add and delete deadlines, so that I can track upcoming tasks and assignments.

#### Acceptance Criteria

1. THE Deadline_Board SHALL provide input fields for task name, subject name, and due date.
2. IF the user submits a deadline with a missing task name or missing due date, THEN THE Deadline_Board SHALL display a validation error and SHALL NOT save the record.
3. WHEN a valid deadline is submitted, THE Deadline_Board SHALL add it to the deadline list and persist it to localStorage.
4. WHEN the user deletes a deadline, THE Deadline_Board SHALL remove it from the list and update localStorage.

---

### Requirement 12: Deadline Board — Urgency Sorting and Color Coding

**User Story:** As a college student, I want deadlines sorted by urgency and color coded, so that I can immediately see what needs attention first.

#### Acceptance Criteria

1. THE Deadline_Board SHALL sort deadlines in ascending order by due date, with the most urgent deadlines appearing first.
2. THE Deadline_Board SHALL apply a Red color indicator to deadlines due on the current calendar date.
3. THE Deadline_Board SHALL apply a Yellow color indicator to deadlines due within 7 calendar days from the current date (excluding today).
4. THE Deadline_Board SHALL apply a Green color indicator to deadlines due more than 7 calendar days from the current date.
5. WHEN the current date changes, THE Deadline_Board SHALL update all Urgency_Level indicators to reflect the new date.

---

### Requirement 13: Deadline Board — Marking as Done

**User Story:** As a college student, I want to mark deadlines as done, so that I can track what I've completed.

#### Acceptance Criteria

1. THE Deadline_Board SHALL provide a control to mark each deadline as done.
2. WHEN a deadline is marked as done, THE Deadline_Board SHALL apply a strikethrough style to the task name and persist the done state to localStorage.
3. WHEN a deadline marked as done is toggled again, THE Deadline_Board SHALL restore the task name to its normal style and update localStorage.

---

### Requirement 14: Dashboard — Summary View

**User Story:** As a college student, I want a summary dashboard, so that I can see the most important information from all modules at a glance.

#### Acceptance Criteria

1. THE Dashboard SHALL display the remaining Monthly_Budget (Monthly_Budget minus total expenses).
2. THE Dashboard SHALL display the average attendance percentage across all tracked subjects.
3. THE Dashboard SHALL display the count of deadlines due on the current calendar date.
4. WHEN data in any module changes, THE Dashboard SHALL reflect the updated values without requiring a page reload.
5. WHILE no subjects have been added, THE Dashboard SHALL display a placeholder value for average attendance.

---

### Requirement 15: Dashboard — Alerts

**User Story:** As a college student, I want to see alerts on the dashboard, so that I'm notified when my attendance or budget needs attention.

#### Acceptance Criteria

1. WHEN any subject's attendance falls below its Required_Attendance, THE Dashboard SHALL display an alert identifying the subject and its current attendance percentage.
2. WHEN total expenses exceed 90% of the Monthly_Budget, THE Dashboard SHALL display an alert indicating the budget is nearly exhausted.
3. WHEN total expenses exceed the Monthly_Budget, THE Dashboard SHALL display an alert indicating the budget has been exceeded.
4. WHILE no alert conditions are active, THE Dashboard SHALL not display any alert banners.
