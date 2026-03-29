import { useState } from 'react';
import {
  addSubject, deleteSubject, loadSubjects, loadAttendanceRecords,
  markAttendance, getAttendancePct, getStatus, getProjection,
} from '../attendanceTracker.js';

const STATUS_CFG = {
  Safe:    { color: 'var(--green)',  bg: 'var(--green-dim)',  label: 'SAFE' },
  Warning: { color: 'var(--yellow)', bg: 'var(--yellow-dim)', label: 'WARNING' },
  Danger:  { color: 'var(--red)',    bg: 'var(--red-dim)',    label: 'DANGER' },
};

export default function AttendanceTracker({ onDataChange }) {
  const [subjects,    setSubjects]    = useState(() => loadSubjects());
  const [name,        setName]        = useState('');
  const [requiredPct, setRequiredPct] = useState('');
  const [errors,      setErrors]      = useState([]);

  function refresh() { setSubjects(loadSubjects()); onDataChange?.(); }

  function handleSubmit(e) {
    e.preventDefault();
    const pct = requiredPct === '' ? 75 : requiredPct;
    const r = addSubject(name, pct);
    if (r.success) { refresh(); setName(''); setRequiredPct(''); setErrors([]); }
    else setErrors(r.errors);
  }

  function handleDelete(id) { deleteSubject(id); refresh(); }
  function handleMark(id, status) { markAttendance(id, status); refresh(); }

  return (
    <div data-testid="attendance-tracker">
      <h2 className="section-title">Attendance</h2>

      {/* Add subject */}
      <div className="card card-attendance" style={{ marginBottom: '1rem' }}>
        <div className="stat-label" style={{ marginBottom: '0.75rem' }}>Add Subject</div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }} noValidate>
          <input type="text" placeholder="Subject name" value={name} onChange={(e) => setName(e.target.value)} data-testid="subject-name-input" aria-label="Subject name" />
          <input type="number" placeholder="Required attendance % (default 75)" value={requiredPct} onChange={(e) => setRequiredPct(e.target.value)} data-testid="subject-pct-input" aria-label="Required attendance percentage" min="1" max="100" step="1" />
          {errors.length > 0 && (
            <ul style={{ color: 'var(--red)', fontSize: '0.78rem', paddingLeft: '1rem' }} data-testid="subject-errors" role="alert">
              {errors.map((e) => <li key={e} data-testid="subject-error-item">{e}</li>)}
            </ul>
          )}
          <button type="submit" className="btn btn-accent" data-testid="subject-add-btn">+ Add Subject</button>
        </form>
      </div>

      {/* Subject list */}
      {subjects.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', letterSpacing: '0.06em' }} data-testid="subject-empty-state">NO SUBJECTS YET</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }} data-testid="subject-list">
          {subjects.map((subject) => {
            const pct          = getAttendancePct(subject.id);
            const status       = getStatus(subject.id);
            const projection   = getProjection(subject.id);
            const records      = loadAttendanceRecords().filter((r) => r.subjectId === subject.id);
            const presentCount = records.filter((r) => r.status === 'present').length;
            const absentCount  = records.filter((r) => r.status === 'absent').length;
            const sc           = STATUS_CFG[status];

            return (
              <div key={subject.id} className="card card-attendance" data-testid={`subject-item-${subject.id}`}>
                {/* Header row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: '1.125rem', letterSpacing: '-0.01em', marginBottom: '0.2rem' }} data-testid="subject-item-name">{subject.name}</div>
                    <div style={{ fontSize: '0.875rem', color: '#a0a0a0', fontFamily: 'var(--font-body)' }}>Required: {subject.requiredPct}%</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <span className="badge" style={{ background: sc.bg, color: sc.color }} data-testid="attendance-status-badge">{sc.label}</span>
                    <button onClick={() => handleDelete(subject.id)} className="btn-danger" data-testid={`subject-delete-${subject.id}`} aria-label={`Delete ${subject.name}`}>✕</button>
                  </div>
                </div>

                {/* Big percentage + progress */}
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.4rem' }}>
                    <span className="stat-num" style={{ color: sc.color, fontSize: '2.2rem' }} data-testid={`subject-pct-${subject.id}`}>{pct.toFixed(1)}<span style={{ fontSize: '1rem', fontWeight: 400 }}>%</span></span>
                    <div style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.875rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <span><span style={{ color: 'var(--green)', fontWeight: 600 }}>{presentCount}</span><span style={{ color: '#a0a0a0', fontSize: '0.75rem', marginLeft: '0.2rem' }}>present</span></span>
                      <span><span style={{ color: 'var(--red)', fontWeight: 600 }}>{absentCount}</span><span style={{ color: '#a0a0a0', fontSize: '0.75rem', marginLeft: '0.2rem' }}>absent</span></span>
                      <span><span style={{ color: 'var(--text)', fontWeight: 600 }}>{presentCount + absentCount}</span><span style={{ color: '#a0a0a0', fontSize: '0.75rem', marginLeft: '0.2rem' }}>total</span></span>
                    </div>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${Math.min(pct, 100)}%`, background: sc.color }} />
                  </div>
                  {/* Required marker line */}
                  <div style={{ position: 'relative', height: 0 }}>
                    <div style={{ position: 'absolute', left: `${subject.requiredPct}%`, top: -4, width: 1, height: 8, background: 'var(--text-3)', transform: 'translateX(-50%)' }} />
                  </div>
                </div>

                {/* Projection */}
                {projection.canSkip !== undefined && (
                  <div style={{ fontSize: '0.875rem', color: sc.color, background: sc.bg, border: `1px solid ${sc.color}33`, padding: '0.45rem 0.875rem', borderRadius: 6, marginBottom: '0.875rem', fontFamily: 'var(--font-mono)' }} data-testid="attendance-projection">
                    Safety margin: {projection.canSkip} class{projection.canSkip !== 1 ? 'es' : ''}
                  </div>
                )}
                {projection.mustAttend !== undefined && projection.mustAttend > 0 && (
                  <div style={{ fontSize: '0.875rem', color: sc.color, background: sc.bg, border: `1px solid ${sc.color}33`, padding: '0.45rem 0.875rem', borderRadius: 6, marginBottom: '0.875rem', fontFamily: 'var(--font-mono)' }} data-testid="attendance-projection">
                    Must attend {projection.mustAttend} more class{projection.mustAttend !== 1 ? 'es' : ''}
                  </div>
                )}

                {/* Mark buttons */}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => handleMark(subject.id, 'present')}
                    data-testid={`subject-present-${subject.id}`}
                    aria-label={`Mark present for ${subject.name}`}
                    className="btn"
                    style={{ flex: 1, background: 'var(--green-dim)', color: 'var(--green)', border: '1px solid rgba(90,255,160,0.2)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', letterSpacing: '0.06em' }}
                  >
                    PRESENT
                  </button>
                  <button
                    onClick={() => handleMark(subject.id, 'absent')}
                    data-testid={`subject-absent-${subject.id}`}
                    aria-label={`Mark absent for ${subject.name}`}
                    className="btn"
                    style={{ flex: 1, background: 'var(--red-dim)', color: 'var(--red)', border: '1px solid rgba(255,107,107,0.2)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', letterSpacing: '0.06em' }}
                  >
                    ABSENT
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
