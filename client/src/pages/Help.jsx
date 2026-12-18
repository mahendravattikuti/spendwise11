import { Link } from 'react-router-dom';

export default function Help() {
  return (
    <div className="page">
      <div className="page-heading"><div><p className="eyebrow">HELP &amp; SUPPORT</p><h1>Using SpendWise</h1><p className="page-subtitle">A quick guide to the tools available in your account.</p></div></div>
      <div className="help-grid">
        <section className="panel help-card"><h2>Track an expense or income</h2><p>Open Transactions and choose Add transaction. Records are saved to your account and appear in your summaries and charts.</p><Link to="/transactions">Go to transactions</Link></section>
        <section className="panel help-card"><h2>Import a CSV</h2><p>Choose CSV Import, select a file with title, amount, type, and date columns, review the preview, then confirm. Invalid and duplicate rows are reported after processing.</p><Link to="/import">Import transactions</Link></section>
        <section className="panel help-card"><h2>Plan a monthly budget</h2><p>Create a category limit for a month. SpendWise uses recorded expenses to show progress and warns at 80% and above the limit.</p><Link to="/budgets">Manage budgets</Link></section>
        <section className="panel help-card"><h2>Account access</h2><p>Update your profile, change your password, or request a reset link from Settings and the sign-in page.</p><Link to="/settings">Open account settings</Link></section>
      </div>
      <p className="help-note">This installation does not have a dedicated support contact configured. If you need deployment assistance, contact the person who operates this SpendWise instance.</p>
    </div>
  );
}
