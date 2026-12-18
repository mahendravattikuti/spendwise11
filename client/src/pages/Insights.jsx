import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Lightbulb, RefreshCw, ShieldCheck } from 'lucide-react';
import { getInsights } from '../api/analyticsApi';
import { formatINR } from '../utils/format';

const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(2026, index, 1)));

export default function Insights() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const response = await getInsights(year, month);
      if (request === requestId.current) setData(response.data);
    } catch (requestError) {
      if (request === requestId.current) setError(requestError.message || 'Unable to load insights.');
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    load();
    return () => { requestId.current += 1; };
  }, [load]);

  const cards = [...(data?.unusual || []).map(item => ({ ...item, icon: AlertTriangle, tone: 'warning' })),
    ...(data?.alerts || []).map(item => ({ ...item, icon: AlertTriangle, tone: 'danger' })),
    ...(data?.recommendations || []).map(item => ({ ...item, icon: Lightbulb, tone: 'indigo' }))];

  return (
    <div className="page">
      <div className="page-heading">
        <div><p className="eyebrow">SPENDING INTELLIGENCE</p><h1>Insights</h1><p className="page-subtitle">A thoughtful read of the patterns in your spending.</p></div>
        <div className="period-actions">
          <label>Month<select value={month} onChange={event => setMonth(Number(event.target.value))}>{monthNames.map((name, index) => <option value={index + 1} key={name}>{name}</option>)}</select></label>
          <label>Year<input type="number" min="2000" max="9999" value={year} onChange={event => setYear(Math.min(9999, Math.max(2000, Number(event.target.value) || now.getFullYear())))}/></label>
          <button className="secondary-button" onClick={load} disabled={loading} aria-label="Refresh insights"><RefreshCw size={16}/>{loading ? 'Loading…' : 'Refresh'}</button>
        </div>
      </div>
      {error && <div className="error-state" role="alert">{error} <button className="inline-retry" onClick={load}>Try again</button></div>}
      <div className="insights-summary"><div><ShieldCheck/><span>Rule-based analysis</span></div><p>Insights compare actual recorded transactions for {monthNames[month - 1]} {year}. They are estimates and should be reviewed, not treated as AI predictions.</p></div>
      {loading ? <div className="panel loading" role="status">Gathering your spending patterns…</div>
        : cards.length ? <div className="insight-grid">{cards.map((card, index) => {const Icon = card.icon;return <section className="panel insight-card" key={`${card.type}-${card.category}-${index}`}><div className={`insight-icon ${card.tone}`}><Icon size={20}/></div><div><h3>{card.category||'Budget alert'}</h3><p>{card.message}</p>{card.increase && <small>{formatINR(card.historicalAverage)} historical average · {formatINR(card.current)} current</small>}{card.calculation && <small>{card.calculation}</small>}</div></section>})}</div>
          : <div className="panel empty-state">No unusual spending or budget warnings detected for this period. Add at least two previous months of expense data for stronger comparisons.</div>}
    </div>
  );
}
