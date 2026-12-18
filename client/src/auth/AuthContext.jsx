import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentUser, login, logout, register, updateProfile as saveProfile } from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);

  const refreshUser = useCallback(async () => {
    setLoading(true);
    setAuthError('');
    try {
      const response = await getCurrentUser();
      setUser(response.data.user);
      setSessionExpired(Boolean(response.data.sessionExpired));
      setAuthError('');
      return response.data.user;
    } catch (error) {
      setUser(null);
      setSessionExpired(false);
      setAuthError(error.message || 'Unable to restore your account. Check your connection and try again.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const handleUnauthorized = () => {
      setUser(null);
      setSessionExpired(true);
      setAuthError('');
    };
    window.addEventListener('spendwise:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('spendwise:unauthorized', handleUnauthorized);
  }, [refreshUser]);

  const signIn = useCallback(async credentials => {
    const response = await login(credentials);
    setUser(response.data.user);
    setSessionExpired(false);
    setAuthError('');
    return response.data.user;
  }, []);

  const signUp = useCallback(async details => {
    const response = await register(details);
    setUser(response.data.user);
    setSessionExpired(false);
    setAuthError('');
    return response.data.user;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } finally {
      setUser(null);
      setAuthError('');
      setSessionExpired(false);
    }
  }, []);

  const updateProfile = useCallback(async details => {
    const response = await saveProfile(details);
    setUser(response.data.user);
    return response.data.user;
  }, []);

  const value = useMemo(() => ({ user, loading, authError, sessionExpired, signIn, signUp, signOut, refreshUser, updateProfile }), [
    user, loading, authError, sessionExpired, signIn, signUp, signOut, refreshUser, updateProfile
  ]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
