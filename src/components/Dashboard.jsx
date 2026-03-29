import { getRemainingBudget, getAverageAttendance, getTodayDeadlineCount, getAlerts } from '../dashboard.js';
import { loadBudget } from '../expenseTracker.js';

const ALERT_CFG = {
  'deadline-overdue': { color: 'var(--red)',    bg: 'var(--red-dim)',    dot: '●' },
  'deadline-today':   { color: 'var(--red)',    bg: 'var(--red-dim)',    dot: '●' },
  attendance:         { color: 'var(--yellow)', bg: 'var(--yellow-dim)', dot: '●' },
  'budget-warning':   { color: 'var(--orange)', bg: 'var(--orange-dim)', dot: '●' },
  'budget-exceeded':  { color: 'var(--red)',    bg: 'var(--red-dim)',    dot: '●' },
};

function StatCard({ label, value, sub, color, accent, testId }) {
  return (
    <div
      className="card card-neutral"
      style={{ flex: 1, minWidth: 180 }}
      data-testid={testId}
    >
      <div className="stat-label">{label}</div>
      <div className="stat-num" style={{ color }}>{value}</div>
      {sub && (
        <div style={{ fontSize: '0.72rem', color: 'var(--text-3)', marginTop: '0.5rem', fontFamily: 'var(--font-mono)' }}>
          {sub}
        </div>
      )}
      {accent && (
        <div style={{ marginTop: '0.875rem' }}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: accent, background: color }} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ refreshKey: _r }) {
  const remaining  = getRemainingBudget();
  const budget     = loadBudget();
  const avgAtt     = getAverageAttendance();
  const todayCount = getTodayDeadlineCount();
  const alerts     = getAlerts();

  const budgetColor = remaining === null ? 'var(--text-3)' : remaining < 0 ? 'var(--red)' : 'var(--accent)';
  const attColor    = avgAtt === null ? 'var(--text-3)' : avgAtt < 75 ? 'var(--red)' : avgAtt < 85 ? 'var(--yellow)' : 'var(--green)';
  const deadColor   = todayCount > 0 ? 'var(--red)' : 'var(--text-2)';

  return (
    <div data-testid="dashboard">
      <h2 className="section-title">Overview</h2>

      {/* Stat row */}
      <div style={{ display: 'flex', gap: '0.875rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
        <StatCard
          label="Remaining Budget"
          value={remaining === null ? '—' : `₹${remaining.toFixed(0)}`}
          sub={remaining === null ? 'no budget set' : remaining < 0 ? 'over budget' : `of ₹${budget.toFixed(0)} total`}
          color={budgetColor}
          testId="dashboard-budget-widget"
        />
        <StatCard
          label="Avg Attendance"
          value={avgAtt === null ? '—' : `${avgAtt.toFixed(1)}%`}
          sub={avgAtt === null ? 'no subjects' : avgAtt < 75 ? 'below minimum' : 'on track'}
          color={attColor}
          accent={avgAtt !== null ? `${Math.min(avgAtt, 100)}%` : undefined}
          testId="dashboard-attendance-widget"
        />
        <StatCard
          label="Due Today"
          value={String(todayCount)}
          sub={todayCount === 0 ? 'all clear' : `task${todayCount > 1 ? 's' : ''} pending`}
          color={deadColor}
          testId="dashboard-deadlines-widget"
        />
      </div>

      {/* Alerts */}
      {alerts.length > 0 ? (
        <div>
          <div className="stat-label" style={{ marginBottom: '0.75rem' }}>Alerts</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }} data-testid="dashboard-alerts">
            {alerts.map((alert, i) => {
              const cfg = ALERT_CFG[alert.type] ?? ALERT_CFG.attendance;
              return (
                <div
                  key={i}
                  className="alert-row"
                  style={{ background: cfg.bg, color: 'var(--text)' }}
                  role="alert"
                  data-testid={`alert-${alert.type}${alert.subjectId ? `-${alert.subjectId}` : ''}`}
                >
                  <span style={{ color: cfg.color, fontSize: '0.6rem', marginTop: '0.2rem', flexShrink: 0 }}>{cfg.dot}</span>
                  <span style={{ fontSize: '0.82rem' }}>{alert.message}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '2.5rem 0', color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', letterSpacing: '0.06em' }}>
          NO ACTIVE ALERTS
        </div>
      )}
    </div>
  );
}
