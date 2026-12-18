import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function RequireAuth() {
  const { user, loading, authError, sessionExpired, refreshUser } = useAuth();
  const location = useLocation();
  if (loading) return <div className="full-loading" role="status">Restoring your account...</div>;
  if (authError) return <div className="full-loading" role="alert"><div><p>{authError}</p><button className="secondary-button" onClick={refreshUser}>Retry</button></div></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname, sessionExpired }} />;
  return <Outlet />;
}

export function GuestOnly() {
  const { user, loading, authError, refreshUser } = useAuth();
  if (loading) return <div className="full-loading" role="status">Restoring your account...</div>;
  if (authError) return <div className="full-loading" role="alert"><div><p>{authError}</p><button className="secondary-button" onClick={refreshUser}>Retry</button></div></div>;
  return user ? <Navigate to="/" replace /> : <Outlet />;
}
