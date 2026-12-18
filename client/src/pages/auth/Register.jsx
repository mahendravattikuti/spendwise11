import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthFrame from '../../components/auth/AuthFrame';
import PasswordField from '../../components/auth/PasswordField';
import { useAuth } from '../../auth/AuthContext';
import { isStrongPassword } from '../../utils/passwordRules';

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const mismatch = Boolean(form.confirm && form.confirm !== form.password);

  const submit = async event => {
    event.preventDefault();
    setError('');
    if (!isStrongPassword(form.password)) {
      setError('Use at least 12 characters with uppercase, lowercase, a number, and a symbol.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Your passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await signUp({ name: form.name, email: form.email, password: form.password });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame>
      <p className="eyebrow">A FRESH PAGE</p>
      <h2>Create your account.</h2>
      <p className="auth-subtitle">A calmer, clearer way to understand your money.</p>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-field"><label htmlFor="register-name">Your name</label><input id="register-name" autoComplete="name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} minLength="2" maxLength="80" required /></div>
        <div className="auth-field"><label htmlFor="register-email">Email address</label><input id="register-email" type="email" autoComplete="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} required /></div>
        <PasswordField id="register-password" label="Password" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} autoComplete="new-password" />
        <PasswordField id="register-confirm" label="Confirm password" value={form.confirm} onChange={event => setForm({ ...form, confirm: event.target.value })} autoComplete="new-password" error={mismatch ? 'Passwords do not match' : ''} />
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </AuthFrame>
  );
}
