import { useEffect, useState } from 'react';
import { changePassword } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';
import { isStrongPassword } from '../utils/passwordRules';

export default function Settings() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => setName(user?.name || ''), [user?.name]);

  const saveProfile = async event => {
    event.preventDefault();
    setProfileMessage('');
    setProfileError('');
    setProfileLoading(true);
    try {
      await updateProfile({ name });
      setProfileMessage('Your profile has been updated.');
    } catch (error) {
      setProfileError(error.message || 'Unable to update your profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  const savePassword = async event => {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
    if (!isStrongPassword(passwords.newPassword)) {
      setPasswordError('Use at least 12 characters with uppercase, lowercase, a number, and a symbol.');
      return;
    }
    if (passwords.newPassword !== passwords.confirm) {
      setPasswordError('Your new passwords do not match.');
      return;
    }
    setPasswordLoading(true);
    try {
      await changePassword({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
      setPasswordMessage('Password updated. Other active sessions have been signed out.');
    } catch (error) {
      setPasswordError(error.message || 'Unable to change your password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="page-heading"><div><p className="eyebrow">PREFERENCES</p><h1>Settings</h1><p className="page-subtitle">Manage your SpendWise account and preferences.</p></div></div>
      <div className="settings-grid">
        <section className="panel settings-section" id="profile">
          <h3>Profile</h3>
          <p>Update the name shown on your account. Your sign-in email is {user?.email}.</p>
          <form className="settings-form" onSubmit={saveProfile}>
            <label className="settings-field">Name<input value={name} onChange={event => setName(event.target.value)} minLength="2" maxLength="80" required autoComplete="name"/></label>
            <label className="settings-field">Email address<input value={user?.email || ''} readOnly aria-readonly="true"/></label>
            {profileError && <p className="form-feedback error" role="alert">{profileError}</p>}
            {profileMessage && <p className="form-feedback success" role="status">{profileMessage}</p>}
            <button className="primary-button" type="submit" disabled={profileLoading || name.trim() === user?.name}>{profileLoading ? 'Saving…' : 'Save profile'}</button>
          </form>
        </section>
        <section className="panel settings-section" id="security">
          <h3>Change password</h3>
          <p>Changing your password signs out other active sessions. New passwords need 12 characters and mixed character types.</p>
          <form className="settings-form" onSubmit={savePassword}>
            <label className="settings-field">Current password<input type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={event => setPasswords({ ...passwords, currentPassword: event.target.value })} required/></label>
            <label className="settings-field">New password<input type="password" autoComplete="new-password" value={passwords.newPassword} onChange={event => setPasswords({ ...passwords, newPassword: event.target.value })} required/></label>
            <label className="settings-field">Confirm new password<input type="password" autoComplete="new-password" value={passwords.confirm} onChange={event => setPasswords({ ...passwords, confirm: event.target.value })} required/></label>
            {passwordError && <p className="form-feedback error" role="alert">{passwordError}</p>}
            {passwordMessage && <p className="form-feedback success" role="status">{passwordMessage}</p>}
            <button className="primary-button" type="submit" disabled={passwordLoading}>{passwordLoading ? 'Updating…' : 'Change password'}</button>
          </form>
        </section>
        <section className="panel settings-section">
          <h3>Currency</h3>
          <p>SpendWise is configured to display Indian Rupees (INR).</p>
          <label className="settings-field">Default currency<input value="INR — Indian Rupee (₹)" readOnly aria-readonly="true"/></label>
        </section>
        <section className="panel settings-section">
          <h3>Data privacy</h3>
          <p>Your financial records are available only to your account. SpendWise does not connect to banks or request banking credentials.</p>
        </section>
      </div>
    </div>
  );
}
