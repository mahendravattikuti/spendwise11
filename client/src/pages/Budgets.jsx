import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { createBudget, deleteBudget, getBudgetProgress, updateBudget } from '../api/budgetApi';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatINR } from '../utils/format';

const categories = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Healthcare', 'Education', 'Investment', 'Other'];
const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(2026, index, 1)));

export default function Budgets() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ category: 'Food', monthlyLimit: '', month: now.getMonth() + 1, year: now.getFullYear() });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const response = await getBudgetProgress(year, month);
      if (request === requestId.current) setBudgets(response.data);
    } catch (requestError) {
      if (request === requestId.current) setError(requestError.message || 'Unable to load budgets.');
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    load();
    return () => { requestId.current += 1; };
  }, [load]);

  useEffect(() => {
    if (!show || saving) return undefined;
    const handleKeyDown = event => {
      if (event.key === 'Escape') setShow(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [show, saving]);

  const openNew = () => {
    setEditing(null);
    setForm({ category: 'Food', monthlyLimit: '', month, year });
    setFormError('');
    setShow(true);
  };

  const openEdit = budget => {
    setEditing(budget._id);
    setForm({ category: budget.category, monthlyLimit: budget.monthlyLimit, month: budget.month, year: budget.year });
    setFormError('');
    setShow(true);
  };

  const submit = async event => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = { ...form, monthlyLimit: Number(form.monthlyLimit), month: Number(form.month), year: Number(form.year) };
      if (editing) await updateBudget(editing, payload);
      else await createBudget(payload);
      setShow(false);
      setEditing(null);
      if (payload.year !== year || payload.month !== month) {
        setYear(payload.year);
        setMonth(payload.month);
      } else {
        await load();
      }
    } catch (requestError) {
      setFormError(requestError.message || 'Unable to save this budget.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    setError('');
    try {
      await deleteBudget(deleteTarget._id);
      setDeleteTarget(null);
      await load();
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete this budget.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <div className="page-heading"><div><p className="eyebrow">MONTHLY PLANNING</p><h1>Budgets</h1></div><button className="primary-button" onClick={openNew}><Plus size={16}/>Add budget</button></div>
      {error && <div className="error-state" role="alert">{error}</div>}
      {show && <div className="modal-backdrop" onMouseDown={event => {
        if (event.target === event.currentTarget && !saving) setShow(false);
      }}>
        <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="budget-form-title">
          <div className="modal-heading"><h2 id="budget-form-title">{editing ? 'Edit budget' : 'Create budget'}</h2><button type="button" className="icon-button" onClick={() => setShow(false)} aria-label="Close form" disabled={saving}>×</button></div>
          {formError && <p className="form-feedback error" role="alert">{formError}</p>}
          <div className="form-grid">
            <label>Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
            <label>Monthly limit<input required type="number" min="1" step="0.01" value={form.monthlyLimit} onChange={event => setForm({ ...form, monthlyLimit: event.target.value })}/></label>
            <label>Month<select value={form.month} onChange={event => setForm({ ...form, month: Number(event.target.value) })}>{monthNames.map((name, index) => <option value={index + 1} key={name}>{name}</option>)}</select></label>
            <label>Year<input required type="number" min="2000" max="9999" value={form.year} onChange={event => setForm({ ...form, year: Math.min(9999, Math.max(2000, Number(event.target.value) || now.getFullYear())) })}/></label>
          </div>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShow(false)} disabled={saving}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save budget'}</button></div>
        </form>
      </div>}
      {deleteTarget && <ConfirmDialog title="Delete budget?" loading={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={remove}>This will permanently delete the {deleteTarget.category} budget for {monthNames[deleteTarget.month - 1]} {deleteTarget.year}.</ConfirmDialog>}
      <div className="period-control">
        <label>Month<select value={month} onChange={event => setMonth(Number(event.target.value))}>{monthNames.map((name, index) => <option value={index + 1} key={name}>{name}</option>)}</select></label>
        <label>Year<input type="number" min="2000" max="9999" value={year} onChange={event => setYear(Math.min(9999, Math.max(2000, Number(event.target.value) || now.getFullYear())))}/></label>
      </div>
      {loading ? <div className="loading" role="status">Loading budgets…</div> : <div className="budget-grid">{budgets.map(budget => <section className="panel budget-card" key={budget._id}>
        <div className="budget-heading"><div className="budget-icon">{budget.category.slice(0, 1)}</div><div><h3>{budget.category}</h3><p>{formatINR(budget.actual)} spent</p></div><div className="row-actions"><button onClick={() => openEdit(budget)}>Edit</button><button className="danger" onClick={() => setDeleteTarget(budget)}>Delete</button></div></div>
        <div className="progress-copy"><strong>{budget.percentage}%</strong><span>{budget.remaining >= 0 ? `${formatINR(budget.remaining)} remaining` : `${formatINR(Math.abs(budget.remaining))} over budget`}</span></div>
        <div className="progress-track"><div className={`progress-bar ${budget.status}`} style={{ width: `${Math.min(budget.percentage, 100)}%` }}/></div>
        <div className="budget-meta"><span>Spent {formatINR(budget.actual)}</span><span>Limit {formatINR(budget.monthlyLimit)}</span></div>
        {budget.status === 'over' && <div className="budget-warning">{budget.remaining < 0 ? 'Over budget' : 'Budget limit reached'}</div>}
        {budget.status === 'warning' && <div className="budget-warning">Approaching limit</div>}
      </section>)}</div>}
      {!loading && !error && !budgets.length && <div className="panel empty-state">No budgets for this period. Create one to start tracking category spending.</div>}
    </div>
  );
}
