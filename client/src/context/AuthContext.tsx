import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (emailOrUser: string, pass: string, portalRole?: string) => Promise<User>;
  logout: () => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const IDLE_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

function isSessionExpired(): boolean {
  try {
    const last = Number(sessionStorage.getItem('charvik_last_activity') || '0');
    if (!last) return false;
    return Date.now() - last > IDLE_TIMEOUT_MS;
  } catch {
    return false;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      if (isSessionExpired()) {
        sessionStorage.removeItem('charvik_token');
        sessionStorage.removeItem('charvik_user');
        sessionStorage.removeItem('charvik_last_activity');
        return null;
      }
      const saved = sessionStorage.getItem('charvik_user');
      if (!saved || saved === 'undefined' || saved === 'null') return null;
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    try {
      if (isSessionExpired()) return null;
      const saved = sessionStorage.getItem('charvik_token');
      if (!saved || saved === 'undefined' || saved === 'null') return null;
      return saved;
    } catch {
      return null;
    }
  });

  // Never block rendering on refresh when stored user session is present
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    async function verifyAuth() {
      const currentToken = sessionStorage.getItem('charvik_token');
      if (!currentToken) return;

      try {
        const res = await api.getMe();
        if (res && res.user && res.user.role) {
          setUser(res.user);
          sessionStorage.setItem('charvik_user', JSON.stringify(res.user));
        }
      } catch (err: any) {
        // Never log out on background sync or refresh error
        console.warn('Background auth sync note; retaining active session:', err?.message || err);
      }
    }
    verifyAuth();
  }, []);

  const login = async (emailOrUser: string, pass: string, portalRole?: string): Promise<User> => {
    const res = await api.login({ email_or_username: emailOrUser, password: pass, portalRole });
    setToken(res.token);
    setUser(res.user);
    sessionStorage.setItem('charvik_token', res.token);
    sessionStorage.setItem('charvik_user', JSON.stringify(res.user));
    sessionStorage.setItem('charvik_last_activity', String(Date.now()));
    return res.user;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    sessionStorage.removeItem('charvik_token');
    sessionStorage.removeItem('charvik_user');
    sessionStorage.removeItem('charvik_last_activity');
    localStorage.removeItem('charvik_token');
    localStorage.removeItem('charvik_user');
  };

  // Auto-logout after 10 minutes of inactivity or tab being idle
  useEffect(() => {
    if (!user) return;
    if (!sessionStorage.getItem('charvik_last_activity')) {
      sessionStorage.setItem('charvik_last_activity', String(Date.now()));
    }

    const updateActivity = () => {
      if (isSessionExpired()) {
        logout();
        return;
      }
      sessionStorage.setItem('charvik_last_activity', String(Date.now()));
    };

    const checkExpiry = () => {
      if (isSessionExpired()) {
        logout();
      }
    };

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach((ev) => window.addEventListener(ev, updateActivity, { passive: true }));
    document.addEventListener('visibilitychange', checkExpiry);
    const timer = setInterval(checkExpiry, 15000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, updateActivity));
      document.removeEventListener('visibilitychange', checkExpiry);
      clearInterval(timer);
    };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, setUser, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
