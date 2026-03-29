import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import fc from 'fast-check';
import App from '../App.jsx';
import { TABS, init, switchTab } from '../navigation.js';

// ── Unit tests ────────────────────────────────────────────────────

describe('TabNavigator — initial load', () => {
  // Validates: Requirement 1.3
  it('Dashboard tab is active and its panel is visible on initial load', () => {
    render(<App />);

    // Dashboard tab button should have aria-selected="true"
    const dashboardTab = screen.getByTestId('tab-dashboard');
    expect(dashboardTab.getAttribute('aria-selected')).toBe('true');
    expect(dashboardTab.classList.contains('active')).toBe(true);

    // Dashboard panel should be visible (has "active" class)
    const dashboardPanel = screen.getByTestId('panel-dashboard');
    expect(dashboardPanel.classList.contains('active')).toBe(true);

    // All other panels should NOT be active
    for (const tabId of ['expenses', 'attendance', 'deadlines']) {
      const panel = screen.getByTestId(`panel-${tabId}`);
      expect(panel.classList.contains('active')).toBe(false);
    }
  });
});

// ── Unit test: dark mode class on root element ────────────────────

describe('Dark mode — initial load', () => {
  // Validates: Requirement 3.1
  it('root element has the "dark" class on initial load', () => {
    const { container } = render(<App />);
    // The outermost div rendered by App has className="dark ..."
    const root = container.firstChild;
    expect(root.classList.contains('dark')).toBe(true);
  });
});

describe('TabNavigator — navigation.js helpers', () => {
  it('init() returns dashboard as the active tab', () => {
    const state = init();
    expect(state.activeTab).toBe('dashboard');
    expect(state.visiblePanel).toBe('dashboard');
    expect(state.hiddenPanels).not.toContain('dashboard');
  });

  it('switchTab() throws for an unknown tab name', () => {
    expect(() => switchTab('unknown')).toThrow();
  });
});

// ── Property test PT-1 ────────────────────────────────────────────

describe('PT-1: Tab switching shows correct panel', () => {
  // Feature: semestrix, Property 1: Tab switching shows correct panel
  // Validates: Requirements 1.2, 1.4

  it('for any tab name, switching to it shows only that panel', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...TABS),
        (tabName) => {
          const { unmount } = render(<App />);

          // Click the target tab
          const tabButton = screen.getByTestId(`tab-${tabName}`);
          fireEvent.click(tabButton);

          // The clicked tab button must be marked active
          expect(tabButton.getAttribute('aria-selected')).toBe('true');
          expect(tabButton.classList.contains('active')).toBe(true);

          // Only the target panel must be visible; all others hidden
          for (const t of TABS) {
            const panel = screen.getByTestId(`panel-${t}`);
            if (t === tabName) {
              expect(panel.classList.contains('active')).toBe(true);
            } else {
              expect(panel.classList.contains('active')).toBe(false);
            }
          }

          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Manual smoke test note (Task 9.4) ─────────────────────────────
//
// To manually verify the app:
// 1. Run `npm run dev` and open the app in a browser (or open index.html via a local server)
// 2. Dashboard tab: verify summary widgets show "No budget set", "No subjects", "0" due today
// 3. Expenses tab: add a few expenses with different categories, set a budget — verify chart updates
//    and the Dashboard budget widget updates when switching back to Dashboard
// 4. Attendance tab: add subjects, mark present/absent — verify percentages and status badges update
//    and the Dashboard average attendance widget updates when switching back
// 5. Deadlines tab: add deadlines with today's date and future dates — verify urgency colors
//    and the Dashboard "Due Today" count updates when switching back
// 6. Reload the page — verify all data persists (expenses, subjects, attendance, deadlines)
// 7. Open in a private/incognito window with strict storage settings — verify the red
//    "Storage unavailable" banner appears at the top
