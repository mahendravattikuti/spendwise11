import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthFrame from '../../components/auth/AuthFrame';
import PasswordField from '../../components/auth/PasswordField';
import { useAuth } from '../../auth/AuthContext';

export default function Login() {
  const { signIn, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async event => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signIn({ email, password });
      navigate(location.state?.from || '/', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame>
      <p className="eyebrow">YOUR FINANCES, IN FOCUS</p>
      <h2>Welcome back.</h2>
      <p className="auth-subtitle">Take control of your finances, one step at a time.</p>
      {location.state?.passwordReset && <div className="auth-success" role="status">{location.state.passwordReset}</div>}
      {location.state?.logoutError && <div className="auth-error" role="alert">{location.state.logoutError}</div>}
      {(location.state?.sessionExpired || sessionExpired) && <div className="auth-error" role="status">Your session has expired. Sign in again to continue.</div>}
      {error && <div className="auth-error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required />
        </div>
        <PasswordField id="login-password" label="Password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" />
        <div className="auth-form-meta"><Link to="/forgot-password">Forgot password?</Link></div>
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign In'}</button>
      </form>
      <p className="auth-switch">New to SpendWise? <Link to="/register">Create an account</Link></p>
    </AuthFrame>
  );
}
