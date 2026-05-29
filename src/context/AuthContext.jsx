/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { authApi } from '../apis/backendEndpoints';

const AuthContext = createContext(null);

const SESSION_KEY = 'mh_session';
const SESSION_DURATION = 30 * 60 * 1000; // 30 minutes
const WARN_BEFORE = 2 * 60 * 1000; // show warning 2 min before expiry
const THROTTLE_MS = 10 * 1000; // activity check every 10 sec

function createDemoUser(role) {
  const name = role === 'doctor' ? 'Demo Doctor' : role === 'admin' ? 'Admin User' : 'Demo Patient';
  return {
    id: `demo_${role}_001`,
    email: `${role}@demo.com`,
    name,
    role,
    is_verified: true,
    verification_status: 'approved',
    access_token: `mock_${role}_token_${Date.now()}`,
  };
}

function normalizeAuthUser(data, fallbackRole) {
  const token = data?.access_token || data?.token;
  const profile = data?.user || data?.data?.user || {};

  return {
    ...profile,
    id: profile.id || profile._id || profile.user_id,
    email: profile.email,
    name: profile.name || profile.displayName || profile.full_name,
    role: profile.role || fallbackRole,
    access_token: token,
    refresh_token: data?.refresh_token,
    is_verified: profile.is_verified ?? profile.isVerified ?? fallbackRole !== 'doctor',
    verified: profile.verified ?? profile.is_verified ?? profile.isVerified ?? fallbackRole !== 'doctor',
    verification_status: profile.verification_status || profile.verificationStatus || (profile.is_verified || profile.isVerified || profile.verified ? 'approved' : 'pending'),
  };
}

// ── helpers ──────────────────────────────────────────────────────────────────

function saveSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ user, lastActive: Date.now() }));
  if (user?.access_token) {
    localStorage.setItem('access_token', user.access_token);
  }
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { user, lastActive } = JSON.parse(raw);
    if (Date.now() - lastActive > SESSION_DURATION) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return user;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function touchSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...data, lastActive: Date.now() }));
  } catch { /* ignore */ }
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
}

// ── provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadSession());
  const [isLoading, setIsLoading] = useState(false);
  const [sessionWarning, setSessionWarning] = useState(false);

  const logoutTimer = useRef(null);
  const warnTimer = useRef(null);
  const throttleTimer = useRef(null);

  // ── clear all timers ──
  const clearTimers = useCallback(() => {
    if (logoutTimer.current) { clearTimeout(logoutTimer.current); logoutTimer.current = null; }
    if (warnTimer.current) { clearTimeout(warnTimer.current); warnTimer.current = null; }
    if (throttleTimer.current) { clearTimeout(throttleTimer.current); throttleTimer.current = null; }
  }, []);

  // ── logout ──
  const logout = useCallback(async () => {
    clearTimers();
    try {
      await authApi.logout({});
    } catch (error) {
      console.warn('Logout API failed:', error);
    }
    setUser(null);
    setSessionWarning(false);
    clearSession();
  }, [clearTimers]);

  // ── start/reset the 30-min countdown ──
  const scheduleTimers = useCallback(() => {
    clearTimers();
    setSessionWarning(false);

    // warning at 28 min
    warnTimer.current = setTimeout(() => {
      setSessionWarning(true);
    }, SESSION_DURATION - WARN_BEFORE);

    // logout at 30 min
    logoutTimer.current = setTimeout(() => {
      logout();
    }, SESSION_DURATION);
  }, [clearTimers, logout]);

  // ── extend/keep alive ──
  const extendSession = useCallback(() => {
    if (!user) return;
    touchSession();
    scheduleTimers();
  }, [user, scheduleTimers]);

  const updateUser = useCallback((updates) => {
    setUser((currentUser) => {
      if (!currentUser) return currentUser;
      const nextUser = { ...currentUser, ...updates };
      localStorage.setItem('user', JSON.stringify(nextUser));
      saveSession(nextUser);
      return nextUser;
    });
  }, []);

  // ── listen to user activity ──
  useEffect(() => {
    if (!user) return;

    const onActivity = () => {
      if (throttleTimer.current) return;
      throttleTimer.current = setTimeout(() => {
        throttleTimer.current = null;
        extendSession();
      }, THROTTLE_MS);
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart', 'visibilitychange'];
    events.forEach(e => window.addEventListener(e, onActivity, { passive: true }));
    scheduleTimers();

    return () => {
      events.forEach(e => window.removeEventListener(e, onActivity));
      clearTimers();
    };
  }, [user, extendSession, scheduleTimers, clearTimers]);

  // ── cross-tab logout sync ──
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === SESSION_KEY && !e.newValue) {
        setUser(null);
        setSessionWarning(false);
        clearTimers();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [clearTimers]);

  // ── login ──
  const login = async (email, password, role = 'patient') => {
    setIsLoading(true);
    
    try {
      const isDemoLogin = password === 'demo123' && email === `${role}@demo.com` && ['patient', 'doctor'].includes(role);
      if (isDemoLogin) {
        const demoUser = createDemoUser(role);
        localStorage.setItem('access_token', demoUser.access_token);
        localStorage.setItem('user', JSON.stringify(demoUser));
        setUser(demoUser);
        saveSession(demoUser);
        scheduleTimers();
        setIsLoading(false);
        return { success: true, data: { user: demoUser } };
      }

      const data = await authApi.login({ email, password, role });
      if (data.success !== false && (data.access_token || data.token)) {
        const loggedInUser = normalizeAuthUser(data, role);
        localStorage.setItem('access_token', loggedInUser.access_token);
        if (loggedInUser.refresh_token) {
          localStorage.setItem('refresh_token', loggedInUser.refresh_token);
        }
        localStorage.setItem('user', JSON.stringify(loggedInUser));
        setUser(loggedInUser);
        saveSession(loggedInUser);
        scheduleTimers();
        setIsLoading(false);
        return { success: true, data: { user: loggedInUser } };
      }
      setIsLoading(false);
      return { success: false, message: data.detail || data.message || 'Invalid credentials' };
      
    } catch (error) {
      console.error('Login error:', error);
      setIsLoading(false);
      return { success: false, message: error.message || 'Login failed' };
    }
  };

  // ── register ──
  const register = async (email, password, userData) => {
    setIsLoading(true);
    
    try {
      const role = userData.role || 'patient';
      const payload = {
        ...userData,
        email,
        password,
        role,
        name: userData.name || email.split('@')[0],
      };
      const data = role === 'doctor'
        ? await authApi.registerDoctor(payload)
        : await authApi.registerPatient(payload);

      const newUser = normalizeAuthUser(data, role);
      
      if (newUser.access_token) {
        localStorage.setItem('access_token', newUser.access_token);
      }
      if (newUser.refresh_token) {
        localStorage.setItem('refresh_token', newUser.refresh_token);
      }
      localStorage.setItem('user', JSON.stringify(newUser));
      setUser(newUser);
      saveSession(newUser);
      
      setIsLoading(false);
      return { success: true, data: { user: newUser } };
      
    } catch (error) {
      console.error('Registration error:', error);
      setIsLoading(false);
      return { success: false, message: error.message || 'Registration failed' };
    }
  };

  // ── forgot password ──
  const forgotPassword = async (email) => {
    try {
      const data = await authApi.requestForgotPasswordOtp({ email });
      return {
        success: data?.success !== false,
        message: data?.message || 'Password reset OTP sent. Check your inbox.',
      };
    } catch (error) {
      return { success: false, message: error.message || 'Password reset request failed' };
    }
  };

  const isAuthenticated = !!user;
  const isPatient = user?.role === 'patient';
  const isDoctor = user?.role === 'doctor';
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      login,
      logout,
      register,
      forgotPassword,
      updateUser,
      extendSession,
      isAuthenticated,
      isPatient,
      isDoctor,
      isAdmin,
      sessionWarning,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export default AuthContext;


