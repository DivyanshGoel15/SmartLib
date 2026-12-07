import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi';
import {
  setUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
} from '../api/client';

const AuthContext = createContext(null);

export function normalizeRole(role) {
  return String(role || '').trim().toLowerCase();
}

export function getRoleHomePath(role) {
  const normalized = normalizeRole(role);
  if (normalized === 'library_admin' || normalized === 'admin') {
    return '/admin';
  }
  if (normalized === 'faculty') {
    return '/faculty';
  }
  return '/student';
}

export function isRoleAllowed(userRole, allowedRoles) {
  if (!allowedRoles || allowedRoles.length === 0) {
    return true;
  }
  const current = normalizeRole(userRole);
  if (!current) {
    return false;
  }
  return allowedRoles.some((allowed) => {
    const r = normalizeRole(allowed);
    if (r === 'admin' || r === 'library_admin') {
      return current === 'admin' || current === 'library_admin';
    }
    return current === r;
  });
}

function readStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(readStoredToken()));

  const clearSession = useCallback(() => {
    writeStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    const handleUnauthorized = () => clearSession();
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);

    return () => {
      setUnauthorizedHandler(null);
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [clearSession]);

  useEffect(() => {
    let cancelled = false;
    const storedToken = readStoredToken();

    if (!storedToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    authApi
      .getMe()
      .then((data) => {
        if (cancelled) return;
        if (data && data.user) {
          setUser(data.user);
          setToken(storedToken);
        } else {
          clearSession();
        }
      })
      .catch(() => {
        if (cancelled) return;
        clearSession();
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    if (data && data.token) {
      writeStoredToken(data.token);
      setToken(data.token);
    }
    if (data && data.user) {
      setUser(data.user);
    }
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    if (data && data.token) {
      writeStoredToken(data.token);
      setToken(data.token);
    }
    if (data && data.user) {
      setUser(data.user);
    }
    return data;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const role = normalizeRole(user?.role);
  const isAuthenticated = Boolean(token && user);
  const isAdmin = role === 'library_admin' || role === 'admin';

  const value = useMemo(
    () => ({
      user,
      token,
      role,
      loading,
      isLoading: loading,
      login,
      register,
      logout,
      isAuthenticated,
      isAdmin,
    }),
    [user, token, role, loading, login, register, logout, isAuthenticated, isAdmin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
