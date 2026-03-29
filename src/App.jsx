import { useState, useCallback } from 'react';
import StorageService from './storage.js';
import { getDefaultTab } from './navigation.js';
import Dashboard from './components/Dashboard.jsx';
import ExpenseTracker from './components/ExpenseTracker.jsx';
import AttendanceTracker from './components/AttendanceTracker.jsx';
import DeadlineBoard from './components/DeadlineBoard.jsx';

const TABS = [
  { id: 'dashboard',  label: 'Dashboard',  icon: '◈' },
  { id: 'expenses',   label: 'Expenses',   icon: '◎' },
  { id: 'attendance', label: 'Attendance', icon: '◉' },
  { id: 'deadlines',  label: 'Deadlines',  icon: '◷' },
];

/* Custom SVG logo mark */
function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 34 34" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="5" y="5" width="11" height="11" rx="2" fill="#c8f25a" />
      <rect x="18" y="5" width="11" height="11" rx="2" fill="#c8f25a" opacity="0.5" />
      <rect x="5" y="18" width="11" height="11" rx="2" fill="#c8f25a" opacity="0.5" />
      <rect x="18" y="18" width="11" height="11" rx="2" fill="#7eb3ff" />
    </svg>
  );
}

export default function App() {
  const [activeTab,  setActiveTab]  = useState(getDefaultTab());
  const [refreshKey, setRefreshKey] = useState(0);
  const storageAvailable = StorageService.isAvailable();

  const handleDataChange = useCallback(() => setRefreshKey((k) => k + 1), []);

  return (
    <div className="dark" style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' }}>
      {!storageAvailable && (
        <div className="storage-banner" role="alert" data-testid="storage-banner">
          ⚠ STORAGE UNAVAILABLE — DATA WILL NOT BE SAVED
        </div>
      )}

      {/* Header */}
      <header className="app-header">
        <LogoMark />
        <div>
          <div className="wordmark">Semestri<span>x</span></div>
          <div className="tagline">College Survival Dashboard</div>
        </div>
      </header>

      {/* Tabs */}
      <nav className="tab-bar" role="tablist" aria-label="Main navigation">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            className={`tab-btn${activeTab === tab.id ? ' active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            data-testid={`tab-${tab.id}`}
          >
            <span style={{ fontSize: '0.9rem' }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Panels */}
      <main>
        {[
          { id: 'dashboard',  C: Dashboard,        p: { refreshKey } },
          { id: 'expenses',   C: ExpenseTracker,   p: { onDataChange: handleDataChange } },
          { id: 'attendance', C: AttendanceTracker, p: { onDataChange: handleDataChange } },
          { id: 'deadlines',  C: DeadlineBoard,    p: { onDataChange: handleDataChange } },
        ].map(({ id, C, p }) => (
          <section
            key={id}
            id={`panel-${id}`}
            role="tabpanel"
            aria-labelledby={`tab-${id}`}
            className={`module-panel${activeTab === id ? ' active' : ''}`}
            data-testid={`panel-${id}`}
          >
            <C {...p} />
          </section>
        ))}
      </main>
    </div>
  );
}
