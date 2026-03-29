import { useState } from 'react';
import {
  addDeadline,
  deleteDeadline,
  toggleDone,
  getSortedDeadlines,
  getUrgencyLevel,
  getTodayString,
} from '../deadlineBoard.js';

const U = {
  Red: {
    border: 'var(--red)',
    bg: 'var(--red-dim)',
    badge: 'rgba(255,107,107,0.18)',
    color: 'var(--red)',
  },
  Yellow: {
    border: 'var(--yellow)',
    bg: 'var(--yellow-dim)',
    badge: 'rgba(255,209,102,0.18)',
    color: 'var(--yellow)',
  },
  Green: {
    border: 'var(--green)',
    bg: 'var(--green-dim)',
    badge: 'rgba(90,255,160,0.18)',
    color: 'var(--green)',
  },
};

function urgencyLabel(urgency, dueDate) {
  if (urgency !== 'Red') return urgency.toUpperCase();
  return dueDate < getTodayString() ? 'OVERDUE' : 'TODAY';
}

export default function DeadlineBoard({ onDataChange }) {
  const [deadlines,   setDeadlines]   = useState(() => getSortedDeadlines());
  const [taskName,    setTaskName]    = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [dueDate,     setDueDate]     = useState('');
  const [errors,      setErrors]      = useState([]);

  function refresh() {
    setDeadlines(getSortedDeadlines());
    onDataChange?.();
  }

  function handleSubmit(e) {
    e.preventDefault();
    const r = addDeadline(taskName, subjectName, dueDate);
    if (r.success) {
      refresh();
      setTaskName('');
      setSubjectName('');
      setDueDate('');
      setErrors([]);
    } else {
      setErrors(r.errors);
    }
  }

  function handleDelete(id) {
    deleteDeadline(id);
    refresh();
  }

  function handleToggle(id) {
    toggleDone(id);
    refresh();
  }

  return (
    <div data-testid="deadline-board">
      <h2 className="section-title">Deadlines</h2>

      {/* Add form */}
      <div className="card card-deadlines" style={{ marginBottom: '1rem' }}>
        <div className="stat-label" style={{ marginBottom: '0.75rem' }}>Add Deadline</div>
        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
          noValidate
        >
          <input
            type="text"
            placeholder="Task name"
            value={taskName}
            onChange={(e) => setTaskName(e.target.value)}
            data-testid="deadline-task-input"
            aria-label="Task name"
          />
          <input
            type="text"
            placeholder="Subject (optional)"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            data-testid="deadline-subject-input"
            aria-label="Subject name"
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            data-testid="deadline-date-input"
            aria-label="Due date"
          />
          {errors.length > 0 && (
            <ul
              style={{ color: 'var(--red)', fontSize: '0.78rem', paddingLeft: '1rem' }}
              data-testid="deadline-errors"
              role="alert"
            >
              {errors.map((err) => (
                <li key={err} data-testid="deadline-error-item">{err}</li>
              ))}
            </ul>
          )}
          <button type="submit" className="btn btn-accent" data-testid="deadline-add-btn">
            + Add Deadline
          </button>
        </form>
      </div>

      {/* List */}
      {deadlines.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '2rem 0',
            color: 'var(--text-3)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.78rem',
            letterSpacing: '0.06em',
          }}
          data-testid="deadline-empty-state"
        >
          NO DEADLINES YET
        </div>
      ) : (
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
          data-testid="deadline-list"
        >
          {deadlines.map((deadline) => {
            const urgency = getUrgencyLevel(deadline.dueDate);
            const us = U[urgency];
            return (
              <div
                key={deadline.id}
                data-testid={'deadline-item-' + deadline.id}
                style={{
                  background: deadline.done ? 'var(--surface)' : us.bg,
                  border: '1px solid ' + (deadline.done ? 'var(--border)' : us.border),
                  borderLeft: '2px solid ' + (deadline.done ? 'var(--text-3)' : us.border),
                  borderRadius: 'var(--radius)',
                  padding: '0.875rem 1rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  opacity: deadline.done ? 0.5 : 1,
                  transition: 'all 0.18s',
                }}
              >
                {/* Left: content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: '1rem',
                      marginBottom: '0.25rem',
                      textDecoration: deadline.done ? 'line-through' : 'none',
                      color: deadline.done ? 'var(--text-3)' : 'var(--text)',
                      fontFamily: 'var(--font-head)',
                      letterSpacing: '-0.01em',
                    }}
                    data-testid={'deadline-task-name-' + deadline.id}
                  >
                    {deadline.taskName}
                  </div>
                  {deadline.subjectName && (
                    <div
                      style={{
                        fontSize: '0.875rem',
                        color: '#a0a0a0',
                        marginBottom: '0.3rem',
                        fontFamily: 'var(--font-body)',
                      }}
                    >
                      {deadline.subjectName}
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.875rem',
                        color: '#a0a0a0',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      {deadline.dueDate}
                    </span>
                    <span
                      data-testid={'deadline-urgency-' + deadline.id}
                      className="badge"
                      style={{ background: us.badge, color: us.color }}
                    >
                      {urgencyLabel(urgency, deadline.dueDate)}
                    </span>
                  </div>
                </div>

                {/* Right: actions */}
                <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0, alignItems: 'center' }}>
                  <button
                    onClick={() => handleToggle(deadline.id)}
                    data-testid={'deadline-toggle-' + deadline.id}
                    aria-label={deadline.done ? 'Undo ' + deadline.taskName : 'Mark ' + deadline.taskName + ' as done'}
                    className="btn"
                    style={{
                      padding: '0.3rem 0.75rem',
                      minHeight: 'unset',
                      fontSize: '0.72rem',
                      fontFamily: 'var(--font-mono)',
                      letterSpacing: '0.06em',
                      fontWeight: deadline.done ? 700 : 600,
                      background: deadline.done ? 'var(--surface-2)' : 'var(--green-dim)',
                      color: deadline.done ? 'var(--text-3)' : 'var(--green)',
                      border: '1px solid ' + (deadline.done ? 'rgba(255,255,255,0.3)' : 'rgba(90,255,160,0.2)'),
                    }}
                  >
                    {deadline.done ? 'UNDO' : 'DONE'}
                  </button>
                  <button
                    onClick={() => handleDelete(deadline.id)}
                    className="btn-danger"
                    data-testid={'deadline-delete-' + deadline.id}
                    aria-label={'Delete ' + deadline.taskName}
                  >
                    ✕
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
