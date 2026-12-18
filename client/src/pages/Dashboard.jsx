import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Landmark, PiggyBank, ReceiptText, RefreshCw, WalletCards } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getOverview, getMonthly, getCategories, getInsights } from '../api/analyticsApi';
import { getTransactions } from '../api/transactionApi';
import { getBudgetProgress } from '../api/budgetApi';
import { useAuth } from '../auth/AuthContext';
import { formatINR, formatDate } from '../utils/format';

const colors = ['#536b50', '#8a987e', '#b58f68', '#a64e3c', '#728d76', '#c5bba4', '#60717b'];
const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(2026, index, 1)));

export default function Dashboard() {
  const { user } = useAuth();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [overview, setOverview] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [categories, setCategories] = useState([]);
  const [insights, setInsights] = useState(null);
  const [budgetProgress, setBudgetProgress] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const [o, m, c, i, t, b] = await Promise.all([
        getOverview(year, month),
        getMonthly(year),
        getCategories(year, month),
        getInsights(year, month),
        getTransactions({ limit: 5, sort: 'date', order: 'desc' }),
        getBudgetProgress(year, month)
      ]);
      if (request !== requestId.current) return;
      setOverview(o.data);
      setMonthly(m.data);
      setCategories(c.data);
      setInsights(i.data);
      setRecent(t.data);
      setBudgetProgress(b.data);
    } catch (requestError) {
      if (request === requestId.current) setError(requestError.message || 'Could not load dashboard.');
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    load();
    return () => { requestId.current += 1; };
  }, [load]);

  const metrics = [
    { label: 'Total income', value: overview?.totalIncome, icon: Landmark, tone: 'green', change: 'All time' },
    { label: 'Total expenses', value: overview?.totalExpenses, icon: WalletCards, tone: 'red', change: 'All time' },
    { label: 'Net savings', value: overview?.netSavings, icon: PiggyBank, tone: 'indigo', change: `${Number(overview?.savingsRate || 0).toFixed(1)}% savings rate` },
    { label: 'Remaining budget', value: overview?.remainingBudget, icon: ReceiptText, tone: 'orange', change: `For ${monthNames[month - 1]} ${year}` }
  ];

  return (
    <div className="page">
      <div className="page-heading">
        <div><p className="eyebrow">{new Intl.DateTimeFormat('en-IN', { dateStyle: 'full' }).format(today)}</p><h1>Welcome back, {user?.name?.split(' ')[0] || 'there'}.</h1><p className="page-subtitle">A clear view of your money, and the choices ahead.</p></div>
        <div className="dashboard-actions">
          <label>Month<select value={month} onChange={event => setMonth(Number(event.target.value))}>{monthNames.map((name, index) => <option value={index + 1} key={name}>{name}</option>)}</select></label>
          <label>Year<input type="number" min="2000" max="9999" value={year} onChange={event => setYear(Math.min(9999, Math.max(2000, Number(event.target.value) || today.getFullYear())))}/></label>
          <button className="secondary-button" onClick={load} disabled={loading} aria-label="Refresh dashboard"><RefreshCw size={16}/>{loading ? 'Loading…' : 'Refresh'}</button>
          <Link className="primary-button" to="/transactions">Add transaction</Link>
        </div>
      </div>
      {error && <div className="error-state" role="alert">{error} <button className="inline-retry" onClick={load}>Try again</button></div>}
      {loading ? <div className="loading" role="status">Loading dashboard…</div> : <>
        <div className="metric-grid">
          {metrics.map(({ label, value, icon: Icon, tone, change }) => (
            <section className="metric-card" key={label}><div className={`metric-icon ${tone}`}><Icon size={20}/></div><p>{label}</p><h2>{formatINR(value)}</h2><small>{change}</small></section>
          ))}
        </div>
        <div className="dashboard-grid">
          <section className="panel chart-panel"><div className="panel-heading"><div><h3>Income vs expenses</h3><p>Monthly comparison · {year}</p></div></div>
            {monthly.length ? <ResponsiveContainer width="100%" height={260}><BarChart data={monthly}><CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false}/><XAxis dataKey="month" tick={{fill:'var(--muted)',fontSize:10}} axisLine={{stroke:'var(--border)'}} tickLine={false}/><YAxis tickFormatter={value => `₹${value/1000}k`} tick={{fill:'var(--muted)',fontSize:10}} axisLine={false} tickLine={false}/><Tooltip formatter={value => formatINR(value)}/><Bar dataKey="income" name="Income" fill="#8a987e" radius={[3,3,0,0]}/><Bar dataKey="expenses" name="Expenses" fill="#536b50" radius={[3,3,0,0]}/></BarChart></ResponsiveContainer> : <div className="empty-state">No monthly activity recorded in {year}</div>}
          </section>
          <section className="panel chart-panel"><div className="panel-heading"><div><h3>Spending by category</h3><p>{monthNames[month - 1]} {year}</p></div></div>
            {categories.length ? <div className="donut-wrap"><ResponsiveContainer width="70%" height={260}><PieChart><Pie data={categories} dataKey="amount" nameKey="category" innerRadius={62} outerRadius={88} paddingAngle={2}>{categories.map((item, index) => <Cell key={item.category} fill={colors[index % colors.length]}/>)}</Pie><Tooltip formatter={value => formatINR(value)}/></PieChart></ResponsiveContainer><div className="legend">{categories.slice(0,5).map((item,index)=><div key={item.category}><span style={{background:colors[index%colors.length]}}/><p>{item.category}</p><strong>{formatINR(item.amount)}</strong></div>)}</div></div> : <div className="empty-state">No expense data for this month</div>}
          </section>
          <section className="panel recent-panel"><div className="panel-heading"><div><h3>Recent transactions</h3><p>Latest account activity</p></div><Link to="/transactions">View all</Link></div>
            {recent.length ? <div className="transaction-list">{recent.map(item => <div className="transaction-row" key={item._id}><div className={`transaction-icon ${item.type}`}>{item.type === 'income' ? <ArrowUpRight size={17}/> : <ArrowDownRight size={17}/>}</div><div className="transaction-name"><strong>{item.title}</strong><span>{item.category}</span></div><span>{formatDate(item.date)}</span><strong className={item.type}>{item.type === 'income' ? '+' : '-'}{formatINR(item.amount)}</strong></div>)}</div> : <div className="empty-state">No transactions yet</div>}
          </section>
          <section className="panel recent-panel"><div className="panel-heading"><div><h3>Monthly budgets</h3><p>Progress for {monthNames[month - 1]} {year}</p></div><Link to="/budgets">Manage</Link></div>
            {budgetProgress.length ? <div className="dashboard-budgets">{budgetProgress.slice(0,4).map(budget=><div className="dashboard-budget" key={budget._id}><div className="dashboard-budget-copy"><strong>{budget.category}</strong><span>{formatINR(budget.actual)} of {formatINR(budget.monthlyLimit)}</span></div><div className="progress-track"><div className={`progress-bar ${budget.status}`} style={{width:`${Math.min(budget.percentage,100)}%`}}/></div></div>)}</div> : <div className="empty-state">Set a monthly budget to track your progress</div>}
          </section>
          <section className="panel insight-panel"><div className="panel-heading"><div><h3>Spending insights</h3><p>{monthNames[month - 1]} {year} · based on your records</p></div><Link to="/insights">View insights</Link></div>
            {[...(insights?.alerts || []), ...(insights?.unusual || [])].slice(0,3).map((item,index)=><div className="insight-callout" key={index}><ArrowUpRight size={18}/><div><strong>{item.category || 'Budget alert'}</strong><p>{item.message}</p></div></div>)}
            {!insights?.alerts?.length && !insights?.unusual?.length && <div className="empty-state">No alerts for this period. Add more records for useful insights.</div>}
          </section>
        </div>
      </>}
    </div>
  );
}
