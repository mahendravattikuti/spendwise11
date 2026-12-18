import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { getMonthly, getCategories } from '../api/analyticsApi';
import { formatINR } from '../utils/format';

const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(2026, index, 1)));

export default function Reports({ title = 'Reports' }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [monthly, setMonthly] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const [monthlyResult, categoryResult] = await Promise.all([getMonthly(year), getCategories(year, month)]);
      if (request === requestId.current) {
        setMonthly(monthlyResult.data);
        setCategories(categoryResult.data);
      }
    } catch (requestError) {
      if (request === requestId.current) setError(requestError.message || 'Unable to load reports.');
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    load();
    return () => { requestId.current += 1; };
  }, [load]);

  const download = () => {
    const rows = [['Category', 'Amount'], ...categories.map(category => [category.category, category.amount])];
    const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `spendwise-category-report-${year}-${String(month).padStart(2, '0')}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div><p className="eyebrow">ANALYSIS</p><h1>{title}</h1><p className="page-subtitle">A data-backed view of your financial habits.</p></div>
        <div className="period-actions">
          <label>Month<select value={month} onChange={event => setMonth(Number(event.target.value))}>{monthNames.map((name, index) => <option value={index + 1} key={name}>{name}</option>)}</select></label>
          <label>Year<input type="number" min="2000" max="9999" value={year} onChange={event => setYear(Math.min(9999, Math.max(2000, Number(event.target.value) || now.getFullYear())))}/></label>
          <button className="secondary-button" onClick={download} disabled={loading || !categories.length}><Download size={16}/>Export CSV</button>
          <button className="secondary-button" onClick={load} disabled={loading} aria-label="Refresh report"><RefreshCw size={16}/></button>
        </div>
      </div>
      {error && <div className="error-state" role="alert">{error} <button className="inline-retry" onClick={load}>Try again</button></div>}
      {loading ? <div className="panel loading" role="status">Preparing your report…</div> : <div className="dashboard-grid">
        <section className="panel chart-panel"><div className="panel-heading"><div><h3>Monthly spending trend</h3><p>Actual expenses by month · {year}</p></div></div>{monthly.length ? <ResponsiveContainer width="100%" height={300}><LineChart data={monthly}><CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false}/><XAxis dataKey="month" tick={{fill:'var(--muted)',fontSize:10}} axisLine={{stroke:'var(--border)'}} tickLine={false}/><YAxis tickFormatter={value => `₹${value/1000}k`} tick={{fill:'var(--muted)',fontSize:10}} axisLine={false} tickLine={false}/><Tooltip formatter={value => formatINR(value)}/><Line type="monotone" dataKey="expenses" name="Expenses" stroke="#536b50" strokeWidth={2.5} dot={{fill:'#536b50',r:3}}/></LineChart></ResponsiveContainer> : <div className="empty-state">No report data available for {year}</div>}</section>
        <section className="panel"><div className="panel-heading"><div><h3>Category summary</h3><p>{monthNames[month - 1]} {year}</p></div></div>{categories.length ? <div className="summary-list">{categories.map(category => <div key={category.category}><span>{category.category}</span><strong>{formatINR(category.amount)}</strong></div>)}</div> : <div className="empty-state">No expense categories found for this month</div>}</section>
      </div>}
    </div>
  );
}
