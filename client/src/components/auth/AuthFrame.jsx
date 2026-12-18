import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export default function AuthFrame({ children }) {
  return (
    <main className="auth-page">
      <section className="auth-editorial">
        <Link className="auth-brand" to="/login"><span><Leaf size={18}/></span>SpendWise</Link>
        <div className="editorial-copy">
          <p className="eyebrow">A FINANCIAL JOURNAL</p>
          <h1>Make room for<br/>what matters.</h1>
          <p>A considered view of your money, built around the life you want to live.</p>
        </div>
        <div className="editorial-note"><span className="note-line"/>Spend thoughtfully. Live fully.</div>
      </section>
      <section className="auth-content">
        <div className="auth-mobile-brand"><Link className="auth-brand" to="/login"><span><Leaf size={18}/></span>SpendWise</Link></div>
        <div className="auth-card">{children}</div>
      </section>
    </main>
  );
}
