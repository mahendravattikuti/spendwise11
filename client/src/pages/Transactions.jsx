import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import Papa from 'papaparse';
import { Download, Plus, Search, Upload } from 'lucide-react';
import { createTransaction, deleteTransaction, getTransactions, importTransactions, updateTransaction } from '../api/transactionApi';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatINR, formatDate } from '../utils/format';

const blank = { title: '', amount: '', type: 'expense', category: 'Food', description: '', date: new Date().toISOString().slice(0, 10), paymentMethod: 'UPI' };
const categories = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Healthcare', 'Education', 'Salary', 'Freelance', 'Investment', 'Other'];
const csvHeader = value => value.trim().toLowerCase().replace(/[\s_-]+/g, '');

export default function Transactions({ autoImport = false }) {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(() => ({
    search: searchParams.get('search') || '',
    type: '',
    category: '',
    from: '',
    to: '',
    sort: 'date',
    order: 'desc'
  }));
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const response = await getTransactions({ ...filters, page, limit: 20 });
      if (request === requestId.current) {
        setData(response.data);
        setPagination(response.pagination);
      }
    } catch (requestError) {
      if (request === requestId.current) setError(requestError.message || 'Unable to load transactions.');
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
    return () => { requestId.current += 1; };
  }, [load]);

  const routeSearch = searchParams.get('search') || '';
  useEffect(() => {
    setPage(1);
    setFilters(current => current.search === routeSearch ? current : { ...current, search: routeSearch });
  }, [routeSearch]);

  useEffect(() => {
    if (autoImport || location.pathname === '/import') fileInput.current?.click();
  }, [autoImport, location.pathname]);

  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === 'Escape') setShowForm(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const changeFilter = (key, value) => {
    setPage(1);
    setFilters(current => ({ ...current, [key]: value }));
  };

  const openNew = () => {
    setEditing(null);
    setForm({ ...blank, date: new Date().toISOString().slice(0, 10) });
    setFormError('');
    setShowForm(true);
  };

  const edit = item => {
    setEditing(item._id);
    setForm({ ...item, date: new Date(item.date).toISOString().slice(0, 10) });
    setFormError('');
    setShowForm(true);
  };

  const submit = async event => {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount) };
      if (editing) await updateTransaction(editing, payload);
      else await createTransaction(payload);
      setShowForm(false);
      setEditing(null);
      setForm(blank);
      if (!editing) setPage(1);
      await load();
    } catch (requestError) {
      setFormError(requestError.message || 'Unable to save this transaction.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    setError('');
    try {
      await deleteTransaction(deleteTarget._id);
      setDeleteTarget(null);
      if (data.length === 1 && page > 1) setPage(current => current - 1);
      else await load();
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete this transaction.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleCsv = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPreview(null);
    setImportResult(null);
    if (file.size > 1024 * 1024) {
      setImportResult({ message: 'CSV must be smaller than 1 MB.' });
      event.target.value = '';
      return;
    }
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: csvHeader,
      complete: result => {
        const fields = result.meta.fields || [];
        const required = ['title', 'amount', 'type', 'date'];
        const missing = required.filter(field => !fields.includes(field));
        if (result.errors.length) {
          setImportResult({ message: `Could not parse CSV: ${result.errors[0].message}` });
        } else if (missing.length) {
          setImportResult({ message: `Missing columns: ${missing.join(', ')}` });
        } else if (!result.data.length) {
          setImportResult({ message: 'The selected CSV has no transaction rows.' });
        } else if (result.data.length > 500) {
          setImportResult({ message: 'Import is limited to 500 transaction rows at a time.' });
        } else {
          setPreview(result.data.map(row => ({
            title: row.title,
            amount: row.amount,
            type: row.type,
            date: row.date,
            category: row.category,
            description: row.description,
            paymentMethod: row.paymentmethod
          })));
        }
      },
      error: parseError => setImportResult({ message: parseError.message || 'Unable to read this CSV file.' })
    });
    event.target.value = '';
  };

  const confirmImport = async () => {
    setImporting(true);
    setImportResult(null);
    try {
      const response = await importTransactions(preview);
      const result = response.data;
      setImportResult({
        message: `Imported ${result.imported} transaction${result.imported === 1 ? '' : 's'}${result.failed.length ? `; ${result.failed.length} row${result.failed.length === 1 ? '' : 's'} need attention` : ''}.`,
        failed: result.failed
      });
      setPreview(null);
      setPage(1);
      await load();
    } catch (requestError) {
      setImportResult({ message: requestError.message || 'Import failed. Your transactions were not confirmed.' });
    } finally {
      setImporting(false);
    }
  };

  const exportVisible = () => {
    const rows = [['Title', 'Amount', 'Type', 'Category', 'Date', 'Payment method', 'Description'],
      ...data.map(item => [item.title, item.amount, item.type, item.category, item.date, item.paymentMethod || '', item.description || ''])];
    const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'spendwise-transactions.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="page">
      <div className="page-heading"><div><p className="eyebrow">ACCOUNT ACTIVITY</p><h1>Transactions</h1></div>
        <div className="heading-actions">
          <button className="secondary-button" onClick={() => fileInput.current?.click()}><Upload size={16}/>Import CSV</button>
          <input ref={fileInput} type="file" accept=".csv,text/csv" onChange={handleCsv} hidden aria-label="Choose CSV file"/>
          <button className="secondary-button" onClick={exportVisible} disabled={!data.length}><Download size={16}/>Export page</button>
          <button className="primary-button" onClick={openNew}><Plus size={16}/>Add transaction</button>
        </div>
      </div>
      {preview && <section className="import-preview">
        <div><strong>CSV preview</strong><p>{preview.length} rows ready to review · up to five shown</p></div>
        <div className="table-scroll"><table><thead><tr>{['Title', 'Amount', 'Type', 'Category', 'Date', 'Description'].map(heading => <th key={heading}>{heading}</th>)}</tr></thead><tbody>{preview.slice(0, 5).map((row, index) => <tr key={index}><td>{row.title || '—'}</td><td>{row.amount || '—'}</td><td>{row.type || '—'}</td><td>{row.category || 'Auto'}</td><td>{row.date || '—'}</td><td>{row.description || '—'}</td></tr>)}</tbody></table></div>
        <div className="heading-actions"><button className="secondary-button" onClick={() => setPreview(null)} disabled={importing}>Cancel</button><button className="primary-button" onClick={confirmImport} disabled={importing}>{importing ? 'Importing…' : 'Confirm import'}</button></div>
      </section>}
      {importResult && <div className={`notice ${importResult.failed?.length || importResult.message.startsWith('Missing') ? 'warning' : ''}`} role="status">{importResult.message}{importResult.failed?.length > 0 && <ul>{importResult.failed.slice(0, 10).map((failed, index) => <li key={`${failed.row}-${index}`}>Row {failed.row}: {failed.reasons.join(', ')}</li>)}</ul>}</div>}
      {error && <div className="error-state" role="alert">{error}</div>}
      {showForm && <div className="modal-backdrop" onMouseDown={event => {
        if (event.target === event.currentTarget && !saving) setShowForm(false);
      }}>
        <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="transaction-form-title">
          <div className="modal-heading"><h2 id="transaction-form-title">{editing ? 'Edit transaction' : 'Add transaction'}</h2><button type="button" className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form" disabled={saving}>×</button></div>
          {formError && <p className="form-feedback error" role="alert">{formError}</p>}
          <div className="form-grid">
            <label>Title<input required maxLength="120" value={form.title} onChange={event => setForm({ ...form, title: event.target.value })}/></label>
            <label>Amount<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })}/></label>
            <label>Type<select value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}><option value="expense">Expense</option><option value="income">Income</option></select></label>
            <label>Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
            <label>Date<input required type="date" value={form.date} onChange={event => setForm({ ...form, date: event.target.value })}/></label>
            <label>Payment method<input maxLength="80" value={form.paymentMethod || ''} onChange={event => setForm({ ...form, paymentMethod: event.target.value })}/></label>
            <label className="span-2">Description<textarea maxLength="500" value={form.description || ''} onChange={event => setForm({ ...form, description: event.target.value })}/></label>
          </div>
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create transaction'}</button></div>
        </form>
      </div>}
      {deleteTarget && <ConfirmDialog title="Delete transaction?" loading={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={remove}>This will permanently delete “{deleteTarget.title}”.</ConfirmDialog>}
      <div className="panel">
        <div className="filters">
          <div className="search-box"><Search size={17}/><input aria-label="Search transactions" placeholder="Search title, category, or note" value={filters.search} onChange={event => changeFilter('search', event.target.value)}/></div>
          <select aria-label="Filter by transaction type" value={filters.type} onChange={event => changeFilter('type', event.target.value)}><option value="">All types</option><option value="expense">Expense</option><option value="income">Income</option></select>
          <select aria-label="Filter by category" value={filters.category} onChange={event => changeFilter('category', event.target.value)}><option value="">All categories</option>{categories.map(category => <option key={category}>{category}</option>)}</select>
          <label className="filter-date">From<input type="date" value={filters.from} onChange={event => changeFilter('from', event.target.value)}/></label>
          <label className="filter-date">To<input type="date" value={filters.to} onChange={event => changeFilter('to', event.target.value)}/></label>
          <select aria-label="Sort transactions" value={`${filters.sort}-${filters.order}`} onChange={event => {
            const [sort, order] = event.target.value.split('-');
            setPage(1);
            setFilters(current => ({ ...current, sort, order }));
          }}><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="amount-desc">Largest amount</option><option value="amount-asc">Smallest amount</option></select>
        </div>
        {loading ? <div className="loading" role="status">Loading transactions…</div> : <div className="table-scroll"><table>
          <thead><tr><th>Transaction</th><th>Category</th><th>Payment</th><th>Date</th><th className="right">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{data.map(item => <tr key={item._id}><td><strong>{item.title}</strong><small>{item.description}</small></td><td><span className="category-pill">{item.category}</span></td><td>{item.paymentMethod || '—'}</td><td>{formatDate(item.date)}</td><td className={`right amount ${item.type}`}>{item.type === 'income' ? '+' : '-'}{formatINR(item.amount)}</td><td><div className="row-actions"><button onClick={() => edit(item)}>Edit</button><button className="danger" onClick={() => setDeleteTarget(item)}>Delete</button></div></td></tr>)}</tbody>
        </table>{!data.length && <div className="empty-state">No transactions match your filters</div>}</div>}
        {!loading && pagination.total > 0 && <div className="pagination"><span>{pagination.total} transaction{pagination.total === 1 ? '' : 's'} · Page {pagination.page} of {pagination.pages}</span><div><button className="secondary-button" onClick={() => setPage(current => Math.max(1, current - 1))} disabled={page <= 1}>Previous</button><button className="secondary-button" onClick={() => setPage(current => Math.min(pagination.pages, current + 1))} disabled={page >= pagination.pages}>Next</button></div></div>}
      </div>
    </div>
  );
}
