import { useState } from 'react';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../../api/authApi';
import AuthFrame from '../../components/auth/AuthFrame';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async event => {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const response = await requestPasswordReset(email);
      setMessage(response.message);
    } catch (requestError) {
      setError(requestError.message || 'Unable to request a reset link right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame>
      <p className="eyebrow">ACCOUNT RECOVERY</p>
      <h2>Forgot your password?</h2>
      <p className="auth-subtitle">No worries. Enter your email address and we'll help you get back into your account.</p>
      {message && <div className="auth-success" role="status">{message}</div>}
      {error && <div className="auth-error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-field"><label htmlFor="forgot-email">Email address</label><input id="forgot-email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required /></div>
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Sending…' : 'Send Reset Link'}</button>
      </form>
      <p className="auth-switch"><Link to="/login">Back to Login</Link></p>
    </AuthFrame>
  );
}
