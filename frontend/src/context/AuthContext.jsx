import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken]     = useState(() => localStorage.getItem('assistlink_token'));

  // ── Helper: clear everything ──
  const clearSession = useCallback(() => {
    localStorage.removeItem('assistlink_token');
    localStorage.removeItem('assistlink_user');
    setToken(null);
    setUser(null);
  }, []);

  // ── Helper: save session ──
  const saveSession = useCallback((accessToken, profile) => {
    localStorage.setItem('assistlink_token', accessToken);
    localStorage.setItem('assistlink_user', JSON.stringify(profile));
    setToken(accessToken);
    setUser(profile);
  }, []);

  // ── On mount: restore session ──
  useEffect(() => {
    let alive = true;

    const restore = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) { clearSession(); return; }

        const { user: profile } = await api.auth.getMe();
        if (alive) saveSession(session.access_token, profile);
      } catch {
        if (alive) clearSession();
      } finally {
        if (alive) setLoading(false);
      }
    };

    restore();

    // Listen for Supabase auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        clearSession();
      }
      if (event === 'TOKEN_REFRESHED' && session) {
        localStorage.setItem('assistlink_token', session.access_token);
        setToken(session.access_token);
      }
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);                                  // ← empty dep array: runs once only

  // ── Login ──
  const login = useCallback(async (email, password) => {
    const data = await api.auth.login({ email, password });
    saveSession(data.token, data.user);
    return data;                           // caller gets { user, token }
  }, [saveSession]);

  // ── Register ──
  const register = useCallback(async (formData) => {
    const data = await api.auth.register(formData);
    if (data.session?.access_token) {
      saveSession(data.session.access_token, data.user);
    }
    return data;                           // caller gets { user } with correct role
  }, [saveSession]);

  // ── Logout — fully clears state before navigating ──
  const logout = useCallback(async () => {
    try { await supabase.auth.signOut(); } catch { /* ignore */ }
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback((updated) => {
    setUser(updated);
    localStorage.setItem('assistlink_user', JSON.stringify(updated));
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};