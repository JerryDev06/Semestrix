/**
 * TabNavigator — manages tab switching logic for Semestrix.
 *
 * In the React app, the actual DOM updates are driven by React state in App.jsx.
 * This module provides the canonical tab list and pure helper functions that
 * App.jsx (and tests) can import without coupling to the DOM.
 */

export const TABS = ['dashboard', 'expenses', 'attendance', 'deadlines'];

/**
 * Returns the tab that should be active on initial load.
 * @returns {string}
 */
export function getDefaultTab() {
  return 'dashboard';
}

/**
 * Given a tab name, returns which panels should be visible/hidden.
 * @param {string} tabName - one of the TABS values
 * @returns {{ activeTab: string, visiblePanel: string, hiddenPanels: string[] }}
 */
export function switchTab(tabName) {
  if (!TABS.includes(tabName)) {
    throw new Error(`Unknown tab: "${tabName}". Valid tabs: ${TABS.join(', ')}`);
  }
  return {
    activeTab: tabName,
    visiblePanel: tabName,
    hiddenPanels: TABS.filter((t) => t !== tabName),
  };
}

/**
 * Returns the initial navigator state (Dashboard active).
 * @returns {{ activeTab: string, visiblePanel: string, hiddenPanels: string[] }}
 */
export function init() {
  return switchTab(getDefaultTab());
}
