import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resetPassword } from '../../api/authApi';
import AuthFrame from '../../components/auth/AuthFrame';
import PasswordField from '../../components/auth/PasswordField';
import { isStrongPassword, passwordRequirements } from '../../utils/passwordRules';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const mismatch = Boolean(confirm && confirm !== password);
  const validCount = useMemo(() => passwordRequirements.filter(requirement => requirement.test(password)).length, [password]);
  const strength = validCount <= 2 ? 'weak' : validCount < 5 ? 'fair' : 'strong';

  const submit = async event => {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('This reset link is invalid. Request a new one.');
      return;
    }
    if (!isStrongPassword(password)) {
      setError('Please meet all password requirements.');
      return;
    }
    if (password !== confirm) {
      setError('Your passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword({ token, password });
      setDone(true);
      window.history.replaceState(null, '', window.location.pathname);
      window.setTimeout(() => navigate('/login', {
        replace: true,
        state: { passwordReset: 'Your password has been updated. Sign in with your new password.' }
      }), 1800);
    } catch (requestError) {
      setError(requestError.message || 'This reset link is invalid or has expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame>
      <p className="eyebrow">ACCOUNT SECURITY</p>
      <h2>Create a new password.</h2>
      <p className="auth-subtitle">Choose a strong password to secure your account.</p>
      {done ? <div className="auth-success" role="status">Password reset successfully. Taking you to sign in…</div> : (
        <>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <form className="auth-form" onSubmit={submit}>
            <PasswordField id="reset-password" label="New password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" />
            {password && <div className="password-strength"><div className={`strength-meter ${strength}`}><span/><span/><span/></div><span>Password strength: {strength}</span></div>}
            <ul className="password-requirements">
              {passwordRequirements.map(requirement => <li className={requirement.test(password) ? 'met' : ''} key={requirement.label}>{requirement.label}</li>)}
            </ul>
            <PasswordField id="reset-confirm" label="Confirm new password" value={confirm} onChange={event => setConfirm(event.target.value)} autoComplete="new-password" error={mismatch ? 'Passwords do not match' : ''} />
            <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Updating…' : 'Reset Password'}</button>
          </form>
        </>
      )}
      <p className="auth-switch"><Link to="/login">Back to Login</Link></p>
    </AuthFrame>
  );
}
