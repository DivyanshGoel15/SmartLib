import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient, { TOKEN_STORAGE_KEY, getAuthToken } from '../api/client';

const USER_STORAGE_KEY = 'smartlibCurrentUser';

export const AuthContext = createContext(null);

function readStoredUser() {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw =
      sessionStorage.getItem(USER_STORAGE_KEY) ||
      sessionStorage.getItem('currentUser');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredSession(token, user) {
  if (typeof sessionStorage === 'undefined') return;
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    sessionStorage.setItem('smartlibLoggedIn', 'true');
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem('smartlibLoggedIn');
  }

  if (user) {
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem('currentUser');
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(() => (getAuthToken() ? readStoredUser() : null));
  const [isLoading, setIsLoading] = useState(() => Boolean(getAuthToken()));
  const [authError, setAuthError] = useState('');

  const clearSession = useCallback(() => {
    writeStoredSession(null, null);
    setToken(null);
    setUser(null);
    setAuthError('');
  }, []);

  const setSession = useCallback(({ token: nextToken, user: nextUser }) => {
    const normalizedToken = nextToken ? String(nextToken).trim() : null;
    writeStoredSession(normalizedToken, nextUser || null);
    setToken(normalizedToken);
    setUser(nextUser || null);
    setAuthError('');
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getAuthToken();
    setToken(activeToken);

    if (!activeToken) {
      setUser(null);
      setIsLoading(false);
      return null;
    }

    setIsLoading(true);
    setAuthError('');

    try {
      const response = await apiClient.get('/auth/me');
      const verifiedUser = response?.user || null;
      if (verifiedUser) {
        writeStoredSession(activeToken, verifiedUser);
      }
      setUser(verifiedUser);
      return verifiedUser;
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        clearSession();
      }
      setAuthError(error?.message || 'Unable to verify current session.');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const role = user?.role ? String(user.role).toLowerCase() : null;
  const isAuthenticated = Boolean(token && user);
  const isAdmin = role === 'library_admin' || role === 'admin';

  const value = useMemo(
    () => ({
      user,
      token,
      role,
      isAuthenticated,
      isAdmin,
      isLoading,
      authError,
      refreshUser,
      setSession,
      logout: clearSession
    }),
    [user, token, role, isAuthenticated, isAdmin, isLoading, authError, refreshUser, setSession, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}

export default AuthContext;
