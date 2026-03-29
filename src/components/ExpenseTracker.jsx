import { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import {
  addExpense, deleteExpense, loadExpenses, loadBudget,
  setBudget, getTotalSpent, getRemainingBudget, getCategoryBreakdown, CATEGORIES,
} from '../expenseTracker.js';

const CAT_COLOR = {
  Food: '#ff9f5a',
  Transport: '#7eb3ff',
  'Academic Expenses': '#c8f25a',
  Other: '#b088ff',
};
const CAT_ICON = { Food: '🍔', Transport: '🚌', 'Academic Expenses': '📚', Other: '📦' };

function Row({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
      <div style={{ fontSize: '0.68rem', color: 'var(--text-3)', fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{label}</div>
      {children}
    </div>
  );
}

export default function ExpenseTracker({ onDataChange }) {
  const [expenses,    setExpenses]    = useState(() => loadExpenses());
  const [budget,      setBudgetState] = useState(() => loadBudget());
  const [name,        setName]        = useState('');
  const [amount,      setAmount]      = useState('');
  const [category,    setCategory]    = useState('');
  const [errors,      setErrors]      = useState([]);
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetError, setBudgetError] = useState('');

  function refresh() { setExpenses(loadExpenses()); setBudgetState(loadBudget()); onDataChange?.(); }

  function handleSubmit(e) {
    e.preventDefault();
    const r = addExpense(name, amount, category);
    if (r.success) { refresh(); setName(''); setAmount(''); setCategory(''); setErrors([]); }
    else setErrors(r.errors);
  }

  function handleDelete(id) { deleteExpense(id); refresh(); }

  function handleSetBudget(e) {
    e.preventDefault();
    const r = setBudget(budgetInput);
    if (r.success) { refresh(); setBudgetInput(''); setBudgetError(''); }
    else setBudgetError(r.errors[0]);
  }

  const totalSpent = getTotalSpent();
  const remaining  = getRemainingBudget();
  const exceeded   = budget !== null && totalSpent > budget;
  const fillRatio  = budget !== null && budget > 0 ? Math.min(totalSpent / budget, 1) : 0;
  const breakdown  = getCategoryBreakdown();
  const chartData  = CATEGORIES.map((c) => ({ name: c, value: breakdown[c] })).filter((d) => d.value > 0);

  return (
    <div data-testid="expense-tracker">
      <h2 className="section-title">Expenses</h2>

      {/* Budget card */}
      <div className="card card-expenses" style={{ marginBottom: '1rem' }} data-testid="budget-section">
        <div className="stat-label">Monthly Budget</div>
        <form onSubmit={handleSetBudget} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.875rem' }} noValidate>
          <input type="number" placeholder="Set budget (₹)" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} data-testid="budget-input" aria-label="Monthly budget" min="0" step="any" style={{ flex: 1 }} />
          <button type="submit" className="btn btn-accent" style={{ minWidth: 72 }} data-testid="budget-set-btn">Set</button>
        </form>
        {budgetError && <p style={{ color: 'var(--red)', fontSize: '0.78rem', marginBottom: '0.5rem' }} data-testid="budget-error">{budgetError}</p>}

        {budget !== null && (
          <div data-testid="budget-display">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div>
                <div className="stat-label">Spent</div>
                <div className="stat-num" style={{ fontSize: '1.4rem', color: exceeded ? 'var(--red)' : 'var(--text)' }} data-testid="total-spent">₹{totalSpent.toFixed(2)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="stat-label">Remaining</div>
                <div className="stat-num" style={{ fontSize: '1.4rem', color: exceeded ? 'var(--red)' : 'var(--accent)' }} data-testid="remaining-budget">₹{remaining.toFixed(2)}</div>
              </div>
            </div>
            <div className="progress-track" data-testid="budget-progress-bar-container" role="progressbar" aria-valuenow={Math.round(fillRatio * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className={`progress-fill${exceeded ? ' red' : ' orange'}`} style={{ width: `${fillRatio * 100}%` }} data-testid="budget-progress-bar" data-fill-ratio={fillRatio} />
            </div>
            {exceeded && <p style={{ color: 'var(--red)', fontSize: '0.72rem', marginTop: '0.4rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.06em' }} data-testid="budget-exceeded-indicator">BUDGET EXCEEDED</p>}
          </div>
        )}
      </div>

      {/* Add expense */}
      <div className="card card-expenses" style={{ marginBottom: '1rem' }}>
        <div className="stat-label" style={{ marginBottom: '0.75rem' }}>Add Expense</div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }} noValidate>
          <input type="text" placeholder="Expense name" value={name} onChange={(e) => setName(e.target.value)} data-testid="expense-name-input" aria-label="Expense name" />
          <input type="number" placeholder="Amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="expense-amount-input" aria-label="Amount" min="0" step="any" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} data-testid="expense-category-select" aria-label="Category">
            <option value="">Select category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CAT_ICON[c]} {c}</option>)}
          </select>
          {errors.length > 0 && (
            <ul style={{ color: 'var(--red)', fontSize: '0.78rem', paddingLeft: '1rem' }} data-testid="expense-errors" role="alert">
              {errors.map((e) => <li key={e} data-testid="expense-error-item">{e}</li>)}
            </ul>
          )}
          <button type="submit" className="btn btn-accent" data-testid="expense-add-btn">+ Add Expense</button>
        </form>
      </div>

      {/* List */}
      {expenses.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', letterSpacing: '0.06em' }} data-testid="expense-empty-state">NO EXPENSES YET</div>
      ) : (
        <div style={{ marginBottom: '1rem' }}>
          <div className="stat-label" style={{ marginBottom: '0.625rem' }}>Transactions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }} data-testid="expense-list">
            {expenses.map((exp) => (
              <div key={exp.id} className="card" style={{ padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderLeft: `2px solid ${CAT_COLOR[exp.category] ?? 'var(--border)'}` }} data-testid={`expense-item-${exp.id}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', minWidth: 0 }}>
                  <span style={{ fontSize: '1.1rem' }}>{CAT_ICON[exp.category] ?? '📦'}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '1rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} data-testid="expense-item-name">{exp.name}</div>
                    <div style={{ fontSize: '0.875rem', color: '#a0a0a0', fontFamily: 'var(--font-body)', marginTop: '0.1rem' }}>{exp.category}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 500, color: CAT_COLOR[exp.category] ?? 'var(--text)', fontSize: '1rem' }}>₹{exp.amount.toFixed(2)}</span>
                  <button onClick={() => handleDelete(exp.id)} className="btn-danger" data-testid={`expense-delete-${exp.id}`} aria-label={`Delete ${exp.name}`}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="card card-expenses" data-testid="category-chart-section">
        <div style={{ fontSize: '13px', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#a0a0a0', marginBottom: '0.75rem', fontFamily: 'var(--font-body)' }}>Breakdown</div>
        {chartData.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '1.5rem 0', color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', letterSpacing: '0.06em' }} data-testid="chart-empty-state">NO DATA</div>
        ) : (
          <div data-testid="category-chart" style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} cx="50%" cy="50%" innerRadius={50} outerRadius={85} dataKey="value" paddingAngle={3}>
                  {chartData.map((entry) => <Cell key={entry.name} fill={CAT_COLOR[entry.name] ?? '#555'} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }} formatter={(v) => [`₹${v.toFixed(2)}`, '']} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: '0.75rem', fontFamily: 'var(--font-body)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
